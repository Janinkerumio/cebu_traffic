export const Color = Object.freeze({
  INCIDENT_LINE: '#7f1d1d',
  INCIDENT_POINT: '#b91c1c',
  INCIDENT_OUTLINE: '#ffffff',
  ROUTE_SELECTED: '#2563eb',
  ROUTE_OUTLINE: '#1e3a8a',
  ROUTE_ALTERNATIVE: '#64748b',
  JAM_MINOR: '#fb923c',
  JAM_MAJOR: '#dc2626',
  DESTINATION: '#1e3a8a',
  PIN: '#dc2626',
  BUILDING: '#d6d3d1',
  BUILDING_DARK: '#475569',
  OUTSIDE_CEBU: '#e2e8f0',
  OUTSIDE_CEBU_DARK: '#0f172a',
  PLACE_TEXT: '#334155',
  PLACE_TEXT_DARK: '#ffffff',
  PLACE_HALO: '#ffffff',
  PLACE_HALO_DARK: 'rgba(0, 0, 0, 0.75)',
})

export const LineStyle = Object.freeze({
  ROUND: 'round',
  WIDTH: 3,
  DASHES: [1, 2],
  ROUTE_WIDTH: 6,
  ROUTE_OUTLINE_WIDTH: 10,
  ALTERNATIVE_WIDTH: 5,
})

export const MarkerSize = Object.freeze({
  RADIUS: 8,
  OUTLINE_WIDTH: 2,
})

export const PlaceIconSize = Object.freeze({
  DIAMETER: 22,
  GLYPH: 12,
  PIXEL_RATIO: 2,
})

export const Cursor = Object.freeze({
  DEFAULT: '',
  POINTER: 'pointer',
})
