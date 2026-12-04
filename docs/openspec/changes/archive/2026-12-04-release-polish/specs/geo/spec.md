# geo specification (delta: release-polish)

## MODIFIED Requirements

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

### Requirement: City search
Adds to the requirement of the same name: the query SHALL have at least two characters after trimming white space, otherwise the response is 400. A query of exactly two characters SHALL match the beginning of the primary name only; a longer query matches the beginning of any name as before. Every public geo query SHALL have a statement timeout, and a query that exceeds it SHALL answer 503 and not hold a connection.

#### Scenario: Blank query
- WHEN the client searches for two spaces
- THEN the response is 400

#### Scenario: Two characters
- WHEN the client searches for "Bi"
- THEN cities whose primary name starts with "bi" are returned, and a city that only has an alternate name starting with "bi" is not

#### Scenario: Three characters
- WHEN the client searches for "Gor"
- THEN a city with an alternate name starting with "gor" is returned, as before
