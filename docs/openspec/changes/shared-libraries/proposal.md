# Change: shared-libraries

Status 2026-12-04: implemented in the working tree (backend, chart, docs); the second app wired after the pilot `service-skills`. The identity, security and common code that `skills`, `pinmap` and `rwx` kept as three copies now comes from the portal's shared libraries (`infrastructure/shared`, decision `infrastructure/docs/decisions/shared-java-library.md`), published as a static Maven repository on GitHub Pages: `https://davydov-vyacheslav.github.io/javanix-infrastructure/maven` (no token).

## What changes

- **Dependencies** (exact versions in `backend/gradle/libs.versions.toml`, all `0.1.1`): `com.javanix.portal:javanix-common-identity` (OIDC login, the session security, the security headers), `javanix-common-web` (problem details with stable codes, the request size limit, the SPA resources, the clock, the platform defaults) and, for tests, `javanix-common-testkit` (OIDC stub, Postgres, request DSL, the common ArchUnit rules).
- **Deleted from the app**: the package `identity.security` (properties, security configuration, handlers, principal, management-port guard), `identity.internal.oidc` (user service and success handler), the two identity exceptions and `ExternalProfile`, `IdentityProblemAdvice`, and in `common` the exceptions, `Problems`, `ProblemAdvice`, `RequestSizeLimitFilter`, `ApiMapping`, `RuleViolationException`, `Violation`; `StaticResourcesConfig` and the clock bean. Their tests live in the libraries.
- **Kept in the app**: users, credentials, `AccountService` (now implementing the one SPI `PortalAccounts`), `CurrentUserProvider` (with its per-request cache), `/me`, `/settings`, `/portal`, `/info`, the projects, pins, connections and sharing, the geo module, `ConflictRetry`, the app's own limits (`pinmap.limits.max-projects`, `max-pins`, `max-connections`) and the sample project.
- **What differs from the other apps is configuration**: `portal.security.public-get` = `/api/v1/info`, `/api/v1/geo/**`, `/api/v1/shared/*`; `portal.security.csp.img-src` = `blob:`, `portal.security.csp.worker-src` and `child-src` = `'self'`, `blob:` (MapLibre).
- **Property keys** (breaking, one step with the chart): `pinmap.auth.idp.*` become `portal.auth.idp.*`, `pinmap.portal.apps-url` becomes `portal.apps-url`, `pinmap.limits.max-body-bytes` becomes `portal.limits.max-body-bytes`. Environment variables follow (`PORTAL_AUTH_IDP_ISSUER`, ...). The chart renders the new keys and mounts the client secret as the file `portal.auth.idp.client-secret` (`portal-lib` already takes the prefix as a parameter: `"prefix" "portal"`, no `portal-lib` change).
- **Observable behaviour**: the policy header, `Referrer-Policy`, cookie names and flags, problem codes and shapes, the logout JSON and the management port do not change. One harmless difference: the order of sources inside `img-src` (`blob:` now comes after the avatar and apps.json hosts); a policy does not depend on that order.
- **Sessions**: the serialized principal is a new class (`com.javanix.portal.identity.UserPrincipal`), so sessions stored by the earlier build are unreadable: signing in again is expected once. Users and projects are untouched (the schema does not change).
- **Tests**: the test kit comes from the library (PostgreSQL 17, the platform's major, instead of 18).

## Not in this change

- Moving the user and credential entities, `AccountService`, `/me` and the Flyway tables into a library (step 2, after the schema is frozen).
- `rwx` (first needs Spring Boot 4.2).
