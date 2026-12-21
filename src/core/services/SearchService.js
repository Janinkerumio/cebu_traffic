import { TomTomQuery, TomTomVersion } from '../enums/index.js'
import { Place } from '../models/Place.js'
import { RecentCache } from '../utils/RecentCache.js'
import { TomTomClient } from './common/TomTomClient.js'

export class SearchService extends TomTomClient {
  #url
  #recent = new RecentCache(TomTomQuery.CACHE_LIMIT) // 'text|near' → places

  constructor({ tomTomKey, searchUrl }) {
    super(tomTomKey, TomTomVersion.SEARCH)
    this.#url = searchUrl
  }

  // Finds places in Cebu, preferring ones close to `near` ([longitude, latitude]).
  // The same words near the same spot, such as after deleting a letter and typing it
  // again, give the answer remembered from before.
  async search(text, near, signal) {
    const [lon, lat] = near
    const key = `${text.toLowerCase()}|${lat.toFixed(2)},${lon.toFixed(2)}`
    if (this.#recent.has(key)) return this.#recent.get(key)
    const { results = [] } = await this.fetchJson(
      `${this.#url}/${encodeURIComponent(text)}.json`,
      {
        typeahead: true,
        limit: TomTomQuery.SEARCH_LIMIT,
        countrySet: TomTomQuery.COUNTRY,
        topLeft: TomTomQuery.SEARCH_TOP_LEFT,
        btmRight: TomTomQuery.SEARCH_BOTTOM_RIGHT,
        language: TomTomQuery.LANGUAGE,
        lat,
        lon,
      },
      signal,
    )
    const places = results.map((result) => new Place(result))
    this.#recent.set(key, places)
    return places
  }
}
