// Downloads the outline of Cebu (the province and its three independent cities) from
// OpenStreetMap into public/, for the app to cover everything outside it.
// Run it again to pick up changes: npm run data:area
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { loadEnv } from 'vite'
import { CebuArea } from '../src/enums/region.js'

const env = loadEnv('', process.cwd(), '')
const missing = ['OSM_BOUNDARY_URL', 'VITE_CEBU_AREA_URL'].filter((name) => !env[name])
if (missing.length > 0) throw new Error(`Set ${missing.join(', ')} in .env`)

const round = (value) => Number(value.toFixed(CebuArea.DECIMALS))

async function outline(id) {
  const response = await fetch(env.OSM_BOUNDARY_URL.replace('{id}', id), {
    headers: { 'User-Agent': 'cebu-traffic-data-script' },
  })
  if (!response.ok) throw new Error(`Boundary ${id} answered ${response.status}`)
  const geometry = await response.json()
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  return polygons.map((rings) => rings.map((ring) => ring.map(([lon, lat]) => [round(lon), round(lat)])))
}

const polygons = (await Promise.all(Object.values(CebuArea.OSM_IDS).map(outline))).flat()
const file = `public${env.VITE_CEBU_AREA_URL}`
mkdirSync(dirname(file), { recursive: true })
writeFileSync(
  file,
  JSON.stringify({
    attribution: '© OpenStreetMap contributors (ODbL)',
    type: 'MultiPolygon',
    coordinates: polygons,
  }),
)
console.log(`Saved ${polygons.length} areas to ${file}`)
