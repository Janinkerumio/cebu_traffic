import { FlowAnimation, LayerId, SourceId } from '../enums/index.js'
import { AnimatedLayer } from './common/AnimatedLayer.js'

// Moves light pulses along the selected route, towards the destination.
export class RouteAnimationLayer extends AnimatedLayer {
  #route = null

  constructor(map, { animator }) {
    super(map, SourceId.ROUTE_ANIMATION, animator)
  }

  // The route itself is still drawn if this fails, so it only logs the problem.
  async start() {
    try {
      await this.animator.add(this)
    } catch (error) {
      this.handleError(error)
    }
  }

  show(route) {
    this.#route = route
    this.refresh()
  }

  clear() {
    this.show(null)
  }

  refresh() {
    this.setTracks(this.#route ? [this.#route.track] : [])
  }

  draw(currentTime) {
    return [
      this.animator.createPulses({
        id: LayerId.ROUTE_PULSES,
        beforeId: this.firstLabelId,
        data: this.pulses,
        getWidth: FlowAnimation.ROUTE_PULSE_WIDTH,
        currentTime,
      }),
    ]
  }
}
