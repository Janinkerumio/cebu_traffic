import { AppEvent } from '../enums/index.js'
import { Component } from './common/Component.js'

// Top bar with the button that shows or hides the map options.
export class AppHeader extends Component {
  render() {
    return `
      <header class="fixed inset-x-0 top-0 z-50 flex h-14 items-center gap-2 border-b border-slate-200 bg-white px-2">
        <button
          type="button" aria-label="Map options" aria-controls="map-options" aria-expanded="false"
          class="grid size-10 cursor-pointer place-items-center rounded-md text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <svg viewBox="0 0 20 20" class="size-5 fill-none stroke-current stroke-2" aria-hidden="true">
            <path d="M3 5h14M3 10h14M3 15h14" stroke-linecap="round" />
          </svg>
        </button>
        <h1 class="text-lg font-semibold text-slate-900">Cebu Traffic</h1>
      </header>
    `
  }

  onMount() {
    this.#menuButton.addEventListener('click', () => this.emit(AppEvent.MENU_TOGGLE))
  }

  showMenuOpen(isOpen) {
    this.#menuButton.setAttribute('aria-expanded', String(isOpen))
  }

  focusMenuButton() {
    this.#menuButton.focus()
  }

  get #menuButton() {
    return this.find('button')
  }
}
