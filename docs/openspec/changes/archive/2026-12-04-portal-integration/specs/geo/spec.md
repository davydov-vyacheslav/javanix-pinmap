# geo specification (delta: portal-integration)

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Own migrations
Reason: one Flyway instance and one database for the whole application (design section 3). The migration `V001` creates `cities` and `datasets` together with the other tables.
