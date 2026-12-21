import { TomTomQuery } from '../enums/index.js'
import { RecentCache } from '../utils/RecentCache.js'
import { FallbackChain } from './common/FallbackChain.js'
import { PhotonSearch } from './SearchService/PhotonSearch.js'
import { TomTomSearch } from './SearchService/TomTomSearch.js'

// Finds places in Cebu: TomTom first, then Photon when TomTom isn't working.
export class SearchService {
  #providers
  #recent = new RecentCache(TomTomQuery.CACHE_LIMIT) // 'text|near' → places

  constructor(environment) {
    const providers = [new TomTomSearch(environment)]
    if (environment.photonSearchUrl) providers.push(new PhotonSearch(environment))
    this.#providers = new FallbackChain(providers)
  }

  // Prefers places close to `near` ([longitude, latitude]). The same words near the same
  // spot, such as after deleting a letter and typing it again, give the answer from before.
  async search(text, near, signal) {
    const [lon, lat] = near
    const key = `${text.toLowerCase()}|${lat.toFixed(2)},${lon.toFixed(2)}`
    if (this.#recent.has(key)) return this.#recent.get(key)
    const places = await this.#providers.run((provider) => provider.search(text, near, signal), signal)
    this.#recent.set(key, places)
    return places
  }
}
