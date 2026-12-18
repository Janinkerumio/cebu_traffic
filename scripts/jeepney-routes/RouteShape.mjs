import { JeepneyQuery } from '../../src/enums/transit.js'
import { Geo } from '../../src/utils/Geo.js'

const { DECIMALS, JOIN_METERS, STOP_SPACING_METERS } = JeepneyQuery

// Line helpers shared by every route source.
export class RouteShape {
  static round(value) {
    return Number(value.toFixed(DECIMALS))
  }

  static point([lon, lat]) {
    return [RouteShape.round(lon), RouteShape.round(lat)]
  }

  static length(line) {
    return line.slice(1).reduce((meters, point, index) => meters + Geo.distance(line[index], point), 0)
  }

  // Joins pieces drawn in riding order, where one ends close to where another starts.
  static chain(pieces) {
    const left = [...pieces]
    const chains = []
    while (left.length > 0) {
      const chain = [...left.shift()]
      let joined = true
      while (joined) {
        joined = false
        for (const [index, piece] of left.entries()) {
          if (Geo.distance(chain.at(-1), piece[0]) <= JOIN_METERS) chain.push(...piece.slice(1))
          else if (Geo.distance(piece.at(-1), chain[0]) <= JOIN_METERS) chain.unshift(...piece.slice(0, -1))
          else continue
          left.splice(index, 1)
          joined = true
          break
        }
      }
      chains.push(chain)
    }
    return chains
  }

  // A stop every few hundred meters along the line, for routes mapped without stops.
  static stopsAlong(line) {
    const stops = [{ name: '', position: line[0] }]
    let toNextStop = STOP_SPACING_METERS
    line.slice(1).forEach((point, index) => {
      const start = line[index]
      const meters = Geo.distance(start, point)
      let along = toNextStop
      while (along <= meters) {
        const share = along / meters
        const position = [start[0] + (point[0] - start[0]) * share, start[1] + (point[1] - start[1]) * share]
        stops.push({ name: '', position: RouteShape.point(position) })
        along += STOP_SPACING_METERS
      }
      toNextStop = along - meters
    })
    const last = line.at(-1)
    if (Geo.distance(stops.at(-1).position, last) > STOP_SPACING_METERS / 2) stops.push({ name: '', position: last })
    return stops
  }
}
