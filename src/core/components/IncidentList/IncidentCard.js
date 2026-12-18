import { Format } from '../../utils/Format.js'
import { Component } from '../common/Component.js'

// One incident in the list. Selecting it shows it on the map.
export class IncidentCard extends Component {
  #incident
  #distance
  #isNearRoute

  constructor(incident, { distance, isNearRoute }) {
    super()
    this.#incident = incident
    this.#distance = distance
    this.#isNearRoute = isNearRoute
  }

  render() {
    const dot = this.#incident.isTrafficJam
      ? 'bg-orange-500 ring-orange-200'
      : 'bg-red-700 ring-red-200'
    return `
      <button type="button" class="flex w-full cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600">
        <span class="mt-1.5 size-2.5 shrink-0 rounded-full ring-2 ${dot}" aria-hidden="true"></span>
        <span class="min-w-0 flex-1 wrap-break-word">
          <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span data-title class="font-semibold text-slate-900"></span>
            <span data-near-route hidden class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">Near your route</span>
          </span>
          <span data-description class="block empty:hidden"></span>
          <span data-road class="block empty:hidden"></span>
          <span data-details class="block text-xs text-slate-500 empty:hidden"></span>
        </span>
      </button>
    `
  }

  onMount() {
    const { title, description, road, details } = this.#incident
    const away = this.#distance === undefined ? '' : `${Format.distance(this.#distance)} away`
    this.find('[data-title]').textContent = title
    this.find('[data-description]').textContent = description
    this.find('[data-road]').textContent = road
    this.find('[data-details]').textContent = [away, details].filter(Boolean).join(' · ')
    this.find('[data-near-route]').hidden = !this.#isNearRoute
  }
}
