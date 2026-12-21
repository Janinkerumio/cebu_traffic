// Turn-by-turn guidance along a drive route.
export const GuidanceRule = Object.freeze({
  // Farther than this from the route line counts as off the route.
  ON_ROUTE_METERS: 40,
  // A turn this close behind counts as done, so the next one shows.
  PASSED_METERS: 10,
  // This close to the end of the route counts as arrived.
  ARRIVED_METERS: 30,
  // How many route points ahead to look for the driver before searching the whole route.
  SEARCH_AHEAD_POINTS: 60,
  // Off the route this long, a new route is found from where the driver is.
  REROUTE_AFTER_MS: 5000,
  // A rougher GPS fix might only seem off the route, so it doesn't count.
  REROUTE_MAX_ACCURACY_METERS: 50,
  // The least time between two tries, so a driver who stays off the road isn't flooded.
  REROUTE_GAP_MS: 15000,
  // While driving, the route is checked against live traffic this often: for the arrival
  // time, and for a faster route.
  RECHECK_MS: 3 * 60 * 1000, // each check costs a TomTom routing request
  // A faster route is offered when it saves at least this much, and this share of the time left.
  OFFER_MIN_SAVING_SECONDS: 2 * 60,
  OFFER_MIN_SAVING_SHARE: 0.1,
  // An offer not answered by then goes away, keeping the route.
  OFFER_MS: 20 * 1000,
  // Distances to the next turn are rounded to this.
  ROUND_METERS: 10,
  ZOOM: 17,
  // Until the driver chooses, the map turns to face the way ahead. Kept in the core
  // PreferencesService as isHeadingUp.
  IS_HEADING_UP: true,
  // The follow-me camera: tilted to look ahead, with the driver low on the screen.
  PITCH: 55,
  DRIVER_LOWER_SHARE: 0.3, // of the free map height, below its middle
  FOLLOW_MS: 1000, // about the time between GPS updates, so the camera moves without stopping
  // TomTom maneuvers to the left contain this; their icon is the right one mirrored.
  LEFT: /LEFT/,
  // Every roundabout maneuver, such as ROUNDABOUT_SHARP_RIGHT, shows the roundabout icon.
  ROUNDABOUT: /^ROUNDABOUT/,
})

export const ManeuverIcon = Object.freeze({
  STRAIGHT: 'straight',
  SLIGHT_TURN: 'slight-turn',
  TURN: 'turn',
  SHARP_TURN: 'sharp-turn',
  U_TURN: 'u-turn',
  ROUNDABOUT: 'roundabout',
  ARRIVE: 'arrive',
})

// TomTom maneuver codes and the icon for each. Codes not listed show STRAIGHT.
export const ManeuverIconOf = Object.freeze({
  ARRIVE: ManeuverIcon.ARRIVE,
  ARRIVE_LEFT: ManeuverIcon.ARRIVE,
  ARRIVE_RIGHT: ManeuverIcon.ARRIVE,
  WAYPOINT_LEFT: ManeuverIcon.ARRIVE,
  WAYPOINT_RIGHT: ManeuverIcon.ARRIVE,
  WAYPOINT_REACHED: ManeuverIcon.ARRIVE,
  KEEP_LEFT: ManeuverIcon.SLIGHT_TURN,
  KEEP_RIGHT: ManeuverIcon.SLIGHT_TURN,
  BEAR_LEFT: ManeuverIcon.SLIGHT_TURN,
  BEAR_RIGHT: ManeuverIcon.SLIGHT_TURN,
  SLIGHT_LEFT: ManeuverIcon.SLIGHT_TURN,
  SLIGHT_RIGHT: ManeuverIcon.SLIGHT_TURN,
  EXIT_LEFT: ManeuverIcon.SLIGHT_TURN,
  EXIT_RIGHT: ManeuverIcon.SLIGHT_TURN,
  MOTORWAY_EXIT_LEFT: ManeuverIcon.SLIGHT_TURN,
  MOTORWAY_EXIT_RIGHT: ManeuverIcon.SLIGHT_TURN,
  TURN_LEFT: ManeuverIcon.TURN,
  TURN_RIGHT: ManeuverIcon.TURN,
  SHARP_LEFT: ManeuverIcon.SHARP_TURN,
  SHARP_RIGHT: ManeuverIcon.SHARP_TURN,
  MAKE_UTURN: ManeuverIcon.U_TURN,
  TRY_MAKE_UTURN: ManeuverIcon.U_TURN,
  ROUNDABOUT_LEFT: ManeuverIcon.ROUNDABOUT,
  ROUNDABOUT_RIGHT: ManeuverIcon.ROUNDABOUT,
  ROUNDABOUT_CROSS: ManeuverIcon.ROUNDABOUT,
  ROUNDABOUT_BACK: ManeuverIcon.ROUNDABOUT,
})

// Lane guidance at junctions, where TomTom knows the lanes.
export const LaneRule = Object.freeze({
  // Lanes given this close before a step belong to it.
  ATTACH_METERS: 300,
  // The lanes for the next step show from this far before it.
  SHOW_METERS: 500,
})

// TomTom lane directions and the icon for each. Left ones mirror the right icon.
export const LaneIconOf = Object.freeze({
  STRAIGHT: ManeuverIcon.STRAIGHT,
  SLIGHT_LEFT: ManeuverIcon.SLIGHT_TURN,
  SLIGHT_RIGHT: ManeuverIcon.SLIGHT_TURN,
  LEFT: ManeuverIcon.TURN,
  RIGHT: ManeuverIcon.TURN,
  SHARP_LEFT: ManeuverIcon.SHARP_TURN,
  SHARP_RIGHT: ManeuverIcon.SHARP_TURN,
  U_TURN: ManeuverIcon.U_TURN,
})
