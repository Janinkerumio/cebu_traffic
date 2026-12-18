import { Component } from '../../../core/components/common/Component.js'
import { Time } from '../../../core/enums/index.js'
import { Format } from '../../../core/utils/Format.js'
import { DriveEvent, DriveMessage, GuidanceRule, VoiceMode } from '../enums/index.js'

const VOICE_LABELS = Object.freeze({
  [VoiceMode.ALL]: DriveMessage.VOICE_ALL,
  [VoiceMode.TURNS]: DriveMessage.VOICE_TURNS,
  [VoiceMode.OFF]: DriveMessage.VOICE_OFF,
})
import { LaneList } from './GuidancePanel/LaneList.js'
import { ManeuverIcon } from './GuidancePanel/ManeuverIcon.js'
import { StepList } from './GuidancePanel/StepList.js'

// Turn-by-turn guidance: the next turn at the top of the map, the trip at the bottom.
// Live, it follows the driver; otherwise the steps are gone through one at a time.
// data-full-view hides the core Directions and Incidents cards while it shows.
export class GuidancePanel extends Component {
  #icon = new ManeuverIcon('size-12')
  #thenIcon = new ManeuverIcon('size-5')
  #stepList = new StepList()
  #laneList = new LaneList()
  #index = 0
  #count = 0

