# Pins

## Purpose

Store each user's projects. A project is a set of pins (places) joined by connections, like a thread pulled between pins on a wall map: a connection joins two different pins, carries a transport mode and has no direction, a pin may have any number of connections, and cycles are allowed. Support cloning, read-only sharing by an anonymous link, limits, and a sample project for every new account. Pins and connections are listed in creation order.

REST contract: `api/openapi.yaml` (tags `projects`, `pins`, `connections`, `sharing`). Schema: `backend/src/main/resources/db/migration/V001__initial_schema.sql`.

## Requirements

### Requirement: Projects
A user SHALL be able to own multiple projects. Each project has a name, an optional description and a colour. Projects are listed most recently updated first.

#### Scenario: Create project
- WHEN a user creates a project
- THEN it is owned by that user and starts empty

#### Scenario: Other user's project
- WHEN a user requests a project owned by someone else without a share link
- THEN the response is 404

### Requirement: Project colour
A project SHALL have a colour from a fixed palette (`red`, `orange`, `amber`, `green`, `teal`, `blue`, `violet`, `pink`). When a project is created without a colour the server SHALL assign the palette colour that is least used by the owner's projects, in palette order on a tie. The owner SHALL be able to change it. A clone SHALL get a newly assigned colour. A shared project SHALL carry its colour.

#### Scenario: Assigned in turn
- WHEN a user with no projects creates three projects without a colour
- THEN they get `red`, `orange` and `amber`

#### Scenario: Chosen colour
- WHEN a project is created or updated with `color` `teal`
- THEN the project has the colour `teal`

#### Scenario: Unknown colour
- WHEN a request carries a colour outside the palette
- THEN it is rejected with 400

#### Scenario: Clone
- WHEN a user clones a project
- THEN the clone has a newly assigned colour and the original keeps its own

### Requirement: Project share state
A project SHALL carry a boolean `shared` that is true exactly while it has an active share link. The list of the user's projects, the read of one project, the anonymous read through a share link, the response of a create, an update or a clone, and the account export SHALL all carry it, and it SHALL be computed without a query per project. Creating the link SHALL set it and revoking the link SHALL clear it, in the same transaction as the link, so the two never disagree. Renaming or recolouring a project SHALL NOT change it, and a clone and a new project SHALL start with `shared` false.

#### Scenario: List
- WHEN the user has one shared and one private project and lists projects
- THEN the shared one has `shared` true and the other false

#### Scenario: Create the link
- WHEN the owner creates the share link of a project
- THEN the next read and the next list show `shared` true

#### Scenario: Revoke the link
- WHEN the owner revokes the link
- THEN `shared` is false again in the read and in the list

#### Scenario: Create twice
- WHEN the owner creates the link of an already shared project
- THEN the same link is returned and `shared` stays true

#### Scenario: Rename keeps it
- WHEN the owner renames or recolours a shared project
- THEN `shared` stays true

#### Scenario: Other users
- WHEN user A shares a project
- THEN the projects of user B are unchanged and B cannot see A's state

#### Scenario: Anonymous viewer
- WHEN a visitor reads a project through its share link
- THEN the project has `shared` true

#### Scenario: Clone
- WHEN a user clones a shared project
- THEN the clone has `shared` false and the original keeps true

#### Scenario: Export
- WHEN the user exports their data
- THEN every project carries `shared`, consistent with the share state in the export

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
A pin with no connection, or with exactly one, SHALL be deletable, and deleting it SHALL delete its connection. A pin with two or more connections SHALL NOT be deletable until its connections have been deleted down to at most one; the request SHALL be rejected with 409 `pin_has_connections` and nothing changes. Deleting a pin that does not exist in a project the user owns answers 204.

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

#### Scenario: Missing pin
- WHEN the owner deletes a pin id that is not in the project
- THEN the response is 204

### Requirement: Idempotent delete of a pin or connection
Deleting a pin or a connection that is already gone from a project the user owns SHALL answer 204 and change nothing. A project that is unknown or not the user's stays 404.

#### Scenario: Repeated delete
- WHEN the owner deletes the same connection twice
- THEN both responses are 204

#### Scenario: Pin already gone
- WHEN the owner deletes a pin that does not exist in the owned project
- THEN the response is 204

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

### Requirement: Last write wins
Entities SHALL have no version fields. A write SHALL replace the stored data.

#### Scenario: Two devices
- WHEN the owner edits the same pin from two devices
- THEN the later write is what is stored

### Requirement: Replaying offline writes
Clients MAY replay queued writes one by one in their original order (offline use is the next phase; the server behaviour is ready). A connection whose pin does not exist yet SHALL be rejected, so clients send pins first, and every `PUT` stays idempotent.

#### Scenario: Offline order
- WHEN a client replays "create Arenys" and then "connect Barcelona and Arenys"
- THEN both succeed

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

### Requirement: Anonymous read-only sharing
An owner SHALL be able to create and revoke one share link per project, and anyone holding the link SHALL have read-only access without signing in. The token SHALL be unguessable (at least 128 bits of randomness). A share token SHALL give no write access: it is accepted only by the read endpoint. An anonymous read of a share link SHALL NOT create a session.

#### Scenario: Anonymous view
- WHEN a visitor opens a valid share link without signing in
- THEN the project is returned with role `VIEWER` and the response carries no session cookie

