import { Geo } from '../../../core/utils/Geo.js'
import { GuidanceRule, IncidentAheadRule, LaneRule, SpeedRule } from '../enums/index.js'
import { Instruction } from './Instruction.js'

// Where the driver is along a route, and what comes next.
// Each state is { index, step, then, distanceToStep, remainingMeters, remainingSeconds,
// isOnRoute, hasArrived, bearing, speedLimit, limitAhead }: `step` is the next thing to do and
// `then` the one after it. speedLimit is in km/h, or null where it isn't known, and limitAhead
// is a lower limit coming up, { kmh, distance, from }, or null. lanes are the lanes for the
// step, as the core Route gives them, once it is close; null where they aren't known.
// incidentAhead is the nearest incident on the road ahead, { incident, distance }, or null.
export class RouteProgress {
  #route
  #steps
  #limits // [{ from, to, kmh }] by route point
  #stepLanes // the lanes for each step, or null
  #incidents = [] // [{ incident, along }]: incidents on the route, by meters from its start
  #lengths // meters from the start of the route to each of its points
  #pointIndex = 0 // the route segment the driver was last on
  #traveled = 0
  #liveScale = 1 // live traffic time ÷ the route's own time, for what is left of it

  constructor(route) {
    this.#route = route
    this.#steps = Instruction.listOf(route)
    this.#limits = route.speedLimits
    let total = 0
    this.#lengths = route.coordinates.map((point, index) => {
      if (index > 0) total += Geo.distance(route.coordinates[index - 1], point)
      return total
    })
    this.#stepLanes = this.#lanesForSteps(route.laneGroups)
  }

  get steps() {
    return this.#steps
  }

  // What is left of the route, from a position on it to the end.
  remainingPath(position) {
    return [position, ...this.#route.coordinates.slice(this.#pointIndex + 1)]
  }

  // The time live traffic gives for the rest of the route. Later times scale with it.
  setLiveSeconds(seconds) {
    const planned = this.#route.travelSeconds - this.#secondsAt(this.#traveled)
    this.#liveScale = planned > 0 ? seconds / planned : 1
  }

  // Places a GPS position on the route. Off the route, the last place on it is kept.
  locate(position) {
    const ahead = this.#closest(position, this.#pointIndex, GuidanceRule.SEARCH_AHEAD_POINTS)
    // Far from where they were, such as after a detour: look along the whole route.
    const match = ahead.distance <= GuidanceRule.ON_ROUTE_METERS
      ? ahead
      : this.#closest(position, 0, this.#route.coordinates.length)
    const isOnRoute = match.distance <= GuidanceRule.ON_ROUTE_METERS
    if (isOnRoute) {
      this.#pointIndex = match.index
      this.#traveled = match.traveled
    }
    const bearing = isOnRoute ? this.bearingAt(this.#pointIndex) : null
    const speedLimit = isOnRoute ? this.#limitAt(this.#pointIndex) : null
    const limitAhead = isOnRoute ? this.#lowerLimitAhead(speedLimit) : null
    const incidentAhead = isOnRoute ? this.#incidentAhead() : null
    return {
      ...this.#stateAt(this.#traveled, this.#nextIndex(this.#traveled)),
      isOnRoute,
      bearing,
      speedLimit,
      limitAhead,
      incidentAhead,
    }
  }

  // The direction the route heads from one of its points, in degrees from north.
  bearingAt(pointIndex) {
    const line = this.#route.coordinates
    const index = Math.min(Math.max(pointIndex, 0), line.length - 2)
    return index < 0 ? 0 : Geo.bearing(line[index], line[index + 1])
  }

  // The state just before a step, for looking through the steps without driving.
  atStep(index) {
    const before = index > 0 ? this.#steps[index - 1].offset : 0
    const bearing = this.bearingAt(this.#steps[index].pointIndex)
    // Looking through the steps, each shows its lanes however far it is.
    return { ...this.#stateAt(before, index), isOnRoute: true, bearing, lanes: this.#stepLanes[index] }
  }

  // Each step gets the lane group just before it, if close enough and after the step before.
  // Only groups that say which lanes to take count.
  #lanesForSteps(groups) {
    const useful = groups.filter(({ lanes }) => lanes.some((lane) => lane.follow))
    return this.#steps.map((step, index) => {
      const after = index > 0 ? this.#steps[index - 1].pointIndex : -1
      const group = useful
        .filter(({ from }) => from > after && from <= step.pointIndex)
        .filter(({ from }) => this.#lengths[step.pointIndex] - this.#lengths[from] <= LaneRule.ATTACH_METERS)
        .at(-1)
      return group?.lanes ?? null
    })
  }

  // Finds which of these core Incidents are on the route, going its way, and how far along.
  // Done once for each download of incidents, not at each position.
  placeIncidents(incidents) {
    const box = this.#boxAround()
    this.#incidents = incidents
      .filter(({ coordinates }) => coordinates.some((point) => Geo.isInside(point, box)))
      .map((incident) => ({ incident, along: this.#alongRoute(incident.coordinates) }))
      .filter(({ along }) => along !== null)
      .sort((a, b) => a.along - b.along)
  }

  #incidentAhead() {
    const next = this.#incidents.find(({ along }) => along > this.#traveled)
    if (!next) return null
    const distance = next.along - this.#traveled
    return distance <= IncidentAheadRule.SHOW_METERS ? { incident: next.incident, distance } : null
  }

  // Where an incident first meets the route, in meters from its start, or null if it
  // doesn't. A stretch must go the route's way, or it is the other side of the road.
  #alongRoute(points) {
    const line = this.#route.coordinates
    for (let index = 0; index < points.length; index++) {
      const match = this.#closest(points[index], 0, line.length)
      if (match.distance > IncidentAheadRule.ON_ROUTE_METERS) continue
      if (points.length > 1) {
        const [from, to] = index + 1 < points.length ? [points[index], points[index + 1]] : [points[index - 1], points[index]]
        const turn = Geo.turn(Geo.bearing(from, to), this.bearingAt(match.index))
        if (turn > IncidentAheadRule.MAX_TURN_DEGREES) continue
      }
      return match.traveled
    }
    return null
  }

  // The route's bounds, a little wider: [[west, south], [east, north]].
  #boxAround() {
    const margin = IncidentAheadRule.NEAR_DEGREES
    const lons = this.#route.coordinates.map(([lon]) => lon)
    const lats = this.#route.coordinates.map(([, lat]) => lat)
    return [
      [Math.min(...lons) - margin, Math.min(...lats) - margin],
      [Math.max(...lons) + margin, Math.max(...lats) + margin],
    ]
  }

  #limitAt(pointIndex) {
    return this.#limits.find(({ from, to }) => pointIndex >= from && pointIndex < to)?.kmh ?? null
  }

  // The next stretch with a lower limit, if it starts close ahead.
  #lowerLimitAhead(current) {
    if (current === null) return null
    const next = this.#limits.find(({ from }) => from > this.#pointIndex)
    if (!next || next.kmh >= current) return null
    const distance = this.#lengths[next.from] - this.#traveled
    return distance <= SpeedRule.LIMIT_AHEAD_METERS ? { kmh: next.kmh, distance, from: next.from } : null
  }

  // The first step still ahead.
  #nextIndex(traveled) {
    const index = this.#steps.findIndex((step) => step.offset > traveled + GuidanceRule.PASSED_METERS)
    return index === -1 ? this.#steps.length - 1 : index
  }

  #stateAt(traveled, index) {
    const remainingMeters = Math.max(0, this.#route.distance - traveled)
    const step = this.#steps[index] ?? null
    return {
      index,
      step,
      then: this.#steps[index + 1] ?? null,
      distanceToStep: step ? Math.max(0, step.offset - traveled) : remainingMeters,
      remainingMeters,
      remainingSeconds: Math.max(0, (this.#route.travelSeconds - this.#secondsAt(traveled)) * this.#liveScale),
      hasArrived: remainingMeters <= GuidanceRule.ARRIVED_METERS,
      lanes: step && step.offset - traveled <= LaneRule.SHOW_METERS ? this.#stepLanes[index] : null,
    }
  }

  // Driving time from the start to a distance along the route, between the steps' times.
  #secondsAt(traveled) {
    const after = this.#steps.findIndex((step) => step.offset > traveled)
    if (after === -1) return this.#route.travelSeconds
    if (after === 0) return 0
    const [from, to] = [this.#steps[after - 1], this.#steps[after]]
    const share = (traveled - from.offset) / (to.offset - from.offset)
    return from.seconds + (to.seconds - from.seconds) * share
  }

  // The nearest point to a position on `count` route segments from `start`.
  #closest(position, start, count) {
    const line = this.#route.coordinates
    const end = Math.min(line.length - 1, start + count)
    let best = { distance: Infinity, index: start, traveled: this.#lengths[start] ?? 0 }
    for (let index = start; index < end; index++) {
      const point = Geo.closestPoint(position, line[index], line[index + 1])
      const distance = Geo.distance(position, point)
      if (distance < best.distance) {
        best = { distance, index, traveled: this.#lengths[index] + Geo.distance(line[index], point) }
      }
    }
    return best
  }
}
