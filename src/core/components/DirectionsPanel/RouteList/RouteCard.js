import { Format } from '../../../utils/Format.js'
import { Component } from '../../common/Component.js'

export class RouteCard extends Component {
  #route
  #badges

  constructor(route, { badges }) {
    super()
    this.#route = route
    this.#badges = badges
  }

  get route() {
    return this.#route
  }

  render() {
    return `
      <button
        type="button" aria-pressed="false"
        class="w-full cursor-pointer rounded-lg border border-slate-200 p-3 text-left hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600 aria-pressed:border-blue-600 aria-pressed:bg-blue-50"
      >
        <span data-heading class="flex flex-wrap items-center gap-2">
          <span data-duration class="text-lg font-semibold text-slate-900"></span>
        </span>
        <span data-roads class="block text-sm text-slate-700"></span>
        <span data-details class="block text-sm text-slate-600"></span>
        <span class="mt-1 flex items-center gap-2 text-sm text-slate-700">
          <span data-dot class="size-2.5 rounded-full"></span>
          <span data-traffic></span>
        </span>
      </button>
    `
  }

  onMount() {
    const { travelSeconds, distance, arrivalTime, delaySeconds, trafficLevel, mainRoads } = this.#route
    this.find('[data-duration]').textContent = Format.duration(travelSeconds)
    this.find('[data-roads]').textContent = mainRoads.length ? `via ${mainRoads.join(' and ')}` : ''
    this.find('[data-details]').textContent =
      `${Format.distance(distance)} · arrive ${Format.time(arrivalTime)}`
    this.find('[data-dot]').classList.add(trafficLevel.dotClass)
    this.find('[data-traffic]').textContent = this.#route.hasLiveTraffic
      ? `${trafficLevel.label} · ${Format.duration(delaySeconds)} lost`
      : trafficLevel.label
    this.find('[data-heading]').append(...this.#badges.map((text) => this.#createBadge(text)))
  }

  setSelected(selected) {
    this.element.setAttribute('aria-pressed', String(selected))
  }

  #createBadge(text) {
    const badge = document.createElement('span')
    badge.className = 'rounded-full bg-blue-700 px-2 py-0.5 text-xs font-medium text-white'
    badge.textContent = text
    return badge
  }
}
