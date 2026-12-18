import { AppEvent, MapEvent, Time } from '../../../../core/enums/index.js'
import { Geo } from '../../../../core/utils/Geo.js'
import { DriveEvent, DriveMessage, GuidanceRule, SpeedRule } from '../../enums/index.js'
import { RouteProgress } from '../../models/RouteProgress.js'

// Turn-by-turn guidance along the chosen drive route, for DriveController. Live, the
// driver's position moves through the steps and the map follows them, turned to face the
// way ahead unless the driver chose north up. Otherwise the steps are looked through by hand.
// Off the route for a while, it asks for a new route with REROUTE { position, heading }.
// For the voice it announces GUIDANCE_BEGIN { steps, isLive }, PROGRESS (each new state
// while live, with speedKmh and isSpeeding added) and ROUTE_REPLACED.
export class GuidanceController extends EventTarget {
  #map
  #panel
  #location
  #preferences
  #progress = null // null while not guiding
  #state = null // where the driver was last, from RouteProgress
  #isLive = false
  #isFollowing = true
  #heading = null // the way the driver is going, in degrees from north, once known
  #speedKmh = null // how fast the driver is going, once known
  #lastFix = null // { position, time }, to work out the speed where the device doesn't give it
  #incidents = [] // the core Incidents, latest download
  #rerouteTimer = null // runs while the driver is off the route
  #isRerouting = false
  #lastRerouteAt = -Infinity

  constructor({ map, panel, location, preferences }) {
    super()
    this.#map = map
    this.#panel = panel
    this.#location = location
    this.#preferences = preferences
  }

  start() {
    this.#panel.addEventListener(DriveEvent.GUIDANCE_END, () => this.end())
    this.#panel.addEventListener(DriveEvent.STEP_SELECT, ({ detail }) => this.#showStep(detail))
    this.#panel.addEventListener(DriveEvent.RECENTER, () => this.#recenter())
    this.#panel.addEventListener(DriveEvent.HEADING_TOGGLE, () => this.#toggleHeading())
    this.#map.addEventListener(AppEvent.LOCATE, () => {
      if (this.#progress && this.#isLive) this.#recenter()
    })
    this.#location.addEventListener(AppEvent.LOCATION_CHANGE, ({ detail }) => this.#move(detail))

