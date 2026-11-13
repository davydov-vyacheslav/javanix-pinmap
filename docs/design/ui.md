# UI design

Mobile first. React PWA, MapLibre GL, installable, usable offline. Flow diagram: [ui-flow.drawio](ui-flow.drawio). Behaviour requirements: `web/docs/spec.md`. API: `modules/*/*-core/src/main/openapi/*.yaml`.

## Principles

1. The map is the product. Screens are thin layers over it.
2. Offline is normal, not an error. Never block an edit on the network.
3. One-handed use on a phone: primary actions in the bottom half of the screen.
4. Color is never the only signal. Transport modes also differ by icon and line style.

## Visual language

| Token | Value | Use |
|---|---|---|
| Spacing | 4px grid (4, 8, 12, 16, 24, 32) | all layout |
| Radius | 12px sheets and cards, 8px controls | |
| Touch target | min 44 x 44px | all interactive elements |
| Font | system UI stack; 16px body, 14px secondary, 20px titles | 16px minimum on inputs to avoid mobile zoom |
| Themes | light and dark, follows OS | map style has both variants |

Transport mode encoding (colorblind-safe palette, distinct line styles):

| Mode | Color | Line | Icon | Geometry |
|---|---|---|---|---|
| Plane | `#0072B2` | dashed | plane | great-circle arc |
| Train | `#D55E00` | solid with ticks | train | straight line |
| Car | `#009E73` | solid | car | straight line |
| Bus | `#CC79A7` | dotted | bus | straight line |

Pins are circles numbered in the order of the list (depth-first through the tree). A pin that is not connected yet has a dashed ring. The selected pin is enlarged with a ring. Each line runs from a parent to its child and uses the child's transport mode.

## Breakpoints

| Width | Layout |
|---|---|
| < 640px (phone) | full-screen map, pin list in a bottom sheet (peek 25%, half 50%, full 90%) |
| 640 to 1023px | map plus 320px side panel |
| >= 1024px | map plus 360px side panel, projects list as a grid |

## Screens

### 1. Sign in

```
+------------------------------+
|           Pin-map            |
|   Where you've been, as a    |
|   graph on a map.            |
|                              |
|  [  Continue with GitHub  ]  |
|  [  Continue with Google  ]  |
|                              |
|  Have a shared link? Open it |
|  directly, no sign-in needed.|
+------------------------------+
```

- Buttons call `GET /auth/login/{provider}`. After login the user returns to the page they came from (`returnTo`).
- Error state: "Sign-in failed. Try again." with the buttons still visible.

### 2. Projects list

```
+------------------------------+
| Projects              (avatar)|
|------------------------------|
| [ Spain trip 2025        ] |
|   7 pins  .  edited 2d ago   |
|   [shared]              ...  |
| [ Budapest to Bilbao       ] |
|   4 pins  .  edited 1w ago   |
|                              |
|                         ( + )|
+------------------------------+
```

- Card menu (`...`): Rename, Duplicate (clone), Share, Delete (with confirm).
- `+` creates a project (name prompt) and opens it on the map.
- Empty state: illustration, "No projects yet. Create your first trip." and a primary button.
- Sync indicator in the header (see below).
- Delete is local first, with a 5 second undo toast before it is queued.

### 3. Project map (main screen)

Phone:

```
+------------------------------+
| < Spain trip 2025   (o) ...|   o = sync status, ... = menu
|                              |
|        . Barcelona           |   lines are colored by the
|      /    \                  |   transport used to arrive
|  Budapest   Arenys           |
|      \                       |   (o) dashed ring = placed,
|       Bilbao    (o) Gorliz   |       not connected yet
|                       (+)    |   + = add pin
|------------------------------|
|  ---  (sheet handle)         |
|  Budapest                    |
|   +- plane  Bilbao           |
|   +- plane  Barcelona        |
|              +- car   Arenys |
|  Gorliz (not connected)      |
+------------------------------+
|  (c) OpenStreetMap, GeoNames |
```

The pin list is a tree: children are indented under their parent and show how the traveler arrived. Pins that are not connected to anything are listed at the top level. Desktop: same content in a side panel, attribution at the bottom right of the map.

Placing and connecting are separate steps, so the user can drop all pins first and connect them later.

| Action | Result |
|---|---|
| Tap `+` | Opens Add pin (screen 4). The pin is placed without a connection |
| Long-press the map | Offers "Add pin here" with the nearest city, placed without a connection |
| Drag from pin A to pin B | Connects A to B: opens the Connection sheet with the transport chips. B now "arrived from" A |
| Tap a pin, then "Connect from..." | Same as dragging: tap the origin pin on the map or in the list, then choose the transport |
| Tap a line | Opens the Connection sheet for it: change transport, change origin, or Disconnect |
| Tap a pin or its list row | Selects it and opens pin details (screen 5) |
| "Add next stop" on a selected pin | Shortcut: Add pin with that pin as origin and a required transport chip. If the pin already has next stops, this creates a branch |
| Menu | Rename, Share, Duplicate, Delete, "Fit to project" |

