# Identity

## Purpose

Sign users in through the portal's identity provider, keep the session, and give each user the means to see and delete their data. Pin-map has no login, password or token of its own. Design: ADR-0011.

REST contract: `api/openapi.yaml` (tags `auth`, `me`, `portal`, `settings`, `platform`).

## Requirements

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
After sign-in the application SHALL keep a server-side session in the database, identified by an HttpOnly, Secure (when the request is https), SameSite=Lax cookie. The session lasts 30 days from the last request on the server, and the cookie, which is written once when the session is created, lasts as long as the session timeout (30 days from sign-in); after that the user signs in again through the IdP. State-changing requests SHALL carry a CSRF token (cookie `XSRF-TOKEN`, header `X-XSRF-TOKEN`). The user id SHALL be the `users.id` of the session's user.

#### Scenario: Cookie flags behind a proxy
- WHEN the request carries `X-Forwarded-Proto: https` and a session starts
- THEN the `SESSION` and `XSRF-TOKEN` cookies are `Secure`, and `SESSION` is `HttpOnly` and `SameSite=Lax`

#### Scenario: Cookie lifetime
- WHEN a session cookie is set
- THEN its `Max-Age` equals the session timeout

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

### Requirement: Export of my data
A signed-in user SHALL be able to download all their data as one JSON document (`GET /api/v1/me/export`): the profile, the settings, and every project with its colour, its share state (whether a link is active and since when, never the token), its pins and its connections. The export SHALL contain nothing of other users, and no secrets.

#### Scenario: Export
- WHEN a signed-in user exports their data
- THEN the document holds their profile, settings, projects (with colour), pins and connections, and nothing of another user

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

### Requirement: Security headers
Every response SHALL carry a Content-Security-Policy with `default-src 'self'`, `script-src 'self'`, `style-src 'self' 'unsafe-inline'`, `img-src` (self, data, blob, the avatar host and the apps.json origin when configured), `font-src 'self' data:`, `connect-src` (self and the apps.json origin when configured), `worker-src 'self' blob:`, `child-src 'self' blob:`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` and `frame-ancestors 'none'`, a `Referrer-Policy: no-referrer` and `X-Content-Type-Options: nosniff`.

#### Scenario: Policy on a page and on the API
- WHEN the page `/` or an API response is requested
- THEN it carries the policy, and with a configured apps.json URL its origin is in `img-src` and `connect-src`

#### Scenario: No third party
- WHEN the policy is read
- THEN it names no host except the avatar host and the configured apps.json origin

### Requirement: Failed sign-in logs no input
The log line of a failed sign-in SHALL contain the exception class and an OAuth error code only when it is one of the standard codes; any other value SHALL be logged as `other`.

#### Scenario: Forged error code
- WHEN a callback carries an `error` parameter with a long or unusual value
- THEN the log shows `other`, not the value
