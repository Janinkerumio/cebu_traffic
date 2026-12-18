import { Time } from '../../../core/enums/index.js'
import { DriveEvent } from '../../drive/enums/index.js'
import { TruckBanRule, TruckMessage } from '../enums/index.js'
import { BanTime } from '../utils/BanTime.js'

const MS_PER_MINUTE = Time.SECONDS_PER_MINUTE * Time.MS_PER_SECOND

// While a truck driver is guided live: a line under the next turn, said aloud once, when
// the ban is on or will start before they arrive, and again just before it starts.
export class TruckDriveController {
  #drive
  #ban
  #isLive = false
  #state = null // the last guidance state
  #said = new Set() // alerts said this drive
  #timer = null

  // drive: the DriveMode feature. ban: the TruckBanController, for the switch and schedule.
  constructor({ drive, ban }) {
    this.#drive = drive
    this.#ban = ban
  }

  start() {
    this.#drive.addEventListener(DriveEvent.GUIDANCE_BEGIN, ({ detail }) => {
      this.#isLive = detail.isLive
      this.#state = null
      this.#said.clear()
      this.#drive.showAlert('')
    })
    this.#drive.addEventListener(DriveEvent.PROGRESS, ({ detail }) => {
      this.#state = detail
      this.#update()
    })
    this.#drive.addEventListener(DriveEvent.GUIDANCE_STOP, () => {
      this.#isLive = false
      this.#state = null
      this.#drive.showAlert('')
    })
    // A ban can start while the truck stands still, with no new position.
    this.#timer = setInterval(() => this.#update(), TruckBanRule.REFRESH_MS)
  }

  #update() {
    const state = this.#state
    if (!this.#isLive || !this.#ban.isTruck || !state || state.hasArrived) {
      this.#drive.showAlert('')
      return
    }
    const now = Date.now()
    const schedule = this.#ban.schedule
    const current = schedule.windowAt(now)
    if (current) {
      const text = `${TruckMessage.DRIVE_BAN_NOW} ${BanTime.at(current.end, now)}`
      this.#drive.showAlert(text, { isUrgent: true })
      this.#once(`now:${current.start.getTime()}`, `${text}.`)
      return
    }
    const arrival = now + state.remainingSeconds * Time.MS_PER_SECOND
    const [clash] = schedule.windowsBetween(now, arrival)
    if (!clash) {
      this.#drive.showAlert('')
      return
    }
    const text = `${TruckMessage.DRIVE_BAN_AHEAD} ${BanTime.at(clash.start, now)}, ${TruckMessage.BEFORE_ARRIVAL}`
    this.#drive.showAlert(text)
    const start = clash.start.getTime()
    const minutes = Math.ceil((start - now) / MS_PER_MINUTE)
    const isSoon = minutes <= TruckBanRule.SOON_MINUTES
    if (!this.#said.has(`ahead:${start}`)) {
      // Already close: this is the reminder too.
      if (isSoon) this.#said.add(`soon:${start}`)
      this.#once(`ahead:${start}`, `${text}.`)
    } else if (isSoon) {
      const unit = minutes === 1 ? TruckMessage.SAY_MINUTE : TruckMessage.SAY_MINUTES
      this.#once(`soon:${start}`, `${TruckMessage.SAY_STARTS_IN} ${minutes} ${unit}.`)
    }
  }

  #once(key, text) {
    if (this.#said.has(key)) return
    this.#said.add(key)
    this.#drive.sayAlert(text)
  }
}
