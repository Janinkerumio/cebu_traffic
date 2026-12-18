import { FlowColor } from '../enums/index.js'
import { PulseTrack } from './common/PulseTrack.js'

// One direction of a stretch of road, with its current traffic speed.
// TomTom lists the points in the direction of travel.
export class TrafficRoad {
  #level

  constructor(path, { relative_speed: level }) {
    this.path = path
    this.#level = level
  }

  // Current speed as a share of the usual free-flowing speed: 1 is clear, near 0 is a standstill.
  get level() {
    return this.#level
  }

  get color() {
    return FlowColor.find(({ maxLevel }) => this.#level <= maxLevel).rgb
  }

  get track() {
    return new PulseTrack(this.path, this.path.map(() => this.#level))
  }
}
