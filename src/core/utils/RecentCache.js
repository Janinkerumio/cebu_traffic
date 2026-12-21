// Remembers the last few answers, so asking again costs no request. The oldest goes first.
export class RecentCache {
  #limit
  #values = new Map()

  constructor(limit) {
    this.#limit = limit
  }

  has(key) {
    return this.#values.has(key)
  }

  get(key) {
    return this.#values.get(key)
  }

  set(key, value) {
    this.#values.delete(key) // to the back of the line
    this.#values.set(key, value)
    if (this.#values.size > this.#limit) this.#values.delete(this.#values.keys().next().value)
  }

  delete(key) {
    this.#values.delete(key)
  }
}
