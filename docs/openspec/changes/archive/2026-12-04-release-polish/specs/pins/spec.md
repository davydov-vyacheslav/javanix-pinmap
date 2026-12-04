# pins specification (delta: release-polish)

## ADDED Requirements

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

### Requirement: Idempotent delete of a pin or connection
Deleting a pin or a connection that is already gone from a project the user owns SHALL answer 204 and change nothing. A project that is unknown or not the user's stays 404.

#### Scenario: Repeated delete
- WHEN the owner deletes the same connection twice
- THEN both responses are 204

#### Scenario: Pin already gone
- WHEN the owner deletes a pin that does not exist in the owned project
- THEN the response is 204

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

## MODIFIED Requirements

### Requirement: Deleting a pin
Unchanged except for the missing pin: deleting a pin that does not exist in an owned project answers 204.

#### Scenario: Missing pin
- WHEN the owner deletes a pin id that is not in the project
- THEN the response is 204
