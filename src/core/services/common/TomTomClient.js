import { TomTomError } from './TomTomError.js'

// Base class for TomTom services: adds the key and turns failures into TomTomErrors.
export class TomTomClient {
  #key

  constructor(key) {
    this.#key = key
  }

  buildUrl(url, params) {
    return `${url}?${new URLSearchParams({ key: this.#key, ...params })}`
  }

  async fetchJson(url, params, signal) {
    return (await this.request(url, params, signal)).json()
  }

  async request(url, params, signal) {
    const response = await fetch(this.buildUrl(url, params), { signal }).catch((error) => {
      throw signal?.aborted ? error : new TomTomError()
    })
    if (!response.ok) throw new TomTomError(response.status)
    return response
  }
}
