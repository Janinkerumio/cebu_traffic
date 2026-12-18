import {
  Color,
  Cursor,
  GeoJsonType,
  JamSize,
  LayerId,
  LayerType,
  LineStyle,
  MapEvent,
  RouteLine,
  SourceId,
  SourceType,
} from '../enums/index.js'
import { MapLayer } from './common/MapLayer.js'

// Draws the suggested routes, with the selected one on top and its jams highlighted.
export class RouteLayer extends MapLayer {
  #routes = []
  #selected = null
  #onSelect

  constructor(map, { onSelect }) {
    super(map, SourceId.ROUTES, [
      LayerId.ROUTE_ALTERNATIVES,
      LayerId.ROUTE_OUTLINE,
      LayerId.ROUTE_SELECTED,
      LayerId.ROUTE_JAMS,
    ])
    this.#onSelect = onSelect
  }

  add() {
    this.map.addSource(this.sourceId, { type: SourceType.GEOJSON, data: this.#toGeoJSON() })
    this.#addLine(LayerId.ROUTE_ALTERNATIVES, RouteLine.ALTERNATIVE, {
      'line-color': Color.ROUTE_ALTERNATIVE,
      'line-width': LineStyle.ALTERNATIVE_WIDTH,
    })
    this.#addLine(LayerId.ROUTE_OUTLINE, RouteLine.SELECTED, {
      'line-color': Color.ROUTE_OUTLINE,
      'line-width': LineStyle.ROUTE_OUTLINE_WIDTH,
    })
    this.#addLine(LayerId.ROUTE_SELECTED, RouteLine.SELECTED, {
      'line-color': Color.ROUTE_SELECTED,
      'line-width': LineStyle.ROUTE_WIDTH,
    })
    this.#addLine(LayerId.ROUTE_JAMS, RouteLine.JAM, {
      'line-color': [
        'case',
        ['>=', ['get', 'magnitude'], JamSize.MODERATE],
        Color.JAM_MAJOR,
        Color.JAM_MINOR,
      ],
      'line-width': LineStyle.ROUTE_WIDTH,
    })
  }

  show(routes, selected) {
    this.#routes = routes
    this.#selected = selected
    this.refresh()
  }

  clear() {
    this.show([], null)
  }

  // Does nothing while the map is loading: add() then draws the current routes.
  refresh() {
    this.source?.setData(this.#toGeoJSON())
  }

  #addLine(id, kind, paint) {
    this.map.addLayer(
      {
        id,
        type: LayerType.LINE,
        source: this.sourceId,
        filter: ['==', ['get', 'kind'], kind],
        layout: { 'line-cap': LineStyle.ROUND, 'line-join': LineStyle.ROUND },
        paint,
      },
      this.firstLabelId,
    )
  }

  start() {
    this.map.on(MapEvent.CLICK, LayerId.ROUTE_ALTERNATIVES, (event) => {
      const { routeId } = event.features[0].properties
      const route = this.#routes.find(({ id }) => id === routeId)
      if (route) this.#onSelect(route)
    })
    this.map.on(MapEvent.MOUSE_ENTER, LayerId.ROUTE_ALTERNATIVES, () => this.setCursor(Cursor.POINTER))
    this.map.on(MapEvent.MOUSE_LEAVE, LayerId.ROUTE_ALTERNATIVES, () => this.setCursor(Cursor.DEFAULT))
  }

  #toGeoJSON() {
    const lines = this.#routes.map((route) =>
      this.#toFeature(route.coordinates, {
        kind: route === this.#selected ? RouteLine.SELECTED : RouteLine.ALTERNATIVE,
        routeId: route.id,
      }),
    )
    const jams = (this.#selected?.jams ?? []).map(({ coordinates, magnitude }) =>
      this.#toFeature(coordinates, { kind: RouteLine.JAM, magnitude }),
    )
    return { type: GeoJsonType.FEATURE_COLLECTION, features: [...lines, ...jams] }
  }

  #toFeature(coordinates, properties) {
    return {
      type: GeoJsonType.FEATURE,
      geometry: { type: GeoJsonType.LINE_STRING, coordinates },
      properties,
    }
  }
}
