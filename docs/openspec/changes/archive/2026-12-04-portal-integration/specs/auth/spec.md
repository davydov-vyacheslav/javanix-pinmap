# auth specification (delta: portal-integration)

The `auth` module is dropped; its job is done by the portal IdP and the capability `identity`.

## REMOVED Requirements

### Requirement: OAuth login
Reason: sign-in is delegated to the portal IdP (see `identity`).

### Requirement: Signed token
Reason: no own JWT; the session and the user id come from `identity`.

### Requirement: Browser transport
Reason: replaced by the session cookie and CSRF requirement of `identity`.

### Requirement: Current user
Reason: moved to `identity` (`GET /api/v1/me`, `POST /api/v1/auth/logout`).
