# identity specification (delta: shared-libraries)

## ADDED Requirements

### Requirement: Account provider for sign-in
The application SHALL implement the library's account SPI (`PortalAccounts.loginOrCreate(profile, signUpLocale)`): a known identity refreshes its credential and returns the user, an unknown one creates the user and the credential in one transaction and publishes `UserCreatedEvent`, a disabled user is refused. The library validates the ID token, builds the session and the logout; the user and credential tables stay the application's.

#### Scenario: First sign-in
- WHEN a user returns from the IdP with a `sub` the application has not seen
- THEN a user and an `oidc` credential are created, `UserCreatedEvent` carries the sign-up locale and a session starts

#### Scenario: Disabled user
- WHEN a disabled user returns from the IdP
- THEN the login fails generically and no session is created

## MODIFIED Requirements

### Requirement: Public endpoints
The geo endpoints, the read of a shared project by token and `GET /api/v1/info` SHALL be reachable without a session; they are the application's `portal.security.public-get` (`/api/v1/info`, `/api/v1/geo/**`, `/api/v1/shared/*`). All other endpoints SHALL require one.

#### Scenario: Anonymous geo
- WHEN an anonymous client calls `GET /api/v1/geo/cities/nearby`
- THEN the response is 200 and no session is created

### Requirement: Configuration at startup
The issuer, the client id and the client secret (`portal.auth.idp.*`) SHALL be required at startup; a blank value or an issuer with a trailing slash SHALL fail the start with a message that names the properties. The application SHALL start while the IdP is down (no discovery).

#### Scenario: Blank issuer
- WHEN the issuer is blank
- THEN startup fails with a message naming the property

### Requirement: Portal information
`GET /api/v1/portal` SHALL return the public URL of `apps.json` for the shell's app switcher (`portal.apps-url`; empty means no switcher).

#### Scenario: Not configured
- WHEN `portal.apps-url` is empty
- THEN the response has an empty URL and the SPA shows no switcher

### Requirement: Security headers
Every response SHALL carry a Content-Security-Policy with `default-src 'self'`, `script-src 'self'`, `style-src 'self' 'unsafe-inline'`, `img-src` (self, data, the avatar host, the apps.json origin when configured, and blob:), `font-src 'self' data:`, `connect-src` (self and the apps.json origin when configured), `worker-src 'self' blob:`, `child-src 'self' blob:`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` and `frame-ancestors 'none'`, a `Referrer-Policy: no-referrer` and `X-Content-Type-Options: nosniff`. The order of sources inside a directive is not significant.

#### Scenario: Policy on a page and on the API
- WHEN the page `/` or an API response is requested
- THEN it carries the policy, and with a configured apps.json URL its origin is in `img-src` and `connect-src`

#### Scenario: No third party
- WHEN the policy is read
- THEN it names no host except the avatar host and the configured apps.json origin
