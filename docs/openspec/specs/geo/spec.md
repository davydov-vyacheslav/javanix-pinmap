# Geo

## Purpose

Own the reference data of cities (GeoNames) and serve city search, cities near a point and the city index for offline use. It does not serve map tiles and does not load data: the tiles nginx serves the tile archive from the PVC and the GeoNames data is loaded by a Job of the Helm chart (ADR-0003, ADR-0012). The distance formula lives in one package, `geo.internal.nearby`.

REST contract: `api/openapi.yaml` (tag `geo`). Schema: `cities` and `datasets` in `backend/src/main/resources/db/migration/V001__initial_schema.sql`.

## Requirements

### Requirement: City search
The module SHALL provide city search over the `cities` table (GeoNames data, trigram index), by the beginning of any of a city's names (the primary name, the ASCII name or an alternate name in any language, in any script), returning `geonamesId`, name, country, region name (`region`) and coordinates. Best match first means the most populated first. The query SHALL have at least two characters after trimming white space, otherwise the response is 400. A query of exactly two characters SHALL match the beginning of the primary name only; a longer query matches the beginning of any name. Every public geo query SHALL have a statement timeout, and a query that exceeds it SHALL answer 503 and not hold a connection.

#### Scenario: Search by prefix
- WHEN the client searches for "Bilb"
- THEN results include Bilbao with its `geonamesId`

#### Scenario: Search by alternate name
- WHEN the client searches for "Gorliz", an alternate name of the place GeoNames calls Elexalde
- THEN results include Elexalde, and the result carries its primary name

#### Scenario: Search without accents
- WHEN the client searches for "Munch"
- THEN results include München

#### Scenario: Another script
- WHEN the client searches for "Хельсинки" (Cyrillic)
- THEN results include Helsinki

#### Scenario: Primary name first
- WHEN a query is the beginning of one city's primary name and of another city's alternate name
- THEN the city whose primary name matches comes first, whatever the populations

#### Scenario: Blank query
- WHEN the client searches for two spaces
- THEN the response is 400

#### Scenario: Two characters
- WHEN the client searches for "Bi"
- THEN cities whose primary name starts with "bi" are returned, and a city that only has an alternate name starting with "bi" is not

#### Scenario: Three characters
- WHEN the client searches for "Gor"
- THEN a city with an alternate name starting with "gor" is returned

### Requirement: Cities near a point
The module SHALL list the cities within a radius of a point, nearest first, each with its distance in kilometres. The distance formula SHALL live in one isolated package (`geo.internal.nearby`) and nowhere else. The client chooses the radius; the default is 10 km and the server caps it at 100 km. The module SHALL NOT invent a place: when there is no city in range, the list is empty, and the client may still create a pin from the bare coordinates.

#### Scenario: Click on a city area
- WHEN the client asks for cities near the coordinates of central Bilbao without a radius
- THEN Bilbao is first, with a distance of about 0 km, and every result is within 10 km

#### Scenario: Across the antimeridian
- WHEN the client asks for cities near a point close to longitude 180 or -180
- THEN cities on both sides of the antimeridian are returned, nearest first

#### Scenario: Near a pole
- WHEN the client asks for cities near latitude 89 or -89
- THEN the query succeeds and returns the cities in range

#### Scenario: Nothing in range
- WHEN the client asks for cities near a point in the open sea
- THEN the response is 200 with an empty list

#### Scenario: Radius too large
- WHEN the client asks for a radius above 100 km
- THEN the response is 400

### Requirement: City index export for offline mode
The module SHALL offer the whole city index as a gzip-compressed NDJSON file with an `ETag`, so the web app can search cities offline. Each city SHALL carry a short list of search names: lower-case names in Latin or Cyrillic script only, at least three characters, without the primary name and without names that differ from another only by accents, at most four per script, those closest in length to the primary name first. The client matches accent-insensitively. Online search uses every name in every script. The index SHALL be built once per dataset version, even when many requests arrive at the same moment, SHALL be written as a stream to a temporary file and SHALL NOT keep the city rows in memory; a request SHALL be served from that file.

#### Scenario: Search names in the export
- WHEN the client reads the city index
- THEN the line of Elexalde contains `gorliz` among its search names

#### Scenario: Short name lists
- WHEN a city has many alternate names, some in Arabic or Chinese script
- THEN its line carries at most four Latin and four Cyrillic search names, and none in other scripts

#### Scenario: Unchanged index
- WHEN the client sends `If-None-Match` with the current `ETag`
- THEN the response is 304 with no body

#### Scenario: Many first requests
- WHEN many clients request the index at the same moment before it has been built
- THEN it is built once and every client gets the same content

#### Scenario: New dataset version
- WHEN the Job loads a new dataset version
- THEN the next request builds the index for that version and the old file is removed

### Requirement: Region names
City data SHALL carry the name of the region the city is in (`region`, for example "Illinois": GeoNames calls it the first-level administrative area), not the GeoNames code, so that namesakes can be told apart.

#### Scenario: Namesake cities
- WHEN the client searches for "Springfield"
- THEN each result has its region name

### Requirement: City coverage
The cities SHALL come from GeoNames with a population at or above a threshold, plus administrative seats whatever their recorded population (GeoNames often stores the population of a municipality on another record and 0 on its seat). The threshold is a chart value of the GeoNames Job (`geonames.minPopulation`, default 1000), not of the module, which serves whatever was loaded.

#### Scenario: Smaller places
- WHEN the GeoNames Job is run with a lower threshold and the data is loaded
- THEN the module returns the smaller places in search, nearby and the exported index, and the ETag changes

### Requirement: Schema ownership
The module SHALL own the tables `cities` and `datasets` of the application's database, created by the Flyway migration of the application. Their data SHALL be loaded by the ops Jobs of the Helm chart, not by Java code.

#### Scenario: Refreshing the data
- WHEN the GeoNames Job reloads `cities`
- THEN the module serves the new data without a code change or restart

#### Scenario: Index version
- WHEN the Job loads a new dataset version
- THEN the `ETag` of the city index changes (the version is in `datasets`, written in the same transaction)

### Requirement: Public access
The geo endpoints SHALL be readable without a session, because anonymous viewers of a shared project need the map.

#### Scenario: Anonymous search
- WHEN an anonymous client searches for "Bilb"
- THEN the response is 200
