// A search result that can be chosen as a destination.
export class Place {
  constructor({ poi, address, position, entryPoints, dist }) {
    this.name = poi?.name ?? address.freeformAddress
    this.address = poi ? address.freeformAddress : ''
    this.distance = dist
    this.phone = poi?.phone ?? ''
    this.website = Place.#toWebAddress(poi?.url)
    // Route to the entrance when there is one, not the middle of the building.
    const { lat, lon } = entryPoints?.[0]?.position ?? position
    this.position = [lon, lat]
    Object.freeze(this)
  }

  // Listings often leave out https://. Anything that isn't a web address is dropped.
  static #toWebAddress(text) {
    if (!text) return ''
    const address = /^https?:\/\//i.test(text) ? text : `https://${text}`
    return URL.canParse(address) ? address : ''
  }
}
