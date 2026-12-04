# Design: portal-integration

"As skills" means the skills code was read (`backend/`, `deploy/`, `docs/infra-contract.md`), not only its design. Points to verify against a running system are marked "(verify)".

## 1. Layout

```
pinmap/
├─ api/openapi.yaml            one OpenAPI 3.0.3 contract, tags: identity, geo, projects, pins, sharing
├─ backend/                    one Gradle build (Kotlin DSL), wrapper 9.9.1, package com.javanix.pinmap
├─ frontend/                   Vite, React, TypeScript (was web/)
├─ deploy/
│  ├─ Dockerfile               frontend build, backend build, jlink, alpine runtime (recipe of skills)
│  ├─ chart/                   Helm chart on portal-lib, plus tiles nginx, PVC and Jobs
│  ├─ tools/                   image of the ops scripts (tiles, GeoNames, map assets)
│  ├─ ci/                      chart checks, as skills
│  └─ local/                   values-local.yaml for the portal's k3d
├─ docs/                       openspec/, architecture/, design/, infra-contract.md, REVIEW_LESSONS.md, ROADMAP.md
└─ .claude/                    agents, skills
```

Removed: `modules/`, `shared/common/`, `app/`, root `settings.gradle.kts` and `build.gradle.kts` (the root composite), `deploy/compose/`. The Gradle wrapper moves to `backend/`.

## 2. Backend modules

Spring Modulith, top-level modules under `com.javanix.pinmap`:

| Module | Content | Published API |
|---|---|---|
| `identity` | users, credentials, OIDC login (`identity.internal.oidc`), `GET /me`, logout, `GET /portal`, security chain, `CurrentUser` | `CurrentUser`, `UserCreatedEvent`, account export contributor |
| `settings` | `user_settings` (locale), created on `UserCreatedEvent` | `SettingsService` |
| `geo` | cities, search, nearby (isolated formula), city index export | none needed by other modules (the client passes the place, ADR-0005) |
| `project` | project entity and service, ownership and access, `ProjectDeleted` event (the project REST controller lives in `pin`, because its responses carry the pins) | `ProjectAccess` (owner or share viewer), project API for cloning |
| `pin` | the pin forest, cycle check, project with pins, clone | read model of a project with pins |
| `sharing` | share links, resolving a token | none |
| `common` and `api` | problem details, shared exceptions; generated contract code | open modules |

Dependencies keep the direction of ADR-0009: `sharing` to `pin` to `project`. `geo` depends on nothing. Everything user-owned carries `user_id` and every query is scoped; cross-user access is 404; each module has a two-user isolation test (convention of the siblings). `geo` data is reference data and public. Time comes from a `Clock`.

`identity`, `PortalProperties`, `IdpProperties`, `ManagementPortGuard`, `ShortLivedAuthorizationRequestRepository`, the problem handlers and the test kit (`Api`, `TestUsers`, `OidcStub`, `TestInfra`) are copied from skills and renamed (`skills.*` to `pinmap.*`, client id `pinmap`). This is the third copy; the infrastructure TODO already plans one shared library after the first deploy. Until then a fix is made in all three repositories in the same step, and this is added to the TODO there.

## 3. Persistence and distance queries

JPA, Flyway and Spring Session JDBC, as skills. One DataSource, schema `public`, Hikari pool 4, database and role `pinmap`. `V001__initial_schema.sql` is edited in place until the first deploy. No native queries and no `JdbcClient` in main code (ArchitectureTests).

**Distance queries: a hand-written formula, isolated (owner decision 2026-12-04).** The portal's PostgreSQL image stays as it is, with no PostGIS and no change to the shared cluster. At this size (about 150 thousand cities, one query per tap on the map) the speed of the bounding box plus haversine is the same as with PostGIS for the user (estimates, not measured: 1 to 3 ms at 10 km, up to about 15 ms at 100 km in dense areas, with the b-tree index on `(lat, lon)`). The price is a formula in the code, so it is contained:

- `cities` keeps `lat` and `lon` (`double precision`, index on `(lat, lon)`) and `search_names` (trigram GIN index). No geometry column.
- Package `geo.internal.nearby` is the only place with a distance formula. `BoundingWindow` is pure Java, no database: the latitude band and the longitude window of a point and radius, including the antimeridian and the poles. `NearbyCities` is the only class that holds the haversine expression, as JPQL through `EntityManager.createQuery` with parameters (not native).
- Everything else is classic JPA in `geo.internal.search`: `CityRepository` (Spring Data JPA: derived queries, the prefix search as JPQL `like`, a stream for the export). No formula is allowed there.
- Tests: `BoundingWindowTest` (unit, no database, antimeridian, poles, small and large radius); `NearbyCitiesTest` (Testcontainers `postgres`, known city pairs, order, the radius edge, antimeridian) with the distance checked against an independent reference computation in the test.
- Rule: hand-written geo formulas live only in `geo.internal.nearby` (REVIEW_LESSONS; `ArchitectureTests` also checks that nothing outside `geo` uses that package).
- HQL has `sin`, `cos`, `asin`, `sqrt`, `power` and `least`; `radians` is to be verified on our Hibernate version, otherwise the degrees are converted in Java and passed as parameters.
- When to revisit: if the data grows to millions of rows or the query becomes frequent, PostGIS with Hibernate Spatial replaces `NearbyCities` and adds a column in `V001`; the REST contract does not change. Measured numbers come from the test data in task B6.

## 4. Identity

As skills: Spring Security OAuth2 client for the IdP (authorization code with PKCE, `client_secret_basic`, scopes `openid profile`), no discovery (endpoints derive from the issuer), session in Postgres (30 days, rolling, cookie `SESSION`), CSRF with `XSRF-TOKEN` and `X-XSRF-TOKEN`, `GET /api/v1/auth/oidc/callback`, logout `POST /api/v1/auth/logout` returning the end-session URL. The credential type is `oidc`, `external_id` is the `sub` of the IdP. The user id used everywhere is `users.id`. The IdP client is `pinmap`; redirect URIs and the local hosts `pinmap.localhost:8080` and `pinmap.localhost:9000` follow the skills pattern.

Public (no session): `GET /api/v1/geo/**`, `GET /api/v1/shared/{token}` and `GET /api/v1/info`. A share token gives read access only: an anonymous write is 401 and a signed-in non-owner gets 404 (decided 2026-12-04; there is no 403 case). The anonymous page of the shared project is read-only.

## 5. Contract

One `api/openapi.yaml` replacing the three files; operation ids and schemas of `geo.yaml` and `pins.yaml` are kept, `auth.yaml` is replaced by the identity operations of skills (`/me`, `/portal`, `/auth/logout`, `/info`). Server interfaces are generated by the Gradle OpenAPI generator (Spring generator, `<Tag>Api`), the TypeScript types by `openapi-typescript` into `frontend/src/api/schema.d.ts` (git-ignored, as skills). `api:lint` with Redocly.

## 6. Frontend

Vite, React, TypeScript, Tailwind, TanStack Query, `@davydov-vyacheslav/widgets` (AppShell, switcher, profile menu, language), i18n en/ru/uk, a router. Screens follow `docs/design/ui.md` without the offline and install parts. The map (MapLibre with PMTiles) is a component; the page of a shared project is reachable without sign-in. No service worker and no IndexedDB in this phase. The tile URL is `/tiles/world.pmtiles` on the app's own origin.

## 7. Tiles

- A `pinmap-tiles` Deployment with `nginx` (unprivileged, read-only root filesystem), a PVC `pinmap-tiles` mounted read-only, one replica. The nginx config (a ConfigMap) serves `/tiles/` with `Range`, no compression for `.pmtiles`, long cache headers, `X-Content-Type-Options`. Memory about 16 Mi (verify).
- The Ingress gets a second rule for the same host: `/tiles` goes to the `pinmap-tiles` Service, everything else to the app. Same origin, so no CORS. If `portal-lib` cannot render a second backend, the chart has its own small Ingress for `/tiles` (verify).
- The PVC holds the whole map data set and nothing of it is in the repository or the image: `world.pmtiles`, `map/fonts/` and `map/sprites/` (glyphs and sprite sheets of the Protomaps style, fetched by `map-assets.sh`). They are served under `/tiles/` (`/tiles/world.pmtiles`, `/tiles/map/fonts/{fontstack}/{range}.pbf`, `/tiles/map/sprites/v4/...`), with the right content types and long cache headers. The PVC is filled by an ops Job (section 8), never by Java. The application has no storage client. Size is a value (default 2Gi); `local-path` on one node allows the nginx pod and the Job to mount it together.

## 8. Ops Jobs from the chart

The tools image `ghcr.io/davydov-vyacheslav/pinmap-tools` is built from `deploy/tools/` (the scripts and `psql`, `curl`, `pmtiles`), published by CI together with the app.

