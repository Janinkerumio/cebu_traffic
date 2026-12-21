// Pulses keep the same speed and size on screen at every zoom level.
export const FlowAnimation = Object.freeze({
  PERIOD_SECONDS: 3, // time between two pulses passing the same point
  TRAIL_SECONDS: 1,
  MAX_SPEED_PX: 40, // pixels per second on a free-flowing road
  MIN_LEVEL: 0.25, // keeps pulses visibly moving in the worst jams
  MAX_ZOOM: 15, // closer in, the simplified lines would drift off the streets
  FRAME_MS: 1000 / 30,
  LANE_WIDTH: 5,
  PULSE_WIDTH: 2,
  ROUTE_PULSE_WIDTH: 3,
  ROUTE_LEVEL: 1,
  ROUTE_JAM_LEVEL: 0.25,
  PHASE_STEP: 0.618, // golden ratio: spreads the starting points evenly
  LANE_OFFSET: 0.6, // in line widths, to the right of the direction of travel
})

export const PanelAnimation = Object.freeze({
  DURATION_MS: 280,
  EASING: 'cubic-bezier(0.2, 0, 0, 1)',
})

// Upper limits of relative_speed: current speed as a share of free-flow speed.
export const FlowColor = Object.freeze([
  { maxLevel: 0.25, rgb: [185, 28, 28] },
  { maxLevel: 0.5, rgb: [234, 88, 12] },
  { maxLevel: 0.75, rgb: [234, 160, 8] },
  { maxLevel: Infinity, rgb: [22, 140, 60] },
])

// Traffic lines drawn from vector tiles when the picture tiles aren't working.
export const FlowLine = Object.freeze({
  // [zoom, width in pixels] pairs: thin when far out, thicker up close.
  WIDTHS: Object.freeze([10, 1.5, 14, 3, 18, 7]),
  // Pushes each direction to its own side of the road.
  OFFSETS: Object.freeze([10, 0.5, 14, 1.5, 18, 4]),
  OPACITY: 0.85,
})
