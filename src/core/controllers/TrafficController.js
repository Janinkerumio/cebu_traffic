import { AppEvent, MapPosition, MapEvent, MapOption, Time } from '../enums/index.js'
import { FlowAnimationLayer } from '../layers/FlowAnimationLayer.js'
import { FlowLayer } from '../layers/FlowLayer.js'
import { IncidentLayer } from '../layers/IncidentLayer.js'

// Adds the traffic layers to the map and keeps them up to date.
export class TrafficController {
  #map
  #layers
  #layersByOption
  #incidents
  #list
  #search
  #lastRefresh

  constructor({ map, list, search, notice, service, animator }) {
    this.#map = map
    this.#list = list
    this.#search = search
    const flow = new FlowLayer(map.instance, { service, notice })
    const flowAnimation = new FlowAnimationLayer(map.instance, { service, animator })
    const incidents = new IncidentLayer(map.instance, { service, list })
    this.#incidents = incidents
    this.#layers = [flow, flowAnimation, incidents]
    this.#layersByOption = {
      [MapOption.TRAFFIC]: [flow, flowAnimation],
      [MapOption.INCIDENTS]: [incidents],
    }
  }

  start() {
    this.#map.instance.on(MapEvent.ERROR, (event) => this.#handleMapError(event))
    this.#layers.forEach((layer) => layer.connect())
    this.#list.addEventListener(AppEvent.INCIDENT_SELECT, ({ detail }) => {
      this.#map.showIncident(detail)
      this.#incidents.openPopup(detail, { anchor: MapPosition.BOTTOM })
    })
    this.#search.addEventListener(AppEvent.PLACE_SELECT, () => {
      this.#incidents.closePopup()
    })
    this.#lastRefresh = Date.now()
    setInterval(() => this.#refreshIfDue(), Time.REFRESH_CHECK_MS)
    document.addEventListener('visibilitychange', () => this.#refreshIfDue())
  }

  setVisible(option, isShown) {
    this.#layersByOption[option].forEach((layer) => {
      layer.setVisible(isShown)
      // Hidden layers skip refreshes, so catch up when they return.
      if (isShown && layer.isReady) layer.refresh()
    })
  }

  #refreshIfDue() {
    // Skip hidden tabs so they don't use up the API quota.
    if (document.hidden || Date.now() - this.#lastRefresh < Time.REFRESH_MS) return
    this.#lastRefresh = Date.now()
    this.#layers.filter((layer) => layer.isShown).forEach((layer) => layer.refresh())
  }

  #handleMapError({ sourceId, error }) {
    const layer = this.#layers.find((candidate) => candidate.sourceId === sourceId)
    if (layer) layer.handleError(error)
    else console.error(error)
  }
}
