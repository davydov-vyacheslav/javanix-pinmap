# Change: ux-polish

## Why

The owner's review of the first version: the project chrome repeats what the side navigation already says, "Connect to…" asks the user to hit a small flag on a crowded map, a plain click on a connection edits it by accident, a dragged thread can be left on the map, shared links open a page that does not exist, the tab has no icon, and the sign-in page is a bare card.

## What changes

- **Sign-in page**: a faded, read-only picture of the sample project (side panel and map) behind the card, from a static fixture, no API. No "Open the map" link.
- **Clusters**: flags that are close on screen are drawn as one circle with their number; a press on it zooms in. Threads of existing connections stay.
- **Side navigation** (the widgets one): no "Projects" entry; a shared project has a badge; the collapsed rail's tooltips are painted above the map. The actions of the open project (rename, colour, duplicate, share, delete) are a drop-down under the project name in the header of the shell.
- **Project screen**: with the side navigation the top bar (back, name, "…") is gone (the header has them); "Fit to project" is a map control next to the zoom buttons. Below the shell width (phones) the bar stays.
- **Connecting**: a thread is pulled from a flag itself (as in the skills map), no handle; a finger holds first.
- **Connections**: a press on a connection shows the two ends and the mode, read only; the mode changes only from the context menu (right click, long press).
- **"Connect to…"** opens a searchable list of the pins that can take the connection instead of asking for a press on the map.
- **Fixes**: a thread dragged from the handle never stays on the map; the share link URL is `/s/{token}` (the route the app serves; it was `/shared/{token}`); the site icon.

## Impact

Specs `web` and `pins`. No change to `api/openapi.yaml` shapes (the `url` of a share link changes its path only), no migration.
