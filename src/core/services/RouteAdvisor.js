import { RouteRule } from '../enums/index.js'
import { Recommendation } from '../models/Recommendation.js'

// Picks the route with the lightest traffic, as long as avoiding it is worth the extra time.
export class RouteAdvisor {
  recommend(routes) {
    const byTime = routes.toSorted((a, b) => a.travelSeconds - b.travelSeconds)
    const fastest = byTime[0]

    const [lightest] = byTime
      .filter((route) => this.#isWorthwhile(route, fastest))
      .toSorted((a, b) => a.delaySeconds - b.delaySeconds)
    const best = lightest ?? fastest

    const others = byTime.filter((route) => route !== best)
    return new Recommendation({ routes: [best, ...others], best, fastest })
  }

  // Worth it when the route clearly avoids traffic, adds no more time than it
  // saves in traffic, and isn't a long detour.
  #isWorthwhile(route, fastest) {
    const saved = fastest.delaySeconds - route.delaySeconds
    const extra = route.travelSeconds - fastest.travelSeconds
    return (
      saved > RouteRule.SIMILAR_DELAY_SECONDS &&
      extra <= saved &&
      route.travelSeconds <= fastest.travelSeconds * RouteRule.MAX_DETOUR_RATIO
    )
  }
}
