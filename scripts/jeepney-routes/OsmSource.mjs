import { JeepneyQuery, JeepneySource } from '../../src/enums/transit.js'
import { PoliteFetch } from './PoliteFetch.mjs'
import { RouteShape } from './RouteShape.mjs'

const { BOUNDS, ROUTE_TYPES, STOP_ROLES, TIMEOUT_SECONDS } = JeepneyQuery

// Jeepney and bus routes from OpenStreetMap, one per direction, with their mapped stops.
export class OsmSource {
  #url

  constructor(url) {
    this.#url = url
  }

  async load() {
    const query = `
      [out:json][timeout:${TIMEOUT_SECONDS}];
      relation["type"="route"]["route"~"^(${ROUTE_TYPES})$"](${BOUNDS.join(',')})->.routes;
      .routes out geom;
      node(r.routes);
      out;
    `
    const response = await PoliteFetch.fetch(this.#url, { method: 'POST', body: new URLSearchParams({ data: query }) })
    const { elements, osm3s } = await response.json()

    const nodes = new Map(
      elements.filter(({ type }) => type === 'node').map(({ id, tags = {} }) => [id, tags]),
    )
    const routes = elements
      .filter(({ type }) => type === 'relation')
      .map((relation) => this.#toRoute(relation, nodes))
      .filter(({ lines }) => lines.length > 0)
    return { routes, updated: osm3s?.timestamp_osm_base }
  }

  #toRoute({ id, tags, members }, nodes) {
    const ways = members.filter((member) => member.type === 'way' && member.geometry && !member.role)
    const stops = members
      .filter((member) => member.type === 'node' && STOP_ROLES.includes(member.role))
      .map((member) => ({ name: nodes.get(member.ref)?.name ?? '', position: RouteShape.point([member.lon, member.lat]) }))
    return {
      id: `osm-${id}`,
      ref: tags.ref ?? '',
      name: tags.name ?? '',
      from: tags.from ?? '',
      to: tags.to ?? '',
      source: JeepneySource.OSM,
      lines: this.#joinLines(ways),
      stops,
    }
  }

  // Joins ways that continue each other, so a route is a few long lines, not hundreds.
  #joinLines(ways) {
    const lines = []
    const sameAs = (a, b) => a[0] === b[0] && a[1] === b[1]
    for (const way of ways) {
      const points = way.geometry.map(({ lon, lat }) => RouteShape.point([lon, lat]))
      const last = lines.at(-1)
      if (last && sameAs(last.at(-1), points[0])) last.push(...points.slice(1))
      else if (last && sameAs(last.at(-1), points.at(-1))) last.push(...points.reverse().slice(1))
      else lines.push(points)
    }
    return lines.filter((line) => line.length > 1)
  }
}
