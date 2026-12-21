import { CebuArea } from './region.js'

// TomTom Orbis API versions, sent as apiVersion with every request.
export const TomTomVersion = Object.freeze({
  ROUTING: 2,
  TRAFFIC: 2,
  MAP_DISPLAY: 2,
  SEARCH: 1,
})

export const TomTomHeader = Object.freeze({
  // Which incident fields to send back: required by Orbis Incident Details.
  ATTRIBUTES: 'Attributes',
  ACCEPT_LANGUAGE: 'Accept-Language',
})

export const TomTomQuery = Object.freeze({
  METRO_CEBU_BOUNDS: '123.70,10.15,124.08,10.50', // west,south,east,north
  INCIDENT_ATTRIBUTES:
    'incidents(type,geometry(type,coordinates),properties(id,iconCategory,events(description),from,to,delayInSeconds,lengthInMeters,startTime))',
  LANGUAGE: 'en-GB',
  CURRENT_ONLY: 'present',
  TILE_SIZE: 512,
  // Closer in, the map enlarges these traffic tiles instead of downloading more.
  FLOW_MAX_ZOOM: 15,
  // How many searches and place details to remember, so repeats cost nothing.
  CACHE_LIMIT: 50,
  // Raster traffic flow colours made for a light base map.
  FLOW_STYLE: 'light',
  // Low zoom covers Metro Cebu's main roads in a few tiles, to save quota.
  ROADS_ZOOM: 10,
  ROADS_LAYER: 'Traffic flow',
  COUNTRY: 'PH',
  // Cebu province: latitude,longitude
  SEARCH_TOP_LEFT: `${CebuArea.NORTH},${CebuArea.WEST}`,
  SEARCH_BOTTOM_RIGHT: `${CebuArea.SOUTH},${CebuArea.EAST}`,
  SEARCH_LIMIT: 6,
  MAX_ALTERNATIVES: 5, // the most TomTom allows, so up to 6 routes in all
  // With a route to follow: alternatives only when faster than that route.
  BETTER_ROUTE: 'betterRoute',
})

// Routing settings sent with every route request.
export const RouteQuery = Object.freeze({
  TRAFFIC: 'live',
  TRAVEL_MODE: 'car',
  ROUTE_TYPE: 'fast',
  SECTION_TYPES: ['traffic', 'speedLimit', 'lanes'],
  // Orbis gives turn-by-turn instructions only with all three of these.
  INSTRUCTIONS_TYPE: 'text',
  GUIDANCE_VERSION: 2,
  INSTRUCTION_PHONETICS: 'IPA',
})

// For the console only: what went wrong with a TomTom request.
export const TomTomProblem = Object.freeze({
  KEY_REJECTED: 'TomTom rejected the API key, or it has no credits left for this API.',
  LIMIT_REACHED: 'The TomTom request limit was reached.',
  UNREACHABLE: "Couldn't reach TomTom.",
})

export const HttpStatus = Object.freeze({
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  TOO_MANY_REQUESTS: 429,
})
