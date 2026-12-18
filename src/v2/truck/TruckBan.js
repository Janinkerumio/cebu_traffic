import { TruckBanCard } from './components/TruckBanCard.js'
import { TruckBanController } from './controllers/TruckBanController.js'
import { TruckDriveController } from './controllers/TruckDriveController.js'
import { HolidayService } from './services/HolidayService.js'

// The v2 truck-ban feature, for the core App: Cebu's truck-ban hours under the drive
// routes, whether the chosen route runs into them, and, with drive mode, alerts on the way.
export class TruckBan {
  #holidaysUrl
  #drive

  // drive: the DriveMode feature, installed before this one, or null without it.
  constructor({ holidaysUrl, drive = null }) {
    this.#holidaysUrl = holidaysUrl
    this.#drive = drive
  }

  install({ directions, routes, preferences }) {
    const card = new TruckBanCard()
    // First in the results, where it's seen: one line while switched off.
    const results = directions.routes.find('[data-results]')
    card.mount(results)
    results.prepend(card.element)
    const holidays = new HolidayService({ holidaysUrl: this.#holidaysUrl })
    const ban = new TruckBanController({ card, directions, routes, preferences, holidays })
    const controllers = [ban]
    if (this.#drive) controllers.push(new TruckDriveController({ drive: this.#drive, ban }))
    return { controllers }
  }
}
