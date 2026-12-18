import { JeepneyQuery } from '../../src/enums/transit.js'

const { RETRIES, RETRY_DELAY_MS, BUSY_STATUSES } = JeepneyQuery
const USER_AGENT = 'cebu-traffic-data-script'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// fetch, but it waits and tries again, longer each time, while a server says it is busy.
export class PoliteFetch {
  static async fetch(url, options = {}) {
    for (let attempt = 0; ; attempt++) {
      const response = await fetch(url, { ...options, headers: { 'User-Agent': USER_AGENT, ...options.headers } })
      if (response.ok) return response
      if (!BUSY_STATUSES.includes(response.status) || attempt >= RETRIES) {
        throw new Error(`${new URL(url).host} answered ${response.status}`)
      }
      await wait(RETRY_DELAY_MS * 2 ** attempt)
    }
  }
}
