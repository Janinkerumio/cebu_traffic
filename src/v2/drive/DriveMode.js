import { GuidancePanel } from './components/GuidancePanel.js'
import { DriveController } from './controllers/DriveController.js'
import { DriveEvent } from './enums/index.js'

// The v2 drive mode, as a feature for the core App: a Start button under the drive
// routes, turn-by-turn guidance, the follow-me camera, rerouting and alerts.
// Other features can follow the drive through its events (GUIDANCE_BEGIN { steps, isLive },
// PROGRESS with each new state, GUIDANCE_STOP), and add their own alerts.
export class DriveMode extends EventTarget {
  static #PASSED_ON = [DriveEvent.GUIDANCE_BEGIN, DriveEvent.PROGRESS, DriveEvent.GUIDANCE_STOP]

  #controller = null

  install({ root, map, directions, location, preferences, routing, traffic, routes }) {
    const panel = new GuidancePanel()
    panel.mount(root)
    directions.routes.enableStart()
    this.#controller = new DriveController({ map, panel, location, preferences, routes, service: routing, traffic })
    for (const type of DriveMode.#PASSED_ON) {
      this.#controller.guide.addEventListener(type, ({ detail }) => {
        this.dispatchEvent(new CustomEvent(type, { detail }))
      })
    }
    return {
      panels: { bottom: [panel.tripCard], top: [panel.turnCard] },
      controllers: [this.#controller],
    }
  }

  // A line under the next turn. '' hides it. isUrgent: in red.
  showAlert(text, { isUrgent = false } = {}) {
    this.#controller?.showAlert(text, { isUrgent })
  }

  // Said aloud while guiding live, as the driver's voice setting allows.
  sayAlert(text, { isExtra = false } = {}) {
    this.#controller?.sayAlert(text, { isExtra })
  }
}
