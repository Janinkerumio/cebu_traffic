// Cebu province, from Bantayan in the north to Santander in the south, and from the west
// coast to the Camotes Islands. The map and searches stay inside it.
// No imports here: scripts/fetch-cebu-area.mjs also runs this file in Node.
const WEST = 123.25
const SOUTH = 9.4
const EAST = 124.5
const NORTH = 11.4

export const CebuArea = Object.freeze({
  WEST,
  SOUTH,
  EAST,
  NORTH,
  BOUNDS: Object.freeze([Object.freeze([WEST, SOUTH]), Object.freeze([EAST, NORTH])]), // MapLibre's order
  // OpenStreetMap boundaries: the province, and the three cities mapped apart from it.
  OSM_IDS: Object.freeze({ PROVINCE: 1506936, CEBU_CITY: 12455830, MANDAUE: 12165003, LAPU_LAPU: 12163916 }),
  MASK_OPACITY: 1, // neighbouring provinces don't show at all
  WORLD: Object.freeze([[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]]), // the mask's outer edge
  DECIMALS: 5, // about 1 m; shared borders round the same way, so no gaps open between them
})
