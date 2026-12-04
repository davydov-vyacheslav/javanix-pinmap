# identity specification (delta: map-ux)

## ADDED Requirements

### Requirement: Export of my data
A signed-in user SHALL be able to download all their data as one JSON document (`GET /api/v1/me/export`): the profile, the settings, every project with its pins and its share link state. The export SHALL contain nothing of other users, and no secrets.

#### Scenario: Export
- WHEN a signed-in user exports their data
- THEN the document holds their profile, settings, projects (with colour) and pins, and nothing of another user

#### Scenario: Not signed in
- WHEN the endpoint is called without a session
- THEN the response is 401

### Requirement: Delete my account
A signed-in user SHALL be able to delete their account (`DELETE /api/v1/me`). It SHALL remove the user, their credentials, settings, projects, pins, share links and sessions, and SHALL leave nothing of theirs behind. Other users' data SHALL NOT change. A share link of a deleted project stops working.

#### Scenario: Delete
- WHEN a user deletes their account
- THEN their data is gone, the session ends, and a share link of their project returns 404

#### Scenario: Signing in again
- WHEN the same person signs in again afterwards
- THEN a new user is created and receives the sample project

#### Scenario: Isolation
- WHEN user A deletes their account
- THEN user B's projects and pins are unchanged
