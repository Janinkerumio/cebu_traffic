import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [tailwindcss()],
  build: {
    // One page per version: v1 at /, v2 at /v2/. The dev server finds them by itself.
    rolldownOptions: {
      input: {
        v1: fileURLToPath(new URL('./index.html', import.meta.url)),
        v2: fileURLToPath(new URL('./v2/index.html', import.meta.url)),
      },
    },
  },
  optimizeDeps: {
    // Bundle deck.gl together: its shaders break if parts of it load twice.
    include: ['@deck.gl/core', '@deck.gl/extensions', '@deck.gl/layers', '@deck.gl/maplibre'],
  },
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
})
