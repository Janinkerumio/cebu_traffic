import { AppEvent } from '../../enums/index.js'
import { Component } from '../common/Component.js'

// A short instruction over the map while a point is being picked, with a way out.
export class MapHint extends Component {
  render() {
    return `
      <div hidden role="status"
        class="absolute inset-x-3 top-16 z-10 flex items-center justify-between gap-3 rounded-full bg-slate-900 py-1.5 pr-1.5 pl-4 text-sm text-white shadow-lg md:inset-x-auto md:left-1/2 md:-translate-x-1/2"
      >
        <span data-text></span>
        <button type="button" data-cancel
          class="cursor-pointer rounded-full px-3 py-1.5 font-medium text-blue-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-blue-300"
        >Cancel</button>
      </div>
    `
  }

  onMount() {
    this.find('[data-cancel]').addEventListener('click', () => this.emit(AppEvent.CLOSE))
  }

  show(text) {
    this.find('[data-text]').textContent = text
    this.element.hidden = false
  }

  hide() {
    this.element.hidden = true
  }
}
