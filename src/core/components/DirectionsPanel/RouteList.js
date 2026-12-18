import { AppEvent, Badge } from '../../enums/index.js'
import { Format } from '../../utils/Format.js'
import { Component } from '../common/Component.js'
import { RouteCard } from './RouteList/RouteCard.js'

// The suggested route, why it was chosen, and the alternatives.
export class RouteList extends Component {
  #cards = []

  render() {
    return `
      <section aria-label="Routes">
        <p data-message class="mt-3 text-sm text-slate-700 empty:hidden" role="status"></p>
        <div data-results hidden>
          <div data-cards class="mt-3 space-y-2"></div>
          <button type="button" data-start hidden class="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-blue-700 px-4 py-2.5 font-semibold text-white shadow-sm hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
            <svg viewBox="0 0 24 24" class="size-5 fill-current" aria-hidden="true"><path d="M12 2 4.5 20.3l.7.7L12 18l6.8 3 .7-.7z" /></svg>
            Start
          </button>
          <div class="mt-2 flex items-center justify-between text-sm text-slate-600">
            <span data-checked></span>
            <button type="button" data-refresh class="cursor-pointer rounded px-2 py-1 font-medium text-blue-700 hover:bg-blue-50">
              Check again
            </button>
          </div>
        </div>
      </section>
    `
  }

  onMount() {
    this.find('[data-refresh]').addEventListener('click', () => this.emit(AppEvent.ROUTES_REFRESH))
    this.find('[data-start]').addEventListener('click', () => this.emit(AppEvent.ROUTE_START))
  }

  // Shows the Start button, for a version that can guide the drive.
  enableStart() {
    this.find('[data-start]').hidden = false
  }

  show(recommendation) {
    this.#showText(recommendation.reason)
    this.find('[data-cards]').replaceChildren()
    this.#cards = recommendation.routes.map((route) => this.#addCard(route, recommendation))
    this.find('[data-checked]').textContent = `Checked ${Format.time(new Date())}`
    this.find('[data-results]').hidden = false
  }

  // Replaces any routes with a message. An empty message leaves the list blank.
  showMessage(message) {
    this.#cards = []
    this.find('[data-results]').hidden = true
    this.#showText(message)
  }

  select(route) {
    this.#cards.forEach((card) => card.setSelected(card.route === route))
  }

  #showText(text) {
    this.find('[data-message]').textContent = text
  }

  #addCard(route, { best, fastest, routes }) {
    const badges = []
    if (route === best) badges.push(Badge.SUGGESTED)
    if (route === fastest && routes.length > 1) badges.push(Badge.FASTEST)

    const card = new RouteCard(route, { badges })
    card.mount(this.find('[data-cards]'))
    card.element.addEventListener('click', () => this.emit(AppEvent.ROUTE_SELECT, route))
    return card
  }
}
