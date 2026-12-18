import { GeoJsonType, IncidentCategory, IncidentRule, Time } from '../enums/index.js'
import { Format } from '../utils/Format.js'
import { Geo } from '../utils/Geo.js'

export class Incident {
  static #nextId = 1

  #geometry
  #properties

  constructor({ geometry, properties }) {
    this.id = Incident.#nextId++
    this.#geometry = geometry
    this.#properties = properties
  }

  // TomTom's id: the same incident keeps it from one download to the next.
  get key() {
    return this.#properties.id ?? `${this.#properties.iconCategory}:${this.position.join(',')}`
  }

  get category() {
    return IncidentCategory.fromCode(this.#properties.iconCategory)
  }

  get isTrafficJam() {
    return this.category === IncidentCategory.TRAFFIC_JAM
  }

  get title() {
    return this.category.label
  }

  // Skips descriptions that only repeat the title, such as "Closed" for "Road closed".
  get description() {
    return (this.#properties.events ?? [])
      .map((event) => event.description)
      .filter((text) => text && !this.title.toLowerCase().includes(text.toLowerCase()))
      .join(', ')
  }

  get road() {
    return [this.#properties.from, this.#properties.to].filter(Boolean).join(' → ')
  }

  get delaySeconds() {
    return this.#properties.delayInSeconds ?? 0
  }

  // The delay, when it started and how much road it affects, as far as TomTom knows.
  get details() {
    const { startTime, lengthInMeters: length } = this.#properties
    const facts = []
    if (this.delaySeconds >= Time.SECONDS_PER_MINUTE) {
      facts.push(`${Format.duration(this.delaySeconds)} delay`)
    }
    if (startTime) facts.push(`Since ${Format.since(new Date(startTime))}`)
    if (length > 0) facts.push(`${Format.distance(length)} of road`)
    return facts.join(' · ')
  }

  // The affected stretch of road, or a single point.
  get coordinates() {
    const { coordinates } = this.#geometry
    return this.#isPoint ? [coordinates] : coordinates
  }

  // Where the marker goes: the point itself, or the middle of the affected road.
  get position() {
    return this.coordinates[Math.floor(this.coordinates.length / 2)]
  }

  distanceTo(position) {
    return Geo.distanceToLine(position, this.coordinates)
  }

  isNear(line) {
    return this.coordinates.some(
      (point) => Geo.distanceToLine(point, line) <= IncidentRule.NEAR_ROUTE_METERS,
    )
  }

  // A marker point, plus a line when the incident covers a stretch of road.
  toFeatures() {
    const marker = this.#toFeature({ type: GeoJsonType.POINT, coordinates: this.position })
    return this.#isPoint ? [marker] : [this.#toFeature(this.#geometry), marker]
  }

  get #isPoint() {
    return this.#geometry.type === GeoJsonType.POINT
  }

  #toFeature(geometry) {
    return { type: GeoJsonType.FEATURE, geometry, properties: { incidentId: this.id } }
  }
}
