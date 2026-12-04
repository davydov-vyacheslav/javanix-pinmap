/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Injected at build time (Docker build arg APP_VERSION); absent in dev. */
  readonly VITE_APP_VERSION?: string
  /** Set only for the browser harness build (frontend/e2e): the map is exposed on `window.__pinmapMap`. */
  readonly VITE_E2E?: string
}
