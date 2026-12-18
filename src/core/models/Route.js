import { FlowAnimation, RouteRule, TrafficLevel } from '../enums/index.js'
import { PulseTrack } from './common/PulseTrack.js'

const TRAFFIC_SECTION = 'TRAFFIC'
const SPEED_LIMIT_SECTION = 'SPEED_LIMIT'
const LANES_SECTION = 'LANES'

export class Route {
  static #nextId = 1

  #summary
  #sections
  #instructions

  constructor({ summary, legs, sections = [], guidance }) {
    this.id = Route.#nextId++
    this.coordinates = legs.flatMap((leg) =>
      leg.points.map(({ latitude, longitude }) => [longitude, latitude]),
    )
    this.#summary = summary
    this.#sections = sections
    this.#instructions = this.#readInstructions(guidance?.instructions ?? [])
  }

  // The turn-by-turn steps: [{ routeOffsetInMeters, travelTimeInSeconds, point, pointIndex,
  // maneuver, message, street }], point being { latitude, longitude }.
  get instructions() {
    return this.#instructions
  }

  get travelSeconds() {
    return this.#summary.travelTimeInSeconds
  }

  get distance() {
    return this.#summary.lengthInMeters
  }

  get arrivalTime() {
    return new Date(this.#summary.arrivalTime)
  }

  // Time lost to traffic compared with driving the same route on empty roads.
  get delaySeconds() {
    return Math.max(0, this.#summary.trafficDelayInSeconds ?? 0)
  }

  get trafficLevel() {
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
    return this.#sections
      .filter((section) => section.sectionType === SPEED_LIMIT_SECTION)
      .map(({ startPointIndex, endPointIndex, maxSpeedLimitInKmh }) => ({
        from: startPointIndex,
        to: endPointIndex,
        kmh: maxSpeedLimitInKmh,
      }))
  }

  // The lanes at junctions along the route, where TomTom knows them: [{ from, to, lanes }],
  // from and to being indexes of its points. lanes go left to right, each { directions, follow }:
  // the ways it goes, such as ['LEFT', 'STRAIGHT'], and the one to take there, if any.
  get laneGroups() {
    return this.#sections
      .filter((section) => section.sectionType === LANES_SECTION)
      .map(({ startPointIndex, endPointIndex, lanes }) => ({
        from: startPointIndex,
        to: endPointIndex,
        lanes: lanes.map(({ directions = [], follow = null }) => ({ directions, follow })),
      }))
  }

  // For the animation: pulses slow down inside jams.
  get track() {
    const levels = this.coordinates.map(() => FlowAnimation.ROUTE_LEVEL)
    for (const { startPointIndex, endPointIndex } of this.#trafficSections) {
      levels.fill(FlowAnimation.ROUTE_JAM_LEVEL, startPointIndex + 1, endPointIndex + 1)
    }
    return new PulseTrack(this.coordinates, levels)
  }

  // The stretches of this route that are jammed right now.
  get jams() {
    return this.#trafficSections
      .map(({ startPointIndex, endPointIndex, magnitudeOfDelay }) => ({
        coordinates: this.coordinates.slice(startPointIndex, endPointIndex + 1),
        magnitude: magnitudeOfDelay,
      }))
      .filter(({ coordinates }) => coordinates.length > 1)
  }

  // Orbis instructions name the route point where each turn is, not its index, so the
  // index is found going forward along the route.
  #readInstructions(instructions) {
    let from = 0
    return instructions.map(({ routeOffsetInMeters, routePath = [], maneuverPoint, maneuver, instructionMessage, nextRoadInfo }) => {
      const pointIndex = this.#indexOf(maneuverPoint, from)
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
  #indexOf({ latitude, longitude }, from) {
    const exact = this.coordinates.findIndex(
      ([lon, lat], index) => index >= from && lon === longitude && lat === latitude,
    )
    if (exact >= 0) return exact
    const gap = ([lon, lat]) => (lon - longitude) ** 2 + (lat - latitude) ** 2
    return this.coordinates.reduce((best, point, index) => (gap(point) < gap(this.coordinates[best]) ? index : best), 0)
  }

  get #trafficSections() {
    return this.#sections.filter((section) => section.sectionType === TRAFFIC_SECTION)
  }
}