  render() {
    return `
      <div
        data-guidance data-full-view hidden
        class="pointer-events-none fixed inset-x-0 top-14 bottom-0 z-10 flex flex-col justify-between gap-3 p-3 lg:left-(--sidebar-width) lg:transition-[left] lg:duration-200 motion-reduce:transition-none"
      >
        <section data-turn aria-label="Next step" aria-live="polite" class="pointer-events-auto overflow-hidden rounded-xl bg-blue-700 text-white shadow-lg md:w-96">
          <div class="flex items-center gap-3 p-4">
            <span data-icon class="contents"></span>
            <div class="min-w-0">
              <p data-distance class="text-2xl font-bold empty:hidden"></p>
              <p data-message class="text-base leading-snug font-medium"></p>
            </div>
          </div>
          <div data-lane-slot class="contents"></div>
          <p data-then class="flex items-center gap-2 bg-blue-800 px-4 py-2 text-sm">
            <span class="text-blue-100">Then</span>
            <span data-then-icon class="contents"></span>
            <span data-then-text class="min-w-0 truncate"></span>
          </p>
          <p data-incident hidden role="status" class="flex items-center gap-2 bg-amber-400 px-4 py-2 text-sm font-medium text-slate-950">
            <svg viewBox="0 0 24 24" class="size-5 shrink-0" aria-hidden="true">
              <path class="fill-current" d="M12 3 1.5 21h21z" />
              <path class="fill-amber-400" d="M11 9h2v6h-2zm0 8h2v2h-2z" />
            </svg>
            <span data-incident-text class="min-w-0 truncate"></span>
          </p>
          <p data-alert hidden role="status" class="flex items-center gap-2 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-900 data-urgent:bg-red-700 data-urgent:text-white">
            <svg viewBox="0 0 24 24" class="size-5 shrink-0 fill-none stroke-current stroke-2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16v.5" /></svg>
            <span data-alert-text class="min-w-0"></span>
          </p>
        </section>

        <div data-bottom class="flex flex-col gap-2 md:w-96">
          <div data-speed hidden class="flex items-center gap-2 self-start">
            <div data-limit hidden role="img" class="grid size-14 place-items-center rounded-full border-[5px] border-red-600 bg-white text-xl font-bold text-slate-900 shadow-lg"></div>
            <div data-current role="img" class="grid size-14 content-center justify-items-center rounded-xl bg-white text-slate-900 shadow-lg data-speeding:bg-red-600 data-speeding:text-white">
              <span data-speed-value class="text-xl leading-none font-bold"></span>
              <span class="text-[0.625rem] leading-tight">${DriveMessage.KMH}</span>
            </div>
          </div>
          <section data-trip aria-label="Trip" class="pointer-events-auto rounded-xl bg-white p-4 shadow-lg">
            <p data-status role="status" class="mb-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 empty:hidden"></p>
            <div data-offer hidden role="alert" class="mb-3 overflow-hidden rounded-lg bg-green-50 text-green-950 ring-1 ring-green-600/30">
              <div class="p-3">
                <p class="text-sm font-semibold">${DriveMessage.FASTER_ROUTE}</p>
                <p data-offer-text class="text-sm"></p>
                <div class="mt-2 flex gap-2">
                  <button type="button" data-offer-accept class="flex-1 cursor-pointer rounded-full bg-green-700 px-3 py-2 text-sm font-semibold text-white hover:bg-green-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700">
                    Switch
                  </button>
                  <button type="button" data-offer-decline class="flex-1 cursor-pointer rounded-full border border-green-700 px-3 py-2 text-sm font-medium text-green-800 hover:bg-green-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700">
                    Keep route
                  </button>
                </div>
              </div>
              <div data-offer-timer class="h-1 origin-left bg-green-600 motion-reduce:hidden" aria-hidden="true"></div>
            </div>
            <div class="flex items-center gap-3">
              <div class="min-w-0 flex-1">
                <p data-remaining class="text-lg font-semibold text-slate-900"></p>
                <p class="text-sm text-slate-600">
                  <span data-arrival></span><span data-checked class="text-slate-500 empty:hidden before:content-['_·_']"></span>
                </p>
              </div>
              <button type="button" data-voice-toggle data-mode="all" hidden class="group grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-slate-300 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 data-[mode=all]:border-blue-600 data-[mode=all]:bg-blue-50 data-[mode=all]:text-blue-700">
                <svg viewBox="0 0 24 24" class="size-6 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]" aria-hidden="true">
                  <path class="fill-current" d="M4 9v6h4l5 4V5L8 9z" />
                  <path class="hidden group-data-[mode=all]:block group-data-[mode=turns]:block" d="M16 9.5a3.5 3.5 0 0 1 0 5" />
                  <path class="hidden group-data-[mode=all]:block" d="M18.5 7a7 7 0 0 1 0 10" />
                  <path class="hidden group-data-[mode=off]:block" d="M17 9.5l5 5M22 9.5l-5 5" />
                </svg>
              </button>
              <button type="button" data-heading-toggle aria-pressed="true" class="group grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-slate-300 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 aria-pressed:border-blue-600 aria-pressed:bg-blue-50 aria-pressed:text-blue-700">
                <svg viewBox="0 0 24 24" class="size-6" aria-hidden="true">
                  <path class="fill-red-600 group-aria-pressed:fill-current" d="M12 3l4 9h-8z" />
                  <path class="fill-slate-400" d="M12 21l-4-9h8z" />
                </svg>
              </button>
              <button type="button" data-recenter hidden class="cursor-pointer rounded-full border border-slate-300 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600">
                Re-centre
              </button>
              <button type="button" data-exit class="cursor-pointer rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600">
                Exit
              </button>
            </div>
            <p data-screen-note class="mt-2 text-xs text-slate-500 empty:hidden" role="status"></p>
            <div data-stepper class="mt-3 flex items-center justify-between gap-2">
              <button type="button" data-previous aria-label="Previous step" class="grid size-10 cursor-pointer place-items-center rounded-full border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:cursor-default disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-blue-600">
                <svg viewBox="0 0 20 20" class="size-5 fill-none stroke-current stroke-2" aria-hidden="true"><path d="M12 5l-5 5 5 5" /></svg>
              </button>
              <span data-position class="text-sm text-slate-600"></span>
              <button type="button" data-next aria-label="Next step" class="grid size-10 cursor-pointer place-items-center rounded-full border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:cursor-default disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-blue-600">
                <svg viewBox="0 0 20 20" class="size-5 fill-none stroke-current stroke-2" aria-hidden="true"><path d="M8 5l5 5-5 5" /></svg>
              </button>
            </div>
            <button type="button" data-steps-toggle aria-expanded="false" aria-controls="guidance-steps" class="group mt-2 flex w-full cursor-pointer items-center justify-between rounded-lg py-1 text-sm font-medium text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600">
              Steps
              <svg viewBox="0 0 20 20" class="size-5 fill-none stroke-current stroke-2 transition-transform group-aria-expanded:rotate-180 motion-reduce:transition-none" aria-hidden="true"><path d="M5 12l5-5 5 5" /></svg>
            </button>
            <div id="guidance-steps" data-steps hidden class="mt-1"></div>
          </section>
        </div>
      </div>
    `
  }