Rules the UI enforces:
- A pin that would create a cycle cannot be chosen as the origin. It is greyed out.
- Connecting to a pin that already has an origin asks "Replace the connection from X to B?".
- Disconnect keeps both pins and the pin's later stops.

Other behaviour:
- Fit the map to all pins on open.
- Zoom range is limited to city level (min 1, max 8). Beyond that the map overscales, and no new tiles are requested.
- Viewer mode (shared link): the same screen with `+`, drag, connect and edit actions hidden, a "Shared project, read only" banner, and a "Clone to my projects" button.

### 4. Add pin (bottom sheet)

```
+------------------------------+
| Add pin                  [x] |
| [ Search city...           ] |
|------------------------------|
| Bilbao, ES                   |
| Bilbao, Colombia (CO)        |
| Bilbao, PH                   |
+------------------------------+
```

When opened through "Add next stop" the header reads "Next stop after Barcelona" and the sheet also shows the required transport chips (Plane, Train, Car, Bus).

- Search starts at 2 characters, debounced by 200 ms. Online it uses `GET /geo/cities?q=`. Offline it uses the cached city index, so it works without a connection.
- Selecting a result places the pin and focuses the map on it.
- No results: "No city found. Try another spelling."

### 5. Pin details (bottom sheet)

- Title: city, country.
- "Arrived from <origin> by <mode>": tap to open the Connection sheet. Unconnected pins show "Not connected" with a "Connect from..." button.
- Actions: Add next stop, Connect from..., Disconnect, Delete.
- Delete warns with the number of later stops that go with it: "Delete Barcelona and 2 later stops?". Disconnect does not delete anything.
- Reserved space below the title for future sections (photos, review, accommodation). Not built in v1.

### 5a. Connection (bottom sheet)

- Shows "Budapest -> Bilbao" with the transport chips (Plane, Train, Car, Bus).
- Actions: change transport, change origin (pick another pin), Disconnect.
- Works offline like every other edit.

### 6. Share dialog

```
+------------------------------+
| Share "Spain trip 2025"    |
| Anyone with the link can     |
| view. They cannot edit.      |
|                              |
| [ https://.../s/abc...  ] [Copy]|
|                              |
| [ Stop sharing ]             |
+------------------------------+
```

- Not shared yet: a single "Create link" button (`PUT /projects/{id}/share`).
- "Stop sharing" confirms, then revokes. Old links show the "Link not available" page.
- Requires a connection. Offline: the buttons are disabled with "Connect to share".

### 7. Shared view

- Opened from `/s/{token}`, no sign-in. Same as the project map in viewer mode.
- Invalid or revoked token: "This link is no longer available."
- "Clone to my projects": signed in, clones and opens the copy. Signed out, goes through Sign in and then continues the clone.

## Sync indicator

| State | Icon and text | Behaviour |
|---|---|---|
| Synced | check, "Synced" | |
| Pending | spinner, "N changes pending" | tap shows the queue |
| Offline | cloud-off, "Offline" | banner on first transition, then only the icon |
| Error | warning, "Sync failed. Retrying" | exponential backoff, manual "Retry" |

## Offline behaviour from the user's view

- Every edit appears immediately and is queued; queued writes are replayed in order when the connection returns.
- The projects list and each opened project are available offline.
- Map tiles viewed before are cached, so those regions render offline.
- City search works offline from a city index that the app downloads after the first sign-in, so pins can be added without a connection.
- Creating or revoking a share link and cloning a shared project need a connection.

## Accessibility

- All icon buttons have labels. Map pins are reachable through the list, so keyboard and screen-reader users never depend on the canvas.
- Focus is trapped in sheets and dialogs and returns to the trigger when closed.
- Respect `prefers-reduced-motion` (no map fly-to animation) and `prefers-color-scheme`.
- Contrast of at least 4.5:1 for text.

## Assumptions and open questions

- English only in v1, with strings externalized so translations can be added.
- Whether to download the whole low-zoom PMTiles archive in the background is undecided. It depends on the archive size, which is known after the first import.
- The city index (GeoNames cities, tens of thousands of rows, compressed) is expected to be small. Measure it after the first import.
- Undo for delete is local only. Once synced, deletes are final.

## Out of scope for v1

Photos, text reviews and accommodation on pins.
