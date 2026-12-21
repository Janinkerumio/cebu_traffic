import { PhotonQuery, ProviderName, ProviderProblem } from '../../enums/index.js'

// Base class for Photon services: free OpenStreetMap search, with no key.
export class PhotonClient {
  get name() {
    return ProviderName.PHOTON
  }

  // Returns the GeoJSON features Photon found.
  async fetchFeatures(url, params, signal) {
    const query = new URLSearchParams({ lang: PhotonQuery.LANGUAGE, ...params })
    const response = await fetch(`${url}?${query}`, { signal })
    if (!response.ok) throw new Error(`${ProviderProblem.PHOTON_FAILED} ${response.status}`)
    const { features = [] } = await response.json()
    return features
  }
}
