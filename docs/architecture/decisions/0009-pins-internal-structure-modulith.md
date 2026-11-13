# ADR-0009: Internal structure of the pins module (Spring Modulith)

**Status:** accepted, implemented together with the pins code

Terminology: a "module" in ADR-0001 is a top-level business module (auth, geo, pins). A Spring Modulith module is a package inside one of them.

The `pins` library has three domain entities, each in its own Spring Modulith module (a sub-package of `com.javanix.pinmap.pins`):

| Modulith module | Entity | Responsibility | REST (OpenAPI tag) |
|---|---|---|---|
| `project` | Project | ownership, access (owner or share-link viewer), project CRUD | `projects` |
| `pin` | Pin | the pin tree: parent, transport, cycle check; the project with its pins; cloning | `pins` |
| `sharing` | ShareLink | create and revoke the link, resolve a token to read access | `sharing` |

- Dependencies point one way: `sharing` to `pin` to `project`. There are no cycles. A test of the library runs `ApplicationModules.verify()`, which also enforces that only a module's root package is public and its `internal` sub-packages are private.
- Operations across modules: reading a shared project goes `sharing` to `pin` to `project`; cloning is done by `pin`, which creates the new project through the API of `project`; deleting a project makes `project` publish a `ProjectDeleted` event, and `pin` and `sharing` remove their own data.
- All tables stay in the one `pins` schema. Foreign keys to `pins.projects` are acceptable inside the schema; behaviour across the modules goes through their APIs and events.
- Each Modulith module owns its REST controller. The three OpenAPI tags map to the three modules.
- The generated contract code (`com.javanix.pinmap.pins.api`) is shared by the three modules, so it is declared an open module or excluded when Modulith is set up.
- Gradle does not change: the Modulith modules are packages inside the `pins` library. Spring Modulith is added to its dependencies when the code starts.
