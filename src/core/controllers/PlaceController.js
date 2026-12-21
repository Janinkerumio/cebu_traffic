import { AppEvent, LayerId, MapEvent, Message, PlaceCategory, PlaceRule } from '../enums/index.js'
import { UserError } from '../utils/UserError.js'
import { PlaceLayer } from '../layers/PlaceLayer.js'
import { MapPlace } from '../models/MapPlace.js'

// Other things on the map that answer clicks themselves.
const CLICKABLE_LAYERS = [LayerId.INCIDENT_POINTS, LayerId.ROUTE_ALTERNATIVES]

// Shows places on the map, and details for any spot that is clicked.
export class PlaceController {
  #map
  #card
  #directions
  #service
  #layer
  #request = new AbortController()

  constructor({ map, card, directions, incidents, service }) {
    this.#map = map
    this.#card = card
    this.#directions = directions
    this.#service = service
    this.#incidents = incidents
    this.#layer = new PlaceLayer(map.instance, { getMapType: () => map.type })
  }

  #incidents

  start() {
    this.#layer.connect()
    this.#map.instance.on(MapEvent.CLICK, (event) => this.#handleClick(event))
    this.#card.addEventListener(AppEvent.CLOSE, () => this.#close())
    this.#incidents.addEventListener(AppEvent.INCIDENT_SELECT, () => this.#close())
    this.#card.addEventListener(AppEvent.DIRECTIONS, ({ detail }) => {
      this.#close()
      this.#directions.setDestination(detail)
    })
    this.#card.addEventListener(AppEvent.START_HERE, ({ detail }) => {
      this.#close()
      this.#directions.setStart(detail)
    })
  }

  setVisible(isShown) {
    this.#layer.setVisible(isShown)
  }

  hideCategories(hiddenIds) {
    this.#layer.showCategories(PlaceCategory.all.filter(({ id }) => !hiddenIds.includes(id)))
  }

  #handleClick({ point, lngLat }) {
    if (this.#map.isPicking) return // the tap is choosing a point instead
    if (!this.#map.contains(lngLat.toArray())) {
      this.#close()
      return
    }
    if (this.#findFeature(point, CLICKABLE_LAYERS)) return

    const feature = this.#findFeature(point, [LayerId.PLACES])
    if (feature) {
      this.#open({
        name: feature.properties.name,
        category: PlaceCategory.fromClass(feature.properties.class),
        position: feature.geometry.coordinates,
      })
    } else if (this.#card.isOpen) {
      this.#close()
    } else {
      this.#open({ name: Message.DROPPED_PIN, position: lngLat.toArray() })
    }
  }

  // Looks slightly around the point, because fingers are less precise than a mouse.
  #findFeature({ x, y }, layerIds) {
    const map = this.#map.instance
    const layers = layerIds.filter((id) => map.getLayer(id))
    if (layers.length === 0) return undefined
    const near = PlaceRule.CLICK_TOLERANCE_PX
    const box = [[x - near, y - near], [x + near, y + near]]
    return map.queryRenderedFeatures(box, { layers })[0]
  }

  async #open(details) {
    this.#request.abort()
    this.#request = new AbortController()
    const { signal } = this.#request

    const place = new MapPlace(details)
    this.#map.showPin(place.position)
    this.#card.showLoading(place)
    try {
      const detailed = await this.#service.findDetails(place, signal)
      if (!signal.aborted) this.#card.show(detailed)
    } catch (error) {
      if (signal.aborted) return
      this.#card.show(place, UserError.messageFor(error, Message.DETAILS_UNAVAILABLE))
    }
  }

  #close() {
    this.#request.abort()
    this.#card.hide()
    this.#map.hidePin()
  }
}