    // Moving, turning or tilting the map by hand stops it following, until Re-centre.
    // The camera's own moves have no originalEvent.
    for (const type of [MapEvent.DRAG_START, MapEvent.ROTATE_START, MapEvent.PITCH_START]) {
      this.#map.instance.on(type, ({ originalEvent }) => {
        if (originalEvent && this.#progress && this.#isLive) this.#setFollowing(false)
      })
    }
  }

  get #isHeadingUp() {
    return this.#preferences.values.isHeadingUp ?? GuidanceRule.IS_HEADING_UP
  }

  // isLive: the steps follow the driver's position, so the trip starts where they are.
  begin({ route, isLive }) {
    const progress = new RouteProgress(route)
    if (progress.steps.length === 0) {
      console.warn(DriveMessage.NO_STEPS)
      return
    }
    progress.placeIncidents(this.#incidents)
    this.#progress = progress
    this.#state = null
    this.#heading = null
    this.#speedKmh = null
    this.#lastFix = null
    this.#lastRerouteAt = -Infinity
    const { current } = this.#location
    this.#isLive = isLive && current !== null
    this.#panel.start({ steps: progress.steps, isLive: this.#isLive })
    this.#panel.setHeadingUp(this.#isHeadingUp)
    this.#announce(DriveEvent.GUIDANCE_BEGIN, { steps: progress.steps, isLive: this.#isLive })
    if (this.#isLive) {
      this.#setFollowing(true)
      this.#move(current)
    } else {
      this.#showStep(0)
    }
  }

  // Carries on along a new route from where the driver is now.
  replaceRoute(route) {
    this.#isRerouting = false
    const progress = new RouteProgress(route)
    if (!this.#progress || progress.steps.length === 0) return
    progress.placeIncidents(this.#incidents)
    this.#progress = progress
    this.#panel.start({ steps: progress.steps, isLive: true })
    this.#panel.setFollowing(this.#isFollowing)
    this.#announce(DriveEvent.ROUTE_REPLACED)
    const { current } = this.#location
    if (current) this.#move(current)
  }

  // No new route came. It is tried again if the driver is still off the route.
  rerouteFailed() {
    this.#isRerouting = false
    if (!this.#progress) return
    this.#panel.setStatus(DriveMessage.OFF_ROUTE)
    this.#watchOffRoute(false)
  }

  get isGuiding() {
    return this.#progress !== null
  }

  // Following the driver's position, rather than looking through the steps.
  get isLive() {
    return this.#progress !== null && this.#isLive
  }

  // A check against live traffic makes sense: the driver is on the route and on their way.
  get canRecheck() {
    return this.#isLive && !this.#isRerouting && this.#state?.isOnRoute === true && !this.#state.hasArrived
  }

  // What is left of the route, from the driver's position.
  get remainingPath() {
    return this.#progress.remainingPath(this.#location.current.position)
  }

  // The way the driver is going, in degrees from north, or null.
  get heading() {
    return this.#heading
  }

  // Incidents from a new download. Those on the road ahead show and are said.
  setIncidents(incidents) {
    this.#incidents = incidents
    if (!this.#progress) return
    this.#progress.placeIncidents(incidents)
    const { current } = this.#location
    if (current && this.#isLive) this.#move(current)
  }

  // The time live traffic gives for the rest of the route, which moves the arrival time.
  setLiveTime(seconds) {
    if (!this.#progress) return
    this.#progress.setLiveSeconds(seconds)
    this.#panel.setChecked(new Date())
    const { current } = this.#location
    if (current) this.#move(current)
  }

  end() {
    if (!this.#progress) return
    this.#progress = null
    this.#state = null
    this.#isRerouting = false
    this.#stopRerouteTimer()
    this.#map.showHeading(null)
    this.#panel.stop()
    this.#announce(DriveEvent.GUIDANCE_STOP)
  }

  #move(fix) {
    if (!this.#progress || !this.#isLive) return
    const { position, heading } = fix
    this.#speedKmh = this.#speedOf(fix)
    const located = this.#progress.locate(position)
    const isSpeeding =
      located.speedLimit !== null &&
      this.#speedKmh !== null &&
      this.#speedKmh > located.speedLimit + SpeedRule.TOLERANCE_KMH
    const state = { ...located, speedKmh: this.#speedKmh, isSpeeding }
    this.#state = state
    this.#panel.showSpeed(state)
    this.#panel.showIncidentAhead(state.incidentAhead)
    this.#announce(DriveEvent.PROGRESS, state)
    // On the route its direction is steadier than the GPS heading, which jumps when slow.
    this.#heading = state.bearing ?? heading ?? this.#heading
    this.#map.showHeading(this.#heading)
    this.#panel.showProgress(state, { isLive: true })
    if (!this.#isRerouting) this.#panel.setStatus(state.isOnRoute ? '' : DriveMessage.OFF_ROUTE)
    this.#watchOffRoute(state.isOnRoute)
    if (this.#isFollowing) this.#follow(position)
  }

  // Off the route, a timer starts; back on it before the timer ends, nothing happens.
  // A timer, not a count of positions, so it also works while standing still.
  #watchOffRoute(isOnRoute) {
    if (isOnRoute) {
      this.#stopRerouteTimer()
      return
    }
    if (this.#rerouteTimer !== null || this.#isRerouting) return
    const sinceLast = performance.now() - this.#lastRerouteAt
    const wait = Math.max(GuidanceRule.REROUTE_AFTER_MS, GuidanceRule.REROUTE_GAP_MS - sinceLast)
    this.#rerouteTimer = setTimeout(() => {
      this.#rerouteTimer = null
      this.#reroute()
    }, wait)
  }

  #reroute() {
    const { current } = this.#location
    if (!this.#progress || !current) return
    // A rough fix may only seem off the route: wait for a better one.
    if (current.accuracy > GuidanceRule.REROUTE_MAX_ACCURACY_METERS) {
      this.#watchOffRoute(false)
      return
    }
    this.#isRerouting = true
    this.#lastRerouteAt = performance.now()
    this.#panel.setStatus(DriveMessage.REROUTING)
    this.#announce(DriveEvent.REROUTE, { position: current.position, heading: this.#heading })
  }

  // In km/h: the device's own speed, or else the distance between two positions over the
  // time between them. The same position again, such as on Re-centre, keeps the last speed,
  // and so does a jump too fast to be driving.
  #speedOf({ position, speed, time }) {
    const last = this.#lastFix
    if (last && time === last.time) return this.#speedKmh
    this.#lastFix = { position, time }
    if (speed !== null) return speed * SpeedRule.KMH_PER_MPS
    if (!last) return null
    const gap = time - last.time
    if (gap < SpeedRule.MIN_FIX_GAP_MS) return this.#speedKmh
    if (gap > SpeedRule.MAX_FIX_GAP_MS) return null
    const metersPerSecond = Geo.distance(last.position, position) / (gap / Time.MS_PER_SECOND)
    const kmh = metersPerSecond * SpeedRule.KMH_PER_MPS
    return kmh > SpeedRule.MAX_KMH ? this.#speedKmh : kmh
  }

  #announce(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }))
  }

  #stopRerouteTimer() {
    clearTimeout(this.#rerouteTimer)
    this.#rerouteTimer = null
  }

  #follow(position) {
    const isHeadingUp = this.#isHeadingUp && this.#heading !== null
    this.#map.follow(position, {
      zoom: GuidanceRule.ZOOM,
      bearing: isHeadingUp ? this.#heading : 0,
      pitch: isHeadingUp ? GuidanceRule.PITCH : 0,
      lowerShare: isHeadingUp ? GuidanceRule.DRIVER_LOWER_SHARE : 0,
      duration: GuidanceRule.FOLLOW_MS,
    })
  }

  // Shows one step on the map, facing the way the route goes from it.
  // Live, the map stops following until Re-centre.
  #showStep(index) {
    if (!this.#progress) return
    const { steps } = this.#progress
    const clamped = Math.min(Math.max(index, 0), steps.length - 1)
    const state = this.#progress.atStep(clamped)
    if (this.#isLive) this.#setFollowing(false)
    else this.#panel.showProgress(state, { isLive: false })
    this.#map.centerOn(steps[clamped].position, {
      zoom: GuidanceRule.ZOOM,
      bearing: this.#isHeadingUp ? state.bearing : 0,
      pitch: this.#isHeadingUp ? GuidanceRule.PITCH : 0,
    })
  }

  #toggleHeading() {
    this.#preferences.update({ isHeadingUp: !this.#isHeadingUp })
    this.#panel.setHeadingUp(this.#isHeadingUp)
    if (this.#isLive) this.#recenter()
    else this.#showStep(this.#panel.index)
  }

  #recenter() {
    this.#setFollowing(true)
    const { current } = this.#location
    if (current) this.#move(current)
  }

  #setFollowing(isFollowing) {
    this.#isFollowing = isFollowing
    this.#panel.setFollowing(isFollowing)
  }
}
