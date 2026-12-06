## MODIFIED Requirements

### Requirement: Anonymous read-only sharing
An owner SHALL be able to create and revoke one share link per project, and anyone holding the link SHALL have read-only access without signing in. The link SHALL be `<origin>/s/<token>`, the page the app serves for a shared project. The token SHALL be unguessable (at least 128 bits of randomness). A share token SHALL give no write access: it is accepted only by the read endpoint. An anonymous read of a share link SHALL NOT create a session.

#### Scenario: Link opens the project
- WHEN the owner creates the link and a visitor without a session opens the `url` it returns
- THEN the shared project is shown read only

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
