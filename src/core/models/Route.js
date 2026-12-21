import { FlowAnimation, OrsManeuver, RouteRule, TrafficLevel } from '../enums/index.js'
import { PulseTrack } from './common/PulseTrack.js'

const TRAFFIC_SECTION = 'TRAFFIC'
const SPEED_LIMIT_SECTION = 'SPEED_LIMIT'
const LANES_SECTION = 'LANES'
const NO_STREET = '-' // openrouteservice's name for an unnamed road

// A drivable route. Made from TomTom (with live traffic, lanes and speed limits) or from
// openrouteservice (roads only, used when TomTom isn't working).
export class Route {
  static #nextId = 1

  #summary
  #instructions
  #speedLimits
  #laneGroups
  #trafficSections

  constructor({
    coordinates,
    summary,
    hasLiveTraffic = true,
    instructions = [],
    speedLimits = [],
    laneGroups = [],
    trafficSections = [],
  }) {
    this.id = Route.#nextId++
    this.coordinates = coordinates
    this.hasLiveTraffic = hasLiveTraffic
    this.#summary = summary
    this.#instructions = instructions
    this.#speedLimits = speedLimits
    this.#laneGroups = laneGroups
    this.#trafficSections = trafficSections
  }

  // A TomTom Orbis route.
  static fromTomTom({ summary, legs, sections = [], guidance }) {
    const coordinates = legs.flatMap((leg) =>
      leg.points.map(({ latitude, longitude }) => [longitude, latitude]),
    )
    const ofType = (type) => sections.filter((section) => section.sectionType === type)
    return new Route({
      coordinates,
      summary: {
        travelSeconds: summary.travelTimeInSeconds,
        distance: summary.lengthInMeters,
        arrivalTime: new Date(summary.arrivalTime),
        delaySeconds: Math.max(0, summary.trafficDelayInSeconds ?? 0),
      },
      instructions: Route.#readTomTomInstructions(guidance?.instructions ?? [], coordinates),
      speedLimits: ofType(SPEED_LIMIT_SECTION).map(({ startPointIndex, endPointIndex, maxSpeedLimitInKmh }) => ({
        from: startPointIndex,
        to: endPointIndex,
        kmh: maxSpeedLimitInKmh,
      })),
      laneGroups: ofType(LANES_SECTION).map(({ startPointIndex, endPointIndex, lanes }) => ({
        from: startPointIndex,
        to: endPointIndex,
        lanes: lanes.map(({ directions = [], follow = null }) => ({ directions, follow })),
      })),
      trafficSections: ofType(TRAFFIC_SECTION).map(({ startPointIndex, endPointIndex, magnitudeOfDelay }) => ({
        from: startPointIndex,
        to: endPointIndex,
        magnitude: magnitudeOfDelay,
      })),
    })
  }

  // An openrouteservice GeoJSON route. It knows the roads but not today's traffic.
  static fromOrs({ geometry, properties }, now = Date.now()) {
    const coordinates = geometry.coordinates.map(([lon, lat]) => [lon, lat])
    const { distance = 0, duration = 0 } = properties.summary
    let offset = 0
    const instructions = properties.segments
      .flatMap((segment) => segment.steps)
      .map(({ distance: length, duration: seconds, type, instruction, name, way_points: [index] }) => {
        const [longitude, latitude] = coordinates[index]
        const step = {
          routeOffsetInMeters: offset,
          travelTimeInSeconds: seconds,
          point: { latitude, longitude },
          pointIndex: index,
          maneuver: OrsManeuver.BY_TYPE[type] ?? OrsManeuver.OTHER,
          message: instruction.replace(/\.$/, ''),
          street: name && name !== NO_STREET ? name : '',
        }
        offset += length
        return step
      })
    return new Route({
      coordinates,
      hasLiveTraffic: false,
      summary: {
        travelSeconds: Math.round(duration),
        distance: Math.round(distance),
        arrivalTime: new Date(now + duration * 1000),
        delaySeconds: 0,
      },
      instructions,
    })
  }

