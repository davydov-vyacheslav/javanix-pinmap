# platform specification (delta: shared-libraries)

## ADDED Requirements

### Requirement: Shared libraries
The application SHALL take its OIDC login, session security, security headers, problem handling, request size limit, SPA resources and platform defaults from the portal's shared libraries `javanix-common-identity` and `javanix-common-web`, pinned to exact versions and resolved from the public static Maven repository `https://davydov-vyacheslav.github.io/javanix-infrastructure/maven` without credentials. It SHALL keep no copy of that code. Tests SHALL use `javanix-common-testkit`.

#### Scenario: Build from a clean machine
- WHEN `./gradlew build` runs on a machine with no credentials and an empty Gradle cache
- THEN the three libraries are resolved from the public repository and the build succeeds

#### Scenario: Same behaviour
- WHEN the application runs with the libraries
- THEN the headers, cookies, problem codes and probes are those required by the requirements of this specification

## MODIFIED Requirements

### Requirement: Deployment on the portal
The Helm chart `deploy/chart` SHALL be built on the `portal-lib` library chart. Non-secret settings SHALL be rendered into a ConfigMap as Spring configuration under the keys of the shared libraries (`portal.auth.idp.{issuer,internal-url,client-id}`, `portal.apps-url`), and secrets SHALL be mounted as files named after the Spring property (`portal.auth.idp.client-secret`, `spring.datasource.username`, `spring.datasource.password`) and imported with `configtree:`, never env vars or values. The chart SHALL pin one replica.

#### Scenario: More than one replica
- WHEN the chart is rendered with `replicaCount: 2`
- THEN the values schema rejects it

#### Scenario: Secrets are files
- WHEN the chart is rendered with the existing Secret names
- THEN the secrets are mounted as files, the client secret as `portal.auth.idp.client-secret`, and no secret value appears in an env var, a values file or the ConfigMap

#### Scenario: Keys of the libraries
- WHEN the chart is rendered
- THEN the ConfigMap holds no key that starts with `pinmap.auth` or `pinmap.portal`
