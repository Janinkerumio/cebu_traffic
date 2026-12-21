import { PlaceRule, TomTomQuery, TomTomVersion } from '../enums/index.js'
import { Place } from '../models/Place.js'
import { RecentCache } from '../utils/RecentCache.js'
import { TomTomClient } from './common/TomTomClient.js'

// Finds addresses and contact details for places clicked on the map.
export class PlaceService extends TomTomClient {
  #poiUrl
  #nearbyUrl
  #recent = new RecentCache(TomTomQuery.CACHE_LIMIT) // 'name|position' → details

  constructor({ tomTomKey, poiUrl, nearbyUrl }) {
    super(tomTomKey, TomTomVersion.SEARCH)
    this.#poiUrl = poiUrl
    this.#nearbyUrl = nearbyUrl
  }

  // Returns a place with more details, or the same place when nothing is listed nearby.
  // A place opened again uses what was found the first time.
  async findDetails(place, signal) {
    const key = `${place.name}|${place.position.join(',')}`
    if (!this.#recent.has(key)) {
      const match = place.category ? await this.#findListing(place, signal) : undefined
      const nearest = match ? undefined : await this.#findNearest(place.position, signal)
      this.#recent.set(key, { match, nearest })
    }
    return place.withDetails(this.#recent.get(key))
  }

  // The map and TomTom are separate databases, so only accept the same name close by.
  // TomTom often adds a branch: "Mazda Cebu" is listed as "Mazda Cebu Mabolo Branch".
  async #findListing({ name, position }, signal) {
    const url = `${this.#poiUrl}/${encodeURIComponent(name)}.json`
    const places = await this.#fetchPlaces(url, position, PlaceRule.SAME_PLACE_METERS, signal)
    const wanted = this.#simplify(name)
    const sameName = places.find((place) => this.#simplify(place.name) === wanted)
    const [branch] = places
      .filter(({ distance }) => distance <= PlaceRule.SAME_BRANCH_METERS)
      .filter((place) => wanted && this.#simplify(place.name).startsWith(wanted))
      .sort((a, b) => a.distance - b.distance)
    return sameName ?? branch
  }

  async #findNearest(position, signal) {
    const [nearest] = await this.#fetchPlaces(
      this.#nearbyUrl,
      position,
      PlaceRule.NEARBY_METERS,
      signal,
    )
    return nearest
  }

  async #fetchPlaces(url, [lon, lat], radius, signal) {
    const { results = [] } = await this.fetchJson(
      url,
      { lat, lon, radius, limit: PlaceRule.LIMIT, language: TomTomQuery.LANGUAGE },
      signal,
    )
    return results.map((result) => new Place(result))
  }

  // Ignores capitals, accents and punctuation: "Bo's Coffee" equals "BOS COFFEE".
  #simplify(name) {
    return name
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]/gu, '')
  }
}
