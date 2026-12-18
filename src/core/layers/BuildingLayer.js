import { BaseMap, Color, LayerId, LayerType } from '../enums/index.js'
import { MapLayer } from './common/MapLayer.js'

// Raises buildings to their real height.
export class BuildingLayer extends MapLayer {
  #getMapType

  constructor(map, { getMapType }) {
    super(map, BaseMap.SOURCE, [LayerId.BUILDINGS])
    this.#getMapType = getMapType
  }

  add() {
    this.map.addLayer(
      {
        id: LayerId.BUILDINGS,
        type: LayerType.EXTRUSION,
        source: this.sourceId,
        'source-layer': BaseMap.BUILDINGS,
        minzoom: BaseMap.DETAIL_ZOOM,
        filter: ['!=', ['get', 'hide_3d'], true],
        paint: {
          'fill-extrusion-color': this.#getMapType().isDark ? Color.BUILDING_DARK : Color.BUILDING,
          'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 0],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.8,
        },
      },
      this.firstLabelId,
    )
  }
}
