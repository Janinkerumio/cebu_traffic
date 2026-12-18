import { DriveMessage, GuidanceRule, ManeuverIcon, ManeuverIconOf } from '../enums/index.js'

// One step of a drive: what to do, where, and how far along the route it comes.
export class Instruction {
  // The steps of a core Route, from its TomTom instructions.
  static listOf(route) {
    const { instructions } = route
    return instructions.map(
      (instruction, index) =>
        new Instruction({ ...instruction, combinedMessage: Instruction.#combine(instruction, instructions[index + 1]) }),
    )
  }

  // "Turn right onto M. Velez, then turn left". TomTom Orbis doesn't send this.
  static #combine(step, next) {
    if (!next || !step.message || !next.message) return ''
    const second = next.message.charAt(0).toLowerCase() + next.message.slice(1)
    return `${step.message}, ${DriveMessage.SAY_THEN} ${second}`
  }

  constructor({ routeOffsetInMeters, travelTimeInSeconds, point, pointIndex, maneuver, message, combinedMessage, street }) {
    this.offset = routeOffsetInMeters // meters from the start of the route
    this.seconds = travelTimeInSeconds // driving time from the start of the route
    this.position = [point.longitude, point.latitude]
    this.pointIndex = pointIndex // the route point where it happens
    this.maneuver = maneuver
    this.message = message ?? ''
    // This step and the next said together, such as "Turn right then turn left". '' if none.
    this.combinedMessage = combinedMessage ?? ''
    this.street = street ?? ''
  }

  get icon() {
    if (ManeuverIconOf[this.maneuver]) return ManeuverIconOf[this.maneuver]
    return GuidanceRule.ROUNDABOUT.test(this.maneuver) ? ManeuverIcon.ROUNDABOUT : ManeuverIcon.STRAIGHT
  }

  // Left turns use the right turn's icon, mirrored.
  get isLeft() {
    return GuidanceRule.LEFT.test(this.maneuver)
  }

  get isArrival() {
    return this.icon === ManeuverIcon.ARRIVE
  }
}
