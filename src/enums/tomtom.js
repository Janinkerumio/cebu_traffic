import { CebuArea } from './region.js'

export const TomTomQuery = Object.freeze({
  METRO_CEBU_BOUNDS: '123.70,10.15,124.08,10.50', // west,south,east,north
  INCIDENT_FIELDS:
    '{incidents{type,geometry{type,coordinates},properties{iconCategory,events{description},from,to,delay,length,startTime}}}',
  LANGUAGE: 'en-GB',
  CURRENT_ONLY: 'present',
  TILE_SIZE: 512,
  // Low zoom covers Metro Cebu's main roads in a few tiles, to save quota.
  ROADS_ZOOM: 10,
  ROADS_LAYER: 'Traffic flow',
  COUNTRY: 'PH',
  // Cebu province: latitude,longitude
  SEARCH_TOP_LEFT: `${CebuArea.NORTH},${CebuArea.WEST}`,
  SEARCH_BOTTOM_RIGHT: `${CebuArea.SOUTH},${CebuArea.EAST}`,
  SEARCH_LIMIT: 6,
  MAX_ALTERNATIVES: 5, // the most TomTom allows, so up to 6 routes in all
})

export const HttpStatus = Object.freeze({
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  TOO_MANY_REQUESTS: 429,
})
