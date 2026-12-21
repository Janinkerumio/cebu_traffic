import { CebuArea } from './region.js'

// How the app moves between data providers when one stops working.
export const ProviderRule = Object.freeze({
  // A provider that failed is skipped this long, then tried again first.
  REST_MS: 10 * 60 * 1000,
})

export const ProviderName = Object.freeze({
  TOMTOM: 'TomTom',
  PHOTON: 'Photon',
})

// Photon: free OpenStreetMap search. Its public server asks for fair use.
export const PhotonQuery = Object.freeze({
  LANGUAGE: 'en',
  // Cebu province: west,south,east,north
  BBOX: `${CebuArea.WEST},${CebuArea.SOUTH},${CebuArea.EAST},${CebuArea.NORTH}`,
  // Photon measures the nearby search in kilometres.
  METERS_PER_KM: 1000,
})

// For the console only.
export const ProviderProblem = Object.freeze({
  FAILED: 'failed, trying the next provider.',
  PHOTON_FAILED: 'Photon answered with status',
  FLOW_TILES: 'TomTom traffic picture tiles',
})
