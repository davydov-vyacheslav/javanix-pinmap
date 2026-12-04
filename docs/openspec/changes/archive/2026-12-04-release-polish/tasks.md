# Tasks: release-polish (backend)

- [x] B1 City index export: projection, file, single flight, ETag kept, tests (incl. concurrent first requests, 170k generated rows)
- [x] B2 Limits (`pinmap.limits.*`, 422 `limit_reached`) and the 1 MB body limit (413 `payload_too_large`)
- [x] B3 City search: length after trim, two-character rule, statement timeouts
- [x] B4 Idempotent creates under a race; idempotent delete of pins and connections; locks for delete and clone
- [x] B5 CSP, Referrer-Policy, cookie max age, logged OAuth error code, per-request current user, code point lengths
- [x] B6 Contract fixes; V001 indexes; export queries batched
- [x] B7 Tests: Secure cookies behind a proxy, real management port, concurrency of the project lock and of the unique pair
- [x] B8 Nits: dead code, comments, ArchUnit baseline, REVIEW_LESSONS exception, ADR note for the share token, TODO lines
## Frontend (UI/UX review)

- [x] U1 Spec `specs/web/spec.md` written (this change)
- [x] U2 Menus, attribution, touch targets, long names, danger styles, confirmations as dialogs (jsdom tests and the browser harness at 360 and 390 px, light and dark)
- [x] U3 Add pin form (nearby limit, loading, empty, country names, focus), camera to a new pin
- [x] U4 Connect to…, hints, handle placement, keyboard feedback, empty project hint, first tap clears
- [x] U5 Undo and messages, session-ended message, lazy map, tab order, safe areas (safe areas: CSS only, not checked on a device with a notch)
- [x] U6 Map control labels and label language, palette check, AGPL link, small fixes, i18n clean-up. Not done: the Shared badge in the list (N8): the project record has no share state, it needs `Project.shared` in the contract (the translations are ready)
- [x] U7 Browser harness stabilised (waits on conditions) and extended (79 checks); `docs/design/ui.md` updated; redocly path moved to `api/redocly.yaml`

## Deploy, CI and repository (architecture and infrastructure review)

- [x] D1 `api/redocly.yaml`; the workflow checked (SHAs of all actions match their tags; `actionlint` clean)
- [x] D2 Jobs as ordinary Jobs (not hooks), keep policy, deadlines, backoff, time to live; GeoNames Job at install and on demand only; chart README with the rerun commands and the recommended `--wait --timeout 30m`
- [x] D3 `net.sh` retries and timeouts, trap for the temporary archive, `PGCONNECT_TIMEOUT`, bounded wait; `deploy/ci/tools-tests.sh` (fake curl and pmtiles) and shellcheck, both in CI
- [x] D4 Digest pins (app image, tools image, go-pmtiles v1.31.2, tiles nginx), pinned `assetsRef`, Dependabot
- [x] D5 One certificate: no cert-manager annotation on the `/tiles` Ingress; strict values schema; chart checks extended
- [x] D6 Hygiene files (`.gitattributes`, `.gitignore`, `.dockerignore`, `SECURITY.md`, `CONTRIBUTING.md`, templates, `CODEOWNERS`), absolute paths removed from the files of this run, comments updated (accepted memory numbers, smoke note, local values)
- [ ] D7 Not verified here: the first CI run on GitHub, a real install on a cluster with the new Jobs (the k3d rehearsal), `docker build` of the two images with the pinned digests


Verified 2026-12-04: `cd backend && ./gradlew check` is green: 309 tests in `test` and the 170 thousand row export in `scaleTest` (128 MB heap, 2.7 s, a 5 MB file). `V001` changed (two indexes): the local database must be recreated before the new image runs. The share token stays in clear text (ADR-0005, accepted). Not done by design: hashing of tokens, rate limiting at the proxy, pagination, a streamed account export (`docs/TODO.md`).

## Shared badge (N8 of the UI/UX review)

- [x] H1 Spec: `Project share state` (pins) and `Shared badge` (web); contract: `Project.shared` (required, Redocly valid)
- [x] H2 Backend: `projects.shared` column (V001, edited in place) owned by the project module and set by the sharing module through `ProjectService.markShared` in the transaction of the link, so `sharing -> pin -> project` stays one-way and the list needs no extra query; revoke now takes the project lock like create; `SharedStateTests` (14 scenarios: list, read, create, revoke, create twice, rename keeps it, update response, list order unchanged, other users, anonymous read, clone, clone through a link, export, deleted project); `./gradlew test` 324 green
- [x] H3 Frontend: `SharedBadge` in the projects list, "Name · Shared" in the side navigation, `markShared` patches and refetches the caches after create or revoke; unit tests (badge, list, nav label, cache patch); e2e scenario `sharedBadge` and the mock server share state

