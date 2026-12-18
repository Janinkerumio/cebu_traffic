const EARTH_CIRCUMFERENCE = 40_075_016.7
const METERS_PER_DEGREE = EARTH_CIRCUMFERENCE / 360
const MAP_TILE_SIZE = 512

const toRadians = (degrees) => (degrees * Math.PI) / 180

export class Geo {
  // Accurate enough for the short distances between points on a road.
  static distance([lonA, latA], [lonB, latB]) {
    const x = (lonB - lonA) * Math.cos(toRadians((latA + latB) / 2))
    return Math.hypot(x, latB - latA) * METERS_PER_DEGREE
  }

  // The shortest distance from a point to any part of a line.
  static distanceToLine(point, line) {
    if (line.length === 1) return Geo.distance(point, line[0])
    const distances = line
      .slice(1)
      .map((end, index) => Geo.distance(point, Geo.closestPoint(point, line[index], end)))
    return Math.min(...distances)
  }

  // The compass direction from one point to another, in degrees.
  static bearing([lonA, latA], [lonB, latB]) {
    const x = (lonB - lonA) * Math.cos(toRadians((latA + latB) / 2))
    return ((Math.atan2(x, latB - latA) * 180) / Math.PI + 360) % 360
  }

  // How far apart two bearings are, from 0 to 180 degrees.
  static turn(bearingA, bearingB) {
    const difference = Math.abs(bearingA - bearingB) % 360
    return difference > 180 ? 360 - difference : difference
  }

  // Whether a point is inside [[west, south], [east, north]].
  static isInside([lon, lat], [[west, south], [east, north]]) {
    return lon >= west && lon <= east && lat >= south && lat <= north
  }

  // Whether a point is inside a GeoJSON polygon's outer ring and outside its holes.
  static isInPolygon(point, [outer, ...holes]) {
    return Geo.#isInRing(point, outer) && !holes.some((hole) => Geo.#isInRing(point, hole))
  }

  // Counts how often a line from the point crosses the ring: odd means inside.
  static #isInRing([lon, lat], ring) {
    let isInside = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [lonA, latA] = ring[i]
      const [lonB, latB] = ring[j]
      if (latA > lat !== latB > lat && lon < ((lonB - lonA) * (lat - latA)) / (latB - latA) + lonA) {
        isInside = !isInside
      }
    }
    return isInside
  }

  static metersPerPixel(latitude, zoom) {
    return (EARTH_CIRCUMFERENCE * Math.cos(toRadians(latitude))) / (MAP_TILE_SIZE * 2 ** zoom)
  }

  // Every tile at `zoom` that touches the bounds: 'west,south,east,north'.
  static tilesIn(bounds, zoom) {
    const [west, south, east, north] = bounds.split(',').map(Number)
    const first = Geo.#tileAt(west, north, zoom)
    const last = Geo.#tileAt(east, south, zoom)
    const tiles = []
    for (let x = first.x; x <= last.x; x++) {
      for (let y = first.y; y <= last.y; y++) tiles.push({ x, y, z: zoom })
    }
    return tiles
  }

  // The point on the segment from A to B nearest to a point.
  static closestPoint([lon, lat], [lonA, latA], [lonB, latB]) {
    // A degree of longitude is shorter than a degree of latitude.
    const scale = Math.cos(toRadians(lat)) ** 2
    const [dx, dy] = [lonB - lonA, latB - latA]
    const length = dx * dx * scale + dy * dy
    const along = length === 0 ? 0 : ((lon - lonA) * dx * scale + (lat - latA) * dy) / length
    const share = Math.min(1, Math.max(0, along))
    return [lonA + dx * share, latA + dy * share]
  }

  static #tileAt(lon, lat, zoom) {
    const size = 2 ** zoom
    const y = (1 - Math.asinh(Math.tan(toRadians(lat))) / Math.PI) / 2
    return { x: Math.floor(((lon + 180) / 360) * size), y: Math.floor(y * size) }
  }
}
