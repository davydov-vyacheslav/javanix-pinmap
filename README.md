# Pin-map

Pin-map lets a traveler record where they have been, as a tree on a map. A user owns several **projects** (for example, one per trip). A project is a tree of **pins** (cities): a pin can have several next stops (branching), cycles are not allowed, and each pin records how the traveler arrived (plane, train, car, bus).

Example: Budapest → Bilbao (plane) → Gorliz (train), and Budapest → Barcelona (plane) → Arenys (car) → Cadaqués (car). Budapest is one pin with two branches.

Projects can be cloned and edited, and shared read-only through an anonymous link. The web app is an offline-capable PWA that works on phones.

> Status: design phase. Specs, architecture, UI design and the Gradle skeleton exist. There is no application code yet.

## Repository layout

```
pinmap/
├─ settings.gradle.kts, build.gradle.kts   the root only includes the builds below; owns the Gradle wrapper
├─ shared/common/       [build] shared library (com.javanix.pinmap:common)
├─ modules/
│  ├─ auth/             [build] auth-core/, auth-app/, docs/spec.md
│  ├─ geo/              [build] geo-core/, geo-app/, docs/spec.md
│  └─ pins/             [build] pins-core/, pins-app/, docs/spec.md
├─ app/                 [build] the monolith
├─ web/                 React PWA (docs/spec.md; code later)
├─ docs/                specs, architecture (ADRs, C4, diagrams), UI design
├─ deploy/              Docker Compose and Helm (deferred)
└─ .claude/             agents and skills
```

Every folder marked `[build]` is a complete, independent Gradle build: its own `settings.gradle.kts` and version catalog (`gradle/libs.versions.toml`), no shared build scripts or plugins. It can move to its own repository at any time (take the Gradle wrapper along). Each build has its own version, set once in its `gradle.properties`. Only the monolith `app` depends on the module libraries, by version (for example `com.javanix.pinmap:pins-core:0.1.0-SNAPSHOT`), never as projects; the modules depend on `common` only.

Inside a module build (for example `modules/pins`):

| Part | What it is | Published |
|---|---|---|
| `pins-core` | the library: the implementation (controllers, services, persistence, migrations) and its REST contract `src/main/openapi/pins.yaml`, from which DTOs and REST interfaces are generated | yes, `com.javanix.pinmap:pins-core` |
| `pins-app` | the module as a standalone Spring Boot application (microservice mode) | no |
| `docs/` | the module's spec | |

**Modules do not depend on each other** (ADR-0001). They share no Java code; the user id travels as the `sub` claim of a signed JWT (ADR-0004), and a pin carries its own place (ADR-0005). The monolith runs the three libraries in one JVM; microservice mode runs one `<m>-app` per module.

## Building

```
./gradlew build     # from the root: builds every module library, the three module apps and the monolith
```

The root `settings.gradle.kts` includes the five builds with `includeBuild`. The order of those lines does not matter: Gradle derives the build order from the dependencies between the builds, and substitutes the declared coordinates (`com.javanix.pinmap:pins-core:0.1.0-SNAPSHOT`) with the included builds. Nothing is installed anywhere. Because of that substitution the root build does not check the pinned versions.

A single build can also run on its own, exactly as it will after being moved to another repository. Then what it needs is resolved by version from the Maven repository, so install it first (`mavenLocal` now, Artifactory later):

```
(cd shared/common && ../../gradlew publishToMavenLocal)
(cd modules/pins && ../../gradlew build)
```

The monolith needs the three module libraries installed (`publishToMavenLocal` in each module folder).

Gradle 9.9.1 (wrapper) runs on any JDK 17 or newer; the Java 25 toolchain is downloaded automatically when it is not installed. Bootable jars are switched off until the modules have main classes, so the apps are built as plain jars for now. There is no application code and there are no tests yet.

## Key decisions

See [docs/architecture/decisions/](docs/architecture/decisions/README.md). Highlights:

- Independent Gradle builds, Java 25, latest Spring Boot with OpenRewrite for upgrades (ADR-0002).
- Independent modules that do not call each other: one monolith runs them in one JVM, or each runs alone as `<m>-app` (ADR-0001).
- Maps come from self-hosted PMTiles (derived from OpenStreetMap) and GeoNames. There are no external services at runtime.
- Data is stored in PostgreSQL (one schema per module).
- Docker Compose and Helm deployments are planned for later; images go on Docker Hub.

## Documentation

- [Specs](docs/specs/README.md): system spec in `docs/specs/`, module specs in `modules/*/docs/spec.md` and `web/docs/spec.md`
- [Architecture decisions](docs/architecture/decisions/README.md) (one file per ADR)
- [C4 model](docs/architecture/c4/workspace.dsl) (Structurizr DSL)
- [Diagrams](docs/architecture/diagrams/) (draw.io: C4 and deployment modes)
- Database schema: the Flyway migrations in `modules/*/*-core/src/main/resources/db/migration/<module>/`
- REST API (OpenAPI): `modules/*/*-core/src/main/openapi/*.yaml`
- [UI design](docs/design/ui.md) and its [flow diagram](docs/design/ui-flow.drawio)
- [Configuration](docs/configuration.md)
- [Roadmap](docs/roadmap.md), including phase 2 and later
