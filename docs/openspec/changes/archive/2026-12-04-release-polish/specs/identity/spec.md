# identity specification (delta: release-polish)

## MODIFIED Requirements

### Requirement: Session
After sign-in the application SHALL keep a server-side session in the database, identified by an HttpOnly, Secure (when the request is https), SameSite=Lax cookie. The session lasts 30 days from the last request on the server, and the cookie, which is written once when the session is created, lasts as long as the session timeout (30 days from sign-in); after that the user signs in again through the IdP. State-changing requests SHALL carry a CSRF token (cookie `XSRF-TOKEN`, header `X-XSRF-TOKEN`). The user id SHALL be the `users.id` of the session's user.

#### Scenario: Cookie flags behind a proxy
- WHEN the request carries `X-Forwarded-Proto: https` and a session starts
- THEN the `SESSION` and `XSRF-TOKEN` cookies are `Secure`, and `SESSION` is `HttpOnly` and `SameSite=Lax`

#### Scenario: Cookie lifetime
- WHEN a session cookie is set
- THEN its `Max-Age` equals the session timeout

## ADDED Requirements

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
