import { JeepneySource } from '../../src/enums/transit.js'
import { PoliteFetch } from './PoliteFetch.mjs'
import { RouteShape } from './RouteShape.mjs'

const ROAD_SNAPPED = 'osrm' // a line drawn along roads through reported places, not mapped on OSM

// Lugar Lang's Cebu routes: one line per direction, cleaned up from OpenStreetMap, plus a few
// modern jeepney routes drawn from news and rider reports, such as 42E Talisay – IT Park.
export class LugarLangSource {
  #url

  constructor(url) {
    this.#url = url
  }

  async load() {
    const response = await PoliteFetch.fetch(this.#url)
    const { routes } = await response.json()
    return routes.flatMap((route) => route.directions.map((direction) => this.#toRoute(route, direction)))
  }

  #toRoute({ code, name }, { id, headsign, path_source: pathSource, path, stops, waypoints }) {
    // Lugar Lang lists points as [lat, lng].
    const line = path.map(([lat, lng]) => RouteShape.point([lng, lat]))
    const toStop = ({ name: stopName, lat, lng }) => ({ name: stopName, position: RouteShape.point([lng, lat]) })
    return {
      id: `lugar-lang-${id}`,
      ref: code,
      name: `${code}: ${name} (${headsign})`,
      from: waypoints[0]?.name ?? '',
      to: waypoints.at(-1)?.name ?? '',
      source: pathSource === ROAD_SNAPPED ? JeepneySource.REPORTED : JeepneySource.LUGAR_LANG,
      lines: [line],
      stops: stops.length > 1 ? stops.map(toStop) : RouteShape.stopsAlong(line),
    }
  }
}
