import { AppEvent, LocationRule, Message, PanelAnimation, SearchSuggestion, TravelMode } from '../enums/index.js'
import { Format } from '../utils/Format.js'
import { Component } from './common/Component.js'
import { CommuteList } from './DirectionsPanel/CommuteList.js'
import { ModeTabs } from './DirectionsPanel/ModeTabs.js'
import { PlaceSearch } from './DirectionsPanel/PlaceSearch.js'
import { RouteList } from './DirectionsPanel/RouteList.js'

// Starting point, destination and route suggestions. The starting point is the current
// location unless another place is chosen, as in Google Maps.
export class DirectionsPanel extends Component {
  origin = new PlaceSearch({
    id: 'origin',
    label: 'Starting point',
    placeholder: Message.LOCATION_FOUND,
    clearLabel: 'Start from your location',
    mapChoice: { detail: Message.CHOOSE_START_DETAIL },
    isCompact: true,
  })
  search = new PlaceSearch({
    id: 'destination',
    label: 'Destination',
    placeholder: 'Where to?',
    clearLabel: 'Clear destination',
    suggestions: SearchSuggestion,
    mapChoice: { detail: Message.CHOOSE_DESTINATION_DETAIL },
  })
  routes = new RouteList()
  modes = new ModeTabs()
  commute = new CommuteList()
  #animation = null

  render() {
    return `
      <section
        aria-label="Directions"
        class="group/panel fixed inset-x-3 bottom-3 z-10 flex max-h-[50dvh] flex-col rounded-xl bg-white p-4 shadow-lg md:right-auto md:bottom-9 md:max-h-[60dvh] md:w-96 lg:left-[calc(var(--sidebar-width)+0.75rem)] lg:transition-[left] lg:duration-200 motion-reduce:transition-none lg:w-80 xl:w-96 max-md:[#app:has([data-place-card]:not([hidden]))_&]:invisible [#app:has([data-full-view]:not([hidden]))_&]:hidden"
      >
        <!-- The accordion header: folds everything below it away. -->
        <button
          type="button" data-toggle aria-expanded="true" aria-controls="directions-body"
          class="group -mx-2 -mt-2 flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          Directions
          <svg viewBox="0 0 20 20" class="size-5 fill-none stroke-current stroke-2 text-slate-600 transition-transform group-aria-[expanded=false]:rotate-180 motion-reduce:transition-none" aria-hidden="true">
            <path d="m5 7.5 5 5 5-5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <!-- While folded: only the chosen start and destination. -->
        <div data-points hidden class="mt-1 cursor-pointer space-y-1.5 text-sm text-slate-900">
          <p data-point-start class="flex items-center gap-3">
          <span class="grid size-4 shrink-0 place-items-center" aria-hidden="true">
            <span class="size-3 rounded-full bg-blue-600 ring-4 ring-blue-100 group-data-custom-start/panel:size-3.5 group-data-custom-start/panel:border-3 group-data-custom-start/panel:border-slate-800 group-data-custom-start/panel:bg-white group-data-custom-start/panel:ring-0"></span>
          </span>
            <span class="truncate"></span>
          </p>
          <p data-point-end class="flex items-center gap-3">
            <svg viewBox="0 0 20 20" class="size-4 shrink-0 fill-red-600" aria-hidden="true">
              <path d="M10 1a6 6 0 0 0-6 6c0 4.5 6 12 6 12s6-7.5 6-12a6 6 0 0 0-6-6Zm0 8.2A2.2 2.2 0 1 1 10 4.8a2.2 2.2 0 0 1 0 4.4Z" />
            </svg>
            <span class="truncate"></span>
          </p>
        </div>
        <div id="directions-body" class="flex min-h-0 flex-col pt-2">
          <div class="flex items-center gap-3 text-sm text-slate-700">
          <span class="grid size-4 shrink-0 place-items-center" aria-hidden="true">
            <span class="size-3 rounded-full bg-blue-600 ring-4 ring-blue-100 group-data-custom-start/panel:size-3.5 group-data-custom-start/panel:border-3 group-data-custom-start/panel:border-slate-800 group-data-custom-start/panel:bg-white group-data-custom-start/panel:ring-0"></span>
          </span>
            <div data-origin class="min-w-0 flex-1"></div>
          </div>
          <p data-location class="mt-1 pl-7 text-xs text-slate-600 empty:hidden group-data-custom-start/panel:hidden" role="status">${Message.LOCATION_FINDING}</p>
          <div class="mt-2 flex gap-3">
            <svg viewBox="0 0 20 20" class="mt-3.5 size-4 shrink-0 fill-red-600" aria-hidden="true">
              <path d="M10 1a6 6 0 0 0-6 6c0 4.5 6 12 6 12s6-7.5 6-12a6 6 0 0 0-6-6Zm0 8.2A2.2 2.2 0 1 1 10 4.8a2.2 2.2 0 0 1 0 4.4Z" />
            </svg>
            <div data-search class="min-w-0 flex-1"></div>
          </div>
          <div data-modes></div>
          <div data-results class="-mx-1 min-h-0 overflow-y-auto px-1 pb-1"></div>
        </div>
      </section>
    `
  }

