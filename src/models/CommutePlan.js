import { GeoJsonType } from '../enums/index.js'

// A trip by jeepney: walks and rides, one after another.
export class CommutePlan {
  static #nextId = 1

  // legs: { kind: 'walk' | 'ride', coordinates, meters, seconds, route?, board?, alight?, trafficLevel? }
  // trafficLevel: the ride's average traffic, 1 for clear roads, or null when unknown.
  constructor(legs) {
    this.id = CommutePlan.#nextId++
    this.legs = legs
  }

  get seconds() {
    return this.legs.reduce((total, leg) => total + leg.seconds, 0)
  }

  get rides() {
    return this.legs.filter((leg) => leg.kind === 'ride')
  }

  get transfers() {
    return this.rides.length - 1
  }

  get walkMeters() {
    return this.legs.filter((leg) => leg.kind === 'walk').reduce((total, leg) => total + leg.meters, 0)
  }

  get arrivalTime() {
    return new Date(Date.now() + this.seconds * 1000)
  }

  // The same jeepneys in the same order count as the same plan.
  get key() {
    return this.rides.map((ride) => ride.route.id).join('>')
  }

  get coordinates() {
    return this.legs.flatMap((leg) => leg.coordinates)
  }

  toGeoJSON() {
    const lines = this.legs.map((leg) => ({
      type: GeoJsonType.FEATURE,
      geometry: { type: GeoJsonType.LINE_STRING, coordinates: leg.coordinates },
      properties: { kind: leg.kind, label: leg.route?.label ?? '' },
    }))
    const stops = this.rides.flatMap(({ board, alight }) =>
      [board, alight].map((stop) => ({
        type: GeoJsonType.FEATURE,
        geometry: { type: GeoJsonType.POINT, coordinates: stop.position },
        properties: { kind: 'stop' },
      })),
    )
    return { type: GeoJsonType.FEATURE_COLLECTION, features: [...lines, ...stops] }
  }
}
