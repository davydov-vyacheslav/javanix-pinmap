# Change: release-polish

Status 2026-12-04: implemented and archived with `portal-integration`, `map-ux` and `pin-graph`. The pre-publication fixes after the reviews (backend, architecture and deployment, UI/UX, and the Shared badge). The sections below belong to the runs that did the work: backend, then frontend and deploy; the deltas are folded into `docs/openspec/specs/`.

## Why

The backend review found a public endpoint that can exhaust the heap, no limits on what a user can store or send, a public search that can starve the connection pool, creates that answer 500 under a race, and several places where the contract, the code and the specs disagree. All of it is cheap to fix before the first deploy.

## What changes (backend)

- **City index export is bounded.** The index is read with a projection (no entities kept), written as a gzip stream to a temporary file, built once for a dataset version (single flight), and served from the file; the ETag and 304 behaviour stay.
- **Limits.** A user has at most 200 projects, a project at most 500 pins and 1500 connections (properties `pinmap.limits.*`); beyond that 422 `limit_reached`. Clones count. A request body is at most 1 MB (413 `payload_too_large`).
- **City search is bounded.** The query must have at least two characters after trimming; a two-character query matches the beginning of the primary name only; the public geo queries have a statement timeout.
- **Idempotent creates survive races.** A create that loses a race on the primary key is repeated once and then answers like any other repeat (200 or 201), never 500.
- **DELETE is idempotent for pins and connections** of an own project (204 when already gone), as for projects.
- **Locks.** Deleting a project takes the project lock; a clone reads the source under a shared lock.
- **Security headers.** A real Content-Security-Policy (the origins of the apps.json host are configurable), `Referrer-Policy: no-referrer`; the session cookie lives as long as the session timeout; the logged OAuth error code is whitelisted and bounded.
- **Contract:** error codes `limit_reached` (422), `id_in_use` (409), `payload_too_large` (413) documented; the delete semantics text made true; leftovers of the sibling app removed; missing 400, 403 and 422 responses added.
- **Documentation:** the share token stays in clear text (accepted risk, ADR-0011); the index export search names are at most four per script (the spec said three).

## Not in this change

- Hashing of share tokens, rate limiting at the proxy, pagination of the project and export responses (the limits bound them), a streamed export of the account data.

## Impact

`V001` (two indexes, edited in place: the local database must be recreated), `geo`, `project`, `pin`, `sharing`, `identity.security`, `common`, `api/openapi.yaml`, tests. Files: `tasks.md`, `specs/{pins,geo,identity}/spec.md`.

## Deploy, CI and repository (architecture and infrastructure review)

Added by the deploy run. Capability folder: `specs/platform/spec.md`.

- **CI:** `api/redocly.yaml` created (the `openapi` job pointed at a file that did not exist and blocked the image job); the workflow was read against the repository and against `service-skills` (action SHAs verified against their tags, `actionlint` clean); the `tools-image` job runs shellcheck and the new script tests.
- **Jobs are no longer Helm hooks.** A hook is waited for (5 minutes by default) and a hook that fails or runs long leaves the release `failed`, which already happened on the first local install. The tiles and GeoNames Jobs are ordinary Jobs (once at install, on demand), kept out of Helm's cleanup, with `activeDeadlineSeconds`, `backoffLimit` and a time to live; the GeoNames Job no longer runs at every upgrade (it raced the new pod's migration). Recommended install: `helm upgrade --install --wait --timeout 30m`, without `--wait-for-jobs`.
- **Retries and timeouts** in `tiles.sh`, `map-assets.sh` and `geonames.sh` (`deploy/tools/net.sh`), a trap for the temporary archive, `PGCONNECT_TIMEOUT`, bounded waits; script tests with a fake network (`deploy/ci/tools-tests.sh`).
- **Pinned supply chain:** base images and nginx by digest, `go-pmtiles` v1.31.2, glyphs and sprites from a pinned commit; Dependabot.
- **One certificate:** the cert-manager annotation only on the main Ingress.
- **Strict values schema**, comments updated with the accepted memory numbers (image 139 MB, RSS 259 MB, limit 352 Mi, owner decision 2026-12-04), the full egress list.
- **Repository:** `.gitattributes`, completed `.gitignore` and `.dockerignore`, `SECURITY.md`, `CONTRIBUTING.md`, templates, `CODEOWNERS`, no absolute local paths in the public files this run owns.

