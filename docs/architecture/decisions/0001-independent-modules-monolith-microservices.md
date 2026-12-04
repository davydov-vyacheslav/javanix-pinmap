# ADR-0001: Independent modules, one monolith, optional microservices

**Status:** superseded by [ADR-0010](0010-one-modular-monolith.md) (2026-12-04). Kept for history.

- The business modules are `auth`, `geo` and `pins`. Each is an independent Gradle build (ADR-0002): two subprojects: the library `<m>-core` (implementation and REST contract) and the runnable app `<m>-app`. Its spec is in the module's `docs/` folder.
- **Modules do not depend on each other.** There is no Java dependency, no port and no client between modules. What they share is a contract that is not code: the claims of the JWT (ADR-0004), and the data the client puts in its requests (for example a pin carries its own place, ADR-0005).
- `app` is the monolith, a build of its own. It depends on the libraries of all modules by version and runs them in one JVM.
- `<m>-app` runs one module alone (microservice mode). Because modules do not call each other, microservice mode needs no remote adapters; the reverse proxy only routes by path (ADR-0007).
- `./gradlew build` builds the three module apps and the monolith. There is no flag.
- Code shared by modules goes into `shared/common`, a library with its own version, never into a module.
- No Gradle rule is needed to keep modules apart, since none declares a dependency on another. An ArchUnit test in `app` can check that packages of different modules do not reference each other.
- Contract tests run the same REST scenarios against the monolith and against a module app.
