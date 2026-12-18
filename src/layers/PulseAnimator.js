import { FlowAnimation, MapEvent } from '../enums/index.js'

// Runs one animation loop and one deck.gl overlay for every animated layer.
export class PulseAnimator {
  #map
  #deck
  #overlay
  #extensions
  #ready
  #layers = []
  #lastFrame = 0
  #isDrawing = false
  #isStyleReady = true

  constructor(map) {
    this.#map = map
    // Pause while the map type changes: there is no style to draw on.
    map.on(MapEvent.STYLE_LOADING, () => (this.#isStyleReady = false))
    map.on(MapEvent.STYLE_LOAD, () => (this.#isStyleReady = true))
  }

  // Starts animating a layer. Returns false when the device asks for less motion.
  async add(layer) {
    // Some people get motion sickness: respect their system setting.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    this.#ready ??= this.#start()
    await this.#ready
    this.#layers.push(layer)
    return true
  }

  createLine(props) {
    return new this.#deck.PathLayer({ ...this.#sharedProps, ...props })
  }

  createPulses(props) {
    return new this.#deck.FlowPulseLayer({
      ...this.#sharedProps,
      getColor: [255, 255, 255],
      trailLength: FlowAnimation.TRAIL_SECONDS,
      ...props,
    })
  }

  get #sharedProps() {
    return {
      // Flat lines on one plane: draw in order instead of comparing depth.
      parameters: { depthCompare: 'always', depthWriteEnabled: false },
      widthUnits: 'pixels',
      capRounded: true,
      jointRounded: true,
      getPath: ({ path }) => path,
      getOffset: 0,
      extensions: this.#extensions,
    }
  }

  async #start() {
    // Loaded separately because it is large, so the map itself appears sooner.
    this.#deck = await import('./PulseAnimator/deck.js')
    this.#overlay = new this.#deck.MapLibreOverlay({ interleaved: true, layers: [] })
    this.#extensions = [new this.#deck.PathStyleExtension({ offset: true })]
    this.#map.addControl(this.#overlay)
    requestAnimationFrame((time) => this.#animate(time))
  }

  #animate(time) {
    requestAnimationFrame((next) => this.#animate(next))
    if (!this.#isStyleReady || time - this.#lastFrame < FlowAnimation.FRAME_MS) return
    this.#lastFrame = time

    const visible = this.#layers.filter((layer) => layer.isVisible)
    // Redraw once more after the last layer disappears, then rest.
    if (visible.length === 0 && !this.#isDrawing) return
    this.#isDrawing = visible.length > 0

    const currentTime = (time / 1000) % FlowAnimation.PERIOD_SECONDS
    this.#overlay.setProps({ layers: visible.flatMap((layer) => layer.draw(currentTime)) })
  }
}
