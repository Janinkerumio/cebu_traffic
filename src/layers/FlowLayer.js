import {
  LayerId,
  LayerType,
  Message,
  SourceId,
  SourceType,
  TomTomQuery,
} from '../enums/index.js'
import { TomTomError } from '../services/common/TomTomError.js'
import { MapLayer } from './common/MapLayer.js'

// Colours roads by how fast traffic is moving.
export class FlowLayer extends MapLayer {
  #service
  #notice

  constructor(map, { service, notice }) {
    super(map, SourceId.TRAFFIC_FLOW, [LayerId.TRAFFIC_FLOW])
    this.#service = service
    this.#notice = notice
  }

  add() {
    this.map.addSource(this.sourceId, {
      type: SourceType.RASTER,
      tiles: [this.#service.getFlowTileUrl()],
      tileSize: TomTomQuery.TILE_SIZE,
    })
    this.map.addLayer(
      { id: LayerId.TRAFFIC_FLOW, type: LayerType.RASTER, source: this.sourceId },
      this.firstLabelId,
    )
  }

  refresh() {
    this.#notice.clear()
    this.source?.setTiles([this.#service.getFlowTileUrl()])
  }

  handleError(error) {
    const { message } = new TomTomError(error?.status)
    this.#notice.show(`${Message.FLOW_UNAVAILABLE} ${message}`)
  }
}
