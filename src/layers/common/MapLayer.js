import { LayerType, MapEvent, SourceId, Visibility } from '../../enums/index.js'

const OWN_SOURCES = new Set(Object.values(SourceId))

// Base class for data drawn on the map.
export class MapLayer {
  #map
  #sourceId
  #layerIds
  #firstLabelId
  #isShown = true
  #isReady = false

  constructor(map, sourceId, layerIds = []) {
    this.#map = map
    this.#sourceId = sourceId
    this.#layerIds = layerIds
  }

  get map() {
    return this.#map
  }

  get sourceId() {
    return this.#sourceId
  }

  // Undefined until add() has run.
  get source() {
    return this.#isReady ? this.#map.getSource(this.#sourceId) : undefined
  }

  // Whether this layer is switched on in the map options.
  get isShown() {
    return this.#isShown
  }

  // False until the first style has loaded. The map can't be asked about layers before that.
  get isReady() {
    return this.#isReady
  }

  // Insert layers before this one to draw above roads and bridges but below labels.
  // Remembered, because animated layers ask for it on every frame.
  get firstLabelId() {
    this.#firstLabelId ??= this.#findFirstLabelId()
    return this.#firstLabelId
  }

  // Draws the layer once the map is ready, and again after each map type change,
  // because a new style removes everything that was added to the old one.
  connect() {
    this.#map.on(MapEvent.STYLE_LOAD, () => {
      this.#isReady = true
      this.#firstLabelId = undefined
      this.add()
      this.#applyVisibility()
    })
    this.#map.once(MapEvent.STYLE_LOAD, () => this.start())
  }

  // Adds this layer's sources and map layers to the current style.
  add() {}

  // Runs once, after the first add(): listen for clicks and load the first data.
  start() {}

  // Replaces the data with the latest.
  refresh() {}

  setVisible(isShown) {
    this.#isShown = isShown
    this.#applyVisibility()
  }

  // Receives map errors caused by this layer's source.
  handleError(error) {
    console.error(error)
  }

  setCursor(cursor) {
    this.#map.getCanvas().style.cursor = cursor
  }

  #applyVisibility() {
    if (!this.#isReady) return
    const visibility = this.#isShown ? Visibility.VISIBLE : Visibility.NONE
    this.#layerIds
      .filter((id) => this.#map.getLayer(id))
      .forEach((id) => this.#map.setLayoutProperty(id, 'visibility', visibility))
  }

  #findFirstLabelId() {
    const layers = this.#map.getStyle().layers.filter((layer) => !OWN_SOURCES.has(layer.source))
    const lastLine = layers.findLastIndex((layer) => layer.type === LayerType.LINE)
    return layers.slice(lastLine + 1).find((layer) => layer.type === LayerType.SYMBOL)?.id
  }
}
