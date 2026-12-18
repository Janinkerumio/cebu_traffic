import { JeepneyQuery, JeepneySource } from '../../src/enums/transit.js'
import { RouteShape } from './RouteShape.mjs'

const { CODE, MIN_OSM_DIRECTIONS } = JeepneyQuery

// Keeps one source for each jeepney code, the first of these that has the line:
// 1. OpenStreetMap, when both ways have mapped stops
// 2. Lugar Lang's cleaned-up OpenStreetMap lines, when both ways have stops
// 3. the hand-drawn Cebu Jeepney Routes map
// 4. any other Lugar Lang line, including those drawn from news and rider reports
// 5. Lugar.ph, mostly the 2017 government map
// 6. whatever OpenStreetMap has
export class RouteMerger {
  merge({ osm, lugarLang, weebly, lugar }) {
    const byCode = (routes) => Map.groupBy(routes, (route) => this.#code(route))
    const sources = { osm: byCode(osm), lugarLang: byCode(lugarLang), weebly: byCode(weebly), lugar: byCode(lugar) }
    const codes = new Set(Object.values(sources).flatMap((routes) => [...routes.keys()]))
    codes.delete(null)

    const merged = [...this.#uncoded(sources)]
    for (const code of codes) merged.push(...this.#best(code, sources))
    return merged.sort((a, b) => a.ref.localeCompare(b.ref, 'en', { numeric: true }))
  }

  // How many routes came from each source.
  count(routes) {
    return Object.fromEntries(
      Object.values(JeepneySource).map((source) => [source, routes.filter((route) => route.source === source).length]),
    )
  }

  #best(code, sources) {
    const get = (source) => sources[source].get(code) ?? []
    const withStops = (routes) => routes.filter(({ stops }) => stops.length > 1)
    const osm = withStops(get('osm'))
    const cleaned = withStops(get('lugarLang').filter(({ source }) => source === JeepneySource.LUGAR_LANG))
    const choices = [
      osm.length >= MIN_OSM_DIRECTIONS ? osm : [],
      cleaned.length >= MIN_OSM_DIRECTIONS ? cleaned : [],
      get('weebly'),
      get('lugarLang'),
      get('lugar'),
      osm,
      get('osm').filter(({ lines }) => lines.length === 1).map((route) => this.#withStops(route)),
    ]
    return choices.find((routes) => routes.length > 0) ?? []
  }

  // Buses and lines without a jeepney code, such as CEBRT and MyBus, from OpenStreetMap, plus
  // Lugar Lang's reported lines that OpenStreetMap doesn't have, such as MING-IT.
  #uncoded({ osm, lugarLang }) {
    const osmRoutes = osm.get(null) ?? []
    const osmRefs = new Set(osmRoutes.map(({ ref }) => ref.toUpperCase()))
    const extra = (lugarLang.get(null) ?? []).filter(({ ref }) => !osmRefs.has(ref.toUpperCase()))
    return [...osmRoutes, ...extra]
  }

  #code({ ref }) {
    return ref.match(CODE)?.[0].toUpperCase().replaceAll('-', '') ?? null
  }

  // An OpenStreetMap line mapped without stops: a stop every few hundred meters.
  #withStops(route) {
    return { ...route, stops: RouteShape.stopsAlong(route.lines[0]) }
  }
}
