import { PlaceRule, TomTomQuery } from '../enums/index.js'
import { RecentCache } from '../utils/RecentCache.js'
import { FallbackChain } from './common/FallbackChain.js'
import { PhotonPlaces } from './PlaceService/PhotonPlaces.js'
import { TomTomPlaces } from './PlaceService/TomTomPlaces.js'

// Finds addresses and contact details for places clicked on the map: TomTom first,
// then Photon when TomTom isn't working.
export class PlaceService {
  #providers
  #recent = new RecentCache(TomTomQuery.CACHE_LIMIT) // 'name|position' → details

  constructor(environment) {
    const providers = [new TomTomPlaces(environment)]
    if (environment.photonSearchUrl && environment.photonReverseUrl) {
      providers.push(new PhotonPlaces(environment))
    }
    this.#providers = new FallbackChain(providers)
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

  // The map and the listings are separate databases, so only accept the same name close by.
  // Listings often add a branch: "Mazda Cebu" is listed as "Mazda Cebu Mabolo Branch".
  async #findListing({ name, position }, signal) {
    const places = await this.#providers.run(
      (provider) => provider.findByName(name, position, PlaceRule.SAME_PLACE_METERS, signal),
      signal,
    )
    const wanted = this.#simplify(name)
    const sameName = places.find((place) => this.#simplify(place.name) === wanted)
    const [branch] = places
      .filter(({ distance }) => distance <= PlaceRule.SAME_BRANCH_METERS)
      .filter((place) => wanted && this.#simplify(place.name).startsWith(wanted))
      .sort((a, b) => a.distance - b.distance)
    return sameName ?? branch
  }

  async #findNearest(position, signal) {
    const [nearest] = await this.#providers.run(
      (provider) => provider.findNearby(position, PlaceRule.NEARBY_METERS, signal),
      signal,
    )
    return nearest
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
