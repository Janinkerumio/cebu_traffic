import { AppEvent } from '../../enums/index.js'
import { Component } from '../common/Component.js'

// Map button that returns to the current location. Also a MapLibre control, so the
// map places it with its other buttons. Round, large and blue so it stands out from them.
export class LocateButton extends Component {
  render() {
    return `
      <div class="maplibregl-ctrl">
        <button
          type="button"
          class="grid size-12 cursor-pointer place-items-center rounded-full bg-white text-blue-600 shadow-lg ring-1 ring-slate-900/10 transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 active:scale-95"
          aria-label="Go to my location"
          title="Go to my location"
        >
          <svg class="size-7" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm8.94 3A9 9 0 0 0 13 3.06V1h-2v2.06A9 9 0 0 0 3.06 11H1v2h2.06A9 9 0 0 0 11 20.94V23h2v-2.06A9 9 0 0 0 20.94 13H23v-2h-2.06ZM12 19a7 7 0 1 1 0-14 7 7 0 0 1 0 14Z" />
          </svg>
        </button>
      </div>
    `
  }

  onAdd() {
    this.find('button').addEventListener('click', () => this.emit(AppEvent.LOCATE))
    return this.element
  }

  onRemove() {
    this.element.remove()
  }
}
