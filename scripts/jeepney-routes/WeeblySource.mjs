import { JeepneyQuery, JeepneySource } from '../../src/enums/transit.js'
import { Kmz } from './Kmz.mjs'
import { PoliteFetch } from './PoliteFetch.mjs'
import { RouteShape } from './RouteShape.mjs'

const { MIN_PIECE_METERS, ROUTE_PAGE, MAP_ID, PAGES_AT_ONCE } = JeepneyQuery

// The Cebu Jeepney Routes site (cebujeepneys.weebly.com): a page for each jeepney code, with a
// hand-drawn Google My Maps map of it, one line for each direction. The lines are joined here
// into round trips.
export class WeeblySource {
  #siteUrl
  #mapUrls

  // mapUrls: { msid, mid }, the KML download address for old and new My Maps maps.
  constructor(siteUrl, mapUrls) {
    this.#siteUrl = siteUrl
    this.#mapUrls = mapUrls
  }

  async load() {
    const codes = await this.#routeCodes()
    const routes = []
    for (let index = 0; index < codes.length; index += PAGES_AT_ONCE) {
      const batch = codes.slice(index, index + PAGES_AT_ONCE)
      const results = await Promise.allSettled(batch.map((code) => this.#loadPage(code)))
      results.forEach((result, at) => {
        if (result.status === 'fulfilled') routes.push(...result.value)
        else console.warn(`Skipped ${batch[at]}: ${result.reason.message}`)
      })
    }
    return routes
  }

  // The route pages listed on the site's jeepney routes page.
  async #routeCodes() {
    const html = await this.#text(`${this.#siteUrl}/jeepney-routes.html`)
    const pages = [...html.matchAll(/href="\/([\w-]+)\.html"/g)].map(([, page]) => page)
    return [...new Set(pages)].filter((page) => ROUTE_PAGE.test(page))
  }

  async #loadPage(page) {
    const html = await this.#text(`${this.#siteUrl}/${page}.html`)
    const maps = new Map([...html.matchAll(MAP_ID)].map(([, kind, id]) => [id, kind]))
    if (maps.size === 0) throw new Error('no map on the page')
    const ref = page.toUpperCase()
    const pieces = []
    for (const [id, kind] of maps) {
      const response = await PoliteFetch.fetch(this.#mapUrls[kind].replace('{id}', id))
      pieces.push(...this.#pieces(Kmz.toKml(await response.arrayBuffer())))
    }
    return RouteShape.chain(pieces.map(({ line }) => line))
      .filter((line) => RouteShape.length(line) >= MIN_PIECE_METERS)
      .map((line, index) => {
        const [from, to] = this.#ends(pieces.find((piece) => piece.line[0] === line[0])?.name ?? '')
        return {
          id: `weebly-${page}-${index}`,
          ref,
          name: from && to ? `${ref}: ${from} – ${to}` : `Jeepney ${ref}`,
          from,
          to,
          source: JeepneySource.WEEBLY,
          lines: [line],
          stops: RouteShape.stopsAlong(line),
        }
      })
  }

  async #text(url) {
    return (await PoliteFetch.fetch(url)).text()
  }

  // Every line drawn on the map, with its name.
  #pieces(kml) {
    return kml
      .split('<Placemark>')
      .slice(1)
      .filter((placemark) => placemark.includes('<LineString>'))
      .map((placemark) => ({
        name: placemark.match(/<name>([^<]*)<\/name>/)?.[1].trim() ?? '',
        line: placemark
          .match(/<LineString>[\s\S]*?<coordinates>([^<]*)<\/coordinates>/)[1]
          .trim()
          .split(/\s+/)
          .map((point) => RouteShape.point(point.split(',').map(Number))),
      }))
  }

  // 'Talamban to Colon' or 'Lahug - Carbon' gives its two ends.
  #ends(name) {
    const parts = name.replace(/^from\s+/i, '').split(/\s+(?:to|-)\s+/i)
    return parts.length === 2 ? parts.map((part) => part.trim()) : ['', '']
  }
}