  onMount() {
    this.#icon.mount(this.find('[data-icon]'))
    this.#thenIcon.mount(this.find('[data-then-icon]'))
    this.#stepList.mount(this.find('[data-steps]'))
    this.#laneList.mount(this.find('[data-lane-slot]'))
    this.#stepList.addEventListener(DriveEvent.STEP_SELECT, ({ detail }) => this.emit(DriveEvent.STEP_SELECT, detail))
    this.find('[data-exit]').addEventListener('click', () => this.emit(DriveEvent.GUIDANCE_END))
    this.find('[data-recenter]').addEventListener('click', () => this.emit(DriveEvent.RECENTER))
    this.find('[data-heading-toggle]').addEventListener('click', () => this.emit(DriveEvent.HEADING_TOGGLE))
    this.find('[data-voice-toggle]').addEventListener('click', () => this.emit(DriveEvent.VOICE_TOGGLE))
    this.find('[data-offer-accept]').addEventListener('click', () => this.emit(DriveEvent.OFFER_ACCEPT))
    this.find('[data-offer-decline]').addEventListener('click', () => this.emit(DriveEvent.OFFER_DECLINE))
    this.find('[data-previous]').addEventListener('click', () => this.emit(DriveEvent.STEP_SELECT, this.#index - 1))
    this.find('[data-next]').addEventListener('click', () => this.emit(DriveEvent.STEP_SELECT, this.#index + 1))
    const toggle = this.find('[data-steps-toggle]')
    toggle.addEventListener('click', () => this.#showSteps(toggle.ariaExpanded !== 'true'))
  }

  // The step showing now.
  get index() {
    return this.#index
  }

  // The parts that cover the map, for keeping things in view around them.
  get turnCard() {
    return this.find('[data-turn]')
  }

  // The trip card with the speed above it.
  get tripCard() {
    return this.find('[data-bottom]')
  }

  // isLive: the steps follow the driver's position, instead of the back and next buttons.
  start({ steps, isLive }) {
    this.#count = steps.length
    this.#stepList.show(steps)
    this.#showSteps(false)
    this.find('[data-stepper]').hidden = isLive
    this.setStatus('')
    this.setChecked(null)
    this.hideOffer()
    this.setScreenNote('')
    this.find('[data-speed]').hidden = true
    this.showIncidentAhead(null)
    this.setFollowing(true)
    this.element.hidden = false
  }

  stop() {
    this.element.hidden = true
  }

  showProgress({ index, step, then, distanceToStep, remainingMeters, remainingSeconds, hasArrived, lanes }, { isLive }) {
    this.#index = index
    this.#icon.show(step)
    this.#laneList.show(hasArrived && isLive ? null : lanes)
    const distance = Math.round(distanceToStep / GuidanceRule.ROUND_METERS) * GuidanceRule.ROUND_METERS
    this.find('[data-distance]').textContent = isLive && !hasArrived ? Format.distance(distance) : ''
    this.find('[data-message]').textContent = hasArrived && isLive ? DriveMessage.ARRIVED : step.message

    const showThen = then && !(hasArrived && isLive)
    this.find('[data-then]').hidden = !showThen
    if (showThen) {
      this.#thenIcon.show(then)
      this.find('[data-then-text]').textContent = then.message
    }

    this.find('[data-remaining]').textContent =
      `${Format.duration(remainingSeconds)} · ${Format.distance(remainingMeters)}`
    const arrival = new Date(Date.now() + remainingSeconds * Time.MS_PER_SECOND)
    this.find('[data-arrival]').textContent = `Arrive ${Format.time(arrival)}`
    this.find('[data-position]').textContent = `Step ${index + 1} of ${this.#count}`
    this.find('[data-previous]').disabled = index <= 0
    this.find('[data-next]').disabled = index >= this.#count - 1
    this.#stepList.highlight(index)
  }

  // A faster route: how much sooner it arrives and which roads it takes. The bar under it
  // runs down over durationMs, until the offer goes away.
  showOffer({ savingSeconds, roads, durationMs }) {
    const via = roads.length ? ` via ${roads.join(' and ')}` : ''
    this.find('[data-offer-text]').textContent = `${Format.duration(savingSeconds)} sooner${via}`
    this.find('[data-offer]').hidden = false
    this.find('[data-offer-timer]').animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], {
      duration: durationMs,
      fill: 'forwards',
    })
  }

  hideOffer() {
    this.find('[data-offer]').hidden = true
  }

  // When the arrival time was last checked against live traffic. null hides it.
  setChecked(date) {
    this.find('[data-checked]').textContent = date ? `${DriveMessage.TRAFFIC_CHECKED} ${Format.time(date)}` : ''
  }

  // The driver's speed beside the speed limit, red when over it. Shown once either is known.
  showSpeed({ speedKmh, speedLimit, isSpeeding }) {
    this.find('[data-speed]').hidden = speedKmh === null && speedLimit === null
    const limit = this.find('[data-limit]')
    limit.hidden = speedLimit === null
    limit.textContent = speedLimit ?? ''
    limit.ariaLabel = `${DriveMessage.SPEED_LIMIT} ${speedLimit} ${DriveMessage.KMH}`
    const current = this.find('[data-current]')
    const speed = speedKmh === null ? '–' : String(Math.round(speedKmh))
    this.find('[data-speed-value]').textContent = speed
    current.ariaLabel = `${DriveMessage.YOUR_SPEED} ${speed} ${DriveMessage.KMH}`
    current.toggleAttribute('data-speeding', isSpeeding)
  }

  // The nearest incident on the road ahead: what it is, how far, and the delay if any.
  // null hides it.
  // A line from another feature, such as the truck ban. '' hides it. isUrgent: in red.
  showAlert(text, { isUrgent = false } = {}) {
    const alert = this.find('[data-alert]')
    alert.hidden = !text
    alert.toggleAttribute('data-urgent', isUrgent)
    this.find('[data-alert-text]').textContent = text
  }

  showIncidentAhead(ahead) {
    this.find('[data-incident]').hidden = !ahead
    if (!ahead) return
    const { incident, distance } = ahead
    const meters = Math.round(distance / GuidanceRule.ROUND_METERS) * GuidanceRule.ROUND_METERS
    const delay = incident.delaySeconds >= Time.SECONDS_PER_MINUTE ? ` · +${Format.duration(incident.delaySeconds)}` : ''
    this.find('[data-incident-text]').textContent =
      `${incident.title} · ${Format.distance(meters)} ${DriveMessage.AHEAD}${delay}`
  }

  // A note under the trip, such as when the screen can't be kept on. '' hides it.
  setScreenNote(text) {
    this.find('[data-screen-note]').textContent = text
  }

  // A note above the trip, such as being off the route. '' hides it.
  setStatus(text) {
    this.find('[data-status]').textContent = text
  }

  // The voice button shows the VoiceMode. null hides it, where the browser can't speak.
  setVoiceMode(mode) {
    const button = this.find('[data-voice-toggle]')
    button.hidden = mode === null
    if (mode === null) return
    button.dataset.mode = mode
    button.title = VOICE_LABELS[mode]
    button.ariaLabel = button.title
  }

  // Whether the map turns to face the way ahead, or stays north up.
  setHeadingUp(isHeadingUp) {
    const button = this.find('[data-heading-toggle]')
    button.ariaPressed = String(isHeadingUp)
    button.title = isHeadingUp ? DriveMessage.HEADING_UP : DriveMessage.NORTH_UP
    button.ariaLabel = button.title
  }

  // While the map follows the driver there is nothing to re-centre.
  setFollowing(isFollowing) {
    this.find('[data-recenter]').hidden = isFollowing
  }

  #showSteps(isShown) {
    this.find('[data-steps-toggle]').ariaExpanded = String(isShown)
    this.find('[data-steps]').hidden = !isShown
  }
}
