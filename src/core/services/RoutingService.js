import { HttpStatus, Message, TomTomQuery } from '../enums/index.js'
import { Route } from '../models/Route.js'
import { TomTomClient } from './common/TomTomClient.js'

export class RoutingService extends TomTomClient {
  #url

  constructor({ tomTomKey, routingUrl }) {
    super(tomTomKey)
    this.#url = routingUrl
  }

  // Positions are [longitude, latitude].
  async findRoutes(origin, destination, signal) {
    const stops = [origin, destination].map(([lon, lat]) => `${lat},${lon}`).join(':')
    try {
      const { routes } = await this.fetchJson(
        `${this.#url}/${stops}/json`,
        {
          traffic: true,
          travelMode: 'car',
          routeType: 'fastest',
          maxAlternatives: TomTomQuery.MAX_ALTERNATIVES,
          computeTravelTimeFor: 'all',
          sectionType: 'traffic',
          instructionsType: 'text',
          language: TomTomQuery.LANGUAGE,
        },
        signal,
      )
      return routes.map((route) => new Route(route))
    } catch (error) {
      // TomTom answers 400 when no road connects the two places.
      if (error.status === HttpStatus.BAD_REQUEST) {
        throw new Error(Message.NO_ROUTE, { cause: error })
      }
      throw error
    }
  }
}
