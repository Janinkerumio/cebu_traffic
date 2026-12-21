import { AppEvent, MapDefaults, Message } from '../enums/index.js'
import { UserError } from '../utils/UserError.js'

// Turns what is typed in the search box into place suggestions.
export class SearchController {
  #search
  #service
  #location
  #region
  #request = new AbortController()

  // region: the RegionService. Places outside Cebu are left out.
  constructor({ search, service, location, region }) {
    this.#search = search
    this.#service = service
    this.#location = location
    this.#region = region
  }

  start() {
    this.#search.addEventListener(AppEvent.SEARCH, ({ detail }) => this.#suggest(detail))
    this.#search.addEventListener(AppEvent.PLACE_SELECT, () => this.#request.abort())
    this.#search.addEventListener(AppEvent.PLACE_CLEAR, () => this.#request.abort())
  }

  async #suggest(text) {
    // Cancel the previous search, so slow old results can't replace newer ones.
    this.#request.abort()
    this.#request = new AbortController()
    const { signal } = this.#request
    if (!text) return

    const near = this.#location.current?.position ?? MapDefaults.CENTER
    try {
      const found = await this.#service.search(text, near, signal)
      const places = found.filter(({ position }) => this.#region.contains(position))
      if (signal.aborted) return
      this.#search.showPlaces(places)
      this.#search.showMessage(places.length === 0 ? Message.NO_PLACES : '')
    } catch (error) {
      if (signal.aborted) return
      this.#search.showPlaces([])
      this.#search.showMessage(UserError.messageFor(error, Message.SEARCH_UNAVAILABLE))
    }
  }
}
