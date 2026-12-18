import { FlowAnimation, LayerId, MapDefaults, SourceId } from '../enums/index.js'
import { AnimatedLayer } from './common/AnimatedLayer.js'

const { LANE_WIDTH, LANE_OFFSET, PULSE_WIDTH, MAX_ZOOM } = FlowAnimation

// Moves light pulses along main roads, at a speed that follows the traffic.
export class FlowAnimationLayer extends AnimatedLayer {
  #service
  #roads = []
  #isActive = false

  constructor(map, { service, animator }) {
    super(map, SourceId.FLOW_ANIMATION, animator)
    this.#service = service
  }

  get isVisible() {
    return super.isVisible && this.map.getZoom() <= MAX_ZOOM
  }

  // Nothing of its own to add, but a new style brings back all flow images.
  add() {
    if (this.#roads.length > 0) this.#replaceFlowImages()
  }

  async start() {
    try {
      this.#isActive = await this.animator.add(this)
      if (this.isShown) await this.refresh()
    } catch (error) {
      this.handleError(error)
    }
  }

  // The flow colours stay on the map if this fails, so it only logs the problem.
  async refresh() {
    if (!this.#isActive) return
    try {
      this.#roads = await this.#service.fetchRoads()
      this.setTracks(this.#roads.map((road) => road.track))
      this.#replaceFlowImages()
    } catch (error) {
      this.handleError(error)
    }
  }

  draw(currentTime) {
    const beforeId = this.map.getLayer(LayerId.ROUTE_ALTERNATIVES)
      ? LayerId.ROUTE_ALTERNATIVES
      : this.firstLabelId
    return [
      this.animator.createLine({
        id: LayerId.FLOW_LANES,
        beforeId,
        data: this.#roads,
        getColor: ({ color }) => color,
        getWidth: LANE_WIDTH,
        getOffset: LANE_OFFSET,
      }),
      this.animator.createPulses({
        id: LayerId.FLOW_PULSES,
        beforeId,
        data: this.pulses,
        getWidth: PULSE_WIDTH,
        getOffset: (LANE_OFFSET * LANE_WIDTH) / PULSE_WIDTH,
        currentTime,
      }),
    ]
  }

  // These lines replace TomTom's flow images, which are then needed only up close.
  #replaceFlowImages() {
    if (!this.map.getLayer(LayerId.TRAFFIC_FLOW)) return
    this.map.setLayerZoomRange(LayerId.TRAFFIC_FLOW, MAX_ZOOM, MapDefaults.MAX_ZOOM)
  }
}
