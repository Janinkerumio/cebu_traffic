// Jeepney and bus routes, merged from OpenStreetMap, Lugar Lang, Lugar.ph and the Cebu Jeepney Routes map.
// No imports here: scripts/fetch-jeepney-routes.mjs also runs this file in Node.
export const JeepneyQuery = Object.freeze({
  BOUNDS: [10.15, 123.7, 10.5, 124.08], // south, west, north, east: Metro Cebu
  ROUTE_TYPES: 'bus|share_taxi|minibus', // jeepneys are tagged as any of these
  STOP_ROLES: ['stop', 'stop_entry_only', 'stop_exit_only', 'platform', 'platform_entry_only', 'platform_exit_only'],
  DECIMALS: 5, // about 1 m, plenty for a map
  TIMEOUT_SECONDS: 120,
  CODE: /^(MI-?)?\d{2}-?[A-Z]?\b/i, // a numbered jeepney line, such as 17B or MI-04A
  MIN_OSM_DIRECTIONS: 2, // OpenStreetMap wins only when both ways have stops
  JOIN_METERS: 50, // pieces of one hand-drawn route closer than this are joined
  MIN_PIECE_METERS: 1000, // shorter side pieces, such as detours, are left out
  STOP_SPACING_METERS: 200, // jeepneys stop where they are hailed, so routes without stops get one this often
  ROUTE_PAGE: /^(\d{2}[a-z]?|mi-\d{2}[a-z])$/, // pages on the Cebu Jeepney Routes site that are one jeepney line
  MAP_ID: /\b(msid|mid)=([\w.-]{20,})/g, // a Google My Maps link on those pages
  PAGES_AT_ONCE: 2, // be gentle with the site
  RETRIES: 4, // when a server says it is busy
  RETRY_DELAY_MS: 5000, // doubled after each try
  BUSY_STATUSES: [429, 502, 503, 504], // too many requests, or a server at capacity
})

// Where a route's line comes from, best first.
export const JeepneySource = Object.freeze({
  OSM: 'osm',
  LUGAR_LANG: 'lugar-lang',
  WEEBLY: 'weebly',
  REPORTED: 'reported',
  LUGAR: 'lugar',
  DOTC: 'dotc',
})

export const JeepneySourceName = Object.freeze({
  [JeepneySource.OSM]: 'OpenStreetMap',
  [JeepneySource.LUGAR_LANG]: 'Lugar Lang',
  [JeepneySource.WEEBLY]: 'Cebu Jeepney Routes map',
  [JeepneySource.REPORTED]: 'rider and news reports (Lugar Lang)',
  [JeepneySource.LUGAR]: 'Lugar.ph',
  [JeepneySource.DOTC]: '2017 government map',
})

export const JeepneyRule = Object.freeze({
  WALK_METERS: 500, // furthest walk to or from a stop
  // A stop is matched to the road ahead of the stop before it, no further than this:
  ROAD_SEARCH_FACTOR: 3, // times the straight distance between the two stops,
  ROAD_SEARCH_EXTRA_METERS: 500, // plus this much
})

export const JeepneyStyle = Object.freeze({
  LINE: '#7c3aed',
  LINE_DARK: '#c4b5fd',
  HIGHLIGHT: '#6d28d9',
  CASING: '#ffffff',
  MIN_ZOOM: 11,
  LABEL_ZOOM: 14,
  STOP_ZOOM: 15,
})

export const TravelMode = Object.freeze({
  DRIVE: 'drive',
  COMMUTE: 'commute',
})

// Rough figures for estimating a commute. Real jeepneys stop often and wait for passengers.
export const CommuteRule = Object.freeze({
  WALK_SPEED_MPS: 1.25,
  WALK_DETOUR: 1.3, // streets are longer than a straight line
  WAIT_SECONDS: 5 * 60, // for each jeepney
  DEFAULT_SPEED_MPS: 4, // about 14 km/h, when there is no traffic data yet
  TRAFFIC_SPEED_SHARE: 0.75, // jeepneys go this share of the speed of cars on the same trip
  MIN_SPEED_MPS: 2,
  MAX_SPEED_MPS: 8,
  TRANSFER_METERS: 250, // furthest walk between two jeepneys
  MAX_PLANS: 8,
})

// Timing each ride from the traffic on the roads that jeepney takes.
export const RideTraffic = Object.freeze({
  FREE_FLOW_SPEED_MPS: 6.5, // about 23 km/h, a jeepney on a clear road with its stops
  MIN_LEVEL: 0.1, // a standstill still moves a little
  MATCH_METERS: 30, // a traffic road this close counts as the jeepney's road
  MATCH_DEGREES: 45, // and must run the same way
  SAMPLE_METERS: 50, // how often the jeepney's road is checked
  GRID_DEGREES: 0.002, // about 220 m: the size of the cells traffic roads are sorted into
  // How a ride's traffic is described, by its average level.
  WORDS: [
    { maxLevel: 0.5, word: 'heavy traffic' },
    { maxLevel: 0.75, word: 'some traffic' },
    { maxLevel: Infinity, word: 'light traffic' },
  ],
})
