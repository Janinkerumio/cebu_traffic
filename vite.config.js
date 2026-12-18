import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [tailwindcss()],
  optimizeDeps: {
    // Bundle deck.gl together: its shaders break if parts of it load twice.
    include: ['@deck.gl/core', '@deck.gl/extensions', '@deck.gl/layers', '@deck.gl/maplibre'],
  },
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
})
