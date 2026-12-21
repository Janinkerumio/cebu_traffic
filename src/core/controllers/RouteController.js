import { AppEvent, Message, TravelMode } from '../enums/index.js'
import { UserError } from '../utils/UserError.js'
import { RouteAnimationLayer } from '../layers/RouteAnimationLayer.js'
import { RouteLayer } from '../layers/RouteLayer.js'
import { Format } from '../utils/Format.js'

// Suggests routes to the chosen destination, from the current location or a chosen start.
// Announces each trip and its routes, for the commute suggestions. With a Start button,
// announces ROUTE_START { route, isLive } for a version that guides the drive.
export class RouteController extends EventTarget {
  #map
  #panel
  #service
  #advisor
  #location
  #incidents
  #layer
  #animation
  #start = null // a chosen place, or null for the current location
  #destination = null
  #recommendation = null
  #selected = null
  #isActive = true // false while another travel mode is showing
  #hasLocation = false
  #request = new AbortController()

  constructor({ map, panel, incidents, service, advisor, location, animator }) {
    super()
    this.#map = map
    this.#panel = panel
    this.#service = service
    this.#advisor = advisor
    this.#location = location
    this.#incidents = incidents
    this.#layer = new RouteLayer(map.instance, { onSelect: (route) => this.#select(route) })
    this.#animation = new RouteAnimationLayer(map.instance, { animator })
  }

