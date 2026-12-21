import { PlaceRule, ProviderName, TomTomQuery, TomTomVersion } from '../../enums/index.js'
import { Place } from '../../models/Place.js'
import { TomTomClient } from '../common/TomTomClient.js'

// TomTom's shop and office listings, with phone numbers and websites.
export class TomTomPlaces extends TomTomClient {
  #poiUrl
  #nearbyUrl

  constructor({ tomTomKey, poiUrl, nearbyUrl }) {
    super(tomTomKey, TomTomVersion.SEARCH)
    this.#poiUrl = poiUrl
    this.#nearbyUrl = nearbyUrl
  }

  get name() {
    return ProviderName.TOMTOM
  }

  findByName(name, position, radius, signal) {
    return this.#fetchPlaces(`${this.#poiUrl}/${encodeURIComponent(name)}.json`, position, radius, signal)
  }

  findNearby(position, radius, signal) {
    return this.#fetchPlaces(this.#nearbyUrl, position, radius, signal)
  }

  async #fetchPlaces(url, [lon, lat], radius, signal) {
    const { results = [] } = await this.fetchJson(
      url,
      { lat, lon, radius, limit: PlaceRule.LIMIT, language: TomTomQuery.LANGUAGE },
      signal,
    )
    return results.map((result) => Place.fromTomTom(result))
  }
}