  // The turn-by-turn steps: [{ routeOffsetInMeters, travelTimeInSeconds, point, pointIndex,
  // maneuver, message, street }], point being { latitude, longitude }.
  get instructions() {
    return this.#instructions
  }

  get travelSeconds() {
    return this.#summary.travelSeconds
  }

  get distance() {
    return this.#summary.distance
  }

  get arrivalTime() {
    return this.#summary.arrivalTime
  }

  // Time lost to traffic compared with driving the same route on empty roads.
  get delaySeconds() {
    return this.#summary.delaySeconds
  }

  get trafficLevel() {
    if (!this.hasLiveTraffic) return TrafficLevel.UNKNOWN
    const freeFlowSeconds = Math.max(1, this.travelSeconds - this.delaySeconds)
    return TrafficLevel.fromRatio(this.travelSeconds / freeFlowSeconds)
  }

  // The named roads that make up most of the route, in driving order.
  get mainRoads() {
    const lengths = new Map()
    this.#instructions.forEach(({ street, routeOffsetInMeters }, index) => {
      if (!street) return
      const end = this.#instructions[index + 1]?.routeOffsetInMeters ?? this.distance
      lengths.set(street, (lengths.get(street) ?? 0) + end - routeOffsetInMeters)
    })
    const longest = [...lengths.keys()]
      .sort((a, b) => lengths.get(b) - lengths.get(a))
      .slice(0, RouteRule.MAIN_ROADS)
    return [...lengths.keys()].filter((street) => longest.includes(street))
  }

  // The posted speed limits along the route: [{ from, to, kmh }], from and to being indexes
  // of its points. Stretches with no known limit are left out.
  get speedLimits() {
    return this.#speedLimits
  }

  // The lanes at junctions along the route, where TomTom knows them: [{ from, to, lanes }],
  // from and to being indexes of its points. lanes go left to right, each { directions, follow }:
  // the ways it goes, such as ['LEFT', 'STRAIGHT'], and the one to take there, if any.
  get laneGroups() {
    return this.#laneGroups
  }

  // For the animation: pulses slow down inside jams.
  get track() {
    const levels = this.coordinates.map(() => FlowAnimation.ROUTE_LEVEL)
    for (const { from, to } of this.#trafficSections) {
      levels.fill(FlowAnimation.ROUTE_JAM_LEVEL, from + 1, to + 1)
    }
    return new PulseTrack(this.coordinates, levels)
  }

  // The stretches of this route that are jammed right now.
  get jams() {
    return this.#trafficSections
      .map(({ from, to, magnitude }) => ({
        coordinates: this.coordinates.slice(from, to + 1),
        magnitude,
      }))
      .filter(({ coordinates }) => coordinates.length > 1)
  }

  // Orbis instructions name the route point where each turn is, not its index, so the
  // index is found going forward along the route.
  static #readTomTomInstructions(instructions, coordinates) {
    let from = 0
    return instructions.map(({ routeOffsetInMeters, routePath = [], maneuverPoint, maneuver, instructionMessage, nextRoadInfo }) => {
      const pointIndex = Route.#indexOf(coordinates, maneuverPoint, from)
      from = pointIndex
      return {
        routeOffsetInMeters,
        travelTimeInSeconds: routePath[0]?.travelTimeInSeconds ?? 0,
        point: maneuverPoint,
        pointIndex,
        maneuver,
        // Without the full stop, as legacy TomTom sent it: the voice adds its own.
        message: (instructionMessage ?? '').replace(/\.$/, ''),
        street: nextRoadInfo?.streetName?.text ?? '',
      }
    })
  }

  // The route point at { latitude, longitude }, or the nearest one when none is exact.
  static #indexOf(coordinates, { latitude, longitude }, from) {
    const exact = coordinates.findIndex(
      ([lon, lat], index) => index >= from && lon === longitude && lat === latitude,
    )
    if (exact >= 0) return exact
    const gap = ([lon, lat]) => (lon - longitude) ** 2 + (lat - latitude) ** 2
    return coordinates.reduce((best, point, index) => (gap(point) < gap(coordinates[best]) ? index : best), 0)
  }
}
