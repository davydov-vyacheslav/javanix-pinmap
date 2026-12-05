# ADR-0012: Deployment on the portal

**Status:** accepted (2026-12-04, change `portal-integration`). Supersedes ADR-0007 (Docker Compose, nginx as the single entry point).

- Local: the portal's k3d (`infrastructure/scripts/local/up.sh`) plus `bootRun`. Production: k3s on one OVH VPS, installed with plain `helm upgrade --install`; no Docker Compose and no Argo CD.
- One Helm chart `deploy/chart` on the library chart `portal-lib`: namespace `pinmap`, database and role `pinmap` on the portal's CloudNativePG cluster, secrets as files (`configtree:`), management port 8081 (probes and Prometheus), JSON logs, one replica with `Recreate`. Contract with the platform: `docs/infra-contract.md`.
- One image with the frontend inside the Spring jar (jlink runtime on alpine, Spring AOT), published to GHCR together with the chart.
- Tiles: a small nginx Deployment with a PVC (read-only mount), reached through the path `/tiles` of the same Ingress host (a second Ingress object that carries no cert-manager annotation, so only one Certificate is requested), with `Range` support. It serves the tile archive, the glyphs and the sprites. Java is not in the tile data path. The PVC is filled by an ops Job from the chart.
- Jobs: the tiles Job (archive, then glyphs and sprites) and the GeoNames Job run once at install and on demand, a CronJob syncs GeoNames weekly, all with the tools image `pinmap-tools`. They are **ordinary Jobs, not Helm hooks**: a hook is waited for and a failing or slow one left the first release `failed`. They have a unique name per render, `resource-policy: keep`, retries with timeouts, `backoffLimit`, `activeDeadlineSeconds` and a time to live, and the app does not depend on them. Credentials come from the mounted Secret files. Nobody loads data by hand. Install with `helm upgrade --install --wait --timeout 30m`, never `--wait-for-jobs` (`deploy/chart/README.md`).
- Ingress (Traefik on k3s) replaces the nginx entry point; routes: `/tiles` to the tiles nginx, everything else to the app.
- Observability: the app only emits (management port, JSON logs, Micrometer with `application=pinmap`); the portal collects.
- Supply chain: base images, the tools image base, `go-pmtiles` and the tiles nginx are pinned by digest, the glyphs and sprites by commit; Dependabot proposes updates; the CI workflow pins actions by SHA.
- Deferred: production values, DNS, certificates, sealed secrets (the portal's open items), rate limiting at the Ingress for the public geo endpoints and the share read, access control of tiles if the logs call for it.
