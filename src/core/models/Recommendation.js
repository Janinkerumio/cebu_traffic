import { Message, Time } from '../enums/index.js'
import { Format } from '../utils/Format.js'

// The routes to show, with the suggested one first and the reason for choosing it.
export class Recommendation {
  constructor({ routes, best, fastest }) {
    this.routes = routes
    this.best = best
    this.fastest = fastest
  }

  get reason() {
    if (!this.best.hasLiveTraffic) return Message.ROUTES_WITHOUT_TRAFFIC
    if (this.routes.length === 1) return 'This is the only route found right now.'
    if (this.best === this.fastest) return 'Fastest route. No lighter route is worth the extra time right now.'

    const saved = Format.duration(this.fastest.delaySeconds - this.best.delaySeconds)
    const extraSeconds = this.best.travelSeconds - this.fastest.travelSeconds
    const cost =
      extraSeconds < Time.SECONDS_PER_MINUTE
        ? 'and takes about as long'
        : `but takes ${Format.duration(extraSeconds)} longer overall`
    return `Spends ${saved} less in traffic than the fastest route, ${cost}.`
  }
}
