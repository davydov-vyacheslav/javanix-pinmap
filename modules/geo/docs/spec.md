# Geo

## Purpose

Own the reference data of cities (GeoNames) and serve city search and the city index for offline mode. It does not serve map tiles and does not load data: the reverse proxy serves the tile archive straight from storage, and the data is loaded by ops scripts (ADR-0003, ADR-0007).

REST contract: `modules/geo/geo-core/src/main/openapi/geo.yaml`.

## Requirements

### Requirement: City search
The module SHALL provide city search over the `geo.cities` table (GeoNames data, trigram index), by name prefix, returning `geonamesId`, name, country and coordinates.

#### Scenario: Search by prefix
- WHEN the client searches for "Bilb"
- THEN results include Bilbao with its `geonamesId`

### Requirement: City index export for offline mode
The module SHALL offer the whole city index as a gzip-compressed NDJSON file with an `ETag`, so the web app can search cities offline.

#### Scenario: Unchanged index
- WHEN the client sends `If-None-Match` with the current `ETag`
- THEN the response is 304 with no body

### Requirement: Schema ownership
The module SHALL own the `geo` schema and create it with its own migration.

#### Scenario: Refreshing the data
- WHEN an ops script reloads GeoNames into `geo.cities`
- THEN the module serves the new data without a code change

#### Scenario: Index version
- WHEN the data in `geo.cities` changes
- THEN the `ETag` of the city index changes
