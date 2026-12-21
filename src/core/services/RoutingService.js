import { HttpStatus, Message, RouteQuery, TomTomQuery, TomTomVersion } from '../enums/index.js'
import { Route } from '../models/Route.js'
import { UserError } from '../utils/UserError.js'
import { TomTomClient } from './common/TomTomClient.js'

export class RoutingService extends TomTomClient {
  #url

  constructor({ tomTomKey, routingUrl }) {
    super(tomTomKey, TomTomVersion.ROUTING)
    this.#url = routingUrl
  }

  // Positions are [longitude, latitude]. heading: the way the driver is going, in degrees
  // from north, so the route starts that way instead of with a U-turn.
  // isSingle: just the best route, which comes faster, such as when rerouting a driver.
  async findRoutes(origin, destination, signal, { heading = null, isSingle = false } = {}) {
    const stops = [origin, destination].map(([lon, lat]) => `${lat},${lon}`).join(':')
    try {
      const { routes } = await this.fetchJson(
        `${this.#url}/${stops}/json`,
        {
          ...this.#settings,
          maxAlternatives: isSingle ? 0 : TomTomQuery.MAX_ALTERNATIVES,
          ...(heading === null ? {} : { vehicleHeading: Math.round(heading) % 360 }),
        },
        signal,
      )
      return routes.map((route) => new Route(route))
    } catch (error) {
      this.#explain(error)
    }
  }

  // Checks a route being driven against live traffic. path: what is left of it, from where
  // the driver is to the destination. Gives { current, faster }: the same path with its
  // time now, and any routes TomTom finds faster than it, quickest first.
  async checkRoute(path, signal, { heading = null } = {}) {
    const ends = [path[0], path.at(-1)].map(([lon, lat]) => `${lat},${lon}`).join(':')
    try {
      const { routes } = await this.postJson(
        `${this.#url}/${ends}/json`,
        {
          ...this.#settings,
          maxAlternatives: TomTomQuery.MAX_ALTERNATIVES,
          alternativeType: TomTomQuery.BETTER_ROUTE,
          minDeviationDistance: 0, // a faster route may leave this one straight away
          ...(heading === null ? {} : { vehicleHeading: Math.round(heading) % 360 }),
        },
        // TomTom rebuilds the path from these points, so its time is for the same roads.
        { supportingPoints: path.map(([longitude, latitude]) => ({ latitude, longitude })) },
        signal,
      )
      const [current, ...faster] = routes.map((route) => new Route(route))
      return { current, faster: faster.sort((a, b) => a.travelSeconds - b.travelSeconds) }
    } catch (error) {
      this.#explain(error)
    }
  }

  // Sent with every request: live traffic, by car, the fastest way, with turn-by-turn steps.
  get #settings() {
    return {
      traffic: RouteQuery.TRAFFIC,
      travelMode: RouteQuery.TRAVEL_MODE,
      routeType: RouteQuery.ROUTE_TYPE,
      sectionType: RouteQuery.SECTION_TYPES,
      instructionsType: RouteQuery.INSTRUCTIONS_TYPE,
      guidanceVersion: RouteQuery.GUIDANCE_VERSION,
      instructionPhonetics: RouteQuery.INSTRUCTION_PHONETICS,
      language: TomTomQuery.LANGUAGE,
    }
  }

  // Always throws: a clearer error when no road connects the places.
  #explain(error) {
    // TomTom answers 400 when no road connects the two places.
    if (error.status === HttpStatus.BAD_REQUEST) {
      throw new UserError(Message.NO_ROUTE, { cause: error })
    }
    throw error
  }
}
