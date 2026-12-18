// Downloads Metro Cebu's jeepney routes from OpenStreetMap, Lugar Lang, Lugar.ph and the Cebu
// Jeepney Routes site, keeps the best line for each jeepney code and saves them in public/, for the app to load.
// Run it again to pick up changes: npm run data:jeepneys
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { loadEnv } from 'vite'
import { LugarLangSource } from './jeepney-routes/LugarLangSource.mjs'
import { LugarSource } from './jeepney-routes/LugarSource.mjs'
import { OsmSource } from './jeepney-routes/OsmSource.mjs'
import { RouteMerger } from './jeepney-routes/RouteMerger.mjs'
import { WeeblySource } from './jeepney-routes/WeeblySource.mjs'

const env = loadEnv('', process.cwd(), '')
const NEEDED = ['OVERPASS_URL', 'LUGAR_LANG_ROUTES_URL', 'LUGAR_ROUTES_URL', 'WEEBLY_ROUTES_URL', 'MY_MAPS_MSID_KML_URL', 'MY_MAPS_MID_KML_URL', 'VITE_JEEPNEY_ROUTES_URL']
const missing = NEEDED.filter((name) => !env[name])
if (missing.length > 0) throw new Error(`Set ${missing.join(', ')} in .env`)

const [osm, lugarLang, lugar, weebly] = await Promise.all([
  new OsmSource(env.OVERPASS_URL).load(),
  new LugarLangSource(env.LUGAR_LANG_ROUTES_URL).load(),
  new LugarSource(env.LUGAR_ROUTES_URL).load(),
  new WeeblySource(env.WEEBLY_ROUTES_URL, { msid: env.MY_MAPS_MSID_KML_URL, mid: env.MY_MAPS_MID_KML_URL }).load(),
])
const merger = new RouteMerger()
const routes = merger.merge({ osm: osm.routes, lugarLang, weebly, lugar })

const file = `public${env.VITE_JEEPNEY_ROUTES_URL}`
mkdirSync(dirname(file), { recursive: true })
writeFileSync(
  file,
  JSON.stringify({
    attribution: [
      '© OpenStreetMap contributors (ODbL)',
      'Lugar Lang routes (ODbL)',
      'Lugar.ph routes (ODbL)',
      'Cebu Jeepney Routes, cebujeepneys.weebly.com (CC BY-NC 3.0)',
    ],
    updated: osm.updated ?? new Date().toISOString(),
    routes,
  }),
)
console.log(`Saved ${routes.length} routes to ${file}:`, merger.count(routes))
