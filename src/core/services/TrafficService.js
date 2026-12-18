import { VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'
import { TomTomHeader, TomTomQuery, TomTomVersion } from '../enums/index.js'
import { Incident } from '../models/Incident.js'
import { TrafficRoad } from '../models/TrafficRoad.js'
import { Geo } from '../utils/Geo.js'
import { TomTomClient } from './common/TomTomClient.js'

export class TrafficService extends TomTomClient {
  #flowTileUrl
  #flowVectorUrl
  #incidentsUrl
  #roads = null // the last download: { time, promise }

  constructor({ tomTomKey, flowTileUrl, flowVectorUrl, incidentsUrl }) {
    super(tomTomKey, TomTomVersion.TRAFFIC)
    this.#flowTileUrl = flowTileUrl
    this.#flowVectorUrl = flowVectorUrl
    this.#incidentsUrl = incidentsUrl
  }

  // The timestamp makes each refresh a new URL, so old tiles aren't reused.
  getFlowTileUrl() {
    return this.buildUrl(this.#flowTileUrl, {
      style: TomTomQuery.FLOW_STYLE,
      tileSize: TomTomQuery.TILE_SIZE,
      t: Date.now(),
    })
  }

  // Metro Cebu's main roads as lines, with their current speeds. maxAgeMs lets callers
  // share the last download instead of fetching the tiles again.
  async fetchRoads({ maxAgeMs = 0 } = {}) {
    if (this.#roads && Date.now() - this.#roads.time <= maxAgeMs) return this.#roads.promise
    const tiles = Geo.tilesIn(TomTomQuery.METRO_CEBU_BOUNDS, TomTomQuery.ROADS_ZOOM)
    const promise = Promise.all(tiles.map((tile) => this.#fetchRoadTile(tile))).then((roads) => roads.flat())
    this.#roads = { time: Date.now(), promise }
    promise.catch(() => {
      if (this.#roads?.promise === promise) this.#roads = null
    })
    return promise
  }

  async fetchIncidents() {
    const { incidents = [] } = await this.fetchJson(
      this.#incidentsUrl,
      { bbox: TomTomQuery.METRO_CEBU_BOUNDS, timeValidity: TomTomQuery.CURRENT_ONLY },
      undefined,
      {
        [TomTomHeader.ATTRIBUTES]: TomTomQuery.INCIDENT_ATTRIBUTES,
        [TomTomHeader.ACCEPT_LANGUAGE]: TomTomQuery.LANGUAGE,
      },
    )
    return incidents.map((data) => new Incident(data))
  }

  async #fetchRoadTile({ x, y, z }) {
    const url = this.#flowVectorUrl.replace('{z}', z).replace('{x}', x).replace('{y}', y)
    const response = await this.request(url, { t: Date.now() })
    const layer = new VectorTile(new PbfReader(await response.arrayBuffer())).layers[
      TomTomQuery.ROADS_LAYER
    ]
    const features = Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i))
    return features
      .filter(({ properties }) => properties.relative_speed > 0 && !properties.road_closure)
      .flatMap((feature) => {
        const { type, coordinates } = feature.toGeoJSON(x, y, z).geometry
        const paths = type === 'LineString' ? [coordinates] : coordinates
        return paths.map((path) => new TrafficRoad(path, feature.properties))
      })
  }
}
