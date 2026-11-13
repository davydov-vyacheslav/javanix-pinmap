# Roadmap

Code comes last. Order of work: specs, architecture, design (including UI), then implementation.

## Phase 0: design (current)

- Global and module specs (OpenSpec format)
- ADRs, C4 (levels 1, 2 and 3 for `app`)
- UI design
- Configuration documentation

## Phase 1: monolith

- ArchUnit boundary checks in `app`
- `auth`, `geo`, `pins` modules and `app`
- Web PWA with offline sync
- City index export for offline city search
- Internal structure of the `pins` library as Spring Modulith modules `project`, `pin`, `sharing` (ADR-0009)
- Actuator and Micrometer endpoints
- GraalVM compatibility review (no native build)

The independent Gradle builds exist and `./gradlew build` passes.

## Deferred: Compose and Helm

Do not start before the core modules and the web app work.

- Docker Compose setup (`app`, `postgres`, optional `seaweedfs`)
- Helm chart in `deploy/helm`
- Docker Hub publishing
- Reverse proxy configuration (`/api` and the SPA to the app, `/tiles` to storage)
- Import scripts: PMTiles extract and upload, GeoNames load (later as Jobs)

## Phase 2 and later

Things that are intentionally not in phase 1.

### Operations

- **Artifactory.** Publish the libraries (and later images) there instead of `mavenLocal`, and resolve modules from it. Needed before modules move to separate repositories. Credentials come from the Gradle user home or CI secrets, never from the repository.
- **ArgoCD or monitoring (Grafana and Prometheus): pick one first**, do the other afterwards.
- **Analytics and logging.** Structured application logs, and access logs at the reverse proxy, including tile requests, to understand usage and to decide whether public access to tiles should be closed (ADR-0007).
- **Tile protection, if the logs call for it.** Rate limiting, hotlink checks, or closing public access.

### Architecture

- **Token refresh and revocation** (ADR-0004): the JWT is short-lived and stateless, so a refresh mechanism and a way to revoke come later.
- **Content-Security-Policy and other security headers** at the reverse proxy. A strict policy is required by ADR-0004 before real users sign in.
- **Microservice mode.** The `<m>-app` projects already build (as plain jars). Left to do: main classes and configuration of the module apps, routing in the proxy or ingress, distribution of the JWT public key (JWKS), and contract tests that run the same scenarios against the monolith and a module app (ADR-0001).
- **Module version management.** A policy for bumping and releasing the version of each module, keeping the pinned versions in the other builds' catalogs up to date (for example with Renovate or Dependabot), a CI job that builds every build on its own against installed versions (the root composite does not check pins), and a compatibility check of the OpenAPI contracts between versions.
- **C4 DSL: validate it and render PNG images next to `docs/architecture/c4/workspace.dsl`.** The DSL has never been validated. The Structurizr CLI is deprecated (its upstream repository is archived and it will be disabled on 2027-02-17), so another tool has to be chosen first.
- **Data model diagrams generated from the DDL** (for example SchemaSpy against a throwaway PostgreSQL, run in CI or on demand, not by the default build). They are not stored in the repository.
- **Permissioned static data** behind the reverse proxy: forward auth to the app, or presigned URLs (ADR-0007).

### Product

- **Account linking.** Several sign-in providers for one user.
- **UI mockups in Figma or Penpot.** Replace the text wireframes in `docs/design/ui.md` and the flow diagram `docs/design/ui-flow.drawio` with mockups made in Figma or Penpot (images or links in the document). A Figma connector exists for Claude but needs to be authenticated first.
- **Photos, text reviews and accommodation on pins.** Not planned in detail yet; the pin details sheet reserves room for them.
