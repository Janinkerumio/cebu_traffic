import { CebuArea, GeoJsonType } from '../enums/index.js'
import { Geo } from '../utils/Geo.js'

// Knows Cebu's outline, saved by scripts/fetch-cebu-area.mjs, to keep the app inside it.
// Until the outline loads, Cebu's rectangle stands in for it.
export class RegionService {
  #url
  #polygons = null
  #loading = null

  constructor({ cebuAreaUrl }) {
    this.#url = cebuAreaUrl
  }

  get isLoaded() {
    return this.#polygons !== null
  }

  async load() {
    this.#loading ??= this.#fetch().catch((error) => {
      this.#loading = null // try again next time
      throw error
    })
    return this.#loading
  }

  contains(position) {
    if (!Geo.isInside(position, CebuArea.BOUNDS)) return false
    return this.#polygons?.some((polygon) => Geo.isInPolygon(position, polygon)) ?? true
  }

  // Everything but Cebu, for covering the rest of the map: the world with Cebu cut out.
  get outside() {
    const holes = (this.#polygons ?? []).map(([outer]) => outer)
    return { type: GeoJsonType.POLYGON, coordinates: [CebuArea.WORLD, ...holes] }
  }

  async #fetch() {
    const response = await fetch(this.#url)
    if (!response.ok) throw new Error(`the Cebu outline returned ${response.status}.`)
    const { coordinates } = await response.json()
    this.#polygons = coordinates
  }
}
