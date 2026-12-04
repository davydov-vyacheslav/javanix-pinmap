# Change: pin-graph

Status 2026-12-04: implemented and archived (history; the behaviour is in `docs/openspec/specs/`). Proposed after the owner used the thread map (change `map-ux`). It replaces the forest of pins by a graph of pins and connections.

## Why

A trip on a wall map is a thread pulled between pins. It has no "next" and "previous" pin, it can return to a place it already passed, it can join the end of another thread, and any pin may be connected to any other. The forest model (one parent per pin, no cycles, the connection stored on the child) cannot say that, and it forced a "root" pin that was the only one connectable.

## What changes

- **Connections are separate and undirected.** A connection joins two different pins of one project and carries a transport mode. Any pin can have any number of connections; two pins have at most one connection between them; cycles are allowed. There is no parent, no child, no root, no direction.
- **Deleting a pin.** A pin with no connection, or with exactly one, can be deleted (its connection goes with it). A pin with two or more connections is a connecting pin: it cannot be deleted until its connections are removed down to at most one (server rule 409 `pin_has_connections`, the client shows the item disabled with a hint).
- **A spot without a city.** Tapping the map where there is no populated place (ocean, desert) still allows a pin, but the user must type a label for it (the place name); no country is stored (`countryCode` is null, nothing is guessed). This closes the open point about `ZZ`.
- **Data model.** The columns `parent_pin_id` and `transport` leave `pins`; a table `connections` (id, project_id, pin_a_id, pin_b_id with a canonical order and a unique pair per project, transport) is added; `country_code` of a pin may be null. The cycle check (recursive walk) is removed.
- **Contract** (done in `api/openapi.yaml`): `Pin` and `PinInput` have no `parentPinId` and `transport`; new `Connection`, `ConnectionInput`, `PUT` and `DELETE /projects/{projectId}/connections/{connectionId}`; `ProjectWithPins` and `ProjectExport` carry `connections`; `Place.countryCode` is nullable; new error codes `connection_exists`, `pin_has_connections`, `pin_invalid`, `self_connection`; the codes `parent_invalid`, `transport_invalid` and `would_create_cycle` are gone.
- **Docs:** ADR-0005 amended (graph instead of forest), `CLAUDE.md`, `README.md`, `project.md`, `ui.md`.

## Not in this change

- Several connections between the same two pins (a return by another mode): one thread per pair for now.
- A direction on a connection, or an order of the trip.
- Offline (next phase).

## Impact

`V001` (edited in place, the local database is recreated again), the whole `pin` module and its tests, clone, the sample project (the same five legs, now undirected), account export, and the frontend model, drag rules, menus and the Add pin form. Supersedes the parent and child wording of `map-ux` (its deltas are already aligned). Files: `tasks.md`, `specs/{pins,web}/spec.md`.
