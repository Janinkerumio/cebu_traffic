import { FallbackChain } from './common/FallbackChain.js'
import { OrsRouting } from './RoutingService/OrsRouting.js'
import { TomTomRouting } from './RoutingService/TomTomRouting.js'

// Finds driving routes: TomTom with live traffic first, then openrouteservice (roads only)
// when TomTom isn't working.
export class RoutingService {
  #tomTom
  #providers

  constructor(environment) {
    this.#tomTom = new TomTomRouting(environment)
    const providers = [this.#tomTom]
    if (environment.orsDirectionsUrl && environment.orsKey) providers.push(new OrsRouting(environment))
    this.#providers = new FallbackChain(providers)
  }

  // Positions are [longitude, latitude]. heading: the way the driver is going, in degrees
  // from north, so the route starts that way instead of with a U-turn.
  // isSingle: just the best route, which comes faster, such as when rerouting a driver.
  findRoutes(origin, destination, signal, options = {}) {
    return this.#providers.run(
      (provider) => provider.findRoutes(origin, destination, signal, options),
      signal,
    )
  }

  // Checks a route being driven against live traffic. path: what is left of it, from where
  // the driver is to the destination. Gives { current, faster }: the same path with its
  // time now, and any routes TomTom finds faster than it, quickest first. TomTom only:
  // the backup router doesn't know traffic, so it can't find a faster way.
  checkRoute(path, signal, options = {}) {
    return this.#tomTom.checkRoute(path, signal, options)
  }
}
