// Reads and checks the values in .env.
export class Environment {
  static #REQUIRED = [
    'VITE_TOMTOM_KEY',
    'VITE_TOMTOM_FLOW_TILE_URL',
    'VITE_TOMTOM_FLOW_VECTOR_URL',
    'VITE_TOMTOM_INCIDENTS_URL',
    'VITE_TOMTOM_SEARCH_URL',
    'VITE_TOMTOM_ROUTING_URL',
    'VITE_TOMTOM_POI_URL',
    'VITE_TOMTOM_NEARBY_URL',
    'VITE_TOMTOM_SATELLITE_URL',
    'VITE_MAP_STYLE_URL',
    'VITE_JEEPNEY_ROUTES_URL',
    'VITE_CEBU_AREA_URL',
  ]

  #values

  constructor(values = import.meta.env) {
    this.#values = values
  }

  get missing() {
    return Environment.#REQUIRED.filter((name) => !this.#values[name])
  }

  // Optional, for v2's truck ban: national holidays, with {year} where the year goes.
  get holidaysUrl() {
    return this.#values.VITE_HOLIDAYS_URL ?? ''
  }

  // Optional: free OpenStreetMap search, used when TomTom search isn't working.
  get photonSearchUrl() {
    return this.#values.VITE_PHOTON_SEARCH_URL ?? ''
  }

  get photonReverseUrl() {
    return this.#values.VITE_PHOTON_REVERSE_URL ?? ''
  }

  // Optional: openrouteservice routes (no live traffic), used when TomTom routing fails.
  get orsDirectionsUrl() {
    return this.#values.VITE_ORS_DIRECTIONS_URL ?? ''
  }

  get orsKey() {
    return this.#values.VITE_ORS_KEY ?? ''
  }

  get tomTomKey() {
    return this.#values.VITE_TOMTOM_KEY
  }

  get flowTileUrl() {
    return this.#values.VITE_TOMTOM_FLOW_TILE_URL
  }

  get flowVectorUrl() {
    return this.#values.VITE_TOMTOM_FLOW_VECTOR_URL
  }

  get incidentsUrl() {
    return this.#values.VITE_TOMTOM_INCIDENTS_URL
  }

  get searchUrl() {
    return this.#values.VITE_TOMTOM_SEARCH_URL
  }

  get routingUrl() {
    return this.#values.VITE_TOMTOM_ROUTING_URL
  }

  get poiUrl() {
    return this.#values.VITE_TOMTOM_POI_URL
  }

  get nearbyUrl() {
    return this.#values.VITE_TOMTOM_NEARBY_URL
  }

  get satelliteUrl() {
    return this.#values.VITE_TOMTOM_SATELLITE_URL
  }

  get jeepneyRoutesUrl() {
    return this.#values.VITE_JEEPNEY_ROUTES_URL
  }

  get cebuAreaUrl() {
    return this.#values.VITE_CEBU_AREA_URL
  }

  // Contains {style}, which each map type replaces with its own style name.
  get mapStyleUrl() {
    return this.#values.VITE_MAP_STYLE_URL
  }
}
