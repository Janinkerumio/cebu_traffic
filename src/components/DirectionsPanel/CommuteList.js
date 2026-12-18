import { AppEvent, Message } from '../../enums/index.js'
import { Format } from '../../utils/Format.js'
import { CommuteCard } from './CommuteList/CommuteCard.js'
import { Component } from '../common/Component.js'

// Jeepney trips to the destination, fastest first.
export class CommuteList extends Component {
  #cards = []

  render() {
    return `
      <section aria-label="Commute" hidden>
        <p data-message class="mt-3 text-sm text-slate-700 empty:hidden" role="status"></p>
        <div data-cards class="mt-3 space-y-2 empty:hidden"></div>
        <p data-walk class="mt-2 text-sm text-slate-700 empty:hidden"></p>
        <p class="mt-2 text-xs text-slate-500">${Message.COMMUTE_NOTE}</p>
      </section>
    `
  }

  // walkSeconds: walking the whole way, worth mentioning when it is about as quick.
  show(plans, { walkSeconds }) {
    this.find('[data-cards]').replaceChildren()
    this.#cards = plans.map((plan, index) => {
      const card = new CommuteCard(plan, { isSuggested: index === 0 })
      card.mount(this.find('[data-cards]'))
      card.element.addEventListener('click', () => this.emit(AppEvent.PLAN_SELECT, plan))
      return card
    })
    this.#showText(plans.length === 0 ? Message.NO_COMMUTE : '')
    const isWalkable = plans.length === 0 || walkSeconds <= plans[0].seconds
    this.find('[data-walk]').textContent = isWalkable
      ? `${Message.WALK_INSTEAD} ${Format.duration(walkSeconds)}.`
      : ''
  }

  showMessage(message) {
    this.#cards = []
    this.find('[data-cards]').replaceChildren()
    this.find('[data-walk]').textContent = ''
    this.#showText(message)
  }

  select(plan) {
    this.#cards.forEach((card) => card.setSelected(card.plan === plan))
  }

  setVisible(isShown) {
    this.element.hidden = !isShown
  }

  #showText(text) {
    this.find('[data-message]').textContent = text
  }
}
