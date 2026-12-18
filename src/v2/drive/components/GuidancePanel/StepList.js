import { Component } from '../../../../core/components/common/Component.js'
import { Format } from '../../../../core/utils/Format.js'
import { DriveEvent, GuidanceRule } from '../../enums/index.js'
import { ManeuverIcon } from './ManeuverIcon.js'

// Every step of the drive. Choosing one shows it on the map.
export class StepList extends Component {
  render() {
    return `<ol aria-label="Steps" class="-mx-2 max-h-[30dvh] space-y-0.5 overflow-y-auto"></ol>`
  }

  show(steps) {
    this.element.replaceChildren(...steps.map((step, index) => this.#createItem(step, steps[index + 1], index)))
  }

  // Marks the step that comes next.
  highlight(index) {
    this.element.querySelectorAll('button').forEach((button, buttonIndex) => {
      button.toggleAttribute('aria-current', buttonIndex === index)
    })
  }

  #createItem(step, next, index) {
    const item = document.createElement('li')
    const button = document.createElement('button')
    button.type = 'button'
    button.className =
      'flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-left text-sm text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 aria-current:bg-blue-50 aria-current:font-medium aria-current:text-blue-800'
    const icon = new ManeuverIcon('size-6 text-slate-600')
    icon.show(step)
    const text = document.createElement('span')
    text.className = 'min-w-0 flex-1'
    text.textContent = step.message
    button.append(icon.element, text)
    // How far to drive after this step, before the next one.
    if (next) {
      const distance = document.createElement('span')
      distance.className = 'shrink-0 text-xs text-slate-500'
      const meters = Math.round((next.offset - step.offset) / GuidanceRule.ROUND_METERS) * GuidanceRule.ROUND_METERS
      distance.textContent = Format.distance(meters)
      button.append(distance)
    }
    button.addEventListener('click', () => this.emit(DriveEvent.STEP_SELECT, index))
    item.append(button)
    return item
  }
}
