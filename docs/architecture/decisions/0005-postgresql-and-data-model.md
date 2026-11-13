# ADR-0005: PostgreSQL and data model

**Status:** accepted. Replaces the earlier Neo4j choice, dropped for operational weight.

- PostgreSQL with one schema per module (`auth`, `pins`, `geo`). In microservice mode each module gets its own database.
- No foreign keys across schemas, and no module stores a reference to another module's data. In `pins`, `owner_id` is the `sub` claim of the JWT, and a pin carries its own place.
- **The DDL is the source of truth of the data model.** Flyway migrations per module, in `<module>-core/src/main/resources/db/migration/<module>/` (a location of its own for each module, so migrations of different modules never collide in the monolith). Columns, keys and constraints are not described anywhere else; an ER diagram, if wanted, is generated from the migrations. Spring Data JDBC or jOOQ rather than JPA/Hibernate: plain SQL and friendlier to GraalVM AOT. Final choice at implementation.
- Persistence is behind a `ProjectRepository` port inside `pins`.
- A project is a **forest of pins**. Each pin has at most one parent (`parent_pin_id`) and any number of children, so a trip can branch. A pin that has a parent stores the transport mode used to arrive; a root pin has none. There is no separate "leg" table: the connection is a property of the child pin. Modelling merges (a pin with several parents) would need an edge table and is not planned.
- **A pin stores its own place** (`place_name`, `country_code`, `lat`, `lon`), a snapshot supplied by the client. It stores no id of an external place: such ids can change, and showing many pins must not need lookups in another service. `pins` validates lengths and ranges but does not check that the place exists in GeoNames.
- Cycles are impossible by construction when the parent is validated: the new parent must not be the pin itself or one of its descendants (checked with a recursive CTE in the write transaction). Returning to a city creates a new pin.
- Integrity rules (the composite foreign key that keeps a parent in the same project and cascades deletes down the subtree, the checks on transport and parent) are in the DDL.
- Sibling order is creation order (`created_at`). There is no sort field.
- There are no version columns: the last write wins (ADR-0006).
- Share links: random token with at least 128 bits, one active link per project (partial unique index on `revoked_at IS NULL`).
- Ids are client-generated UUIDs (ADR-0008).
