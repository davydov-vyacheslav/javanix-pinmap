# Tasks: map-ux

Spec first (this folder); one task per implementer run.

- [x] S1 Proposal, deltas (`web`, `pins`, `identity`), contract (`ProjectColor`, `Project.color`, `ProjectInput.color`)
- [x] B1 `projects.color` in V001 (edited in place), entity and mapping, assignment in turn (least used, palette order), validation, clone gets a new colour, sample project `red`, shared read carries it; tests
- [x] B2 Account export (`GET /me/export`) with projects, pins and share link state; account deletion (`DELETE /me`) removes projects, pins, share links, sessions; tests incl. isolation and "share link returns 404 after deletion"
- [x] B3 Reset the local database `pinmap` and reload GeoNames; rebuild the image (done 2026-12-04: image rebuilt, database `pinmap` dropped and created, GeoNames reloaded with 172237 cities, column `color` present)
- [x] F1 Map: flags in the project colour with names, straight solid threads, mode icons, no numbers; remove `@turf/great-circle` (logic, components and screens covered by vitest in the container: lint, typecheck, 157 tests, build; not run in a browser)
- [x] F2 Connect by dragging (handle, highlight of valid targets, mode popover, Escape), connection popover (mode, Cancel, Disconnect) (logic, components and screens covered by vitest in the container: lint, typecheck, 157 tests, build; not run in a browser)
- [x] F3 Context menu (right click, long press, Delete key): connection Delete, terminal pin Delete with confirmation, disabled with a hint otherwise (logic, components and screens covered by vitest in the container: lint, typecheck, 157 tests, build; not run in a browser)
- [x] F4 Remove the right panel; project menu in the top bar (Rename, Colour, Duplicate, Share, Delete); projects in the shell's side navigation with colour dots; projects screen kept on phones (logic, components and screens covered by vitest in the container: lint, typecheck, 157 tests, build; not run in a browser)
- [x] F5 Settings: Export my data, Delete account; i18n en/ru/uk; tests (logic, components and screens covered by vitest in the container: lint, typecheck, 157 tests, build; not run in a browser)
- [x] D1 `docs/design/ui.md` and the flow diagram labels updated to this design, known gap recorded (no keyboard or screen-reader path to connect or delete). Folding the web and pins deltas into the specs waits for the archive of the change
- [x] F6 Fixes after the first use (2026-12-04): dialogs close on save and cannot submit twice; Add pin search works; connection card names its two pins, transport via an item (card and context menu), no delete on the card; selected pin shows its name; the colour follows the open project (an amber project drew orange lines) (done 2026-12-04: browser harness `frontend/e2e` against a mock API, 198 unit tests; the Cyrillic city search is a data problem of the backend, see the report)
