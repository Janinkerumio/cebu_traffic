import { TomTomQuery, TomTomVersion } from '../enums/index.js'
import { Place } from '../models/Place.js'
import { TomTomClient } from './common/TomTomClient.js'

export class SearchService extends TomTomClient {
  #url

  constructor({ tomTomKey, searchUrl }) {
    super(tomTomKey, TomTomVersion.SEARCH)
    this.#url = searchUrl
  }

  // Finds places in Cebu, preferring ones close to `near` ([longitude, latitude]).
  async search(text, near, signal) {
    const [lon, lat] = near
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
    return results.map((result) => new Place(result))
  }
}
