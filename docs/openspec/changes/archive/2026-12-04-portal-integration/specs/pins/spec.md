# pins specification (delta: portal-integration)

The behaviour of projects, pins, sharing and cloning is unchanged. The structure changes: the former `pins` module is the three top-level modules `project`, `pin` and `sharing` of the one application.

## MODIFIED Requirements

### Requirement: Identity from the token
Renamed to "Identity from the session". The application SHALL take the user id from the signed-in user of the session (`users.id`). Projects SHALL carry that id as `user_id`, a foreign key to `users`.

#### Scenario: Owner from the session
- WHEN a signed-in user creates a project
- THEN the project belongs to that user

#### Scenario: Other user's project
- WHEN a user requests a project owned by someone else without a share link
- THEN the response is 404

### Requirement: Internal modules
Replaces "Storage port" and "Internal modules". The modules `project`, `pin` and `sharing` SHALL be top-level Spring Modulith modules of the application, with dependencies only in the direction `sharing` to `pin` to `project`. Each module has its own controller, its tables are written only by it, and behaviour across modules goes through published APIs and events. Persistence is JPA.

#### Scenario: Forbidden dependency
- WHEN `project` code uses a class from `pin`
- THEN `ModulesTests` fails

#### Scenario: Internals are private
- WHEN `sharing` code uses a class from the `internal` package of `pin`
- THEN `ModulesTests` fails

#### Scenario: Deleting a project
- WHEN a project is deleted
- THEN `project` publishes `ProjectDeleted` and `pin` and `sharing` remove their data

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

### Requirement: Sample project for a new user
Every new account SHALL receive a small sample project, created in the sign-up transaction when `UserCreatedEvent` is published, through the same services the API uses, so that it obeys every rule of pins. The sample is the README trip: a project "Spain trip" with the pins Budapest (root), Bilbao (plane from Budapest), Gorliz (train from Bilbao), Barcelona (plane from Budapest), Arenys (car from Barcelona) and Cadaqués (car from Arenys), each with its own place (name, country code, coordinates), so that branching, two transport modes and a three-level chain are visible at once. Names are English whatever the sign-up language and are ordinary user data afterwards. Existing accounts SHALL NOT be touched. The sample SHALL be switched off by `pinmap.sample-data.enabled=false` (the test profile sets it, because most suites assume an empty new account).

#### Scenario: First sign-in
- WHEN a user signs in for the first time
- THEN the user owns one project "Spain trip" with six pins, Budapest has two children (Bilbao and Barcelona), Gorliz hangs below Bilbao by train, and Cadaqués below Arenys below Barcelona by car

#### Scenario: Returning user
- WHEN a user who already exists signs in
- THEN no sample project is created and nothing of theirs changes

#### Scenario: Deleted sample
- WHEN the user deletes the sample project
- THEN it is not created again at the next sign-in

#### Scenario: Switched off
- WHEN `pinmap.sample-data.enabled` is false
- THEN a new account starts without projects

### Requirement: Replaying offline writes
Moved to the next phase (offline-first). The server behaviour stays: a pin whose parent does not exist is rejected, and `PUT` stays idempotent.

#### Scenario: Missing parent
- WHEN a pin is created with a parent id that does not exist
- THEN the request is rejected
