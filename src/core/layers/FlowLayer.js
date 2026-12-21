import {
  FlowColor,
  FlowLine,
  LayerId,
  LayerType,
  Message,
  ProviderProblem,
  SourceId,
  SourceType,
  TomTomQuery,
} from '../enums/index.js'
import { TomTomError } from '../services/common/TomTomError.js'
import { UserError } from '../utils/UserError.js'
import { MapLayer } from './common/MapLayer.js'

const toRgb = ([red, green, blue]) => `rgb(${red}, ${green}, ${blue})`

// Colours roads by how fast traffic is moving. Uses TomTom's picture tiles, and when they
// fail, draws the same colours from TomTom's vector tiles instead.
export class FlowLayer extends MapLayer {
  #service
  #notice
  #isVector = false

  constructor(map, { service, notice }) {
    super(map, SourceId.TRAFFIC_FLOW, [LayerId.TRAFFIC_FLOW])
    this.#service = service
    this.#notice = notice
  }

  add() {
    if (this.#isVector) this.#addVector()
    else this.#addRaster()
  }

  refresh() {
    this.#notice.clear()
    this.source?.setTiles([this.#tileUrl])
  }

  handleError(error) {
    if (!this.#isVector) {
      console.warn(`${ProviderProblem.FLOW_TILES} ${ProviderProblem.FAILED}`, error)
      this.#switchToVector()
      return
    }
    this.#notice.show(UserError.messageFor(new TomTomError(error?.status), Message.FLOW_UNAVAILABLE))
  }

  get #tileUrl() {
    return this.#isVector ? this.#service.getFlowVectorUrl() : this.#service.getFlowTileUrl()
  }

  #addRaster() {
    this.map.addSource(this.sourceId, {
      type: SourceType.RASTER,
      tiles: [this.#tileUrl],
      tileSize: TomTomQuery.TILE_SIZE,
      maxzoom: TomTomQuery.FLOW_MAX_ZOOM,
    })
    this.map.addLayer(
      { id: LayerId.TRAFFIC_FLOW, type: LayerType.RASTER, source: this.sourceId },
      this.firstLabelId,
    )
  }

  #addVector() {
    this.map.addSource(this.sourceId, {
      type: SourceType.VECTOR,
      tiles: [this.#tileUrl],
      maxzoom: TomTomQuery.FLOW_MAX_ZOOM,
    })
    this.map.addLayer(
      {
        id: LayerId.TRAFFIC_FLOW,
        type: LayerType.LINE,
        source: this.sourceId,
        'source-layer': TomTomQuery.ROADS_LAYER,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': this.#colorBySpeed(),
          'line-width': ['interpolate', ['linear'], ['zoom'], ...FlowLine.WIDTHS],
          'line-offset': ['interpolate', ['linear'], ['zoom'], ...FlowLine.OFFSETS],
          'line-opacity': FlowLine.OPACITY,
        },
      },
      this.firstLabelId,
    )
  }

  // Closed roads take the slowest colour.
  #colorBySpeed() {
    const [slowest, ...rest] = FlowColor
    const steps = rest.flatMap((color, index) => [FlowColor[index].maxLevel, toRgb(color.rgb)])
    return [
      'case',
      ['to-boolean', ['get', 'road_closure']],
      toRgb(slowest.rgb),
      ['step', ['to-number', ['get', 'relative_speed'], 1], toRgb(slowest.rgb), ...steps],
    ]
  }

  // Runs once: every failing picture tile reports, but only the first one switches.
  #switchToVector() {
    this.#isVector = true
    if (this.map.getLayer(LayerId.TRAFFIC_FLOW)) this.map.removeLayer(LayerId.TRAFFIC_FLOW)
    if (this.map.getSource(this.sourceId)) this.map.removeSource(this.sourceId)
    this.add()
    this.setVisible(this.isShown)
  }
}
