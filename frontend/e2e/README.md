# Browser harness

Drives the real UI in headless Chromium (software WebGL) against an in-memory mock of the API, so the signed-in screens can be
tried without a login. The tiles, fonts, city search and `/info` are the real ones, proxied to the portal's k3d.

- `mock-server.mjs`: static server for `dist-e2e/` plus the mock API (projects, pins, connections, colour assignment).
- `scenarios.mjs`: the scenarios (dialogs, search, connection card, selected pin name, project colour, and the fixes of the UI/UX review: the account menu and the credits on a phone, the nearby list, touch targets, danger colours, empty project, the camera, the handle at an edge, "Connect to…", Undo, keys, the end of a session, the lazy map, the Russian map). Screenshots go to `e2e/out/`. Waits are on conditions (the map has rendered, a request reached the mock), not on fixed sleeps; the mock can be reset (`/__reset`), told to expire the session (`/__expire`) and to answer in another language (`/__locale/ru`).
- `run.sh [scenario ...]`: builds with `VITE_E2E=1` (exposes `window.__pinmapMap`; the image build never sets it) and runs them.

The scenario `uxPolish` covers the `ux-polish` change (side navigation with the "…" menu and rail tooltips, clusters, the fit control, the read-only connection card). Older scenarios still assume the top bar, "Connect to…" on the map and the mode choice on the card; they are listed as open in `docs/openspec/changes/ux-polish/tasks.md`.

Needs Docker, the portal k3d running, and `NODE_AUTH_TOKEN`. No secret is stored in this folder. It is not part of the image.
