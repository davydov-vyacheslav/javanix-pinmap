# identity specification (new capability, delta: portal-integration)

Sign-in through the portal's identity provider. Replaces the capability `auth`. Design: `design.md` section 4.

## ADDED Requirements

### Requirement: Sign-in through the portal IdP
The application SHALL authenticate users only as a confidential OIDC client of the portal IdP (authorization code with PKCE, client id `pinmap`, scopes `openid profile`). It SHALL contain no GitHub or Google code, no password and no other login.

#### Scenario: First sign-in
- WHEN a user returns from the IdP with a `sub` the application has not seen
- THEN a user and a credential of type `oidc` with `external_id` equal to `sub` are created, a `UserCreatedEvent` is published, and a session starts

#### Scenario: Returning user
- WHEN a user returns with a known `sub`
- THEN the existing user is used and no second user is created

#### Scenario: Missing username claim
- WHEN the ID token has no `preferred_username`
- THEN the sign-in fails

#### Scenario: Disabled user
- WHEN a disabled user returns from the IdP
- THEN no session is created

### Requirement: Session
After sign-in the application SHALL keep a server-side session in the database (30 days, rolling), identified by an HttpOnly, Secure, SameSite=Lax cookie. State-changing requests SHALL carry a CSRF token (cookie `XSRF-TOKEN`, header `X-XSRF-TOKEN`). The user id SHALL be the `users.id` of the session's user.

#### Scenario: Cookie flags
- WHEN the session cookie is set over HTTPS
- THEN it is `HttpOnly`, `Secure` and `SameSite=Lax`

#### Scenario: Missing CSRF token
- WHEN a state-changing request has the session cookie but no CSRF token
- THEN it is rejected with 403

#### Scenario: No session
- WHEN a protected endpoint is called without a valid session
- THEN the response is 401

### Requirement: Current user and sign-out
A signed-in user SHALL be able to read their profile with `GET /api/v1/me` (the SPA cannot read the cookie) and to sign out with `POST /api/v1/auth/logout`, which ends the application session and returns the IdP end-session URL with the ID token hint and the post-logout redirect.

#### Scenario: Not signed in
- WHEN `GET /api/v1/me` is called without a session
- THEN the response is 401

#### Scenario: Sign out
- WHEN the user signs out
- THEN the session is invalid and the response carries the end-session URL

### Requirement: Public endpoints
The geo endpoints, the read of a shared project by token and `GET /api/v1/info` SHALL be reachable without a session. All other endpoints SHALL require one.

#### Scenario: Anonymous geo
- WHEN an anonymous client calls `GET /api/v1/geo/cities/nearby`
- THEN the response is 200 and no session is created

### Requirement: Configuration at startup
The issuer, the client id and the client secret SHALL be required at startup; a blank value or an issuer with a trailing slash SHALL fail the start. The application SHALL start while the IdP is down (no discovery).

#### Scenario: Blank issuer
- WHEN the issuer is blank
- THEN startup fails with a message naming the property

### Requirement: Portal information
`GET /api/v1/portal` SHALL return the public URL of `apps.json` for the shell's app switcher (empty means no switcher).

#### Scenario: Not configured
- WHEN `pinmap.portal.apps-url` is empty
- THEN the response has an empty URL and the SPA shows no switcher
