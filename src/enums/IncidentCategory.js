// TomTom iconCategory codes and the names shown to users.
export class IncidentCategory {
  static #byCode = new Map()

  static UNKNOWN = new IncidentCategory(0, 'Incident')
  static ACCIDENT = new IncidentCategory(1, 'Accident')
  static FOG = new IncidentCategory(2, 'Fog')
  static DANGEROUS_CONDITIONS = new IncidentCategory(3, 'Dangerous conditions')
  static RAIN = new IncidentCategory(4, 'Rain')
  static ICE = new IncidentCategory(5, 'Ice')
  static TRAFFIC_JAM = new IncidentCategory(6, 'Traffic jam')
  static LANE_CLOSED = new IncidentCategory(7, 'Lane closed')
  static ROAD_CLOSED = new IncidentCategory(8, 'Road closed')
  static ROAD_WORKS = new IncidentCategory(9, 'Road works')
  static WIND = new IncidentCategory(10, 'Wind')
  static FLOODING = new IncidentCategory(11, 'Flooding')
  static BROKEN_DOWN_VEHICLE = new IncidentCategory(14, 'Broken-down vehicle')

  constructor(code, label) {
    this.code = code
    this.label = label
    IncidentCategory.#byCode.set(code, this)
    Object.freeze(this)
  }

  static fromCode(code) {
    return IncidentCategory.#byCode.get(code) ?? IncidentCategory.UNKNOWN
  }
}
