import { TomTomVersion } from '../enums/index.js'
import { TomTomClient } from './common/TomTomClient.js'

// Loads the style for each map type.
export class MapStyleService extends TomTomClient {
  #styleUrl
  #satelliteUrl
  #styles = new Map()

  constructor({ tomTomKey, mapStyleUrl, satelliteUrl }) {
    super(tomTomKey, TomTomVersion.MAP_DISPLAY)
    this.#styleUrl = mapStyleUrl
    this.#satelliteUrl = satelliteUrl
  }

  async load(type) {
    const style = this.#styles.get(type.style) ?? (await this.#fetchStyle(type.style))
    this.#styles.set(type.style, style)
    return type.createStyle(style, { satelliteUrl: this.buildUrl(this.#satelliteUrl) })
  }

  // Not fetchJson(): that would send the TomTom key to the style's server.
  async #fetchStyle(name) {
    const response = await fetch(this.#styleUrl.replace('{style}', name))
    if (!response.ok) throw new Error(`Map style "${name}" returned ${response.status}`)
    return response.json()
  }
}