| Object | Kind | When | Does |
|---|---|---|---|
| `pinmap-tiles-load-<revision>-<suffix>` | Job | once at install; on demand (`helm upgrade --reuse-values --set tiles.load.enabled=true`) | `load-map.sh`: `tiles.sh` extracts the PMTiles archive into the PVC, keeps the old file until the new one is verified, then swaps it; `map-assets.sh` fetches glyphs and sprites into `map/` on the PVC |
| `pinmap-geonames-<revision>-<suffix>` | Job | once at install; on demand (`geonames.load.enabled=true`) | `geonames.sh`: waits until `cities` exists (the app creates it with Flyway), loads or syncs GeoNames |
| `pinmap-geonames` | CronJob | schedule value, default weekly | the same script; it does nothing when the data is unchanged |

The Jobs are ordinary Jobs, **not Helm hooks** (this section first described hooks; the change `release-polish` replaced them, because a hook is waited for and a failing or slow one left the first release `failed`). They are kept out of Helm's cleanup (`helm.sh/resource-policy: keep`), have `backoffLimit`, `activeDeadlineSeconds` and a time to live, and every download is retried with timeouts (`deploy/tools/net.sh`, values `tools.network`). Rerun commands and the recommended `helm upgrade --install --wait --timeout 30m` (without `--wait-for-jobs`) are in `deploy/chart/README.md`.

The Jobs read the database credentials from the Secret `pinmap-db`, mounted as files; the script builds a `PGPASSFILE` from them, so no password is an env var. They run in the namespace `pinmap`, which has `portal.dev/db-access=true`. No person connects to the database for loading. `geonames.sql` follows the schema (`cities` and `datasets` in `public`) and lower-cases names with the ICU collation, because the portal's databases use the C locale. Job resources are small values; a failed Job is visible with `kubectl logs`. The app does not depend on the Jobs: it starts without cities and tiles.

## 9. ADRs

| ADR | Fate |
|---|---|
| 0001 independent modules | Superseded by a new ADR-0010 (one modular monolith). The no-dependency rule between modules is replaced by Modulith verification. |
| 0002 build tooling | Superseded by ADR-0010 for the structure (one build); Java 25, Gradle Kotlin DSL and OpenRewrite stay. |
| 0003 map data | Amended: storage is a PVC served by nginx, GeoNames is loaded by chart Jobs, the table is `cities` in `public`. |
| 0004 authentication | Superseded by ADR-0011 (OIDC through the portal IdP). |
| 0005 data model | Amended: one database and schema, JPA, hand-written distance query isolated in `geo.internal.nearby`, `user_id` foreign keys. Pin rules are unchanged. |
| 0006 offline-first | Amended: moved to the next phase. |
| 0007 deployment | Superseded by ADR-0012 (the portal: k3s, Helm, Traefik Ingress, separate tiles nginx). |
| 0008 REST conventions | Amended: one contract file; the generated TypeScript client. |
| 0009 pins structure | Amended: the three Modulith modules are top-level. |

No architecture diagrams are kept in this repository (owner decision 2026-12-04). The C1 and C2 views of Pin-map are merged into the portal's `infrastructure/docs/architecture/portal-c4.drawio` (the app in the apps namespace, its database in the PostgreSQL cluster, the mention in the L1 description) and the PNG exports are regenerated there. The earlier `workspace.dsl`, `generate.py` and draw.io files are removed.

## 10. Image, footprint, observability

As skills: jlink runtime on alpine, Spring AOT (`processAot` with the management port), serial GC, the JVM flags defined once in the Dockerfile, uid 10001, management port 8081 with only `health` probe groups and `prometheus`, ECS JSON logs, metrics tagged `application=pinmap`. Starting resources are those of skills (request 288Mi, limit 352Mi); to be measured (M3) before they are fixed. The node has 8 GB shared by all apps.

## 11. Infrastructure repository (owner agreed 2026-12-04)

- IdP: client `pinmap` (local and production), `auth-server-clients` key `pinmap`.
- Namespace `pinmap` with `portal.dev/db-access=true` and `portal.dev/idp-client=true`; `up.sh` creates the local namespace and Secrets (`pg-pinmap`, `pinmap-db`, `pinmap-oidc`), `db-forward.sh pinmap`.
- `charts/postgres`: database `pinmap` in `envs/*/postgres.yaml` (the image does not change).
- `apps.json`: entry `pinmap`. `TODO.md`: the third copy of the shared security code, the memory budget.
- The contract of the app towards the platform is `docs/infra-contract.md` of this repository (version 1, modelled on skills).

## 12. Risks

- Anonymous share links with a session-cookie stack: the public chain must not create sessions for anonymous reads (verify in tests).
- Tiles size on the PVC and the `local-path` provisioner (disk of the node).
- The CSP must allow MapLibre (`worker-src blob:`, `img-src data: blob:`) and nothing third-party.
