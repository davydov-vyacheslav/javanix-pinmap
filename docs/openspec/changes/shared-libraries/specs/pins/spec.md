# pins specification (delta: shared-libraries)

## MODIFIED Requirements

### Requirement: Limits
A user SHALL own at most 200 projects, a project SHALL hold at most 500 pins and at most 1500 connections, and a clone SHALL count as a project. The limits SHALL be properties (`pinmap.limits.max-projects`, `max-pins`, `max-connections`); the size of a request body is the shared `portal.limits.max-body-bytes` (1 MiB, 413 `payload_too_large`). A request that would exceed a limit SHALL be rejected with 422 `limit_reached` and change nothing. Repeating a create that already succeeded SHALL NOT count again.

#### Scenario: Too many pins
- WHEN a project already holds 500 pins and the owner adds another
- THEN the response is 422 `limit_reached` and the project is unchanged

#### Scenario: Repeat at the limit
- WHEN the 500th pin was created and the same request is sent again
- THEN the response is 200 and nothing is added

#### Scenario: Too many projects
- WHEN a user owns 200 projects and creates or clones another
- THEN the response is 422 `limit_reached`
