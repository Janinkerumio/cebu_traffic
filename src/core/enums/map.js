export const MapDefaults = Object.freeze({
  CENTER: [123.8854, 10.3157], // Cebu City: longitude, latitude
  ZOOM: 12,
  MIN_ZOOM: 8, // all of Cebu, and no further out
  LOCATION_ZOOM: 15,
  MAX_ZOOM: 22,
  MAX_FIT_ZOOM: 16,
  MIN_INCIDENT_ZOOM: 14, // close enough to recognise the street
  FIT_MARGIN: 50,
  POPUP_ROOM: 190, // space above a point for its popup
  CREDITS_HEIGHT: 45, // the credits take two lines on small screens
  BESIDE_RATIO: 0.6, // a panel narrower than this leaves room next to it
  POPUP_OFFSET: 12,
  BUILDINGS_PITCH: 50,
})

export const MapPosition = Object.freeze({
  BOTTOM_RIGHT: 'bottom-right',
  BOTTOM: 'bottom',
})

export const MapEvent = Object.freeze({
  STYLE_LOADING: 'styledataloading',
  STYLE_LOAD: 'style.load',
  ERROR: 'error',
  CLICK: 'click',
  MOUSE_ENTER: 'mouseenter',
  MOUSE_LEAVE: 'mouseleave',
  DRAG_START: 'dragstart',
  ROTATE_START: 'rotatestart',
  PITCH_START: 'pitchstart',
  DRAG_END: 'dragend',
})

export const SourceId = Object.freeze({
  CEBU_MASK: 'cebu-mask',
  TRAFFIC_FLOW: 'traffic-flow',
  FLOW_ANIMATION: 'flow-animation',
  INCIDENTS: 'incidents',
  ROUTES: 'routes',
  ROUTE_ANIMATION: 'route-animation',
  COMMUTE: 'commute',
})

export const LayerId = Object.freeze({
  CEBU_MASK: 'cebu-mask',
  TRAFFIC_FLOW: 'traffic-flow',
  FLOW_LANES: 'flow-lanes',
  FLOW_PULSES: 'flow-pulses',
  INCIDENT_LINES: 'incident-lines',
  INCIDENT_POINTS: 'incident-points',
  ROUTE_ALTERNATIVES: 'route-alternatives',
  ROUTE_OUTLINE: 'route-outline',
  ROUTE_SELECTED: 'route-selected',
  ROUTE_JAMS: 'route-jams',
  ROUTE_PULSES: 'route-pulses',
  COMMUTE_WALK: 'commute-walk',
  COMMUTE_CASING: 'commute-casing',
  COMMUTE_RIDE: 'commute-ride',
  COMMUTE_STOPS: 'commute-stops',
  COMMUTE_LABELS: 'commute-labels',
  PLACES: 'places',
  BUILDINGS: 'buildings',
})

export const Visibility = Object.freeze({
  VISIBLE: 'visible',
  NONE: 'none',
})

export const SourceType = Object.freeze({
  RASTER: 'raster',
  GEOJSON: 'geojson',
  VECTOR: 'vector',
})

export const LayerType = Object.freeze({
  RASTER: 'raster',
  LINE: 'line',
  CIRCLE: 'circle',
  SYMBOL: 'symbol',
  EXTRUSION: 'fill-extrusion',
  FILL: 'fill',
})

export const GeoJsonType = Object.freeze({
  FEATURE_COLLECTION: 'FeatureCollection',
  FEATURE: 'Feature',
  POINT: 'Point',
  LINE_STRING: 'LineString',
  POLYGON: 'Polygon',
})
