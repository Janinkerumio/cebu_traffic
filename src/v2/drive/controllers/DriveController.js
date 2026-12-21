import { AppEvent, Time } from '../../../core/enums/index.js'
import { DriveEvent, DriveMessage, GuidanceRule } from '../enums/index.js'
import { VoiceService } from '../services/VoiceService.js'
import { WakeLockService } from '../services/WakeLockService.js'
import { GuidanceController } from './DriveController/GuidanceController.js'
import { VoiceController } from './DriveController/VoiceController.js'

// Drive mode: guides the driver along the route they start, finds a new route when they
// leave it, and keeps checking live traffic: for the arrival time, and for a faster route
// to offer, warns of incidents on the road ahead, saying it all aloud with the screen kept on. Builds on the core RouteController, which owns the routes on the map.
export class DriveController {
  #panel
  #routes
  #service
  #traffic
  #guide
  #voice
  #wakeLock = new WakeLockService({
    onResult: (isOn) => this.#panel.setScreenNote(isOn ? '' : DriveMessage.SCREEN_MAY_SLEEP),
  })
  #request = new AbortController() // a new route after leaving the old one
  #checkRequest = new AbortController() // the live traffic check
  #checkTimer = null
  #incidentTimer = null
  #offer = null // a faster route on offer, or null
  #offerTimer = null
  #declined = new Set() // offers turned down this drive, by their roads

  // routes: the core RouteController. service and traffic: the core RoutingService and
  // TrafficService.
  constructor({ map, panel, location, preferences, routes, service, traffic }) {
    this.#panel = panel
    this.#routes = routes
    this.#service = service
    this.#traffic = traffic
    this.#guide = new GuidanceController({ map, panel, location, preferences })
    this.#voice = new VoiceController({ guide: this.#guide, panel, preferences, voice: new VoiceService() })
  }

  // The guidance, whose events other features can follow.
  get guide() {
    return this.#guide
  }

  // A line in the guidance panel, for other features. '' hides it.
  showAlert(text, options) {
    this.#panel.showAlert(text, options)
  }

  // Said aloud while guiding live, as the voice setting allows.
  sayAlert(text, options) {
    this.#voice.sayAlert(text, options)
  }

  start() {
    this.#guide.start()
    this.#voice.start()
    this.#routes.addEventListener(AppEvent.ROUTE_START, ({ detail }) => {
      this.#guide.begin(detail)
      this.#startChecks()
      this.#keepScreenOn()
      this.#watchIncidents()
    })
    this.#routes.addEventListener(AppEvent.ALONGSIDE_SELECT, ({ detail }) => {
      if (detail === this.#offer) this.#acceptOffer()
    })
    this.#guide.addEventListener(DriveEvent.REROUTE, ({ detail }) => this.#reroute(detail))
    this.#panel.addEventListener(DriveEvent.OFFER_ACCEPT, () => this.#acceptOffer())
    this.#panel.addEventListener(DriveEvent.OFFER_DECLINE, () => this.#declineOffer())
    this.#panel.addEventListener(DriveEvent.GUIDANCE_END, () => {
      this.#request.abort()
      this.#stopChecks()
      this.#wakeLock.release()
      clearInterval(this.#incidentTimer)
      this.#routes.showAllRoutes()
    })
  }

  // A new route from where the driver is, set off the way they are going. It replaces the
  // old routes, so leaving guidance shows it too.
  async #reroute({ position, heading }) {
    this.#withdrawOffer()
    this.#request.abort()
    this.#request = new AbortController()
    const { signal } = this.#request
    try {
      const routes = await this.#service.findRoutes(position, this.#routes.destination.position, signal, {
        heading,
        isSingle: true,
      })
      if (signal.aborted || !this.#guide.isGuiding) return
      this.#guide.replaceRoute(this.#routes.replaceRoutes(routes))
    } catch (error) {
      if (signal.aborted) return
      console.error(error)
      this.#guide.rerouteFailed()
    }
  }

  // Only while driving: looking through the steps can let the screen sleep as usual.
  async #keepScreenOn() {
    if (!this.#guide.isLive) return
    await this.#wakeLock.keepOn()
  }

  // Incidents for the road ahead, while driving, downloaded again as often as the map's.
  #watchIncidents() {
    clearInterval(this.#incidentTimer)
    if (!this.#guide.isLive) return
    this.#loadIncidents()
    this.#incidentTimer = setInterval(() => this.#loadIncidents(), Time.REFRESH_MS)
  }

  async #loadIncidents() {
    try {
      // The map downloads them too: share its download if it's recent.
      const incidents = await this.#traffic.fetchIncidents({ maxAgeMs: Time.REFRESH_MS })
      if (this.#guide.isLive) this.#guide.setIncidents(incidents)
    } catch (error) {
      // The drive carries on without them until the next try.
      console.error(error)
    }
  }

  #startChecks() {
    this.#stopChecks()
    this.#declined.clear()
    this.#checkTimer = setInterval(() => this.#check(), GuidanceRule.RECHECK_MS)
  }

  #stopChecks() {
    clearInterval(this.#checkTimer)
    this.#checkTimer = null
    this.#checkRequest.abort()
    this.#withdrawOffer()
  }

  // The rest of the route against live traffic: its time now, and any faster route.
  async #check() {
    if (!this.#guide.canRecheck || this.#offer) return
    this.#checkRequest.abort()
    this.#checkRequest = new AbortController()
    const { signal } = this.#checkRequest
    try {
      const { current, faster } = await this.#service.checkRoute(this.#guide.remainingPath, signal, {
        heading: this.#guide.heading,
      })
      if (signal.aborted || !this.#guide.isGuiding) return
      this.#guide.setLiveTime(current.travelSeconds)
      const needed = Math.max(
        GuidanceRule.OFFER_MIN_SAVING_SECONDS,
        current.travelSeconds * GuidanceRule.OFFER_MIN_SAVING_SHARE,
      )
      const offer = faster.find(
        (route) => current.travelSeconds - route.travelSeconds >= needed && !this.#declined.has(this.#keyOf(route)),
      )
      if (offer) this.#makeOffer(offer, current.travelSeconds - offer.travelSeconds)
    } catch (error) {
      // The next check tries again; the drive carries on meanwhile.
      if (!signal.aborted) console.error(error)
    }
  }

  // Shows the faster route beside the driver's. Not answered in time, it goes away.
  #makeOffer(route, savingSeconds) {
    this.#offer = route
    this.#routes.showAlongside(route)
    this.#panel.showOffer({ savingSeconds, roads: route.mainRoads, durationMs: GuidanceRule.OFFER_MS })
    this.#voice.sayOffer(savingSeconds)
    this.#offerTimer = setTimeout(() => this.#declineOffer(), GuidanceRule.OFFER_MS)
  }

  #acceptOffer() {
    const route = this.#offer
    if (!route) return
    this.#withdrawOffer()
    this.#guide.replaceRoute(this.#routes.replaceRoutes([route]))
  }

  // The same roads aren't offered again this drive.
  #declineOffer() {
    if (!this.#offer) return
    this.#declined.add(this.#keyOf(this.#offer))
    this.#withdrawOffer()
    this.#routes.showAlongside(null)
  }

  #withdrawOffer() {
    clearTimeout(this.#offerTimer)
    this.#offer = null
    this.#panel.hideOffer()
  }

  #keyOf(route) {
    return route.mainRoads.join('|') || String(route.distance)
  }
}
