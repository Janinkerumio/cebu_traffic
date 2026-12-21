import { AppEvent, CommuteRule, Message, Time, TravelMode } from '../enums/index.js'
import { UserError } from '../utils/UserError.js'
import { CommuteLayer } from '../layers/CommuteLayer.js'
import { TrafficGrid } from '../models/TrafficGrid.js'
import { Format } from '../utils/Format.js'

const { DEFAULT_SPEED_MPS, TRAFFIC_SPEED_SHARE, MIN_SPEED_MPS, MAX_SPEED_MPS } = CommuteRule

// Suggests jeepney trips for the same start and destination as the drive.
export class CommuteController {
  #map
  #panel
  #service
  #planner
  #traffic
  #trips
  #grid = null // { roads, grid }: rebuilt only when the traffic is downloaded again
  #layer
  #trip = null // { start, destination }
  #speed = DEFAULT_SPEED_MPS
  #selected = null
  #isActive = false
  #version = 0

  // traffic: the TrafficService, for the traffic on each jeepney's roads.
  // trips: announces each new start and destination, and the car routes found for them.
  constructor({ map, panel, service, planner, traffic, trips }) {
    this.#map = map
    this.#panel = panel
    this.#service = service
    this.#planner = planner
    this.#traffic = traffic
    this.#trips = trips
    this.#layer = new CommuteLayer(map.instance)
  }

  start() {
    this.#layer.connect()
    this.#layer.setVisible(false)
    this.#trips.addEventListener(AppEvent.TRIP_CHANGE, ({ detail }) => {
      this.#trip = detail.destination ? detail : null
      this.#speed = DEFAULT_SPEED_MPS
      this.#plan()
    })
    // Car times show how heavy traffic is right now, which slows jeepneys too.
    this.#trips.addEventListener(AppEvent.ROUTES_FOUND, ({ detail: { fastest } }) => {
      const carSpeed = fastest.distance / fastest.travelSeconds
      this.#speed = Math.min(MAX_SPEED_MPS, Math.max(MIN_SPEED_MPS, carSpeed * TRAFFIC_SPEED_SHARE))
      this.#plan()
    })
    this.#panel.modes.addEventListener(AppEvent.MODE_CHANGE, ({ detail }) => this.#setActive(detail === TravelMode.COMMUTE))
    this.#panel.commute.addEventListener(AppEvent.PLAN_SELECT, ({ detail }) => this.#select(detail))
  }

  #setActive(isActive) {
    this.#isActive = isActive
    this.#layer.setVisible(isActive)
    if (isActive) this.#showSelected()
  }

  async #plan() {
    const version = ++this.#version
    this.#select(null)
    this.#panel.modes.showTime(TravelMode.COMMUTE, '')
    if (!this.#trip) {
      this.#panel.commute.showMessage('')
      return
    }

    this.#panel.commute.showMessage(Message.COMMUTE_LOADING)
    try {
      const [routes, traffic] = await Promise.all([this.#service.load(), this.#loadTraffic()])
      if (version !== this.#version) return // the trip changed meanwhile
      const { start, destination } = this.#trip
      const plans = this.#planner.plan(routes, start, destination.position, this.#speed, traffic)
      const walkSeconds = this.#planner.walkSeconds(start, destination.position)
      this.#panel.commute.show(plans, { walkSeconds })
      if (plans[0]) this.#panel.modes.showTime(TravelMode.COMMUTE, Format.duration(plans[0].seconds))
      this.#select(plans[0] ?? null)
    } catch (error) {
      if (version !== this.#version) return
      this.#panel.commute.showMessage(UserError.messageFor(error, Message.COMMUTE_UNAVAILABLE))
    }
  }

  // Without traffic, rides are timed from the trip's overall speed instead.
  async #loadTraffic() {
    try {
      const roads = await this.#traffic.fetchRoads({ maxAgeMs: Time.REFRESH_MS })
      if (this.#grid?.roads !== roads) this.#grid = { roads, grid: new TrafficGrid(roads) }
      return this.#grid.grid
    } catch (error) {
      console.error(error)
      return null
    }
  }

  #select(plan) {
    this.#selected = plan
    this.#panel.commute.select(plan)
    this.#layer.show(plan)
    if (this.#isActive) this.#showSelected()
  }

  #showSelected() {
    if (this.#selected) this.#map.fitTo(this.#selected.coordinates)
  }
}
