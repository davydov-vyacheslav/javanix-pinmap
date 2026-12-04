# ADR-0009: Internal structure of the pins capability (Spring Modulith)

**Status:** accepted, rewritten 2026-12-04: `project`, `pin` and `sharing` are top-level Modulith modules of the one application (ADR-0010).

Terminology: a "module" is a Spring Modulith module, a top-level package of `com.javanix.pinmap` (`identity`, `settings`, `geo`, `project`, `pin`, `sharing`). The pins capability of the spec is these three: `project`, `pin` and `sharing`.

| Modulith module | Owns | Responsibility | REST (OpenAPI tag) |
|---|---|---|---|
| `project` | the project entity | ownership, access (owner or share-link viewer), the colour and the `shared` flag, limits on the number of projects, `ProjectDeleted` | none of its own: its answers carry pins, so the controller of projects lives in `pin` |
| `pin` | pins and connections | the graph (pins, connections, delete rules, limits), the project with its pins and connections, cloning, the sample project | `projects`, `pins`, `connections` |
| `sharing` | share links | create and revoke the link, resolve a token to read access, set the project's `shared` flag in the transaction of the link, the account export of projects | `sharing` |

- Dependencies point one way: `sharing` to `pin` to `project` (all three may use `identity`). There are no cycles. `ModulesTests` runs `ApplicationModules.verify()`, which also enforces that only a module's root package is public and its `internal` sub-packages are private; `ArchitectureTests` adds the review rules.
- Operations across modules: reading a shared project goes `sharing` to `pin` to `project`; cloning is done by `pin`, which creates the new project through the API of `project`; deleting a project makes `project` publish a `ProjectDeleted` event, and `pin` and `sharing` remove their own data (the database cascades do the rest); `sharing` tells `project` to set or clear `shared` through `ProjectService.markShared`, so `project` and `pin` never depend on `sharing`.
- All tables are in the one schema `public`. Foreign keys inside the capability are fine; behaviour across the modules goes through their APIs and events.
- The generated contract code (`com.javanix.pinmap.api`) is shared by the modules, so it is an open module.

## History

The first design made `pins` a separate library of its own Gradle build with these three modules as sub-packages, an own schema `pins` and no dependency on any other module's data. ADR-0010 replaced the libraries by one build.
