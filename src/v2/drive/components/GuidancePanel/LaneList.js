import { Component } from '../../../../core/components/common/Component.js'
import { GuidanceRule, LaneIconOf, ManeuverIcon as Icon } from '../../enums/index.js'
import { Lanes } from '../../models/Lanes.js'
import { ManeuverIcon } from './ManeuverIcon.js'

// Mirrors a drawing on the 24-wide grid, for left arrows.
const MIRROR = 'matrix(-1 0 0 1 24 0)'

// The lanes at the next junction, left to right. The ones to use are bright, with the
// way to take bright too; the others are faded.
export class LaneList extends Component {
  render() {
    return `<div data-lanes hidden role="img" class="flex justify-center gap-1.5 px-4 pb-3"></div>`
  }

  // null hides them.
  show(lanes) {
    this.element.hidden = !lanes
    if (!lanes) return
    this.element.ariaLabel = Lanes.hint(lanes)
    this.element.replaceChildren(...lanes.map((lane) => this.#createLane(lane)))
  }

  #createLane({ directions, follow }) {
    const lane = document.createElement('span')
    lane.className = `grid size-9 place-items-center rounded-md bg-blue-800 ${follow ? '' : 'opacity-40'}`
    const ways = directions.length ? directions : ['STRAIGHT']
    // Only fixed drawings go in here, never outside text.
    lane.innerHTML = `
      <svg viewBox="0 0 24 24" class="size-7 fill-none stroke-current stroke-[2.5] [stroke-linecap:round] [stroke-linejoin:round]" aria-hidden="true">
        ${ways.map((way) => this.#arrow(way, !follow || way === follow)).join('')}
      </svg>
    `
    return lane
  }

  // In a lane to use, the other ways it allows are dimmed.
  #arrow(way, isBright) {
    const shape = ManeuverIcon.shapeOf(LaneIconOf[way] ?? Icon.STRAIGHT)
    const mirror = GuidanceRule.LEFT.test(way) ? ` transform="${MIRROR}"` : ''
    return `<g${mirror} opacity="${isBright ? 1 : 0.45}">${shape}</g>`
  }
}