  start() {
    const { origin, search, routes, modes } = this.#panel
    this.#layer.connect()
    this.#animation.connect()

    this.#map.addEventListener(AppEvent.LOCATE, () => {
      const { current } = this.#location
      if (current) this.#map.centerOn(current.position)
    })
    this.#map.addEventListener(AppEvent.START_MOVE, ({ detail }) => {
      this.#panel.setStart({ name: Message.PINNED_START, position: detail })
    })
    origin.addEventListener(AppEvent.CHOOSE_ON_MAP, async () => {
      const position = await this.#chooseOnMap(Message.CHOOSE_START_HINT)
      if (position) this.#panel.setStart({ name: Message.PINNED_START, position })
    })
    search.addEventListener(AppEvent.CHOOSE_ON_MAP, async () => {
      const position = await this.#chooseOnMap(Message.CHOOSE_DESTINATION_HINT)
      if (position) this.#panel.setDestination({ name: Message.PINNED_DESTINATION, position })
    })
    origin.addEventListener(AppEvent.PLACE_SELECT, ({ detail }) => this.#setStart(detail))
    origin.addEventListener(AppEvent.PLACE_CLEAR, () => this.#setStart(null))
    search.addEventListener(AppEvent.PLACE_SELECT, ({ detail }) => this.#setDestination(detail))
    search.addEventListener(AppEvent.PLACE_CLEAR, () => this.#clear())
    routes.addEventListener(AppEvent.ROUTE_SELECT, ({ detail }) => this.#select(detail))
    routes.addEventListener(AppEvent.ROUTES_REFRESH, () => this.#findRoutes())
    routes.addEventListener(AppEvent.ROUTE_START, () => this.#startRoute())
    modes.addEventListener(AppEvent.MODE_CHANGE, ({ detail }) => this.#setActive(detail === TravelMode.DRIVE))

    this.#location.addEventListener(AppEvent.LOCATION_CHANGE, ({ detail }) => {
      this.#handleLocation(detail)
    })
    this.#location.addEventListener(AppEvent.LOCATION_ERROR, ({ detail }) => {
      this.#panel.showLocationMessage(detail)
    })
    this.#location.start()
  }

  #handleLocation(location) {
    this.#map.showLocation(location.position)
    this.#panel.showLocation(location)
    if (this.#start) return
    this.#incidents.setPosition(location.position)
    if (this.#hasLocation) return

    this.#hasLocation = true
    if (this.#destination) this.#findRoutes()
    else this.#map.centerOn(location.position)
  }

  // null goes back to starting from the current location.
  #setStart(place) {
    this.#start = place
    this.#panel.showCustomStart(place !== null)
    if (place) this.#map.showStart(place.position)
    else this.#map.hideStart()

    const position = this.#startPosition
    if (position) this.#incidents.setPosition(position)
    if (this.#destination) this.#findRoutes()
    else if (position) this.#map.centerOn(position)
  }

  // The panel folds away so the map is free to tap, then opens again.
  // Gives the tapped position, or null when cancelled.
  async #chooseOnMap(hint) {
    this.#panel.collapse()
    const position = await this.#map.pickPoint(hint)
    this.#panel.expand()
    return position
  }

  get #startPosition() {
    return this.#start?.position ?? this.#location.current?.position
  }

  #setDestination(place) {
    this.#destination = place
    this.#map.showDestination(place.position)
    this.#findRoutes()
  }

  async #findRoutes() {
    this.#reset()
    const origin = this.#startPosition
    if (!origin) {
      this.#panel.routes.showMessage(Message.WAITING_FOR_LOCATION)
      return
    }

    this.#announce(AppEvent.TRIP_CHANGE, { start: origin, destination: this.#destination })
    const { signal } = this.#request
    this.#panel.routes.showMessage(Message.FINDING_ROUTES)
    try {
      const routes = await this.#service.findRoutes(
        origin,
        this.#destination.position,
        signal,
      )
      if (signal.aborted) return
      this.#showRecommendation(this.#advisor.recommend(routes))
    } catch (error) {
      if (signal.aborted) return
      this.#panel.routes.showMessage(UserError.messageFor(error, Message.ROUTES_UNAVAILABLE))
    }
  }

  #showRecommendation(recommendation) {
    this.#recommendation = recommendation
    this.#panel.routes.show(recommendation)
    this.#panel.modes.showTime(TravelMode.DRIVE, Format.duration(recommendation.best.travelSeconds))
    this.#select(recommendation.best)
    if (this.#isActive) this.#fitRoutes()
    this.#announce(AppEvent.ROUTES_FOUND, recommendation)
  }

  #fitRoutes() {
    this.#map.fitTo(this.#recommendation.routes.flatMap((route) => route.coordinates))
  }

  // Hides the car routes while another travel mode shows its own.
  #setActive(isActive) {
    this.#isActive = isActive
    this.#layer.setVisible(isActive)
    this.#animation.setVisible(isActive)
    if (!isActive) return
    if (this.#selected) this.#fitRoutes()
  }

  // The place the routes go to, or null.
  get destination() {
    return this.#destination
  }

  // Only the chosen route stays on the map while it is driven. isLive: the trip starts
  // from the driver's location, so their position can follow it.
  #startRoute() {
    if (!this.#selected) return
    this.#layer.show([this.#selected], this.#selected)
    this.#announce(AppEvent.ROUTE_START, { route: this.#selected, isLive: !this.#start })
  }

  // Shows another route beside the chosen one, such as a faster one on offer. null hides it.
  showAlongside(route) {
    if (!this.#selected) return
    this.#layer.show(route ? [this.#selected, route] : [this.#selected], this.#selected)
  }

  // All the routes again, such as after driving.
  showAllRoutes() {
    if (!this.#recommendation) return
    this.#layer.show(this.#recommendation.routes, this.#selected)
    this.#fitRoutes()
  }

  // Takes new routes in place of the old ones, such as from where a driver went off the
  // route, and shows only the best. Gives that best route.
  replaceRoutes(routes) {
    const recommendation = this.#advisor.recommend(routes)
    const { best } = recommendation
    this.#recommendation = recommendation
    this.#selected = best
    this.#panel.routes.show(recommendation)
    this.#panel.routes.select(best)
    this.#panel.modes.showTime(TravelMode.DRIVE, Format.duration(best.travelSeconds))
    this.#layer.show([best], best)
    this.#animation.show(best)
    this.#incidents.setRoute(best)
    return best
  }

  #announce(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }))
  }

  #select(route) {
    // A route shown alongside is not one of these routes: whoever showed it decides.
    if (!this.#recommendation.routes.includes(route)) {
      this.#announce(AppEvent.ALONGSIDE_SELECT, route)
      return
    }
    this.#selected = route
    this.#panel.routes.select(route)
    this.#layer.show(this.#recommendation.routes, route)
    this.#animation.show(route)
    this.#incidents.setRoute(route)
  }

  #clear() {
    this.#destination = null
    this.#reset()
    this.#map.hideDestination()
    this.#panel.routes.showMessage('')
    this.#panel.modes.setVisible(false)
    this.#announce(AppEvent.TRIP_CHANGE, { start: this.#startPosition, destination: null })
  }

  // Cancels any request in progress and removes the old routes from the map.
  #reset() {
    this.#request.abort()
    this.#request = new AbortController()
    this.#recommendation = null
    this.#selected = null
    this.#panel.modes.showTime(TravelMode.DRIVE, '')
    this.#layer.clear()
    this.#animation.clear()
    this.#incidents.setRoute(null)
  }
}
