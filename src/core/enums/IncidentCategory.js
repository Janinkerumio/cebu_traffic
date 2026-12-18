// TomTom Orbis iconCategory codes and the names shown to users.
export class IncidentCategory {
  static #byCode = new Map()

  static UNKNOWN = new IncidentCategory('unknown', 'Incident')
  static ACCIDENT = new IncidentCategory('accident', 'Accident')
  static FOG = new IncidentCategory('fog', 'Fog')
  static DANGEROUS_CONDITIONS = new IncidentCategory('dangerousConditions', 'Dangerous conditions')
  static RAIN = new IncidentCategory('rain', 'Rain')
  static ICE = new IncidentCategory('ice', 'Ice')
  static TRAFFIC_JAM = new IncidentCategory('jam', 'Traffic jam')
  static LANE_CLOSED = new IncidentCategory('laneClosed', 'Lane closed')
  static ROAD_CLOSED = new IncidentCategory('roadClosed', 'Road closed')
  static ROAD_WORKS = new IncidentCategory('roadWorks', 'Road works')
  static WIND = new IncidentCategory('wind', 'Wind')
  static FLOODING = new IncidentCategory('flooding', 'Flooding')
  static BROKEN_DOWN_VEHICLE = new IncidentCategory('brokenDownVehicle', 'Broken-down vehicle')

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
