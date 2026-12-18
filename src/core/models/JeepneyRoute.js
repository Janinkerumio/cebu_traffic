import { JeepneyRule } from '../enums/index.js'
import { Geo } from '../utils/Geo.js'

const { ROAD_SEARCH_FACTOR, ROAD_SEARCH_EXTRA_METERS } = JeepneyRule

// One jeepney or bus route: one direction, or a round trip for hand-drawn maps.
export class JeepneyRoute {
  #path
  #pathIndexes = null

  constructor({ id, ref, name, from, to, source, lines, stops }) {
    this.id = id
    this.ref = ref
    this.name = name
    this.from = from
    this.to = to
    this.source = source // a JeepneySource
    this.#path = lines.flat()
    // Stops in riding order, each with its distance from the first stop.
    let meters = 0
    this.stops = stops.map((stop, index) => {
      if (index > 0) meters += Geo.distance(stops[index - 1].position, stop.position)
      return { ...stop, index, meters }
    })
  }

  // The short name on the jeepney's sign, such as 17B.
  get label() {
    return this.ref || this.name.split(':')[0].trim() || 'Jeepney'
  }

  get title() {
    return this.name || `Jeepney ${this.ref}`
  }

  stopsNear(position, maxMeters) {
    return this.stops
      .map((stop) => ({ stop, meters: Geo.distance(position, stop.position) }))
      .filter(({ meters }) => meters <= maxMeters)
  }

  // The road between two stops. Falls back to straight lines between the stops when the
  // mapped road runs the other way.
  rideBetween(board, alight) {
    const from = this.#pathIndexOf(board)
    const to = this.#pathIndexOf(alight)
    const road =
      from < to
        ? this.#path.slice(from, to + 1)
        : this.stops.slice(board.index, alight.index + 1).map(({ position }) => position)
    return [board.position, ...road, alight.position]
  }

  // The road from the stop before this one to this one.
  roadToStop(stop) {
    return this.rideBetween(this.stops[stop.index - 1], stop)
  }

  #pathIndexOf(stop) {
    this.#pathIndexes ??= this.#matchStops()
    return this.#pathIndexes[stop.index]
  }

  // Where each stop is on the road, searching only ahead of the stop before it. Round trips
  // use the same road both ways, and the nearest point could be on the way back.
  #matchStops() {
    const path = this.#path
    let from = 0
    return this.stops.map((stop, index) => {
      const previous = this.stops[index - 1]
      const reach = previous
        ? Geo.distance(previous.position, stop.position) * ROAD_SEARCH_FACTOR + ROAD_SEARCH_EXTRA_METERS
        : Infinity
      let best = from
      let travelled = 0
      for (let point = from; point < path.length; point++) {
        if (point > from) travelled += Geo.distance(path[point - 1], path[point])
        if (travelled > reach) break
        if (Geo.distance(path[point], stop.position) < Geo.distance(path[best], stop.position)) best = point
      }
      from = best
      return best
    })
  }
}
