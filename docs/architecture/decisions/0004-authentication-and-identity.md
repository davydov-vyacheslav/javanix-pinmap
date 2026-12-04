# ADR-0004: Authentication and identity

**Status:** superseded by [ADR-0011](0011-oidc-through-the-portal-idp.md) (2026-12-04). Kept for history.

- Sign-in: Spring Security OAuth2 Client with GitHub and Google. Local `User` record, unique on `(provider, subject)`. Signing in with the other provider creates another user. Account linking is not in v1.
- After sign-in `auth` issues a short-lived signed JWT (asymmetric key). The user id is the `sub` claim, as a UUID. The token is the only identity anywhere.
- **Every module validates the JWT itself** (Spring Security resource server, public key) and reads `sub`. No module calls `auth` and none depends on it: the claims are the only contract. The code is the same in the monolith and in microservice mode.
- **Transport.** Browsers get the JWT in an HttpOnly, Secure, SameSite=Lax cookie (`PINMAP_TOKEN`). Other clients may send `Authorization: Bearer`. The SPA cannot read the HttpOnly cookie, so it asks `GET /auth/me` for the profile; a 401 means signed out.
- **CSRF.** SameSite plus a CSRF token on state-changing requests (cookie `XSRF-TOKEN`, header `X-XSRF-TOKEN`).
- **Trade-offs.** A stateless token cannot be revoked before it expires, so it is short-lived and a refresh mechanism comes later (phase 2+). XSS cannot read the cookie but can still make requests as the user, so a strict Content-Security-Policy is required. Keeping the token in `localStorage` is rejected as worse.
