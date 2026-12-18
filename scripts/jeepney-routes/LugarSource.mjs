import { JeepneySource } from '../../src/enums/transit.js'
import { RouteShape } from './RouteShape.mjs'

// Lugar.ph's Cebu lines: each is one round trip, from OpenStreetMap or the 2017 government map.
export class LugarSource {
  #url

  constructor(url) {
    this.#url = url
  }

  async load() {
    const response = await fetch(this.#url)
    if (!response.ok) throw new Error(`Lugar.ph answered ${response.status}`)
    const { features } = await response.json()
    return features
      .filter(({ geometry }) => geometry?.type === 'LineString')
      .map(({ properties, geometry }) => this.#toRoute(properties, geometry.coordinates.map(RouteShape.point)))
  }

  #toRoute({ id, number, name, status, anchors = [] }, line) {
    return {
      id: `lugar-${id}`,
      ref: number,
      name: `${number}: ${name}`,
      from: anchors[0]?.name ?? '',
      to: anchors.at(-1)?.name ?? '',
      source: status === 'osm_route_relation' ? JeepneySource.LUGAR : JeepneySource.DOTC,
      lines: [line],
      stops: RouteShape.stopsAlong(line),
    }
  }
}
