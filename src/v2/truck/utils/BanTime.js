import { TruckBanRule } from '../enums/index.js'

// Ban times in Philippine time, wherever the device is.
export class BanTime {
  // "5:00 PM"
  static time(date) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', timeZone: TruckBanRule.TIME_ZONE })
  }

  // "5:00 PM" on the same day as now, or "Mon 6:00 AM" on another.
  static at(date, now) {
    const day = (time) => new Date(time).toLocaleDateString('en-CA', { timeZone: TruckBanRule.TIME_ZONE })
    if (day(date.getTime()) === day(now)) return BanTime.time(date)
    const weekday = date.toLocaleDateString([], { weekday: 'short', timeZone: TruckBanRule.TIME_ZONE })
    return `${weekday} ${BanTime.time(date)}`
  }

  // The year in the Philippines now.
  static year(now) {
    return Number(new Date(now).toLocaleDateString('en-CA', { timeZone: TruckBanRule.TIME_ZONE }).slice(0, 4))
  }
}
