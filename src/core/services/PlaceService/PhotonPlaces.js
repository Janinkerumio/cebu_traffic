import { PhotonQuery, PlaceRule } from '../../enums/index.js'
import { Place } from '../../models/Place.js'
import { PhotonClient } from '../common/PhotonClient.js'

// OpenStreetMap places from Photon. They have addresses, but no phone or website.
export class PhotonPlaces extends PhotonClient {
  #searchUrl
  #reverseUrl

  constructor({ photonSearchUrl, photonReverseUrl }) {
    super()
    this.#searchUrl = photonSearchUrl
    this.#reverseUrl = photonReverseUrl
  }

  // Photon searches everywhere, preferring places near the given point, so drop far ones.
  async findByName(name, position, radius, signal) {
    const [lon, lat] = position
    const features = await this.fetchFeatures(
      this.#searchUrl,
      { q: name, lat, lon, bbox: PhotonQuery.BBOX, limit: PlaceRule.LIMIT },
      signal,
    )
    return features
      .map((feature) => Place.fromPhoton(feature, position))
      .filter(({ distance }) => distance <= radius)
  }

  async findNearby(position, radius, signal) {
    const [lon, lat] = position
    const features = await this.fetchFeatures(
      this.#reverseUrl,
      { lat, lon, radius: radius / PhotonQuery.METERS_PER_KM, limit: PlaceRule.LIMIT },
      signal,
    )
    return features.map((feature) => Place.fromPhoton(feature, position))
  }
}
