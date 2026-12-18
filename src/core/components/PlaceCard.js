import { AppEvent, Key, Message } from '../enums/index.js'
import { Component } from './common/Component.js'

// Details of the place clicked on the map: in place of the directions panel on phones, beside it on larger screens.
export class PlaceCard extends Component {
  #place = null

  render() {
    return `
      <section
        aria-label="Place details" data-place-card hidden
        class="fixed inset-x-3 bottom-3 z-10 max-h-[40dvh] overflow-y-auto rounded-xl bg-white p-4 text-sm text-slate-700 shadow-lg md:top-17 md:bottom-auto md:left-auto md:max-h-[calc(100dvh-15.5rem)] md:w-80"
      >
        <div class="flex items-start gap-3">
          <span data-icon class="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full empty:hidden [&>svg]:size-4 [&>svg]:fill-white" aria-hidden="true"></span>
          <div class="min-w-0 flex-1" aria-live="polite">
            <h2 data-name class="text-base font-semibold wrap-break-word text-slate-900"></h2>
            <p data-category class="empty:hidden"></p>
          </div>
          <button
            type="button" data-close aria-label="Close place details"
            class="-mt-2 -mr-2 grid size-10 shrink-0 cursor-pointer place-items-center rounded-md text-xl text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600"
          >×</button>
        </div>
        <div class="mt-3 space-y-2 wrap-break-word">
          <p data-address class="empty:hidden"></p>
          <a data-phone class="block w-fit text-blue-700 underline empty:hidden"></a>
          <a data-website target="_blank" rel="noopener noreferrer" class="block w-fit text-blue-700 underline empty:hidden"></a>
          <p data-message class="text-slate-500 empty:hidden" role="status"></p>
          <p data-coordinates class="text-xs text-slate-500 tabular-nums"></p>
        </div>
        <div class="mt-4 flex gap-2">
          <button
            type="button" data-directions
            class="flex-1 cursor-pointer rounded-lg bg-blue-600 py-2.5 font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >Directions</button>
          <button
            type="button" data-start-here
            class="flex-1 cursor-pointer rounded-lg border border-blue-600 py-2.5 font-medium text-blue-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >Start here</button>
        </div>
      </section>
    `
  }

  onMount() {
    this.find('[data-close]').addEventListener('click', () => this.emit(AppEvent.CLOSE))
    this.find('[data-directions]').addEventListener('click', () => {
      this.emit(AppEvent.DIRECTIONS, this.#place)
    })
    this.find('[data-start-here]').addEventListener('click', () => {
      this.emit(AppEvent.START_HERE, this.#place)
    })
    this.element.addEventListener('keydown', ({ key }) => {
      if (key === Key.ESCAPE) this.emit(AppEvent.CLOSE)
    })
  }

  get isOpen() {
    return !this.element.hidden
  }

  show(place, message = '') {
    this.#place = place
    this.find('[data-name]').textContent = place.name
    this.find('[data-address]').textContent = place.address
    this.find('[data-coordinates]').textContent = place.coordinates
    this.find('[data-message]').textContent = message
    this.#showCategory(place.category)
    this.#showLink('[data-phone]', place.phone, `tel:${place.phone.replace(/[^\d+]/g, '')}`)
    this.#showLink('[data-website]', place.website && new URL(place.website).hostname, place.website)
    this.element.hidden = false
  }

  showLoading(place) {
    this.show(place, Message.LOADING_DETAILS)
  }

  hide() {
    this.element.hidden = true
  }

  #showCategory(category) {
    const badge = this.find('[data-icon]')
    badge.innerHTML = category?.icon ?? '' // our own icon file, not outside data
    badge.style.background = category?.color ?? ''
    this.find('[data-category]').textContent = category?.label ?? ''
  }

  #showLink(selector, text, href) {
    const link = this.find(selector)
    link.textContent = text
    if (text) link.href = href
    else link.removeAttribute('href')
  }
}
