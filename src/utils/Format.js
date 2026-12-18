import { Time } from '../enums/index.js'

export class Format {
  static duration(seconds) {
    const total = Math.round(seconds / Time.SECONDS_PER_MINUTE)
    const hours = Math.floor(total / Time.MINUTES_PER_HOUR)
    const minutes = total % Time.MINUTES_PER_HOUR
    if (hours === 0) return `${minutes} min`
    return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`
  }

  static distance(meters) {
    return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`
  }

  static count(number, noun) {
    return `${number} ${noun}${number === 1 ? '' : 's'}`
  }

  // Leaves out what is obvious: the date for today, the year for this year.
  static since(date) {
    const now = new Date()
    if (date.toDateString() === now.toDateString()) return Format.time(date)
    const year = date.getFullYear() === now.getFullYear() ? undefined : 'numeric'
    return date.toLocaleDateString([], { month: 'short', day: 'numeric', year })
  }

  static time(date) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  }
}
