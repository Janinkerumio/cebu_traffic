import { CebuArea } from './region.js'
import { HttpStatus } from './tomtom.js'

// How the app moves between data providers when one stops working.
export const ProviderRule = Object.freeze({
  // A provider that failed is skipped this long, then tried again first.
  REST_MS: 10 * 60 * 1000,
})

export const ProviderName = Object.freeze({
  TOMTOM: 'TomTom',
  PHOTON: 'Photon',
  ORS: 'openrouteservice',
})

// Statuses meaning a provider refused us (bad key, no credits, too many requests),
// rather than a tile simply missing.
export const REFUSED_STATUSES = Object.freeze([
  HttpStatus.UNAUTHORIZED,
  HttpStatus.FORBIDDEN,
  HttpStatus.TOO_MANY_REQUESTS,
])

// Photon: free OpenStreetMap search. Its public server asks for fair use.
export const PhotonQuery = Object.freeze({
  LANGUAGE: 'en',
  // Cebu province: west,south,east,north
  BBOX: `${CebuArea.WEST},${CebuArea.SOUTH},${CebuArea.EAST},${CebuArea.NORTH}`,
  // Photon measures the nearby search in kilometres.
  METERS_PER_KM: 1000,
})

// openrouteservice: free routing on OpenStreetMap roads, without live traffic.
export const OrsQuery = Object.freeze({
  LANGUAGE: 'en',
  UNITS: 'm',
  PREFERENCE: 'fastest',
  // Up to 3 routes in all; an alternative may share 60% of the roads and be 40% slower.
  ALTERNATIVES: Object.freeze({ target_count: 3, share_factor: 0.6, weight_factor: 1.4 }),
})

// openrouteservice step types, in order, as the TomTom maneuvers drive mode knows.
export const OrsManeuver = Object.freeze({
  BY_TYPE: Object.freeze([
    'TURN_LEFT',
    'TURN_RIGHT',
    'SHARP_LEFT',
    'SHARP_RIGHT',
    'SLIGHT_LEFT',
    'SLIGHT_RIGHT',
    'STRAIGHT',
    'ROUNDABOUT_CROSS', // entering a roundabout
    'STRAIGHT', // leaving a roundabout
    'MAKE_UTURN',
    'ARRIVE',
    'DEPART',
    'KEEP_LEFT',
    'KEEP_RIGHT',
  ]),
  OTHER: 'STRAIGHT',
})

// For the console only.
export const ProviderProblem = Object.freeze({
  FAILED: 'failed, trying the next provider.',
  PHOTON_FAILED: 'Photon answered with status',
  ORS_FAILED: 'openrouteservice answered with status',
  FLOW_TILES: 'TomTom traffic picture tiles',
})
