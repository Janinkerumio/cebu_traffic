import { AppEvent, Time } from '../../../core/enums/index.js'
import { TruckBanRule, TruckEvent, TruckMessage } from '../enums/index.js'
import { TruckBanSchedule } from '../models/TruckBanSchedule.js'
import { BanTime } from '../utils/BanTime.js'

// For truck drivers: whether the ban is on now, when it comes next, and whether the
// selected route runs into it, with when to leave instead. Others read the switch and the
// schedule, with its holidays, through isTruck and schedule.
export class TruckBanController {
  #card
  #directions
  #routes
  #preferences
  #holidays
  #schedule = new TruckBanSchedule()
  #route = null // the selected drive route
  #timer = null

  constructor({ card, directions, routes, preferences, holidays }) {
    this.#card = card
    this.#directions = directions
    this.#routes = routes
    this.#preferences = preferences
    this.#holidays = holidays
  }

  start() {
    this.#card.setTruck(this.isTruck)
    this.#card.addEventListener(TruckEvent.TRUCK_TOGGLE, ({ detail }) => {
      this.#preferences.update({ isTruck: detail })
      this.#card.setTruck(detail)
      this.#watch()
    })
    this.#routes.addEventListener(AppEvent.ROUTES_FOUND, ({ detail }) => this.#setRoute(detail.best))
    this.#directions.routes.addEventListener(AppEvent.ROUTE_SELECT, ({ detail }) => this.#setRoute(detail))
    this.#routes.addEventListener(AppEvent.TRIP_CHANGE, () => this.#setRoute(null))
    this.#watch()
  }

  get isTruck() {
    return this.#preferences.values.isTruck ?? TruckBanRule.IS_TRUCK
  }

  get schedule() {
    return this.#schedule
  }

  // Keeps the status up to date while the switch is on.
  async #watch() {
    clearInterval(this.#timer)
    this.#timer = null
    if (!this.isTruck) return
    await this.#loadHolidays()
    this.#update()
    this.#timer = setInterval(() => this.#update(), TruckBanRule.REFRESH_MS)
  }

  // This year's and next, for trips and look-aheads that cross New Year.
  async #loadHolidays() {
    const year = BanTime.year(Date.now())
    try {
      this.#schedule = new TruckBanSchedule(await this.#holidays.fetchYears([year, year + 1]))
      this.#card.showNote(TruckMessage.LOCAL_HOLIDAYS)
    } catch {
      this.#card.showNote(TruckMessage.HOLIDAYS_UNKNOWN)
    }
  }

  #setRoute(route) {
    this.#route = route
    if (this.isTruck) this.#update()
  }

  #update() {
    const now = Date.now()
    const current = this.#schedule.windowAt(now)
    if (current) {
      this.#card.showStatus(`${TruckMessage.BAN_NOW} ${BanTime.at(current.end, now)}.`, { isBanned: true })
    } else {
      const freeReason = this.#schedule.freeReason(new Date(now))
      const next = this.#schedule.nextWindow(now)
      const nextAt = next ? BanTime.at(next.start, now) : ''
      const text = freeReason
        ? `${TruckMessage.NO_BAN_TODAY} (${freeReason}).${next ? ` ${TruckMessage.NEXT} ${nextAt}.` : ''}`
        : `${TruckMessage.NO_BAN_NOW}${next ? ` ${TruckMessage.NEXT} ${nextAt}.` : ''}`
      this.#card.showStatus(text)
    }
    this.#showTrip(now)
  }

  // Leaving now, does the selected route meet a ban before it arrives?
  #showTrip(now) {
    if (!this.#route) {
      this.#card.showTrip('')
      return
    }
    const travelMs = this.#route.travelSeconds * Time.MS_PER_SECOND
    const [clash] = this.#schedule.windowsBetween(now, now + travelMs)
    if (!clash) {
      this.#card.showTrip(TruckMessage.TRIP_CLEAR)
      return
    }
    const after = BanTime.at(clash.end, now)
    // Already on: the status says so, so just when to go.
    if (clash.start.getTime() <= now) {
      this.#card.showTrip(`${TruckMessage.WAIT_UNTIL} ${after} ${TruckMessage.TO_AVOID}`, { isClash: true })
      return
    }
    // Leaving later can't beat a ban that leaving now runs into, so: after it ends.
    const range = `${BanTime.at(clash.start, now)}–${BanTime.time(clash.end)}`
    this.#card.showTrip(
      `${TruckMessage.TRIP_IN_BAN} ${range}. ${TruckMessage.WAIT_UNTIL} ${after} ${TruckMessage.TO_AVOID} ${TruckMessage.TRAFFIC_NOTE}`,
      { isClash: true },
    )
  }
}
