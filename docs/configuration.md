# Configuration

Draft. Property names are planned, not implemented. Values come from `application.yml`, overridable by environment variables (Spring relaxed binding).

| Property | Default | Description |
|---|---|---|
| `spring.datasource.url` | `jdbc:postgresql://localhost:5432/pinmap` | PostgreSQL connection (monolith: one database, schemas `auth`, `pins`, `geo`) |
| `spring.datasource.username` / `password` | none | Credentials, supply via secrets |
| `spring.flyway.enabled` | `true` | Run each module's migrations on startup |
| `spring.security.oauth2.resourceserver.jwt.public-key-location` | none | Public key every module uses to validate the JWT |
| `pinmap.auth.jwt.private-key-location` | none | Signing key, only in `auth` |
| `pinmap.auth.jwt.ttl` | `15m` | Token lifetime |
| `spring.security.oauth2.client.registration.github.*` | none | GitHub client id and secret |
| `spring.security.oauth2.client.registration.google.*` | none | Google client id and secret |

## Setup notes (to be completed)

- Registering GitHub and Google OAuth apps and their redirect URIs
- Loading map data with ops scripts (no Java): a script extracts a low-zoom PMTiles region from the Protomaps build and uploads it to the `tiles/` prefix of the storage (S3 bucket or directory); another loads the GeoNames `cities15000` file into `geo.cities` with `psql \copy`
- Running with Docker Compose, with and without SeaweedFS
- Reverse proxy: `/api` and the SPA to the app, `/tiles/` to the `tiles/` prefix of the storage (read-only, anonymous, CORS for the app origin, `Range` passed through)
- Installing the Helm chart
