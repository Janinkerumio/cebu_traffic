import { HttpStatus, Message, ProviderName, RouteQuery, TomTomQuery, TomTomVersion } from '../../enums/index.js'
import { Route } from '../../models/Route.js'
import { UserError } from '../../utils/UserError.js'
import { TomTomClient } from '../common/TomTomClient.js'

// Routes with live traffic, lanes and speed limits.
export class TomTomRouting extends TomTomClient {
  #url

  constructor({ tomTomKey, routingUrl }) {
    super(tomTomKey, TomTomVersion.ROUTING)
    this.#url = routingUrl
  }

  get name() {
    return ProviderName.TOMTOM
  }

  async findRoutes(origin, destination, signal, { heading = null, isSingle = false } = {}) {
    const stops = [origin, destination].map(([lon, lat]) => `${lat},${lon}`).join(':')
    try {
      const { routes } = await this.fetchJson(
        `${this.#url}/${stops}/json`,
        {
          ...this.#settings,
          maxAlternatives: isSingle ? 0 : TomTomQuery.MAX_ALTERNATIVES,
          ...this.#heading(heading),
        },
        signal,
      )
      return routes.map((route) => Route.fromTomTom(route))
    } catch (error) {
      this.#explain(error)
    }
  }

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
          ...this.#heading(heading),
        },
        // TomTom rebuilds the path from these points, so its time is for the same roads.
        { supportingPoints: path.map(([longitude, latitude]) => ({ latitude, longitude })) },
        signal,
      )
      const [current, ...faster] = routes.map((route) => Route.fromTomTom(route))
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

  #heading(heading) {
    return heading === null ? {} : { vehicleHeading: Math.round(heading) % 360 }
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
