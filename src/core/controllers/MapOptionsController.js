import { AppEvent, MapEvent, MapOption, Message, REFUSED_STATUSES } from '../enums/index.js'
import { BuildingLayer } from '../layers/BuildingLayer.js'
import { MAP_TYPES, SatelliteMapType } from '../models/MapType.js'

// Applies the choices in the sidebar to the map, and remembers them.
export class MapOptionsController {
  #map
  #sidebar
  #header
  #notice
  #styles
  #preferences
  #buildings
  #setters
  #places
  #requestedType
  #isSatelliteRefused = false

  constructor({ map, sidebar, header, notice, styles, preferences, traffic, places }) {
    this.#map = map
    this.#sidebar = sidebar
    this.#header = header
    this.#notice = notice
    this.#styles = styles
    this.#preferences = preferences
    this.#places = places
    this.#buildings = new BuildingLayer(map.instance, { getMapType: () => map.type })
    this.#setters = {
      [MapOption.TRAFFIC]: (isShown) => traffic.setVisible(MapOption.TRAFFIC, isShown),
      [MapOption.INCIDENTS]: (isShown) => traffic.setVisible(MapOption.INCIDENTS, isShown),
      [MapOption.PLACES]: (isShown) => places.setVisible(isShown),
      [MapOption.BUILDINGS]: (isShown) => this.#showBuildings(isShown),
    }
  }

  start() {
    const { options, hiddenCategories, mapType } = this.#preferences.values
    this.#buildings.connect()
    this.#sidebar.addEventListener(AppEvent.MENU_CHANGE, ({ detail }) => this.#handleMenuChange(detail))
    this.#sidebar.showChoices(this.#preferences.values)
    Object.entries(this.#setters).forEach(([option, setVisible]) => setVisible(options[option]))
    this.#places.hideCategories(hiddenCategories)

    this.#header.addEventListener(AppEvent.MENU_TOGGLE, () => this.#sidebar.toggle())
    this.#sidebar.addEventListener(AppEvent.MAP_TYPE_CHANGE, ({ detail }) => this.#setType(detail))
    this.#sidebar.addEventListener(AppEvent.OPTION_CHANGE, ({ detail }) => this.#setOption(detail))
    this.#sidebar.addEventListener(AppEvent.CATEGORY_CHANGE, ({ detail }) => {
      this.#places.hideCategories(detail)
      this.#preferences.update({ hiddenCategories: detail })
    })
    this.#map.instance.on(MapEvent.ERROR, (event) => this.#handleSatelliteError(event))
    this.#setType(mapType)
  }

  // Every refused photo tile reports, so the notice is shown once per map load.
  #handleSatelliteError({ sourceId, error }) {
    if (sourceId !== SatelliteMapType.SOURCE || !REFUSED_STATUSES.includes(error?.status)) return
    if (this.#isSatelliteRefused) return
    this.#isSatelliteRefused = true
    console.error(error)
    this.#notice.show(Message.SATELLITE_UNAVAILABLE)
  }

  #handleMenuChange({ hadFocus }) {
    this.#header.showMenuOpen(this.#sidebar.isOpen)
    // Don't leave the keyboard inside a closed menu.
    if (!this.#sidebar.isOpen && hadFocus) this.#header.focusMenuButton()
    this.#preferences.update({ isSidebarOpen: this.#sidebar.isWanted })
  }

  #setOption({ option, isShown }) {
    this.#setters[option](isShown)
    const { options } = this.#preferences.values
    this.#preferences.update({ options: { ...options, [option]: isShown } })
  }

  async #setType(id) {
    const type = MAP_TYPES.find((candidate) => candidate.id === id) ?? MAP_TYPES[0]
    this.#requestedType = type
    this.#isSatelliteRefused = false
    try {
      const style = await this.#styles.load(type)
      // Another type may have been picked while this one was loading.
      if (type !== this.#requestedType) return
      this.#notice.clear()
      this.#map.setType(type, style)
      this.#sidebar.showType(type.id)
      this.#preferences.update({ mapType: type.id })
    } catch (error) {
      console.error(error)
      if (type !== this.#requestedType) return
      this.#notice.show(Message.MAP_UNAVAILABLE)
      // The previous map is still showing, so select it again.
      this.#sidebar.showType(this.#map.type?.id)
    }
  }

  #showBuildings(isShown) {
    this.#buildings.setVisible(isShown)
    this.#map.setTilted(isShown)
  }
}
