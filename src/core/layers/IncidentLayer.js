import { IncidentPopup } from '../components/TrafficMap/IncidentPopup.js'
import { UserError } from '../utils/UserError.js'
import {
  Color,
  Cursor,
  GeoJsonType,
  IncidentRule,
  LayerId,
  LayerType,
  LineStyle,
  MapEvent,
  MarkerSize,
  Message,
  SourceId,
  SourceType,
} from '../enums/index.js'
import { MapLayer } from './common/MapLayer.js'

// Marks accidents, closures and other incidents, with a popup for each.
export class IncidentLayer extends MapLayer {
  #service
  #list
  #popup = null
  #incidents = new Map()

  constructor(map, { service, list }) {
    super(map, SourceId.INCIDENTS, [LayerId.INCIDENT_LINES, LayerId.INCIDENT_POINTS])
    this.#service = service
    this.#list = list
  }

  add() {
    this.map.addSource(this.sourceId, { type: SourceType.GEOJSON, data: this.#toGeoJSON() })
    this.map.addLayer({
      id: LayerId.INCIDENT_LINES,
      type: LayerType.LINE,
      source: this.sourceId,
      filter: ['==', ['geometry-type'], GeoJsonType.LINE_STRING],
      layout: { 'line-cap': LineStyle.ROUND, 'line-join': LineStyle.ROUND },
      paint: {
        'line-color': Color.INCIDENT_LINE,
        'line-width': LineStyle.WIDTH,
        'line-dasharray': LineStyle.DASHES,
      },
    })
    this.map.addLayer({
      id: LayerId.INCIDENT_POINTS,
      type: LayerType.CIRCLE,
      source: this.sourceId,
      filter: ['==', ['geometry-type'], GeoJsonType.POINT],
      paint: {
        'circle-radius': MarkerSize.RADIUS,
        'circle-color': Color.INCIDENT_POINT,
        'circle-stroke-color': Color.INCIDENT_OUTLINE,
        'circle-stroke-width': MarkerSize.OUTLINE_WIDTH,
      },
    })
  }

  start() {
    this.#addInteractions()
    if (this.isShown) this.refresh()
  }

  setVisible(isShown) {
    super.setVisible(isShown)
    this.#list.setVisible(isShown)
    if (!isShown) this.closePopup()
  }

  openPopup(incident, options) {
    this.closePopup()
    this.#popup = new IncidentPopup(incident, options)
    this.#popup.open(this.map)
  }

  closePopup() {
    this.#popup?.close()
  }

  async refresh() {
    try {
      const incidents = await this.#service.fetchIncidents()
      // The flow colours already show jams, and their markers would cover the map.
      const visible = incidents.filter((incident) => !incident.isTrafficJam)

      this.#incidents = new Map(visible.map((incident) => [incident.id, incident]))
      this.source?.setData(this.#toGeoJSON())
      this.#list.show(visible, this.#findWorstJams(incidents))
    } catch (error) {
      this.#list.showError(UserError.messageFor(error, Message.INCIDENTS_UNAVAILABLE))
    }
  }

  #findWorstJams(incidents) {
    return incidents
      .filter((incident) => incident.isTrafficJam && incident.delaySeconds > 0)
      .sort((a, b) => b.delaySeconds - a.delaySeconds)
      .slice(0, IncidentRule.WORST_JAMS)
  }

  #addInteractions() {
    this.map.on(MapEvent.CLICK, LayerId.INCIDENT_POINTS, (event) => {
      const incident = this.#incidents.get(event.features[0].properties.incidentId)
      if (incident) this.openPopup(incident)
    })
    this.map.on(MapEvent.MOUSE_ENTER, LayerId.INCIDENT_POINTS, () => this.setCursor(Cursor.POINTER))
    this.map.on(MapEvent.MOUSE_LEAVE, LayerId.INCIDENT_POINTS, () => this.setCursor(Cursor.DEFAULT))
  }

  #toGeoJSON() {
    const incidents = [...this.#incidents.values()]
    return {
      type: GeoJsonType.FEATURE_COLLECTION,
      features: incidents.flatMap((incident) => incident.toFeatures()),
    }
  }
}
