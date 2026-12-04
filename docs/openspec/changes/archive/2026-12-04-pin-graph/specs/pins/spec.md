# pins specification (delta: pin-graph)

## ADDED Requirements

### Requirement: Connections between pins
A project SHALL hold pins and connections. A connection SHALL join two different pins of the same project and carry a transport mode (`PLANE`, `TRAIN`, `CAR` or `BUS`). A connection SHALL have no direction. A pin MAY have any number of connections, two pins SHALL have at most one connection between them, and cycles are allowed. Pins MAY be placed first and connected later. A connection SHALL be created, its mode changed and the connection deleted by its own id, and deleting a connection SHALL NOT delete any pin.

#### Scenario: Place first, connect later
- WHEN the owner creates Bilbao and Gorliz as pins and then creates a train connection between them
- THEN Bilbao and Gorliz are joined by that connection

#### Scenario: Any number of connections
- WHEN Budapest is connected to Bilbao and to Barcelona, and Barcelona to Arenys
- THEN Budapest has two connections and Barcelona two, and nothing limits the count

#### Scenario: A loop
- WHEN the owner connects Cadaqués to Budapest after the trip Budapest, Barcelona, Arenys, Cadaqués exists
- THEN the connection is created and the loop is stored

#### Scenario: Either order
- WHEN a connection between Bilbao and Gorliz exists and the owner asks to connect Gorliz to Bilbao
- THEN the request is rejected with 409 `connection_exists`

#### Scenario: Change the mode
- WHEN the owner sends the same connection id with the same two pins and the mode `BUS`
- THEN only the mode changes

#### Scenario: Self connection
- WHEN a connection names the same pin at both ends
- THEN the request is rejected with 422 `self_connection`

#### Scenario: Pin of another project
- WHEN a connection names a pin that is missing or belongs to another project
- THEN the request is rejected with 422 `pin_invalid`

#### Scenario: Disconnect
- WHEN the owner deletes a connection
- THEN both pins stay and the other connections of those pins are unchanged

### Requirement: Deleting a pin
A pin with no connection, or with exactly one, SHALL be deletable, and deleting it SHALL delete its connection. A pin with two or more connections SHALL NOT be deletable until its connections have been deleted down to at most one; the request SHALL be rejected with 409 `pin_has_connections` and nothing changes.

#### Scenario: Pin without connections
- WHEN the owner deletes a pin that has no connection
- THEN only that pin is gone

#### Scenario: Terminal pin
- WHEN the owner deletes Gorliz, which has one connection (to Bilbao)
- THEN Gorliz and that connection are gone and Bilbao keeps its other connections

#### Scenario: Connecting pin
- WHEN the owner deletes Barcelona, which has two connections
- THEN the response is 409 `pin_has_connections` and the project is unchanged

#### Scenario: Free it first
- WHEN the owner deletes one of Barcelona's connections and then Barcelona
- THEN Barcelona and its remaining connection are gone

## MODIFIED Requirements

### Requirement: Pins carry their own place
A pin SHALL belong to one project and carry a place (name, optional country code, latitude, longitude) supplied by the client. The service SHALL validate lengths and coordinate ranges, SHALL NOT look places up in any other module, and SHALL NOT store an id of an external place. For a spot without a city the name is a label typed by the user and the country code is null; nothing SHALL be guessed. The same place MAY appear in many projects and more than once in one project.

#### Scenario: Add pin
- WHEN the owner adds a pin with the place Barcelona, ES, 41.39, 2.17
- THEN the pin stores that place and every response that shows the pin includes it

#### Scenario: A spot without a city
- WHEN the owner adds a pin named "Camp by the lake" at 36.1, -5.3 with no country code
- THEN the pin is stored with a null country code and that name

#### Scenario: No label
- WHEN a pin has an empty name
- THEN the request is rejected with 400

#### Scenario: Invalid coordinates
- WHEN a pin has a latitude outside -90 to 90
- THEN the request is rejected with 400

#### Scenario: Visiting a city twice
- WHEN the traveler returns to Budapest later in the trip
- THEN a second, separate pin for Budapest is created

### Requirement: Client-generated identifiers
Projects, pins and connections SHALL use UUIDs that clients generate, so a create is a `PUT` to a URL that already contains the id. Creating an entity that already exists with identical content SHALL be idempotent.

#### Scenario: Retried write
- WHEN the same create request is received twice
- THEN one entity exists and both requests succeed

#### Scenario: Id owned by someone else
- WHEN a user sends a `PUT` with an id that belongs to another user's entity
- THEN the response is 404 and nothing changes

#### Scenario: Pin or connection id in another project
- WHEN a `PUT` uses a pin or connection id that already exists in another project of the same user
- THEN the response is 409 `id_conflict`

#### Scenario: Connection id for another pair
- WHEN a `PUT` uses an existing connection id with a different pair of pins
- THEN the response is 409 `id_conflict` and nothing changes

### Requirement: Replaying offline writes
Moved to the next phase (offline-first). The server behaviour stays: a connection whose pin does not exist is rejected, so clients send pins first, and `PUT` stays idempotent.

#### Scenario: Missing pin
- WHEN a connection is created with a pin id that does not exist
- THEN the request is rejected with 422 `pin_invalid`

### Requirement: Clone project
A user SHALL be able to clone a project they own, or one reached through a share link. The clone is a deep copy (pins and connections with new ids, the same places, modes and shape) owned by the cloner, and records its origin.

#### Scenario: Clone then edit
- WHEN a user clones a project and edits the clone
- THEN the original is unchanged

#### Scenario: Clone keeps the graph
- WHEN a project with a loop is cloned
- THEN the clone has the same pins, the same connections between the copies, and the loop

#### Scenario: Clone a shared project
- WHEN a signed-in viewer clones a project through a share link
- THEN a new project owned by the viewer is created

### Requirement: Sample project for a new user
The sample project "Spain trip" SHALL have the pins Budapest, Bilbao, Gorliz, Barcelona, Arenys and Cadaqués (each with its own place) and five connections: Budapest and Bilbao by plane, Bilbao and Gorliz by train, Budapest and Barcelona by plane, Barcelona and Arenys by car, Arenys and Cadaqués by car. Everything else of the requirement is unchanged.

#### Scenario: First sign-in
- WHEN a user signs in for the first time
- THEN the user owns one project "Spain trip" with six pins and those five connections, Budapest and Barcelona have two connections each, and the project has the colour `red`

## REMOVED Requirements

### Requirement: Branching tree without cycles
Reason: replaced by "Connections between pins": no parent, root or direction, any number of connections, cycles allowed.

### Requirement: Connecting, changing and removing a connection
Reason: replaced by "Connections between pins" (connections are resources of their own; there is no re-routing by changing a parent).

### Requirement: Order of pins
Reason: pins and connections are listed in creation order; there is no tree order.
