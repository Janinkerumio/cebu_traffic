// Alerts for incidents on the road ahead, from TomTom's incidents.
export const IncidentAheadRule = Object.freeze({
  // An incident this close to the route is on it; farther is another road.
  ON_ROUTE_METERS: 30,
  // A stretch of incident going more than this many degrees off the route's way is the
  // other side of the road.
  MAX_TURN_DEGREES: 60,
  // The nearest incident this far ahead shows under the next turn.
  SHOW_METERS: 1500,
  // And is said from this far.
  SAY_METERS: 800,
  // Around the route, for skipping incidents nowhere near it: about 200 m.
  NEAR_DEGREES: 0.002,
})
