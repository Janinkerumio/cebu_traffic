import { RideTraffic } from '../../enums/index.js'
import { Geo } from '../../utils/Geo.js'

const { FREE_FLOW_SPEED_MPS, MIN_LEVEL, SAMPLE_METERS } = RideTraffic

// Times jeepney rides from the traffic on each route's own roads. Where TomTom has no
// traffic, such as side streets, it uses the speed estimated for the whole trip.
export class RideTimer {
  #grid
  #speed
  #timings = new Map()

  // grid: a TrafficGrid, or null without traffic. speed: the trip's estimate, in m/s.
  constructor(grid, speed) {
    this.#grid = grid
    this.#speed = speed
  }

  // seconds: riding time. level: the average traffic on the roads with traffic, or null.
  ride({ route, board, alight }) {
    const timing = this.#timingOf(route)
    const at = (list, stop) => list[stop.index]
    const trafficMeters = at(timing.trafficMeters, alight) - at(timing.trafficMeters, board)
    return {
      seconds: at(timing.seconds, alight) - at(timing.seconds, board),
      level: trafficMeters > 0 ? (at(timing.levelMeters, alight) - at(timing.levelMeters, board)) / trafficMeters : null,
    }
  }

  // Running totals from the first stop, so any ride is one subtraction.
  #timingOf(route) {
    if (this.#timings.has(route)) return this.#timings.get(route)
    const timing = { seconds: [0], trafficMeters: [0], levelMeters: [0] }
    for (const stop of route.stops.slice(1)) {
      const leg = this.#time(route.roadToStop(stop))
      timing.seconds.push(timing.seconds.at(-1) + leg.seconds)
      timing.trafficMeters.push(timing.trafficMeters.at(-1) + leg.trafficMeters)
      timing.levelMeters.push(timing.levelMeters.at(-1) + leg.levelMeters)
    }
    this.#timings.set(route, timing)
    return timing
  }

  #time(road) {
    const leg = { seconds: 0, trafficMeters: 0, levelMeters: 0 }
    road.slice(1).forEach((end, index) => {
      const start = road[index]
      const meters = Geo.distance(start, end)
      if (meters === 0) return
      const bearing = Geo.bearing(start, end)
      const samples = Math.ceil(meters / SAMPLE_METERS)
      for (let sample = 0; sample < samples; sample++) {
        const share = (sample + 0.5) / samples
        const point = [start[0] + (end[0] - start[0]) * share, start[1] + (end[1] - start[1]) * share]
        const level = this.#grid?.levelAt(point, bearing) ?? null
        const part = meters / samples
        leg.seconds += part / this.#speedFor(level)
        if (level !== null) {
          leg.trafficMeters += part
          leg.levelMeters += part * level
        }
      }
    })
    return leg
  }

  #speedFor(level) {
    if (level === null) return this.#speed
    return FREE_FLOW_SPEED_MPS * Math.max(MIN_LEVEL, Math.min(1, level))
  }
}
