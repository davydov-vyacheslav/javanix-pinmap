# Review lessons

The owner's review remarks as rules; read before writing code. Every remark becomes a rule here or an ArchUnit rule in `backend/src/test/java/com/javanix/pinmap/ArchitectureTests.java`. A rule that needs an exception is discussed, not worked around (frozen baselines in `archunit_store` only shrink).

Machine-checked in `ArchitectureTests` (as in the sibling apps): no native queries or hand-written JDBC in main code (prefer entities, derived queries, JPQL, `@Lock`, `@Modifying`; tests too, except to assert a schema constraint), no interface with a single implementation, module root classes must be used by another module, `common` does not depend on feature modules, time comes from a `Clock`, constructor injection only, no standard streams, nothing outside `geo` uses `geo.internal.nearby`. Modulith covers module boundaries (`ModulesTests`).

Prose rules:
- Hand-written geo formulas (bounding box, haversine) live only in `geo.internal.nearby`; the pure window computation (`BoundingWindow`) has unit tests without a database, the query has Testcontainers tests with the antimeridian and the poles. No formula in any other class.
- The user-owned top-level tables (`projects`, `user_settings`, credentials) have `user_id`; `pins`, `connections` and `share_links` are reached through their project (see the isolation rule below). Every query is scoped to the owner, cross-user access returns 404, and each module has a two-user isolation test.
- Anonymous reads (geo, a shared project) never create a session.
- Secrets are mounted files, never env vars, values, ConfigMaps or logs.
- Java is not in the tile data path and has no storage client; tiles and GeoNames are loaded by chart Jobs.
- Server errors carry a `code`; the client translates it. User-entered text is never translated.
- The MapLibre container is sized with `h-full w-full`, never `absolute inset-0`: `maplibre-gl.css` is unlayered and sets `position: relative` on `.maplibregl-map`, which beats the layered Tailwind utilities and leaves the map 0 px high. The worker is imported with `?url` and set with `setWorkerUrl`, because the bundle has no worker file next to the module.
- Isolation of `pins`, `connections` and `share_links`: they have no `user_id`; they are reached only through their `projects` row, which is owned and locked first (composite foreign keys keep a connection inside its project). Every service method that takes a user id starts with `requireOwnedForUpdate` or `findOwned`; a new table that is user-owned and not reached through `projects` needs its own `user_id`.
- The only SQL a test may write is a bulk fixture that would take minutes through entities (the 170 thousand city rows of `CityIndexScaleTest`, one `generate_series` statement); everything else uses the repositories.
- A create with a client-chosen id is called through `ConflictRetry.once` in the controller (the service is the transaction), and its entity implements `Persistable` (new until stored), so that two creates at the same moment cannot both succeed.
- Every public or unbounded input has a bound: lengths in characters (code points), the limits of `pinmap.limits.*`, a body of at most 1 MB, a statement timeout on the public geo queries, and a response that does not hold more than one row of a large table in memory. Tests of work that must stay bounded run in the `scaleTest` task (128 MB heap).
