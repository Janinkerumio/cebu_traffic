export const AppEvent = Object.freeze({
  SEARCH: 'search',
  PLACE_SELECT: 'place-select',
  PLACE_CLEAR: 'place-clear',
  ROUTE_SELECT: 'route-select',
  ROUTES_REFRESH: 'routes-refresh',
  ROUTES_FOUND: 'routes-found',
  TRIP_CHANGE: 'trip-change',
  MODE_CHANGE: 'mode-change',
  PLAN_SELECT: 'plan-select',
  INCIDENT_SELECT: 'incident-select',
  LOCATE: 'locate',
  MENU_TOGGLE: 'menu-toggle',
  MENU_CHANGE: 'menu-change',
  MAP_TYPE_CHANGE: 'map-type-change',
  OPTION_CHANGE: 'option-change',
  CATEGORY_CHANGE: 'category-change',
  DIRECTIONS: 'directions',
  START_HERE: 'start-here',
  START_MOVE: 'start-move',
  CHOOSE_ON_MAP: 'choose-on-map',
  CLOSE: 'close',
  LOCATION_CHANGE: 'location-change',
  LOCATION_ERROR: 'location-error',
  ALONGSIDE_SELECT: 'alongside-select', // a route from showAlongside was tapped on the map
  ROUTE_START: 'route-start', // the Start button under the drive routes, where a version has it
})

export const Key = Object.freeze({
  DOWN: 'ArrowDown',
  UP: 'ArrowUp',
  ENTER: 'Enter',
  ESCAPE: 'Escape',
})
