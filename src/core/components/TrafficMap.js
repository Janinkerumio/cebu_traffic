import {
  LngLatBounds,
  MapLibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
} from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// MapLibre parses tiles in a web worker. Vite has to bundle that file separately.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { AppEvent, CebuArea, Color, Key, MapDefaults, MapEvent, MapPosition, MarkerSize, Message } from '../enums/index.js'
import { Component } from './common/Component.js'
import { LocateButton } from './TrafficMap/LocateButton.js'
import { LocationDot } from './TrafficMap/LocationDot.js'
import { MapHint } from './TrafficMap/MapHint.js'
import { StartDot } from './TrafficMap/StartDot.js'

setWorkerUrl(workerUrl)

export class TrafficMap extends Component {
  #type = null
  #instance = null
  #locationDot = new LocationDot()
  // Turns with the map, so its arrow points along the road whichever way the map faces.
  #locationMarker = new Marker({
    element: this.#locationDot.element,
    rotationAlignment: 'map',
    pitchAlignment: 'viewport', // upright, not squashed flat when the map tilts
  })
  #isTilted = false
  #destinationMarker = new Marker({ color: Color.DESTINATION })
  #pin = new Marker({ color: Color.PIN })
  #startMarker = new Marker({ element: new StartDot().element, draggable: true })
  #panels = {}
  #hint = new MapHint()
  #stopPicking = null // ends the current pick, while a point is being picked
  #region = null // the RegionService: points can only be picked in Cebu
  #startPosition = null

  // The MapLibre map. Available after mount().
  get instance() {
    return this.#instance
  }

  // The map type showing now, or null before the first one has loaded.
  get type() {
    return this.#type
  }

  render() {
    // data-picking: a crosshair over everything, even where places would show a pointer.
    return `<div class="mt-14 ml-(--sidebar-width) h-[calc(100dvh-3.5rem)] w-[calc(100%-var(--sidebar-width))] data-picking:[&_canvas]:cursor-crosshair!"></div>`
  }

  onMount() {
    this.#instance = new MapLibreMap({
      container: this.element,
      center: MapDefaults.CENTER,
      zoom: MapDefaults.ZOOM,
      // Only Cebu: the map can't be moved or zoomed out past it, so no other tiles load.
      maxBounds: CebuArea.BOUNDS,
      minZoom: MapDefaults.MIN_ZOOM,
      canvasContextAttributes: { antialias: true },
      // Set here, not on a layer, so the credit stays when the layer is hidden.
      attributionControl: { customAttribution: Message.TRAFFIC_ATTRIBUTION },
    })
    this.#instance.addControl(new NavigationControl(), MapPosition.BOTTOM_RIGHT)

    const locateButton = new LocateButton()
    locateButton.addEventListener(AppEvent.LOCATE, () => this.emit(AppEvent.LOCATE))
    this.#instance.addControl(locateButton, MapPosition.BOTTOM_RIGHT)

    this.#hint.mount(this.element)

    // Dragging the starting point moves it, for a spot no search finds. Outside Cebu, it goes back.
    this.#startMarker.on(MapEvent.DRAG_END, () => {
      const position = this.#startMarker.getLngLat().toArray()
      if (this.contains(position)) this.emit(AppEvent.START_MOVE, position)
      else this.#startMarker.setLngLat(this.#startPosition)
    })
  }

  // Replaces the whole style. Layers connected to the map then draw themselves again.
  setType(type, style) {
    this.#type = type
    this.#instance.setStyle(style, { diff: false })
  }

  setTilted(isTilted) {
    this.#isTilted = isTilted
    this.#instance.easeTo({ pitch: this.#restPitch })
  }

  // The tilt when not driving: only for 3D buildings.
  get #restPitch() {
    return this.#isTilted ? MapDefaults.BUILDINGS_PITCH : 0
  }

  showPin(position) {
    this.#pin.setLngLat(position).addTo(this.#instance)
  }

  hidePin() {
    this.#pin.remove()
  }

  showLocation(position) {
    this.#locationMarker.setLngLat(position).addTo(this.#instance)
  }

  // Points the location dot's arrow, in degrees from north. null shows the plain dot.
  showHeading(heading) {
    this.#locationDot.showHeading(heading !== null)
    this.#locationMarker.setRotation(heading ?? 0)
  }

  showDestination(position) {
    this.#destinationMarker.setLngLat(position).addTo(this.#instance)
  }

  setRegion(region) {
    this.#region = region
  }

  // Whether a point is in Cebu, the only area the app covers.
  contains(position) {
    return this.#region?.contains(position) ?? true
  }

  // True while the next tap is picking a point, so other taps on the map wait.
  get isPicking() {
    return this.#stopPicking !== null
  }

  // Waits for a tap on the map and gives its position, or null when cancelled.
  pickPoint(hint) {
    this.#stopPicking?.(null)
    return new Promise((resolve) => {
      const onClick = ({ lngLat }) => {
        const position = lngLat.toArray()
        if (this.contains(position)) finish(position)
        else this.#hint.show(Message.CHOOSE_IN_CEBU)
      }
      const onKey = ({ key }) => {
        if (key === Key.ESCAPE) finish(null)
      }
      const onCancel = () => finish(null)
      const finish = (position) => {
        this.#instance.off(MapEvent.CLICK, onClick)
        document.removeEventListener('keydown', onKey)
        this.#hint.removeEventListener(AppEvent.CLOSE, onCancel)
        this.#hint.hide()
        this.element.removeAttribute('data-picking')
        this.#stopPicking = null
        resolve(position)
      }
      this.#stopPicking = finish
      this.#instance.on(MapEvent.CLICK, onClick)
      document.addEventListener('keydown', onKey)
      this.#hint.addEventListener(AppEvent.CLOSE, onCancel)
      this.#hint.show(hint)
      this.element.setAttribute('data-picking', '')
    })
  }

  showStart(position) {
    this.#startPosition = position
    this.#startMarker.setLngLat(position).addTo(this.#instance)
  }

  hideStart() {
    this.#startMarker.remove()
  }

  hideDestination() {
    this.#destinationMarker.remove()
  }

  // The panels that float over the map: those at the bottom (or left), and those at the top.
  // Only the ones showing count.
  setPanels({ bottom, top }) {
    this.#panels = { bottom, top }
    // On small screens the bottom panels sit where the map's buttons and credits are.
    const observer = new ResizeObserver(() => {
      this.element.style.setProperty('--covered-bottom', `${this.#coverOfAll(bottom).bottom}px`)
    })
    bottom.forEach((panel) => observer.observe(panel))
    observer.observe(this.element)
  }

  // Centres on the part of the map that the panels don't cover.
  // camera: { zoom, bearing, pitch }, each optional.
  centerOn(position, { zoom = MapDefaults.LOCATION_ZOOM, ...camera } = {}) {
    this.#instance.flyTo({ center: position, zoom, ...camera, offset: this.#centerOffset() })
  }

  // Keeps a moving position in view, such as the driver's, without the long fly animation.
  // lowerShare moves it below the middle of the free map, leaving more room ahead.
  follow(position, { zoom, bearing, pitch, duration, lowerShare = 0 }) {
    this.#instance.easeTo({
      center: position,
      zoom,
      bearing,
      pitch,
      duration,
      easing: (share) => share, // steady, so one move runs on into the next
      offset: this.#centerOffset(lowerShare),
    })
  }

  #centerOffset(lowerShare = 0) {
    const { top, left, bottom, room } = this.#coverage
    return [left / 2, (top - bottom) / 2 + room * lowerShare]
  }

  // Shows all the coordinates in the part of the map that the panels don't cover.
  fitTo(coordinates) {
    // North up, and level unless 3D buildings tilt it, such as after driving.
    this.#instance.fitBounds(this.#boundsOf(coordinates), {
      bearing: 0,
      pitch: this.#restPitch,
      padding: this.#padding(),
      maxZoom: MapDefaults.MAX_FIT_ZOOM,
    })
  }

  // Shows a whole incident with room for its popup above it. On small screens a long one
  // would need zooming out too far, so that shows only the part around the popup.
  // Centres on the incident's marker rather than its outline, so the popup is never cut off.
  showIncident({ coordinates, position }) {
    const { top, room } = this.#coverage
    const padding = this.#padding(MapDefaults.POPUP_ROOM)
    const camera = this.#instance.cameraForBounds(this.#boundsOf(coordinates), {
      padding,
      maxZoom: MapDefaults.MAX_FIT_ZOOM,
    })
    const isSmallScreen = this.#coverage.bottom > 0
    const fits = camera && !(isSmallScreen && camera.zoom < MapDefaults.MIN_INCIDENT_ZOOM)

    const { clientWidth: width, clientHeight: height } = this.element
    // Low enough for the popup to fit above the marker, but never behind the bottom panel.
    const popupY = top + Math.min(MapDefaults.POPUP_ROOM, room - MarkerSize.RADIUS)
    const fitY = (padding.top + height - padding.bottom) / 2
    const y = fits ? Math.min(Math.max(fitY, popupY), top + room - MarkerSize.RADIUS) : popupY
    const x = (padding.left + width - padding.right) / 2
    this.#instance.flyTo({
      center: position,
      zoom: fits ? camera.zoom : MapDefaults.MIN_INCIDENT_ZOOM,
      offset: [x - width / 2, y - height / 2],
    })
  }

  #boundsOf(coordinates) {
    return coordinates.reduce((box, point) => box.extend(point), new LngLatBounds())
  }

  // The space to keep free on each side. `extraTop` is room wanted above the coordinates.
  #padding(extraTop = MapDefaults.FIT_MARGIN) {
    const { top, left, bottom, room } = this.#coverage
    // MapLibre does nothing when the margins don't fit, so shrink them on short screens.
    const margin = Math.min(MapDefaults.FIT_MARGIN, room * 0.25)
    return {
      top: top + Math.min(extraTop, room * 0.65),
      left: left + margin,
      right: margin,
      bottom: bottom + margin,
    }
  }

  // How much of each side the panels cover, and the height left between them.
  // On small screens the credits take two lines above the bottom panel.
  get #coverage() {
    const bottomPanel = this.#coverOfAll(this.#panels.bottom)
    const topPanel = this.#coverOfAll(this.#panels.top)
    const bottom = bottomPanel.bottom > 0 ? bottomPanel.bottom + MapDefaults.CREDITS_HEIGHT : 0
    const top = topPanel.top
    const left = Math.max(bottomPanel.left, topPanel.left)
    return { top, left, bottom, room: this.element.clientHeight - top - bottom }
  }

  // The most that any of the panels covers on each side.
  #coverOfAll(panels = []) {
    const covers = panels.map((panel) => this.#coverOf(panel))
    return {
      top: Math.max(0, ...covers.map(({ top }) => top)),
      left: Math.max(0, ...covers.map(({ left }) => left)),
      bottom: Math.max(0, ...covers.map(({ bottom }) => bottom)),
    }
  }

  // A narrow panel with room for the map beside it covers the left of the map.
  // Otherwise it covers the top or bottom.
  #coverOf(panel) {
    const none = { top: 0, left: 0, bottom: 0 }
    // No boxes means it isn't shown. (offsetParent can't tell: it is null for a fixed panel too.)
    if (!panel || panel.hidden || panel.getClientRects().length === 0) return none
    const map = this.element.getBoundingClientRect()
    const cover = panel.getBoundingClientRect()
    const roomBeside = map.right - cover.right
    if (cover.width < map.width * MapDefaults.BESIDE_RATIO && roomBeside > cover.width) {
      return { ...none, left: cover.right - map.left }
    }
    const isAtTop = cover.top - map.top < map.bottom - cover.bottom
    return isAtTop
      ? { ...none, top: cover.bottom - map.top }
      : { ...none, bottom: map.bottom - cover.top }
  }
}
