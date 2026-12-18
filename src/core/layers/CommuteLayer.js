import {
  BaseMap,
  GeoJsonType,
  JeepneyStyle,
  LayerId,
  LayerType,
  LineStyle,
  Message,
  SourceId,
  SourceType,
} from '../enums/index.js'
import { MapLayer } from './common/MapLayer.js'

// Draws the chosen jeepney trip: dotted walks, coloured rides and the stops between them.
export class CommuteLayer extends MapLayer {
  #plan = null

  constructor(map) {
    super(map, SourceId.COMMUTE, [
      LayerId.COMMUTE_WALK,
      LayerId.COMMUTE_CASING,
      LayerId.COMMUTE_RIDE,
      LayerId.COMMUTE_STOPS,
      LayerId.COMMUTE_LABELS,
    ])
  }

  add() {
    this.map.addSource(this.sourceId, {
      type: SourceType.GEOJSON,
      data: this.#toGeoJSON(),
      attribution: Message.JEEPNEY_ATTRIBUTION,
    })
    const before = this.firstLabelId
    const ofKind = (kind) => ['==', ['get', 'kind'], kind]
    const round = { 'line-cap': LineStyle.ROUND, 'line-join': LineStyle.ROUND }
    this.map.addLayer({
      id: LayerId.COMMUTE_WALK, type: LayerType.LINE, source: this.sourceId, filter: ofKind('walk'),
      layout: round,
      paint: { 'line-color': '#475569', 'line-width': 4, 'line-dasharray': [0.1, 2] },
    }, before)
    this.map.addLayer({
      id: LayerId.COMMUTE_CASING, type: LayerType.LINE, source: this.sourceId, filter: ofKind('ride'),
      layout: round, paint: { 'line-color': JeepneyStyle.CASING, 'line-width': 9 },
    }, before)
    this.map.addLayer({
      id: LayerId.COMMUTE_RIDE, type: LayerType.LINE, source: this.sourceId, filter: ofKind('ride'),
      layout: round, paint: { 'line-color': JeepneyStyle.HIGHLIGHT, 'line-width': 5 },
    }, before)
    this.map.addLayer({
      id: LayerId.COMMUTE_STOPS, type: LayerType.CIRCLE, source: this.sourceId, filter: ofKind('stop'),
      paint: {
        'circle-radius': 6,
        'circle-color': JeepneyStyle.CASING,
        'circle-stroke-color': JeepneyStyle.HIGHLIGHT,
        'circle-stroke-width': 3,
      },
    })
    // The jeepney's sign, repeated along its line.
    this.map.addLayer({
      id: LayerId.COMMUTE_LABELS, type: LayerType.SYMBOL, source: this.sourceId, filter: ofKind('ride'),
      layout: {
        'symbol-placement': 'line',
        'symbol-spacing': 250,
        'text-field': ['get', 'label'],
        'text-font': [BaseMap.FONT],
        'text-size': 13,
      },
      paint: { 'text-color': JeepneyStyle.HIGHLIGHT, 'text-halo-color': JeepneyStyle.CASING, 'text-halo-width': 2 },
    })
  }

  show(plan) {
    this.#plan = plan
    this.refresh()
  }

  clear() {
    this.show(null)
  }

  refresh() {
    this.source?.setData(this.#toGeoJSON())
  }

  #toGeoJSON() {
    return this.#plan?.toGeoJSON() ?? { type: GeoJsonType.FEATURE_COLLECTION, features: [] }
  }
}
