## What and why

<!-- One or two sentences. Link the issue or the OpenSpec change (docs/openspec/changes/<id>) if there is one. -->

## Checklist

- [ ] The spec comes first: behaviour changes are written in `docs/openspec/` (a change with a delta) before the code
- [ ] REST changes start in `api/openapi.yaml`
- [ ] Tests for every new scenario; `cd backend && ./gradlew test` and the frontend checks pass
- [ ] `docs/REVIEW_LESSONS.md` read; no new native queries, no formula outside `geo.internal.nearby`
- [ ] No secrets, tokens or local paths in the diff
- [ ] Chart or Dockerfile changed: `chart-static.sh` (see `CONTRIBUTING.md`) and `deploy/ci/tools-tests.sh` pass
