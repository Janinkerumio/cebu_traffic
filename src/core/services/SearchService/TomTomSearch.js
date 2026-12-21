import { ProviderName, TomTomQuery, TomTomVersion } from '../../enums/index.js'
import { Place } from '../../models/Place.js'
import { TomTomClient } from '../common/TomTomClient.js'

// Finds places in Cebu with TomTom, which lists the most shops and offices.
export class TomTomSearch extends TomTomClient {
  #url

  constructor({ tomTomKey, searchUrl }) {
    super(tomTomKey, TomTomVersion.SEARCH)
    this.#url = searchUrl
  }

  get name() {
    return ProviderName.TOMTOM
  }

  async search(text, [lon, lat], signal) {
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
    return results.map((result) => Place.fromTomTom(result))
  }
}
