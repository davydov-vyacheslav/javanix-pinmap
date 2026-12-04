/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The app is reached on its own origin; in development the Vite server proxies what the Ingress routes:
// /api and /oauth2 to the app (bootRun on the host), /tiles to the tiles nginx behind the portal's k3d Ingress.
const TILES = process.env.PINMAP_TILES_PROXY ?? 'http://pinmap.localhost:9000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    // MapLibre starts its worker from a file next to its module; pre-bundling would move the module away from it.
    exclude: ['maplibre-gl'],
  },
  server: {
    proxy: {
      '/oauth2': 'http://localhost:8080',
      '/api': 'http://localhost:8080',
      '/actuator': 'http://localhost:8080',
      '/tiles': { target: TILES, changeOrigin: true },
    },
  },
  build: { outDir: 'dist', target: 'es2023' },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
