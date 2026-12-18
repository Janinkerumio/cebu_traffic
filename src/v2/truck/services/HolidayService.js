// The Philippines' national holidays, when there is no truck ban. Nager.Date lists them;
// local holidays, such as a city's charter day, are not included.
export class HolidayService {
  #url
  #years = new Map() // year → promise of [{ date, name }]

  // url: with {year} where the year goes.
  constructor({ holidaysUrl }) {
    this.#url = holidaysUrl
  }

  // The holidays in these years: [{ date: 'YYYY-MM-DD', name }]. Throws if any year fails.
  async fetchYears(years) {
    const lists = await Promise.all(years.map((year) => this.#fetchYear(year)))
    return lists.flat()
  }

  #fetchYear(year) {
    if (!this.#years.has(year)) {
      const promise = this.#download(year)
      promise.catch(() => this.#years.delete(year)) // try again next time
      this.#years.set(year, promise)
    }
    return this.#years.get(year)
  }

  async #download(year) {
    if (!this.#url) throw new Error('No holidays URL')
    const response = await fetch(this.#url.replace('{year}', year))
    if (!response.ok) throw new Error(`Holidays returned ${response.status}`)
    const holidays = await response.json()
    return holidays.map(({ date, name }) => ({ date, name }))
  }
}
