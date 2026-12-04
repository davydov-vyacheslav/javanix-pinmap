# pins specification (delta: map-ux)

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Sample project for a new user
The sample project "Spain trip" SHALL have the colour `red`.

#### Scenario: First sign-in
- WHEN a user signs in for the first time
- THEN the sample project has the colour `red`
