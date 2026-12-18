import { JeepneyRoute } from '../models/JeepneyRoute.js'

// Loads the jeepney routes saved by scripts/fetch-jeepney-routes.mjs, once.
export class JeepneyService {
  #url
  #routes = null

  constructor({ jeepneyRoutesUrl }) {
    this.#url = jeepneyRoutesUrl
  }

  async load() {
    this.#routes ??= this.#fetch().catch((error) => {
      this.#routes = null // try again next time
      throw error
    })
    return this.#routes
  }

  async #fetch() {
    const response = await fetch(this.#url)
    if (!response.ok) throw new Error(`the route file returned ${response.status}.`)
    const { routes } = await response.json()
    return routes.filter((route) => route.stops.length > 1).map((route) => new JeepneyRoute(route))
  }
}
