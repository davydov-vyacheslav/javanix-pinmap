# ADR-0003: Map data is self-hosted and loaded by ops tooling

**Status:** accepted, amended 2026-12-04 (changes `portal-integration` and `release-polish`).

- Vector tiles: one Protomaps PMTiles archive extracted from OpenStreetMap data, limited to low zooms (city level), written onto a PVC. A small nginx serves it read-only at `/tiles/world.pmtiles` through the path `/tiles` of the app's Ingress host (ADR-0012). Java never reads or writes it, so the application has no blob-storage abstraction and no S3 client.
- MapLibre glyphs (fonts) and sprites are not part of the frontend or of the image: they sit on the same PVC under `/tiles/map/fonts/` and `/tiles/map/sprites/`, loaded by the same Job from a pinned commit of `protomaps/basemaps-assets`. The style, which refers to them, is code of the frontend and carries the attribution.
- Place search: GeoNames cities in the table `cities` (`pg_trgm` index on `search_names`), served by the geo module (`GET /api/v1/geo/cities`). Names are lower-cased with the ICU collation because the portal's databases use the C locale.
- Loading data is ops tooling, not application code: Jobs of the Helm chart with the tools image extract the PMTiles, fetch glyphs and sprites, and load GeoNames with `psql`. They are ordinary Jobs (not hooks), retried with timeouts, once at install and on demand; a weekly CronJob syncs GeoNames. The app only owns the schema (its Flyway migration) and starts without data.
- At runtime nothing calls OSM, Nominatim or any tile server.
- Attribution is required in the UI and is never covered: (c) OpenStreetMap contributors (ODbL), Protomaps, GeoNames (CC BY 4.0).
- Offline mode (next phase): `GET /api/v1/geo/cities/export` returns the whole city index as compressed NDJSON with an ETag, built once per dataset version as a file. The web app will cache it, so city search and adding pins work without a connection.

## History

The first design stored the archive in S3-compatible storage (SeaweedFS) or a directory behind an nginx proxy, shipped fonts and sprites with the web app (`web/public/map/`), loaded GeoNames into `geo.cities` with `psql \copy` run by hand, and planned Jobs "later". The portal move replaced the proxy by an Ingress and a small nginx with a PVC and made the Jobs part of the chart; `release-polish` turned the hooks into ordinary Jobs.
