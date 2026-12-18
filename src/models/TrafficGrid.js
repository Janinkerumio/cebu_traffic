import { RideTraffic } from '../enums/index.js'
import { Geo } from '../utils/Geo.js'

const { GRID_DEGREES, MATCH_METERS, MATCH_DEGREES } = RideTraffic

// TomTom's traffic roads sorted into small cells, to find the traffic at any point quickly.
export class TrafficGrid {
  #cells = new Map()

  constructor(roads) {
    for (const road of roads) {
      road.path.slice(1).forEach((end, index) => {
        const start = road.path[index]
        const piece = { start, end, bearing: Geo.bearing(start, end), level: road.level }
        for (const key of this.#keysAlong(start, end)) {
          if (!this.#cells.has(key)) this.#cells.set(key, [])
          this.#cells.get(key).push(piece)
        }
      })
    }
  }

  // The traffic level on the road at a point, going one way, or null when TomTom has none.
  levelAt(point, bearing) {
    let best = null
    let bestMeters = MATCH_METERS
    for (const piece of this.#nearby(point)) {
      if (Geo.turn(piece.bearing, bearing) > MATCH_DEGREES) continue
      const meters = Geo.distanceToLine(point, [piece.start, piece.end])
      if (meters <= bestMeters) {
        best = piece
        bestMeters = meters
      }
    }
    return best?.level ?? null
  }

  #nearby([lon, lat]) {
    const [x, y] = this.#cellOf([lon, lat])
    const pieces = new Set()
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const piece of this.#cells.get(`${x + dx},${y + dy}`) ?? []) pieces.add(piece)
      }
    }
    return pieces
  }

  // Every cell a straight piece of road passes through.
  #keysAlong(start, end) {
    const steps = Math.ceil(Math.max(Math.abs(end[0] - start[0]), Math.abs(end[1] - start[1])) / (GRID_DEGREES / 2))
    const keys = new Set()
    for (let step = 0; step <= steps; step++) {
      const share = steps === 0 ? 0 : step / steps
      const point = [start[0] + (end[0] - start[0]) * share, start[1] + (end[1] - start[1]) * share]
      keys.add(this.#cellOf(point).join(','))
    }
    return keys
  }

  #cellOf([lon, lat]) {
    return [Math.floor(lon / GRID_DEGREES), Math.floor(lat / GRID_DEGREES)]
  }
}