  onMount() {
    this.origin.mount(this.find('[data-origin]'))
    this.search.mount(this.find('[data-search]'))
    this.modes.mount(this.find('[data-modes]'))
    this.routes.mount(this.find('[data-results]'))
    this.commute.mount(this.find('[data-results]'))
    this.modes.addEventListener(AppEvent.MODE_CHANGE, ({ detail }) => this.#showMode(detail))
    this.search.addEventListener(AppEvent.PLACE_SELECT, () => this.modes.setVisible(true))
    this.#toggle.addEventListener('click', () => this.#setExpanded(!this.#isExpanded))
    this.find('[data-points]').addEventListener('click', () => this.#setExpanded(true))
  }

  setDestination(place) {
    if (!this.#isExpanded) this.#setExpanded(true)
    this.search.choose(place)
  }

  // Folds the panel away, such as while a point is picked on the map.
  collapse() {
    if (this.#isExpanded) this.#setExpanded(false)
  }

  expand() {
    if (!this.#isExpanded) this.#setExpanded(true)
  }

  // Starts from a place, as if it had been picked in the starting point box.
  setStart(place) {
    if (!this.#isExpanded) this.#setExpanded(true)
    this.origin.choose(place)
  }

  #showMode(mode) {
    this.modes.select(mode)
    this.routes.element.hidden = mode !== TravelMode.DRIVE
    this.commute.setVisible(mode === TravelMode.COMMUTE)
  }

  // Shows whether the trip starts from a chosen place instead of the current location.
  showCustomStart(isCustom) {
    this.element.toggleAttribute('data-custom-start', isCustom)
  }


  showLocation({ accuracy }) {
    const rough = accuracy > LocationRule.ROUGH_ACCURACY_METERS
    this.showLocationMessage(rough ? `${Message.LOCATION_ROUGH} ${Format.distance(accuracy)}.` : '')
  }

  showLocationMessage(message) {
    this.find('[data-location]').textContent = message
  }

  // The start and destination, while folded. Nothing until a start or destination is chosen.
  #showPoints(isFolded) {
    const start = this.origin.value
    const end = this.search.value
    const points = this.find('[data-points]')
    points.hidden = !isFolded || (!start && !end)
    this.find('[data-point-start] span.truncate').textContent = start || Message.LOCATION_FOUND
    this.find('[data-point-end]').hidden = !end
    this.find('[data-point-end] span.truncate').textContent = end
  }

  get #toggle() {
    return this.find('[data-toggle]')
  }

  get #body() {
    return this.find('#directions-body')
  }

  get #isExpanded() {
    return this.#toggle.getAttribute('aria-expanded') === 'true'
  }

  #setExpanded(expanded) {
    // Measured first, so a click halfway through continues from the current height.
    const from = this.element.offsetHeight
    this.#animation?.cancel()

    this.#body.hidden = !expanded
    this.#body.inert = !expanded
    this.#showPoints(!expanded)
    this.#toggle.setAttribute('aria-expanded', String(expanded))
    this.#animateHeight(from, this.element.offsetHeight)
  }

  #animateHeight(from, to) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const { DURATION_MS: duration, EASING: easing } = PanelAnimation
    // Keep the content visible while the panel shrinks over it, then hide it.
    this.#body.hidden = false
    this.element.classList.add('overflow-hidden')
    this.#animation = this.element.animate(
      [{ height: `${from}px` }, { height: `${to}px` }],
      { duration, easing },
    )
    this.#animation.onfinish = () => {
      this.#body.hidden = !this.#isExpanded
      this.element.classList.remove('overflow-hidden')
    }
  }
}
