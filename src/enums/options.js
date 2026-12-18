export const MapOption = Object.freeze({
  TRAFFIC: 'traffic',
  INCIDENTS: 'incidents',
  PLACES: 'places',
  BUILDINGS: 'buildings',
})

export const DefaultPreferences = Object.freeze({
  mapType: 'default',
  options: { traffic: true, incidents: true, places: true, buildings: false },
  hiddenCategories: [],
  isSidebarOpen: true, // large screens only
})

// Parts of OpenFreeMap's map data, shared by all its styles.
export const BaseMap = Object.freeze({
  SOURCE: 'openmaptiles',
  PLACES: 'poi',
  BUILDINGS: 'building',
  FONT: 'Noto Sans Regular',
  DETAIL_ZOOM: 14, // places and building heights start here
})

// Matches Tailwind's lg breakpoint, where the sidebar sits beside the map.
export const Breakpoint = Object.freeze({
  DESKTOP: '(min-width: 64rem)',
  PHONE: '(max-width: 47.99rem)', // below Tailwind's md
})