#### Scenario: Anonymous write
- WHEN a visitor without a session sends a write request, with or without a share token
- THEN the response is 401 and nothing changes

#### Scenario: Signed-in user who does not own the project
- WHEN a signed-in user who is not the owner sends a write request for the project
- THEN the response is 404 and nothing changes

#### Scenario: Revoked link
- WHEN the owner revokes the link
- THEN subsequent requests with the token return 404

#### Scenario: Re-create link
- WHEN the owner revokes and creates a link again
- THEN the new token differs from the revoked one

### Requirement: Identity from the session
The application SHALL take the user id from the signed-in user of the session (`users.id`). Projects SHALL carry that id as `user_id`, a foreign key to `users`.

#### Scenario: Owner from the session
- WHEN a signed-in user creates a project
- THEN the project belongs to that user

#### Scenario: Other user's project
- WHEN a user requests a project owned by someone else without a share link
- THEN the response is 404

### Requirement: Internal modules
The modules `project`, `pin` and `sharing` SHALL be top-level Spring Modulith modules of the application, with dependencies only in the direction `sharing` to `pin` to `project`. Each module has its own controller, its tables are written only by it, and behaviour across modules goes through published APIs and events. Persistence is JPA.

#### Scenario: Forbidden dependency
- WHEN `project` code uses a class from `pin`
- THEN `ModulesTests` fails

#### Scenario: Internals are private
- WHEN `sharing` code uses a class from the `internal` package of `pin`
- THEN `ModulesTests` fails

#### Scenario: Deleting a project
- WHEN a project is deleted
- THEN `project` publishes `ProjectDeleted` and `pin` and `sharing` remove their data

### Requirement: Sample project for a new user
Every new account SHALL receive a small sample project, created in the sign-up transaction when `UserCreatedEvent` is published, through the same services the API uses, so that it obeys every rule of pins. The sample is a project "Spain trip" of the colour `red` with the pins Budapest, Bilbao, Gorliz, Barcelona, Arenys and Cadaqués (each with its own place: name, country code, coordinates) and five connections: Budapest and Bilbao by plane, Bilbao and Gorliz by train, Budapest and Barcelona by plane, Barcelona and Arenys by car, Arenys and Cadaqués by car, so that two connections at one pin, two transport modes and a chain are visible at once. Names are English whatever the sign-up language and are ordinary user data afterwards. Existing accounts SHALL NOT be touched. The sample SHALL be switched off by `pinmap.sample-data.enabled=false` (the test profile sets it, because most suites assume an empty new account).

#### Scenario: First sign-in
- WHEN a user signs in for the first time
- THEN the user owns one project "Spain trip" of the colour `red` with six pins and those five connections, Budapest and Barcelona have two connections each

#### Scenario: Returning user
- WHEN a user who already exists signs in
- THEN no sample project is created and nothing of theirs changes

#### Scenario: Deleted sample
- WHEN the user deletes the sample project
- THEN it is not created again at the next sign-in

#### Scenario: Switched off
- WHEN `pinmap.sample-data.enabled` is false
- THEN a new account starts without projects

### Requirement: Limits
A user SHALL own at most 200 projects, a project SHALL hold at most 500 pins and at most 1500 connections, and a clone SHALL count as a project. The limits SHALL be properties (`pinmap.limits.max-projects`, `max-pins`, `max-connections`). A request that would exceed a limit SHALL be rejected with 422 `limit_reached` and change nothing. Repeating a create that already succeeded SHALL NOT count again.

#### Scenario: Too many pins
- WHEN a project already holds 500 pins and the owner adds another
- THEN the response is 422 `limit_reached` and the project is unchanged

#### Scenario: Repeat at the limit
- WHEN the 500th pin was created and the same request is sent again
- THEN the response is 200 and nothing is added

#### Scenario: Too many projects
- WHEN a user owns 200 projects and creates or clones another
- THEN the response is 422 `limit_reached`

### Requirement: Request size
A request body SHALL be at most 1 MB; a larger one SHALL be rejected with 413 `payload_too_large` before it is read.

#### Scenario: Large body
- WHEN a request announces a body of 2 MB
- THEN the response is 413 `payload_too_large`

### Requirement: Creates are idempotent under a race
Two requests that create the same project, pin or connection id at the same moment SHALL both succeed: one answers 201 and the other 200 with the same content, and one entity exists.

#### Scenario: Double submit
- WHEN the same new project id is sent twice at the same moment
- THEN both responses are 200 or 201, exactly one is 201, and one project exists

#### Scenario: Same pair at the same moment
- WHEN two connections with different ids between the same two pins are created at the same moment
- THEN exactly one is created and the other is 409 `connection_exists`

### Requirement: Consistent reads and writes of a project
Deleting a project SHALL take the project lock, and a clone SHALL read the pins and the connections of its source under a shared lock on the source, so that a concurrent change cannot make the copy inconsistent or fail.

#### Scenario: Delete while writing
- WHEN a project is deleted while a pin is being added to it
- THEN one of them waits for the other and neither answers 500

### Requirement: Description length
The length of a project name and description SHALL be counted in characters (code points), the same way the database counts them.

#### Scenario: Emoji
- WHEN a description has 1000 emoji
- THEN it is accepted and returned unchanged
