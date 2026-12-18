import { DriveMessage } from '../enums/index.js'

// The lanes at a junction, left to right: [{ directions, follow }], as the core Route gives them.
export class Lanes {
  // Which lanes to use, in words: "Use the left lane", "Use the 2 right lanes".
  // '' when every lane will do, or none is marked.
  static hint(lanes) {
    const use = lanes.map((lane, index) => (lane.follow ? index : -1)).filter((index) => index >= 0)
    if (use.length === 0 || use.length === lanes.length) return ''
    const side =
      use[0] === 0
        ? DriveMessage.LANE_LEFT
        : use.at(-1) === lanes.length - 1
          ? DriveMessage.LANE_RIGHT
          : DriveMessage.LANE_MIDDLE
    const count = use.length === 1 ? `${side} ${DriveMessage.LANE}` : `${use.length} ${side} ${DriveMessage.LANES}`
    return `${DriveMessage.USE_THE} ${count}`
  }
}
