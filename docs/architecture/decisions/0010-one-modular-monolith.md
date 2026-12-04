# ADR-0010: One modular monolith

**Status:** accepted (2026-12-04, change `portal-integration`). Supersedes ADR-0001 and the structure part of ADR-0002.

- One Gradle build, `backend/`, one Spring Boot application, one process, one image. The earlier independent builds (`shared/common`, `modules/*`, `app`), the module apps and the microservice mode are dropped.
- Modules are Spring Modulith modules (top-level packages of `com.javanix.pinmap`): `identity`, `settings`, `geo`, `project`, `pin`, `sharing`. A module's root package is its published API, `internal` sub-packages are private. `ModulesTests` verifies the boundaries without a database; `ArchitectureTests` holds the review rules (`docs/REVIEW_LESSONS.md`).
- Dependencies point one way: `sharing` to `pin` to `project`. `geo` depends on nothing. Behaviour across modules goes through published APIs and `*Event`s.
- One DataSource, one Flyway instance, one database. Each user-owned table has a `user_id` foreign key to `users`.
- Why: the portal's apps (rwx, skills) are built this way, the node is small (one pod, limit about 350 MiB), and the independence of builds had a cost (composite builds, version pins, three module apps) with no consumer. Microservice mode can return as its own change if a need appears; the REST contract is one file with a tag per module, so a split stays possible.
- Same as the siblings: Java 25, Spring Boot 4.2, Gradle Kotlin DSL, JPA with Flyway, OpenAPI-first, jlink and AOT image, no native image.
