# ADR-0007: Deployment and the reverse proxy

**Status:** accepted. The proxy product (nginx or Caddy) is still open. Compose and Helm are deferred.

## Deployment

- Docker Compose (`app`, `postgres`, optional `seaweedfs`) and a Helm chart in `deploy/helm`, images on Docker Hub. Both are deferred until the core code exists (see the [roadmap](../../roadmap.md)), together with the proxy configuration.
- Observability baseline from the start: Spring Actuator and Micrometer with a Prometheus endpoint.
- ArgoCD and Grafana are phase 2: pick one first.

## Reverse proxy

- A thin reverse proxy is the single entry point: `/api/*` and the SPA go to the app (to the module apps in microservice mode), `/tiles/*` goes straight to object storage. Java is not in the tile data path.
- Tiles are public map data, so the `tiles/` prefix allows anonymous read. Everything else in the bucket stays private. CORS allows only the app origin, `Range` is passed through, and responses are cacheable. If access logs later show abuse, add rate limiting or close access (phase 2+).
- Filesystem mode: the same route serves the tiles directory as static files.
- S3 mode: a plain proxy cannot sign S3 requests, so only public prefixes can be read anonymously. SeaweedFS must be configured to allow anonymous reads for that prefix only (verify when setting it up).
- Permissioned static data later: the proxy asks the app whether a request is allowed (forward auth: nginx `auth_request` or Caddy `forward_auth`) and then streams the bytes itself, or the app issues short-lived presigned URLs. In both cases Java decides and the proxy moves the bytes. A private S3 prefix behind the proxy needs request signing (proxy module, Envoy, or the SeaweedFS filer HTTP interface) or presigned URLs. Decide when the first private data appears.
- Access to tiles is logged at the proxy. Analysis is phase 2+ (see the [roadmap](../../roadmap.md)).
