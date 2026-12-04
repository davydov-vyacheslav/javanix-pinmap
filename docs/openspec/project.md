# Pin-map project context

Pin-map: a traveler records where they have been as a graph of pins joined by connections on a map, a thread pulled between pins. Java 25 / Spring Boot 4.2 modular monolith + React frontend, deployed on the owner's portal (the repository `infrastructure` and its sibling apps). Rules and layout: `CLAUDE.md`. Review rules: `docs/REVIEW_LESSONS.md`.

## Conventions for specs
- `docs/openspec/specs/<capability>/spec.md` = current behaviour (source of truth once a change is archived).
- `docs/openspec/changes/<id>/` = `proposal.md`, `design.md` (optional), `tasks.md`, `specs/<capability>/spec.md` with `## ADDED|MODIFIED|REMOVED Requirements` deltas. Finished changes are folded into `specs/` and moved to `changes/archive/<date>-<id>/`; the archive is history, the specs are the truth.
- Requirements use SHALL; each has at least one `#### Scenario:` with WHEN/THEN.
- All user data is scoped by `user_id` on every query; cross-user access is 404.
- Published module events are named with an `Event` suffix.
- Every new account gets a sample project "Spain trip" (six pins, five connections) in the sign-up transaction (`pin.internal.SampleProjectListener`, switch `pinmap.sample-data.enabled`, off in the test profile); existing accounts are never touched.
- Docs and specs are in English. Update the spec before the code; for REST changes edit `api/openapi.yaml` first.

## Schema
`V001__initial_schema.sql` is edited in place until the first deploy; Flyway migrations are append-only from then on. The DDL is the data model: do not describe columns elsewhere.

## Capabilities
`identity` (OIDC through the portal IdP, session, headers, export and deletion of an account), `geo` (cities, search, nearby, index), `pins` (projects, pins, connections, sharing, cloning, limits, sample project), `web` (the frontend), `platform` (build, deployment, tiles, ops Jobs, repository). The first four changes (`portal-integration`, `map-ux`, `pin-graph`, `release-polish`) are folded into these specs and archived in `changes/archive/2026-12-04-*`; there is no open change.
