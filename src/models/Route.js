import { FlowAnimation, RouteRule, TrafficLevel } from '../enums/index.js'
import { PulseTrack } from './common/PulseTrack.js'

const TRAFFIC_SECTION = 'TRAFFIC'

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
    this.#instructions = guidance?.instructions ?? []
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
    return Math.max(0, this.travelSeconds - this.#summary.noTrafficTravelTimeInSeconds)
  }

  get trafficLevel() {
    return TrafficLevel.fromRatio(this.travelSeconds / this.#summary.noTrafficTravelTimeInSeconds)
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

  get #trafficSections() {
    return this.#sections.filter((section) => section.sectionType === TRAFFIC_SECTION)
  }
}
