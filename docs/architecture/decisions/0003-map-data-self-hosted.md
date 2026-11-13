# ADR-0003: Map data is self-hosted and loaded by ops tooling

**Status:** accepted

- Vector tiles: one Protomaps PMTiles archive extracted from OpenStreetMap data, limited to low zooms (city level), uploaded to the `tiles/` prefix of the storage (S3-compatible such as SeaweedFS, or a plain directory). The reverse proxy serves it straight from storage at `/tiles/world.pmtiles` (ADR-0007). Java never reads or writes it, so the application has no blob-storage abstraction and no S3 client.
- MapLibre style, fonts and sprites are static files shipped with the web app (`web/public/map/`). They carry the attribution and need no backend endpoints.
- Place search: GeoNames cities in `geo.cities` (`pg_trgm` index), served by the geo module (`GET /geo/cities`).
- Loading data is ops tooling, not application code: one script extracts and uploads the PMTiles, another loads GeoNames with `psql \copy`. The geo module only owns the schema (its Flyway migration). Later the scripts run as Jobs. S3 versus filesystem is a deployment choice (proxy upstream and upload script), not an application setting.
- At runtime nothing calls OSM, Nominatim or any tile server.
- Attribution is required in the UI: © OpenStreetMap contributors (ODbL), GeoNames (CC BY 4.0).
- Offline mode: `GET /geo/cities/export` returns the whole city index as compressed NDJSON with an ETag. The web app caches it, so city search and adding pins work without a connection.
