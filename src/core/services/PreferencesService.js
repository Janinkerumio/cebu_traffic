import { DefaultPreferences } from '../enums/index.js'

const STORAGE_KEY = 'cebu-traffic:map'

// Remembers the map options on this device.
export class PreferencesService {
  #values

  constructor() {
    const saved = this.#read()
    this.#values = {
      ...DefaultPreferences,
      ...saved,
      options: { ...DefaultPreferences.options, ...saved.options },
    }
  }

  get values() {
    return this.#values
  }

  update(changes) {
    this.#values = { ...this.#values, ...changes }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.#values))
    } catch {
      // Storage can be full or blocked. The options still work until the page closes.
    }
  }

  #read() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {}
    } catch {
      return {}
    }
  }
}
