import { HttpStatus, Message, OrsQuery, ProviderName, ProviderProblem } from '../../enums/index.js'
import { Route } from '../../models/Route.js'
import { UserError } from '../../utils/UserError.js'

// Free routing on OpenStreetMap roads, without live traffic, lanes or speed limits.
export class OrsRouting {
  #url
  #key

  constructor({ orsDirectionsUrl, orsKey }) {
    this.#url = orsDirectionsUrl
    this.#key = orsKey
  }

  get name() {
    return ProviderName.ORS
  }

  // Positions are [longitude, latitude]. heading is ignored: these routes are a backup.
  async findRoutes(origin, destination, signal, { isSingle = false } = {}) {
    const body = {
      coordinates: [origin, destination],
      preference: OrsQuery.PREFERENCE,
      language: OrsQuery.LANGUAGE,
      units: OrsQuery.UNITS,
      instructions: true,
      ...(isSingle ? {} : { alternative_routes: OrsQuery.ALTERNATIVES }),
    }
    const response = await fetch(this.#url, {
      method: 'POST',
      headers: { Authorization: this.#key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    })
    // openrouteservice answers 404 when no road is near a point or none connects them.
    if (response.status === HttpStatus.NOT_FOUND) throw new UserError(Message.NO_ROUTE)
    if (!response.ok) throw new Error(`${ProviderProblem.ORS_FAILED} ${response.status}`)
    const { features = [] } = await response.json()
    const now = Date.now()
    return features.map((feature) => Route.fromOrs(feature, now))
  }
}
