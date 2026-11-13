# ADR-0002: Build tooling and versions

**Status:** accepted

- Gradle (Kotlin DSL) with the wrapper at the repository root.
- **Independent builds.** `shared/common`, each of `modules/*`, and `app` are complete Gradle builds: own `settings.gradle.kts`, own version catalog, no shared convention plugins and no `build-logic`. The duplication (Java toolchain, Spring Boot version) is accepted so that any build can move to its own repository at any time. OpenRewrite helps keep the versions aligned.
- **Module build layout.** A module build is a folder with `docs/` and two subprojects: `<module>-core`, the library (implementation and REST contract, published as `com.javanix.pinmap:<module>-core`), and `<module>-app`, the runnable Spring Boot application (not published). The root project of the build only holds the aggregate `build` task and the settings shared by the two subprojects. There is no split into api and core.
- **Naming.** Organisation `com.javanix`, project `pinmap`. The Maven group of every artifact and the root of every Java package is `com.javanix.pinmap` (for example `com.javanix.pinmap:pins-core` and `com.javanix.pinmap.pins.api.dto`).
- **Every build has its own version**, set once in its `gradle.properties` (`group` and `version`). Consumers pin the exact version in their own catalog, so bumping a module is an explicit change in each build that uses it.
- **Only `app` depends on the module libraries**, by version coordinates. Modules depend on `common` and nothing else of ours. There are no project dependencies across builds.
- **The root is a composite build**: `settings.gradle.kts` lists the five builds with `includeBuild`, and `build.gradle.kts` only adds a `build` task that runs theirs. Gradle derives the build order from the dependencies and substitutes the declared coordinates with the included builds, so no publish step is needed. The cost: the root build ignores the pinned versions, so a stale pin is not noticed there. A CI job should build each build on its own against installed versions to catch that.
- Standalone builds (and builds after a move to another repository) resolve what they need from the Maven repository (`mavenLocal` now, Artifactory in phase 2+), so it must be installed first (`publishToMavenLocal`).
- Java 25 (toolchain, downloaded when missing). Latest GA Spring Boot, with the OpenRewrite Gradle plugin for upgrades. The plugin is pinned to 7.39.0 because 7.40 and 7.41 reference a `rewrite-bom` that is not on Maven Central yet.
- GraalVM: do not build native images yet, but keep compatibility. Prefer Spring AOT-friendly libraries, avoid reflection and runtime proxies, and review each new dependency for native support.
