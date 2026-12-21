// How much slower a route is than the same drive with no traffic.
export class TrafficLevel {
  static LIGHT = new TrafficLevel('Light traffic', 1.25, 'bg-green-500')
  static MODERATE = new TrafficLevel('Moderate traffic', 1.6, 'bg-amber-500')
  static HEAVY = new TrafficLevel('Heavy traffic', Infinity, 'bg-red-600')
  // Routes from the backup router, which doesn't know today's traffic.
  static UNKNOWN = new TrafficLevel('Traffic unknown', Infinity, 'bg-slate-400')

  constructor(label, maxRatio, dotClass) {
    this.label = label
    this.maxRatio = maxRatio
    this.dotClass = dotClass
    Object.freeze(this)
  }

  static fromRatio(ratio) {
    const { LIGHT, MODERATE, HEAVY } = TrafficLevel
    return [LIGHT, MODERATE, HEAVY].find((level) => ratio <= level.maxRatio) ?? HEAVY
  }
}
