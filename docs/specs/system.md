# System

## Purpose

Cross-cutting rules that concern more than one module: module boundaries, builds, deployment modes, identity, map data. Everything that concerns one module only is in that module's spec.

## Requirements

### Requirement: Independent modules
Each module (`auth`, `geo`, `pins`) SHALL be an independent Gradle build with two subprojects: the library `<module>-core` (implementation and REST contract) and the runnable app `<module>-app`. A module SHALL NOT depend on another module in any way: no Java dependency, no shared port, no remote client.

#### Scenario: Forbidden dependency
- WHEN `pins` uses a class from the `geo` library
- THEN review rejects it and the architecture test in `app` fails

#### Scenario: Shared fact is not shared code
- WHEN two modules need the same fact, such as the user id
- THEN they read it from the JWT claim, not from each other

### Requirement: Independently buildable modules
Each build SHALL need no files outside its own folder except the Gradle wrapper, and SHALL depend on other builds only by published version. Modules depend on no other module; only the monolith depends on the module libraries.

#### Scenario: Move to its own repository
- WHEN `modules/pins` is copied to a new repository together with the Gradle wrapper
- THEN it builds there once the libraries it needs are available in the Maven repository

### Requirement: Single entry build
`./gradlew build` at the repository root SHALL build all libraries, the module apps and the monolith.

#### Scenario: Full build
- WHEN a developer runs `./gradlew build` at the root
- THEN common, auth, geo, pins (with their module apps) and the monolith are built, in the order Gradle derives from their dependencies

### Requirement: Monolith deployment mode
The system SHALL build a single `app` artifact that contains the libraries of all modules and serves all APIs and the web app.

#### Scenario: One process
- WHEN the monolith runs
- THEN auth, geo and pins are served by one process

### Requirement: Microservice deployment mode
The system SHALL be able to run each module alone as `<module>-app`, with the same code and the same REST contract as in the monolith. (Phase 2.)

#### Scenario: Same contract in both modes
- WHEN the REST contract tests run against the monolith and against a module app
- THEN both pass with identical expectations

### Requirement: Identity as a signed token
Every module SHALL validate the signed JWT itself and read the user id from the `sub` claim. Modules SHALL NOT call each other.

#### Scenario: Authenticated request
- WHEN a request carries a valid token
- THEN the module reads the user id from `sub` without calling another module

#### Scenario: No token
- WHEN a protected endpoint is called without a valid token
- THEN the response is 401

#### Scenario: Expired token
- WHEN a token is expired
- THEN the module rejects the request with 401

### Requirement: Native-image compatibility
New dependencies SHALL be reviewed for GraalVM native compatibility. Native images SHALL NOT be built in v1.

#### Scenario: Dependency review
- WHEN a pull request adds a dependency
- THEN the reviewer records its native-image support status

### Requirement: No external runtime services for maps
The system SHALL NOT call OpenStreetMap, Nominatim or any third-party tile service at runtime.

#### Scenario: Map render
- WHEN a user opens the map
- THEN all tile, style and font requests go to this system's own storage or static files

### Requirement: API-first REST contracts
Each module's REST API SHALL be described by an OpenAPI 3.0.3 file in `<module>-core/src/main/openapi/`. Server interfaces and DTOs SHALL be generated from it, and the file SHALL be changed before the code.

#### Scenario: New endpoint
- WHEN a developer needs a new endpoint
- THEN the OpenAPI file is updated first and the code is regenerated

### Requirement: Tiles served outside the application
The map tile archive SHALL be served by the reverse proxy directly from storage at `/tiles/world.pmtiles`, with HTTP range support, CORS for the app origin and cache headers. No Java service SHALL be in the tile data path, and only the `tiles/` prefix of the storage SHALL allow anonymous reads.

#### Scenario: Range request
- WHEN the client requests a byte range of the archive
- THEN the response is 206 with exactly that range and no Java service is involved

#### Scenario: Other prefixes stay private
- WHEN an anonymous client requests an object outside the `tiles/` prefix
- THEN access is denied

### Requirement: Map data loaded by ops tooling
The tile archive and the GeoNames data SHALL be loaded by ops scripts, not by application code. The application SHALL contain no object-storage client.

#### Scenario: New tile archive
- WHEN a script uploads a new archive to the `tiles/` prefix
- THEN clients get it through the proxy without redeploying any Java service
