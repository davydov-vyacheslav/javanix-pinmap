# Pins

## Purpose

Store each user's projects. A project is a tree of pins (places): a pin can have several next stops (branching), cycles are not allowed, and each pin records how the traveler arrived. Support cloning and read-only sharing by anonymous link.

REST contract: `modules/pins/pins-core/src/main/openapi/pins.yaml`. Schema: the Flyway migrations in `modules/pins/pins-core/src/main/resources/db/migration/pins/`.

## Requirements

### Requirement: Projects
A user SHALL be able to own multiple projects. Each project has a name and an optional description.

#### Scenario: Create project
- WHEN a user creates a project
- THEN it is owned by that user and starts empty

#### Scenario: Other user's project
- WHEN a user requests a project owned by someone else without a share link
- THEN the response is 404

### Requirement: Pins carry their own place
A pin SHALL belong to one project and carry a place (name, country code, latitude, longitude) supplied by the client. The service SHALL validate lengths and coordinate ranges, SHALL NOT look places up in any other module, and SHALL NOT store an id of an external place. The same place MAY appear in many projects and more than once in one project.

#### Scenario: Add pin
- WHEN the owner adds a pin with the place Barcelona, ES, 41.39, 2.17
- THEN the pin stores that place and every response that shows the pin includes it

#### Scenario: Invalid coordinates
- WHEN a pin has a latitude outside -90 to 90
- THEN the request is rejected with 400

#### Scenario: Visiting a city twice
- WHEN the traveler returns to Budapest later in the trip
- THEN a second, separate pin for Budapest is created

### Requirement: Branching tree without cycles
A pin MAY have a parent pin of the same project (the place the traveler came from). A pin without a parent is a root; a project MAY have several roots, including pins that are not connected to anything yet. A pin SHALL have at most one parent and MAY have any number of children. A pin with a parent SHALL record the transport mode (`PLANE`, `TRAIN`, `CAR` or `BUS`) used to arrive. A root pin SHALL NOT have a transport mode.

#### Scenario: Branching
- WHEN Bilbao and Barcelona are both added with Budapest as their parent
- THEN Budapest has two children, each with its own transport mode

#### Scenario: Mode is required with a parent
- WHEN a pin has a parent but no transport mode
- THEN the request is rejected

#### Scenario: Root has no mode
- WHEN a pin has no parent and a transport mode
- THEN the request is rejected

#### Scenario: Parent in another project
- WHEN the parent belongs to a different project
- THEN the request is rejected

#### Scenario: Cycle
- WHEN the owner sets a pin's parent to one of its own descendants, or to itself
- THEN the request is rejected with 422

### Requirement: Connecting, changing and removing a connection
The owner SHALL be able to place pins first and connect them later, to change a connection (new parent and/or transport mode), and to remove a connection without deleting any pin. Connecting a pin that already has a parent SHALL replace that parent. A connection SHALL NOT create a cycle. Descendants SHALL move with their pin.

#### Scenario: Place first, connect later
- WHEN the owner creates Bilbao and Gorliz as unconnected pins and then sets Bilbao as the parent of Gorliz with mode `TRAIN`
- THEN Gorliz hangs below Bilbao

#### Scenario: Change the mode
- WHEN the owner changes the mode of Gorliz from `TRAIN` to `BUS`
- THEN only the mode changes

#### Scenario: Re-route
- WHEN the owner changes the parent of Cadaqués from Arenys to Barcelona
- THEN Cadaqués and its descendants now hang below Barcelona

#### Scenario: Disconnect
- WHEN the owner clears the parent and mode of Cadaqués
- THEN Cadaqués becomes a root, its own descendants stay below it, and no pin is deleted

### Requirement: Order of pins
Pins with the same parent, and roots, SHALL be listed in the order they were created.

#### Scenario: Siblings
- WHEN Bilbao is created before Barcelona under Budapest
- THEN Bilbao is listed first

### Requirement: Deleting a pin
Deleting a pin SHALL delete all its descendants.

#### Scenario: Delete a branch
- WHEN the owner deletes Barcelona, which has descendants Arenys and Cadaqués
- THEN all three pins are gone and the Bilbao branch is unchanged

### Requirement: Client-generated identifiers
Projects and pins SHALL use UUIDs that clients generate, so a create is a `PUT` to a URL that already contains the id. Creating an entity that already exists with identical content SHALL be idempotent.

#### Scenario: Retried write
- WHEN the same create request is received twice
- THEN one entity exists and both requests succeed

#### Scenario: Id owned by someone else
- WHEN a user sends a `PUT` with an id that belongs to another user's entity
- THEN the response is 404 and nothing changes

#### Scenario: Pin id in another project
- WHEN a `PUT` uses a pin id that already exists in another project
- THEN the response is 409

### Requirement: Last write wins
Entities SHALL have no version fields. A write SHALL replace the stored data.

#### Scenario: Two devices
- WHEN the owner edits the same pin from two devices
- THEN the later write is what is stored

### Requirement: Replaying offline writes
Clients MAY replay queued writes one by one in their original order. A pin whose parent does not exist yet SHALL be rejected, so clients send parents first.

#### Scenario: Offline branch
- WHEN a client replays "create Barcelona" and then "create Arenys under Barcelona"
- THEN both succeed

### Requirement: Clone project
A user SHALL be able to clone a project they own, or one reached through a share link. The clone is a deep copy (pins with new ids, the same places and the same tree shape) owned by the cloner, and records its origin.

#### Scenario: Clone then edit
- WHEN a user clones a project and edits the clone
- THEN the original is unchanged

#### Scenario: Clone a shared project
- WHEN a signed-in viewer clones a project through a share link
- THEN a new project owned by the viewer is created

### Requirement: Anonymous read-only sharing
An owner SHALL be able to create and revoke one share link per project. Anyone holding the link SHALL have read-only access without signing in. The token SHALL be unguessable (at least 128 bits of randomness).

#### Scenario: Anonymous view
- WHEN a visitor opens a valid share link without signing in
- THEN the project is returned with role `VIEWER`

#### Scenario: Viewer tries to edit
- WHEN a visitor sends a write request using a share token
- THEN the response is 403

#### Scenario: Revoked link
- WHEN the owner revokes the link
- THEN subsequent requests with the token return 404

#### Scenario: Re-create link
- WHEN the owner revokes and creates a link again
- THEN the new token differs from the revoked one

### Requirement: Identity from the token
The module SHALL take the user id from the `sub` claim of a validated JWT. It SHALL NOT call, or depend on, any other module for identity.

#### Scenario: Owner from the token
- WHEN a request carries a valid token
- THEN the created project belongs to the user in `sub`
### Requirement: Storage port
Persistence SHALL be behind a `ProjectRepository` port. The pins schema SHALL NOT reference other modules' data: `owner_id` is a plain column.

#### Scenario: Module isolation
- WHEN the pins schema is inspected
- THEN it has no foreign key to another schema

### Requirement: Internal modules
The pins library SHALL be organised as Spring Modulith modules `project`, `pin` and `sharing`, one per domain entity, with dependencies only in the direction `sharing` to `pin` to `project`.

#### Scenario: Forbidden dependency
- WHEN `project` code uses a class from `pin`
- THEN the Modulith verification test fails

#### Scenario: Internals are private
- WHEN `sharing` code uses a class from the `internal` package of `pin`
- THEN the Modulith verification test fails
