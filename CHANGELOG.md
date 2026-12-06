# Changelog

The version of a release is its git tag (`vX.Y.Z`); the history before `v0.1.0` is in git.

## [Unreleased]

UX polish after the owner's review (change `ux-polish`, `docs/openspec/changes/ux-polish/`).

### Added
- Clusters: flags that are close on the screen are one circle in the colour of the project with their number; a press zooms in. The selected flag and every flag during a drag stay single; threads of existing connections are still drawn.
- "Fit to project" is a map control under the zoom buttons.
- "Connect to…" opens a searchable list of the pins that can take the connection, then the transport choice.
- Sign-in page: a faded, read-only preview of the app (header, side panel, the sample trip on the real map) behind the card; static fixture, lazy chunk, off with reduced transparency.
- Site icon (`frontend/public/favicon.svg`).
- Project actions (Rename, Colour, Duplicate, Share, Delete) are a drop-down under the project name in the header of the shell.

### Changed
- A thread is pulled from the flag itself, as in the skills map: a mouse drags at once, a finger arms it by holding for about 0.4 s (a swipe still pans, a longer hold opens the menu). The connect handle is gone.
- A press on a connection shows a read-only card ("A – B" and the mode); the mode is changed only in the context menu (right click, long press).
- Side navigation: no "Projects" entry; a shared project carries the widgets' badge instead of the word "Shared" (spoken to assistive technology); `/` opens the last open project. The project screen has no top bar where the side navigation is shown (phones and the shared view keep it).
- The share link is `<origin>/s/{token}`.

### Fixed
- Shared links did not open: the server built `/shared/{token}`, the app serves `/s/{token}`.
- A thread dragged from a pin could stay on the map until Escape (pointer released outside the window, lost capture, window blur). It is removed now.
- Rail tooltips of the collapsed side navigation were painted under the map.
- The map did not resize when the side navigation was collapsed or expanded.

### Removed
- The choice of the other end of a connection by a press on the map, and its banner.
