import { TomTomError } from './TomTomError.js'

// Base class for TomTom Orbis services: adds the key and API version, and turns
// failures into TomTomErrors.
export class TomTomClient {
  #key
  #apiVersion

  constructor(key, apiVersion) {
    this.#key = key
    this.#apiVersion = apiVersion
  }

  // A list value repeats the parameter, such as sectionType=traffic&sectionType=speedLimit.
  buildUrl(url, params) {
    const all = { key: this.#key, apiVersion: this.#apiVersion, ...params }
    const pairs = Object.entries(all).flatMap(([name, value]) =>
      Array.isArray(value) ? value.map((item) => [name, item]) : [[name, value]],
    )
    return `${url}?${new URLSearchParams(pairs)}`
  }

  async fetchJson(url, params, signal, headers = {}) {
    return (await this.request(url, params, signal, { headers })).json()
  }

  // Sends body as JSON, for requests too large for the address.
  async postJson(url, params, body, signal) {
    const options = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    return (await this.request(url, params, signal, options)).json()
  }

  async request(url, params, signal, options = {}) {
    const response = await fetch(this.buildUrl(url, params), { ...options, signal }).catch((error) => {
      throw signal?.aborted ? error : new TomTomError()
    })
    if (!response.ok) throw new TomTomError(response.status)
    return response
  }
}
