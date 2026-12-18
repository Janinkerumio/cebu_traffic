export const RouteRule = Object.freeze({
  // A lighter route may take at most 25% longer than the fastest one.
  MAX_DETOUR_RATIO: 1.25,
  // Delays this close count as equal, so the faster route wins.
  SIMILAR_DELAY_SECONDS: 60,
  MAIN_ROADS: 2,
})

export const SearchRule = Object.freeze({
  MIN_LENGTH: 3,
})

export const IncidentRule = Object.freeze({
  NEAR_ROUTE_METERS: 100,
  WORST_JAMS: 5,
  MOVED_METERS: 250,
})

export const PlaceRule = Object.freeze({
  SAME_PLACE_METERS: 300,
  SAME_BRANCH_METERS: 100,
  NEARBY_METERS: 150,
  LIMIT: 5,
  CLICK_TOLERANCE_PX: 6,
})

export const LocationRule = Object.freeze({
  ROUGH_ACCURACY_METERS: 500,
})

// TomTom magnitudeOfDelay: 1 is minor, 2 and above are moderate or worse.
export const JamSize = Object.freeze({
  MODERATE: 2,
})

export const Badge = Object.freeze({
  SUGGESTED: 'Suggested',
  FASTEST: 'Fastest',
})

export const RouteLine = Object.freeze({
  SELECTED: 'selected',
  ALTERNATIVE: 'alternative',
  JAM: 'jam',
})

// Shortcuts under the empty search box. Each one searches for its text.
export const SearchSuggestion = Object.freeze([
  'Mactan-Cebu Airport',
  'SM City Cebu',
  'Ayala Center Cebu',
  'Cebu IT Park',
  'SM Seaside City Cebu',
  'Gas station',
])
