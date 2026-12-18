import { FlowAnimation } from '../../enums/index.js'
import { Geo } from '../../utils/Geo.js'

const { PERIOD_SECONDS, TRAIL_SECONDS, MAX_SPEED_PX, MIN_LEVEL } = FlowAnimation

// A line that pulses travel along, from its first point to its last.
export class PulseTrack {
  #path
  #levels

  // `levels` has the traffic level leading to each point: 1 is free-flowing, 0 is stopped.
  constructor(path, levels) {
    this.#path = path
    this.#levels = levels
  }

  // Cuts the line into pieces that all play in the same short loop. Every piece
  // carries one pulse, so a long line shows many pulses following each other.
  toPulses(metersPerPixel, phase) {
    const times = this.#getArrivalTimes(metersPerPixel, phase)
    const loops = Math.ceil((times.at(-1) + TRAIL_SECONDS) / PERIOD_SECONDS)
    const pulses = []
    for (let loop = 0; loop < loops; loop++) {
      const start = loop * PERIOD_SECONDS
      // Keep the points needed to draw the pulse and its trail during this loop.
      const first = Math.max(0, times.findLastIndex((time) => time <= start - TRAIL_SECONDS))
      const after = times.findIndex((time) => time >= start + PERIOD_SECONDS)
      const end = after === -1 ? times.length : after + 1
      if (end - first < 2) continue
      pulses.push({
        path: this.#path.slice(first, end),
        timestamps: times.slice(first, end).map((time) => time - start),
      })
    }
    return pulses
  }

  // When a pulse reaches each point, in seconds.
  #getArrivalTimes(metersPerPixel, phase) {
    let time = phase
    return this.#path.map((point, i) => {
      if (i > 0) {
        const speed = MAX_SPEED_PX * Math.max(this.#levels[i], MIN_LEVEL) * metersPerPixel
        time += Geo.distance(this.#path[i - 1], point) / speed
      }
      return time
    })
  }
}
