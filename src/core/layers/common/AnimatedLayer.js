import { FlowAnimation, MapDefaults } from '../../enums/index.js'
import { Geo } from '../../utils/Geo.js'
import { MapLayer } from './MapLayer.js'

// Base class for map layers with moving pulses.
export class AnimatedLayer extends MapLayer {
  #animator
  #tracks = []
  #pulses = []
  #pulsesZoom

  constructor(map, sourceId, animator) {
    super(map, sourceId)
    this.#animator = animator
  }

  get animator() {
    return this.#animator
  }

  get isVisible() {
    return this.isShown && this.#tracks.length > 0
  }

  // Returns the deck.gl layers for this moment in the loop, in seconds.
  draw() {
    throw new Error(`${this.constructor.name} must implement draw()`)
  }

  setTracks(tracks) {
    this.#tracks = tracks
    this.#pulsesZoom = undefined
  }

  // Pulses are sized for the screen, so they are rebuilt when the zoom level changes.
  get pulses() {
    const zoom = Math.round(this.map.getZoom())
    if (zoom !== this.#pulsesZoom) {
      this.#pulsesZoom = zoom
      const scale = Geo.metersPerPixel(MapDefaults.CENTER[1], zoom)
      const { PERIOD_SECONDS, PHASE_STEP } = FlowAnimation
      this.#pulses = this.#tracks.flatMap((track, index) =>
        // Different starting points stop all lines from pulsing in unison.
        track.toPulses(scale, ((index * PHASE_STEP) % 1) * PERIOD_SECONDS),
      )
    }
    return this.#pulses
  }
}
