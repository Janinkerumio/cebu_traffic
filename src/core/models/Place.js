import { Geo } from '../utils/Geo.js'

// A search result that can be chosen as a destination.
export class Place {
  constructor({ name, address = '', distance, phone = '', website = '', position }) {
    this.name = name
    this.address = address
    this.distance = distance
    this.phone = phone
    this.website = Place.#toWebAddress(website)
    this.position = position
    Object.freeze(this)
  }

  // A TomTom search result.
  static fromTomTom({ poi, address, position, entryPoints, dist }) {
    // Route to the entrance when there is one, not the middle of the building.
    const { lat, lon } = entryPoints?.[0]?.position ?? position
    return new Place({
      name: poi?.name ?? address.freeformAddress,
      address: poi ? address.freeformAddress : '',
      distance: dist,
      phone: poi?.phone,
      website: poi?.url,
      position: [lon, lat],
    })
  }

  // A Photon feature. near ([longitude, latitude]) gives the distance, as Photon has none.
  static fromPhoton({ properties, geometry }, near) {
    const { name, housenumber, street, locality, district, city } = properties
    const road = [housenumber, street].filter(Boolean).join(' ')
    const title = name ?? (road || city)
    const parts = [road, locality ?? district, city].filter((part) => part && part !== title)
    const position = geometry.coordinates
    return new Place({
      name: title,
      address: [...new Set(parts)].join(', '),
      distance: near ? Math.round(Geo.distance(near, position)) : undefined,
      position,
    })
  }

  // Listings often leave out https://. Anything that isn't a web address is dropped.
  static #toWebAddress(text) {
    if (!text) return ''
    const address = /^https?:\/\//i.test(text) ? text : `https://${text}`
    return URL.canParse(address) ? address : ''
  }
}
