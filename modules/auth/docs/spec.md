# Auth

## Purpose

Sign users in with GitHub or Google and issue the signed token that every module uses as identity.

REST contract: `modules/auth/auth-core/src/main/openapi/auth.yaml`.

## Requirements

### Requirement: OAuth login
The system SHALL allow sign-in via GitHub and Google.

#### Scenario: First login
- WHEN a user signs in with a provider for the first time
- THEN a `User` is created for that `(provider, subject)`

#### Scenario: Returning login
- WHEN a user signs in with a known `(provider, subject)`
- THEN the existing `User` is used

#### Scenario: Two providers
- WHEN the same person signs in with GitHub and later with Google
- THEN two separate users exist (account linking is not supported in v1)

### Requirement: Signed token
After sign-in the module SHALL issue a short-lived JWT signed with an asymmetric key. The `sub` claim SHALL be the user id as a UUID. Other modules SHALL be able to validate the token with the public key alone.

#### Scenario: Token claims
- WHEN a user signs in
- THEN the token carries `sub` (user id), an expiry and the issuer

### Requirement: Browser transport
Browsers SHALL receive the token in an HttpOnly, Secure, SameSite=Lax cookie. State-changing requests SHALL carry a CSRF token. The system SHALL NOT store the token in browser-accessible storage.

#### Scenario: Cookie flags
- WHEN the token cookie is set
- THEN it is `HttpOnly`, `Secure` and `SameSite=Lax`

#### Scenario: Missing CSRF token
- WHEN a state-changing request has the cookie but no CSRF token
- THEN it is rejected

### Requirement: Current user
A signed-in user SHALL be able to read their own profile, because the SPA cannot read the HttpOnly token, and to sign out.

#### Scenario: Not signed in
- WHEN `GET /auth/me` is called without a valid token
- THEN the response is 401

#### Scenario: Sign out
- WHEN the user signs out
- THEN the token cookie is cleared

## Phase 2 and later

- Token refresh and revocation
- Account linking, if needed
