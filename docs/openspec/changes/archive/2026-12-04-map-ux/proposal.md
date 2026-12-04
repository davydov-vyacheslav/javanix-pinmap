# Change: map-ux

Status 2026-12-04: implemented and archived (history; the behaviour is in `docs/openspec/specs/`). Proposed after the owner tried the first running version (change `portal-integration`). The map becomes the interface: a thread on a wall map.

## What changes

- **The thread.** All connections of a project are solid lines of one colour, straight (the thread pulled between pins). Every project has its own colour from a fixed palette (new field `color`, assigned by the server in turn, changeable with the name). The transport mode is shown by a small icon in the middle of the line, so it is not lost.
- **Flags, no numbers.** A pin is a flag in the colour of its project, with the place name beside it (hidden on overlap).
- **Connecting like in draw.io.** A selected flag shows a handle; dragging from it to another pin draws a line, a small popover then asks for the transport (Esc cancels). A pin that already has a parent is not a valid target; re-routing is "delete the connection, connect again".
- **Context menu.** Right click (long press on touch, the Delete key and the menu key on a keyboard) on a connection: Delete. On a pin: Delete, enabled only for a terminal pin (no next stops), a confirmation for pins only.
- **Editing a connection** is only the transport (saved at once), Cancel and Disconnect.
- **No right panel.** Pin list, pin details and the connect and edit buttons are removed. Names are on the map, actions are on the map and in a project menu in the top bar (Rename, colour, Duplicate, Share, Delete).
- **Projects in the left panel** of the shell (a coloured dot, the open project highlighted, "New project" at the end). Phones keep the projects screen `/`.
- **Settings:** Export my data (JSON) and Delete account, as in `rwx` and `skills`, covering projects and pins.
- **Dropped dependency:** `@turf/great-circle` (no arcs).

## Not in this change

- One map with all projects at once (the reason for per-project colours; later).
- A keyboard and screen-reader path to connect and delete pins: the map canvas has none and the list is removed. Recorded as a known gap, as in `service-skills` (`tree-ui`: no list alternative to the map).
- Offline (next phase), the country of a bare-point pin (open).

## Impact

`api/openapi.yaml` (`ProjectColor`, `Project.color`, `ProjectInput.color`; done), `V001` (column `projects.color`, edited in place; the local database is recreated), the sample project, clone, account export and deletion, the whole project screen of the frontend. Files: `tasks.md`, `specs/{web,pins,identity}/spec.md`.
