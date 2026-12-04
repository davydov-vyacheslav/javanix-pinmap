# ADR-0006: Offline-first web app

**Status:** accepted, amended 2026-12-04: offline-first and the PWA move to the phase after the first release. The write conventions (client UUIDs, idempotent PUT, last write wins) stay.

- The requirement is autonomous use with later synchronisation, so the client keeps its own copy and a queue of writes.
- React and Vite PWA, service worker via `vite-plugin-pwa`. Local store in IndexedDB.
- No special sync endpoint. Every write is an idempotent `PUT` or `DELETE` with a client-generated UUID (ADR-0008), so the client replays its queue one request at a time in the original order (pins before the connections that use them).
- **The last write wins.** There are no version fields. Only the owner can write, so a conflict can only arise when the same user edits from two devices; the later write replaces the earlier one. If that ever hurts, `ETag` and `If-Match` headers can be added without changing the resource shapes.
- Pull is a full project fetch, so deletes need no tombstones.
- PMTiles are fetched by HTTP range and cached by the service worker for viewed regions.
- City search works offline from the city index (compressed NDJSON with ETag) that the app downloads after the first sign-in. The app sends the chosen place in the pin request, so adding a pin needs no connection.
- The SPA is served by the monolith in v1.
