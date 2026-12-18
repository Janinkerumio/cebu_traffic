import { JeepneySourceName, RideTraffic, Time } from '../../../enums/index.js'
import { Format } from '../../../utils/Format.js'
import { Component } from '../../common/Component.js'

// One jeepney trip: its time, the jeepneys to take and where to board.
export class CommuteCard extends Component {
  #plan
  #isSuggested

  constructor(plan, { isSuggested }) {
    super()
    this.#plan = plan
    this.#isSuggested = isSuggested
  }

  get plan() {
    return this.#plan
  }

  render() {
    return `
      <button type="button" aria-pressed="false" class="block w-full cursor-pointer rounded-lg border border-slate-200 p-3 text-left text-sm text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600 aria-pressed:border-blue-600 aria-pressed:bg-blue-50">
        <span class="flex items-center gap-2">
          <span data-time class="text-lg font-semibold text-slate-900"></span>
          <span data-suggested hidden class="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-medium text-white">Suggested</span>
        </span>
        <span data-steps class="mt-1 flex flex-wrap items-center gap-1 text-slate-500"></span>
        <span data-board class="mt-1 block"></span>
        <span data-traffic class="block text-xs text-slate-500"></span>
        <span data-details class="block text-xs text-slate-500"></span>
        <span data-source class="block text-xs text-slate-400"></span>
      </button>
    `
  }

  onMount() {
    const plan = this.#plan
    const [first] = plan.rides
    const transfers = plan.transfers === 0 ? 'No transfers' : Format.count(plan.transfers, 'transfer')
    this.find('[data-time]').textContent = `about ${Format.duration(plan.seconds)}`
    this.find('[data-suggested]').hidden = !this.#isSuggested
    this.find('[data-board]').textContent = `Board ${first.route.label} at ${first.board.name || 'the nearest stop'}`
    this.find('[data-details]').textContent = [
      transfers,
      `${Format.distance(plan.walkMeters)} walking`,
      `arrive about ${Format.time(plan.arrivalTime)}`,
    ].join(' · ')
    this.find('[data-source]').textContent = this.#mapSources()
    this.find('[data-traffic]').textContent = this.#traffic()
    this.#showSteps()
  }

  setSelected(isSelected) {
    this.element.setAttribute('aria-pressed', String(isSelected))
  }

  // Walk › 17B › Walk › 04M › Walk, as in Google Maps.
  #showSteps() {
    const steps = this.find('[data-steps]')
    // A transfer at the same stop needs no walk.
    const legs = this.#plan.legs.filter((leg) => leg.kind === 'ride' || leg.seconds >= Time.SECONDS_PER_MINUTE / 2)
    legs.forEach((leg, index) => {
      if (index > 0) steps.append(this.#text('›', 'text-slate-400'))
      if (leg.kind === 'walk') {
        steps.append(this.#text(`Walk ${Format.duration(leg.seconds)}`, 'text-xs'))
      } else {
        const chip = this.#text(leg.route.label, 'rounded bg-violet-700 px-1.5 py-0.5 text-xs font-semibold text-white')
        chip.title = leg.route.title
        steps.append(chip)
      }
    })
  }

  // 'Heavy traffic on 13B', from the traffic on each jeepney's own roads.
  #traffic() {
    const rides = this.#plan.rides.filter(({ trafficLevel }) => trafficLevel !== null)
    if (rides.length === 0) return ''
    const describe = ({ route, trafficLevel }) => {
      const { word } = RideTraffic.WORDS.find(({ maxLevel }) => trafficLevel <= maxLevel)
      return `${word} on ${route.label}`
    }
    const text = rides.map(describe).join(', ')
    return text.charAt(0).toUpperCase() + text.slice(1)
  }

  // Where the route lines come from, so riders can judge how far to trust them.
  #mapSources() {
    const names = new Set(this.#plan.rides.map(({ route }) => JeepneySourceName[route.source]).filter(Boolean))
    return names.size > 0 ? `Route map: ${[...names].join(', ')}` : ''
  }

  #text(text, className) {
    const span = document.createElement('span')
    span.className = className
    span.textContent = text
    return span
  }
}
