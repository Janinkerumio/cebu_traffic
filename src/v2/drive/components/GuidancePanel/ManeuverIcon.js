import { Component } from '../../../../core/components/common/Component.js'
import { ManeuverIcon as Icon } from '../../enums/index.js'

// Drawings on a 24 × 24 grid. Turns point right; left turns mirror them.
const SHAPES = Object.freeze({
  [Icon.STRAIGHT]: '<path d="M12 20V5M6 11l6-6 6 6" />',
  [Icon.SLIGHT_TURN]: '<path d="M8 20v-7l8-8M10 5h6v6" />',
  [Icon.TURN]: '<path d="M7 20v-7a4 4 0 0 1 4-4h9M15 4l5 5-5 5" />',
  [Icon.SHARP_TURN]: '<path d="M8 3v9l9 9M11 21h6v-6" />',
  // Turning back is to the left where people drive on the right, as in the Philippines.
  [Icon.U_TURN]: '<path d="M16 20V10a4 4 0 0 0-8 0v8M4 14l4 4 4-4" />',
  [Icon.ROUNDABOUT]: '<circle cx="12" cy="11" r="4" /><path d="M12 21v-6M15 8l5-5M15 3h5v5" />',
  [Icon.ARRIVE]: '<path d="M6 21V4h11l-2.5 4L17 12H6" />',
})

// The arrow for one step of the drive.
export class ManeuverIcon extends Component {
  #sizeClass

  constructor(sizeClass) {
    super()
    this.#sizeClass = sizeClass
  }

  render() {
    return `
      <svg viewBox="0 0 24 24" class="${this.#sizeClass} shrink-0 fill-none stroke-current stroke-[2.5] [stroke-linecap:round] [stroke-linejoin:round] data-left:-scale-x-100" aria-hidden="true"></svg>
    `
  }

  // The drawing for one icon, for building other pictures such as lanes.
  static shapeOf(icon) {
    return SHAPES[icon]
  }

  show(step) {
    this.element.innerHTML = SHAPES[step.icon]
    this.element.toggleAttribute('data-left', step.isLeft)
  }
}
