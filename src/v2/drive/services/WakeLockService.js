import { ScreenRule } from '../enums/index.js'

// Keeps the screen on, so directions stay in view and the voice keeps speaking.
// The browser lets go whenever the page is hidden, such as on switching apps, so it is
// asked again when the page shows.
export class WakeLockService {
  #onResult
  #lock = null // the WakeLockSentinel while the screen is kept on
  #isWanted = false
  #onVisibilityChange = () => {
    if (document.visibilityState === ScreenRule.VISIBLE && this.#isWanted && !this.#lock) this.#request()
  }

  // onResult(isOn): after each try, including the ones when the page shows again.
  constructor({ onResult = () => {} } = {}) {
    this.#onResult = onResult
  }

  get isSupported() {
    return 'wakeLock' in navigator
  }

  // Gives whether the screen is kept on. Needs a secure page: https, or localhost.
  async keepOn() {
    this.#isWanted = true
    document.addEventListener(ScreenRule.VISIBILITY_CHANGE, this.#onVisibilityChange)
    return this.#request()
  }

  async release() {
    this.#isWanted = false
    document.removeEventListener(ScreenRule.VISIBILITY_CHANGE, this.#onVisibilityChange)
    const lock = this.#lock
    this.#lock = null
    await lock?.release().catch(() => {})
  }

  async #request() {
    const isOn = await this.#tryRequest()
    if (this.#isWanted) this.#onResult(isOn)
    return isOn
  }

  async #tryRequest() {
    if (!this.isSupported) return false
    try {
      const lock = await navigator.wakeLock.request(ScreenRule.WAKE_LOCK_TYPE)
      // Released while asking, such as when guidance ended at once.
      if (!this.#isWanted) {
        lock.release()
        return false
      }
      this.#lock = lock
      lock.addEventListener(ScreenRule.RELEASE, () => {
        if (this.#lock === lock) this.#lock = null
      })
      return true
    } catch {
      // Refused, such as on a low battery or a page not served securely.
      return false
    }
  }
}
