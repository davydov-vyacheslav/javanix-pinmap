# Change: portal-integration

Status 2026-12-04: implemented and archived together with `map-ux`, `pin-graph` and `release-polish`. Phase 1 of the roadmap is rewritten by this change. Offline-first and the PWA move to a later phase (owner decision, 2026-12-04). This is the history of the decision: the current behaviour is in `docs/openspec/specs/`, the current design in the ADRs and `docs/infra-contract.md`; where this text describes something that later changes replaced (the forest of pins, the hook Jobs, the `auth` module), the later change or the ADR wins.

Template and source of truth for what works on the portal: `service-skills/docs/openspec/changes/portal-integration/` and its code (identity, `IdpProperties`, `ManagementPortGuard`, chart, Dockerfile), and `infrastructure/`. Statements not verified against a running system are marked "(verify)".

## Why

Pin-map was designed as a standalone system: its own `auth` module (GitHub and Google, own JWT), three independent Gradle builds plus a monolith, one schema and one connection per module, Docker Compose with nginx and its own PostgreSQL. The owner's portal (`infrastructure/`) already provides what pin-map had planned to build itself: one OIDC identity provider (GitHub is its only upstream), one CloudNativePG cluster with a database and a role per app, k3s with Helm charts on `portal-lib`, observability, and a shared UI shell (`@davydov-vyacheslav/widgets`). `service-rwx` and `service-skills` are already integrated. Pin-map follows them, so that all three apps look, deploy and operate the same way.

## Owner decisions (2026-12-04)

1. Pin-map goes onto the portal stack: OIDC client of the portal IdP, session cookie, no own `auth` module, no own JWT.
2. One modular monolith: one Gradle build (`backend/`), Spring Modulith modules in one JVM, one DataSource, one database `pinmap` on the portal's CNPG cluster. The independent builds, `shared/common`, the module apps and microservice mode are dropped.
3. Persistence is JPA (as the siblings). Distance queries stay a hand-written bounding box plus haversine, isolated in one package; no PostGIS, the portal's Postgres image is unchanged (design section 3).
4. Tiles are served by a small nginx with a PVC and the path `/tiles` of the Ingress. The PVC is filled by ops scripts.
5. GeoNames is loaded by Kubernetes, from the Helm chart (a Job and a CronJob). Nobody connects to the database by hand.
6. Offline-first is not part of the first release. It moves to the next phase together with the PWA.
7. Changes to the `infrastructure` repository are allowed (client, namespace, database, secrets, `apps.json`).
8. Specs move to the OpenSpec layout `docs/openspec/{project.md,specs,changes}`, with `REVIEW_LESSONS.md` and `ArchitectureTests`, as in the siblings.
9. No preliminary commit of the skeleton: everything is changed in place.

## What changes

- **Repository layout**: `backend/` (one Gradle build), `frontend/` (was `web/`), `api/openapi.yaml` (one contract replacing `auth.yaml`, `geo.yaml`, `pins.yaml`), `deploy/{Dockerfile,chart,ci,local,tools}`, `docs/openspec`. Removed: `modules/`, `shared/common`, `app/`, the root composite build, `deploy/compose`.
- **Backend**: Spring Boot 4.2 and Spring Modulith as in skills. Modules: `identity` (copied from skills: OIDC login, `GET /me`, logout with the IdP end-session URL, `GET /portal`), `settings` (locale), `geo`, `project`, `pin`, `sharing`. `geo` moves over from `geo-core` (JPA instead of JDBC, one DataSource). `pins` is the former pins module, split into the three Modulith modules of ADR-0009 as top-level modules.
- **Data**: one Flyway `V001` in `public` (edited in place until the first deploy): `users`, `credentials`, `user_settings`, `cities`, `datasets`, `projects`, `pins`, `share_links`, Spring Session tables. `owner_id` becomes a real `user_id` with a foreign key.
- **Identity**: the user id is the `users.id` created at the first OIDC login (credential type `oidc`, `external_id` = IdP `sub`), not a JWT claim. Anonymous share links and the geo endpoints stay public.
- **Frontend**: the Vite app gets the widgets shell, Tailwind, TanStack Query, i18n en/ru/uk and a TypeScript client generated from `api/openapi.yaml`. The existing map page becomes the map component of the app.
- **Deployment**: one image with the frontend inside the Spring jar (jlink and AOT, as skills), a Helm chart on `portal-lib`, plus a small nginx for `/tiles` with a PVC, and chart Jobs for tiles and GeoNames. Docker Compose is removed; local runs use the portal's k3d.
- **Infrastructure repository**: client `pinmap` in the IdP, namespace `pinmap` with its labels, database `pinmap` and the secrets in `up.sh` and `install.sh`, an `apps.json` entry.
- **Diagrams**: no architecture diagrams in this repository; C1 and C2 of Pin-map are merged into the portal diagrams in `infrastructure/docs/architecture/`.
- **Process**: OpenSpec layout, `REVIEW_LESSONS.md`, `ArchitectureTests`, `ModulesTests`, `docs/infra-contract.md`.
- **ADRs**: 0001, 0002, 0004, 0005 and 0007 are superseded, 0003, 0006, 0008 and 0009 are amended (design section 9).

## Not in this change

- Offline-first (IndexedDB, outbox, service worker, installable PWA, offline city index and tile cache): the next phase. The REST conventions that make it possible stay: client-generated UUIDs, `PUT` creates and updates, last write wins. The city index export endpoint stays in the contract, because the next phase needs it.
- Account linking, token refresh (the IdP owns sessions and tokens), Helm publishing to a registry beyond what skills does, microservice mode.
- Production values, DNS, certificates and sealed secrets (the portal's open items, see the contract).

## Impact

All code in the repository except the `geo` logic and the map page is rewritten or moved. Specs: `identity`, `platform`, `geo`, `pins` and `web` carry deltas (`specs/`); `auth` is removed. Files: `design.md`, `tasks.md`, `specs/{identity,platform,geo,pins,web,auth}/spec.md`.
