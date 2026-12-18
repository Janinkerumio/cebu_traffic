import { Time } from '../../../core/enums/time.js'
import { TruckBanRule, TruckMessage } from '../enums/index.js'

const MS_PER_MINUTE = Time.SECONDS_PER_MINUTE * Time.MS_PER_SECOND
const MINUTES_PER_DAY = 24 * Time.MINUTES_PER_HOUR
const MS_PER_DAY = MINUTES_PER_DAY * MS_PER_MINUTE

// When trucks may not use the main roads: the ban windows on each day, Philippine time,
// except Sundays and holidays. Windows are { start, end } Dates.
export class TruckBanSchedule {
  #holidays // 'YYYY-MM-DD' → name

  // holidays: [{ date: 'YYYY-MM-DD', name }]
  constructor(holidays = []) {
    this.#holidays = new Map(holidays.map(({ date, name }) => [date, name]))
  }

  // Why there is no ban on that day: Sunday, a holiday's name, or null on a ban day.
  freeReason(date) {
    const day = this.#dayOf(date)
    if (TruckBanRule.FREE_WEEKDAYS.includes(day.weekday)) return TruckMessage.SUNDAY
    return this.#holidays.get(day.key) ?? null
  }

  // The window in force at that time, or null.
  windowAt(time) {
    return this.windowsBetween(time, time + 1)[0] ?? null
  }

  // The next window to start after that time, or null if none in the coming days.
  nextWindow(time) {
    const end = time + TruckBanRule.LOOK_AHEAD_DAYS * MS_PER_DAY
    return this.windowsBetween(time, end).find(({ start }) => start.getTime() > time) ?? null
  }

  // The windows that overlap [from, to), earliest first. Times in milliseconds.
  windowsBetween(from, to) {
    const windows = []
    for (let midnight = this.#midnightOf(from); midnight < to; midnight += MS_PER_DAY) {
      if (this.freeReason(new Date(midnight))) continue
      for (const window of TruckBanRule.WINDOWS) {
        const start = midnight + window.from * MS_PER_MINUTE
        const end = midnight + window.to * MS_PER_MINUTE
        if (start < to && end > from) windows.push({ start: new Date(start), end: new Date(end) })
      }
    }
    return windows
  }

  // Manila's date and weekday at that moment, whatever the device's time zone.
  #dayOf(date) {
    const local = new Date(date.getTime() + TruckBanRule.UTC_OFFSET_MINUTES * MS_PER_MINUTE)
    return { key: local.toISOString().slice(0, 10), weekday: local.getUTCDay() }
  }

  // The moment Manila's day began.
  #midnightOf(time) {
    const offset = TruckBanRule.UTC_OFFSET_MINUTES * MS_PER_MINUTE
    return Math.floor((time + offset) / MS_PER_DAY) * MS_PER_DAY - offset
  }
}
