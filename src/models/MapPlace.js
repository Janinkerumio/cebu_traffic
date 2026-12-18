// Something clicked on the map, with whatever details could be found for it.
export class MapPlace {
  #match
  #nearest

  // match: the same place in TomTom's listings. nearest: the closest listing to it.
  constructor({ name, category, position, match, nearest }) {
    this.name = name
    this.category = category
    this.position = position
    this.#match = match
    this.#nearest = nearest
  }

  get address() {
    if (this.#match) return this.#match.address
    return this.#nearest ? `Near ${this.#nearest.address}` : ''
  }

  get phone() {
    return this.#match?.phone ?? ''
  }

  get website() {
    return this.#match?.website ?? ''
  }

  get coordinates() {
    const [longitude, latitude] = this.position
    return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
  }

  withDetails({ match, nearest }) {
    const { name, category, position } = this
    return new MapPlace({ name, category, position, match, nearest })
  }
}
