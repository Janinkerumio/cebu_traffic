import { PhotonQuery, TomTomQuery } from '../../enums/index.js'
import { Place } from '../../models/Place.js'
import { PhotonClient } from '../common/PhotonClient.js'

// Finds places in Cebu with Photon: free OpenStreetMap search, made for typing.
export class PhotonSearch extends PhotonClient {
  #url

  constructor({ photonSearchUrl }) {
    super()
    this.#url = photonSearchUrl
  }

  async search(text, near, signal) {
    const [lon, lat] = near
    const features = await this.fetchFeatures(
      this.#url,
      { q: text, lat, lon, bbox: PhotonQuery.BBOX, limit: TomTomQuery.SEARCH_LIMIT },
      signal,
    )
    return features.map((feature) => Place.fromPhoton(feature, near))
  }
}
