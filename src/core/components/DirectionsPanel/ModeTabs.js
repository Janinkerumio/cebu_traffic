import { AppEvent, TravelMode } from '../../enums/index.js'
import { Component } from '../common/Component.js'

const MODES = [
  { id: TravelMode.DRIVE, label: 'Drive', icon: '<path d="M4 11.5 5.6 7A2 2 0 0 1 7.5 5.6h5A2 2 0 0 1 14.4 7l1.6 4.5M4 11.5h12v3.5H4zM6 15v1.5M14 15v1.5" stroke-linecap="round" stroke-linejoin="round" /><circle cx="6.8" cy="13.2" r=".6" /><circle cx="13.2" cy="13.2" r=".6" />' },
  { id: TravelMode.COMMUTE, label: 'Commute', icon: '<path d="M5 4.5h10a1.5 1.5 0 0 1 1.5 1.5v8H3.5V6A1.5 1.5 0 0 1 5 4.5ZM3.5 10h13M6 14v2M14 14v2" stroke-linecap="round" stroke-linejoin="round" /><circle cx="6.5" cy="12" r=".6" /><circle cx="13.5" cy="12" r=".6" />' },
]

// Drive or commute by jeepney, each with its best time, as in Google Maps.
export class ModeTabs extends Component {
  render() {
    return `
      <div role="group" aria-label="Travel mode" class="mt-3 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1" hidden>
        ${MODES.map(({ id, label, icon }) => `
          <button
            type="button" data-mode="${id}" aria-pressed="false"
            class="flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-sm whitespace-nowrap text-slate-600 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600 aria-pressed:bg-white aria-pressed:font-medium aria-pressed:text-blue-700 aria-pressed:shadow-sm"
          >
            <svg viewBox="0 0 20 20" class="size-5 shrink-0 fill-current stroke-current stroke-[1.4] [&>path]:fill-none" aria-hidden="true">${icon}</svg>
            <span>${label}</span>
            <span data-time class="text-slate-500 empty:hidden"></span>
          </button>
        `).join('')}
      </div>
    `
  }

  onMount() {
    this.element.addEventListener('click', ({ target }) => {
      const button = target.closest('[data-mode]')
      if (button && button.getAttribute('aria-pressed') !== 'true') {
        this.emit(AppEvent.MODE_CHANGE, button.dataset.mode)
      }
    })
    this.select(TravelMode.DRIVE)
  }

  select(mode) {
    this.element.querySelectorAll('[data-mode]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode))
    })
  }

  showTime(mode, text) {
    this.find(`[data-mode="${mode}"] [data-time]`).textContent = text
  }

  setVisible(isShown) {
    this.element.hidden = !isShown
  }
}
