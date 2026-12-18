import { AppEvent, Breakpoint, IncidentRule, Message, PanelAnimation } from '../enums/index.js'
import { Format } from '../utils/Format.js'
import { Geo } from '../utils/Geo.js'
import { Component } from './common/Component.js'
import { IncidentCard } from './IncidentList/IncidentCard.js'

// Card listing accidents, closures and the longest jams. A small pill until opened.
// Incidents near the route come first, then the closest.
export class IncidentList extends Component {
  #incidents = []
  #jams = []
  #route = null
  #position = null
  #isShown = true
  #hasNews = false
  #phone = matchMedia(Breakpoint.PHONE)
  #animation = null

  render() {
    return `
      <section
        aria-label="Incidents" hidden
        class="group/card fixed top-17 left-3 z-10 flex max-h-[calc(50dvh-5.5rem)] w-fit max-w-[calc(100%-1.5rem)] flex-col rounded-full bg-white px-3 shadow-lg data-expanded:right-3 data-expanded:w-auto data-expanded:rounded-xl data-expanded:px-4 data-expanded:pb-1 md:max-h-[calc(40dvh-7rem)] md:data-expanded:right-auto md:data-expanded:w-96 lg:left-[calc(var(--sidebar-width)+0.75rem)] lg:transition-[left] lg:duration-200 lg:data-expanded:w-80 xl:data-expanded:w-96 motion-reduce:transition-none max-md:[#app:has([data-place-card]:not([hidden]))_&]:invisible [#app:has([data-full-view]:not([hidden]))_&]:hidden"
      >
        <button
          type="button" data-toggle aria-expanded="false" aria-controls="incident-items"
          class="group -mx-2 flex min-h-9 shrink-0 whitespace-nowrap cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <span class="size-2.5 shrink-0 rounded-full bg-red-700 ring-2 ring-red-200" aria-hidden="true"></span>
          <span data-count class="font-semibold text-slate-900"></span>
          <span data-updated class="hidden min-w-0 flex-1 truncate text-xs text-slate-500 group-data-expanded/card:inline"></span>
          <svg viewBox="0 0 20 20" class="size-5 shrink-0 fill-none stroke-slate-600 stroke-2 transition-transform group-data-expanded/card:ml-auto group-aria-expanded:rotate-180 motion-reduce:transition-none" aria-hidden="true">
            <path d="m5 7.5 5 5 5-5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <p data-message class="pb-2 text-sm text-slate-600 empty:hidden" role="status"></p>
        <div id="incident-items" hidden class="-mx-1 min-h-0 overflow-y-auto px-1 pb-2">
          <div data-incidents class="space-y-1.5"></div>
          <h3 data-jams-title class="mt-3 mb-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase" hidden>Longest delays</h3>
          <div data-jams class="space-y-1.5"></div>
        </div>
      </section>
    `
  }

  onMount() {
    this.#toggle.addEventListener('click', () => this.#setExpanded(!this.#isExpanded))
  }

  // jams: the worst ones, longest delay first.
  show(incidents, jams) {
    this.#incidents = incidents
    this.#jams = jams
    this.#hasNews = true
    const isEmpty = incidents.length + jams.length === 0
    this.find('[data-count]').textContent = [
      Format.count(incidents.length, 'incident'),
      Format.count(jams.length, 'jam'),
    ].join(' · ')
    this.find('[data-updated]').textContent = `Updated ${Format.time(new Date())}`
    this.#toggle.hidden = isEmpty
    this.#showText(isEmpty ? Message.NO_INCIDENTS : '')
    this.#showCards()
    this.#syncShown()
  }

  // Keeps the last known incidents on screen, since they are probably still there.
  showError(message) {
    this.#hasNews = true
    this.#showText(message)
    this.#syncShown()
  }

  setVisible(isShown) {
    this.#isShown = isShown
    this.#syncShown()
  }

  setRoute(route) {
    this.#route = route
    this.#showCards()
  }

  // Small movements don't change the list, so they don't redraw it.
  setPosition(position) {
    const moved = this.#position ? Geo.distance(this.#position, position) : Infinity
    if (moved < IncidentRule.MOVED_METERS) return
    this.#position = position
    this.#showCards()
  }

  get #toggle() {
    return this.find('[data-toggle]')
  }

  get #isExpanded() {
    return this.#toggle.getAttribute('aria-expanded') === 'true'
  }

  get #items() {
    return this.find('#incident-items')
  }

  // Resolves once the card has reached its new size.
  #setExpanded(isExpanded) {
    // Measured first, so a click halfway through continues from the current size.
    const from = this.#measure()
    this.#animation?.cancel()

    this.#toggle.setAttribute('aria-expanded', String(isExpanded))
    this.element.toggleAttribute('data-expanded', isExpanded)
    this.#items.hidden = !isExpanded
    return this.#animateSize(from, this.#measure())
  }

  // Grows from the pill into the card, or shrinks back into the pill.
  async #animateSize(from, to) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const { DURATION_MS: duration, EASING: easing } = PanelAnimation
    // Keep the list visible while the card shrinks over it, then hide it.
    this.#items.hidden = false
    this.element.classList.add('overflow-hidden')
    this.#animation = this.element.animate([from, to], { duration, easing })
    try {
      await this.#animation.finished
    } catch {
      return // cancelled by another click, which takes over from here
    }
    this.#items.hidden = !this.#isExpanded
    this.element.classList.remove('overflow-hidden')
  }

  #measure() {
    const { width, height } = this.element.getBoundingClientRect()
    // A pill's radius is huge: cap it, or it would stay round for most of the animation.
    const radius = Math.min(parseFloat(getComputedStyle(this.element).borderRadius), height / 2)
    return { width: `${width}px`, height: `${height}px`, borderRadius: `${radius}px` }
  }

  // Hidden until there is something to say, and while incidents are switched off.
  #syncShown() {
    this.element.hidden = !(this.#isShown && this.#hasNews)
  }

  #showText(text) {
    this.find('[data-message]').textContent = text
  }

  #showCards() {
    const incidents = this.#incidents
      .map((incident) => this.#describe(incident))
      .sort((a, b) => b.isNearRoute - a.isNearRoute || (a.distance ?? 0) - (b.distance ?? 0))
    this.#fill('[data-incidents]', incidents)
    this.#fill('[data-jams]', this.#jams.map((jam) => this.#describe(jam)))
    this.find('[data-jams-title]').hidden = this.#jams.length === 0
  }

  #describe(incident) {
    return {
      incident,
      distance: this.#position ? incident.distanceTo(this.#position) : undefined,
      isNearRoute: this.#route !== null && incident.isNear(this.#route.coordinates),
    }
  }

  #fill(selector, items) {
    const container = this.find(selector)
    container.replaceChildren()
    items.forEach(({ incident, ...info }) => {
      const card = new IncidentCard(incident, info)
      card.mount(container)
      card.element.addEventListener('click', () => this.#select(incident))
    })
  }

  // On phones the open list would hide the incident, so it closes first. The map waits
  // for that, so it makes room for the pill instead of the open card.
  async #select(incident) {
    if (this.#phone.matches) await this.#setExpanded(false)
    this.emit(AppEvent.INCIDENT_SELECT, incident)
  }
}
