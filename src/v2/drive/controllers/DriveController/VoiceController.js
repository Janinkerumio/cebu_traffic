import { Time } from '../../../../core/enums/index.js'
import { DriveEvent, DriveMessage, IncidentAheadRule, SpeedRule, VoiceMode, VoiceRule } from '../../enums/index.js'
import { Lanes } from '../../models/Lanes.js'

// Says the steps of a live drive for DriveController: each turn early and again as it comes,
// arriving, rerouting, faster routes, incidents on the road ahead, and speed limits when
// going over them or when one drops. The voice button steps through all prompts,
// turns only and off, and the choice is kept.
export class VoiceController {
  #guide
  #panel
  #preferences
  #voice
  #said = new Set() // what was said for this route, as "step index:kind"
  #isLive = false
  #lastSpeedAlertAt = -Infinity

  constructor({ guide, panel, preferences, voice }) {
    this.#guide = guide
    this.#panel = panel
    this.#preferences = preferences
    this.#voice = voice
  }

  start() {
    this.#panel.setVoiceMode(this.#voice.isSupported ? this.#mode : null)
    this.#panel.addEventListener(DriveEvent.VOICE_TOGGLE, () => this.#nextMode())
    this.#panel.addEventListener(DriveEvent.GUIDANCE_END, () => this.#voice.stop())
    this.#guide.addEventListener(DriveEvent.GUIDANCE_BEGIN, ({ detail }) => this.#begin(detail))
    this.#guide.addEventListener(DriveEvent.ROUTE_REPLACED, () => {
      this.#said.clear()
      this.#say(DriveMessage.SAY_NEW_ROUTE, { interrupt: true })
    })
    this.#guide.addEventListener(DriveEvent.PROGRESS, ({ detail }) => this.#update(detail))
    this.#guide.addEventListener(DriveEvent.REROUTE, () => {
      this.#say(DriveMessage.SAY_REROUTING, { interrupt: true })
    })
  }

  // An alert from another feature, such as the truck ban. isExtra: left out in turns-only mode.
  sayAlert(text, { isExtra = false } = {}) {
    if (!this.#guide.isLive) return
    this.#say(text, { isExtra })
  }

  // A faster route on offer. Not said in turns-only mode.
  sayOffer(savingSeconds) {
    this.#say(`${DriveMessage.SAY_FASTER_ROUTE} ${this.#minutes(savingSeconds)} ${DriveMessage.SAY_SOONER}`, {
      isExtra: true,
    })
  }

  // "5 minutes", in words a voice reads well.
  #minutes(seconds) {
    const minutes = Math.max(1, Math.round(seconds / Time.SECONDS_PER_MINUTE))
    return `${minutes} ${DriveMessage.SAY_MINUTE}${minutes === 1 ? '' : 's'}`
  }

  get #mode() {
    return this.#preferences.values.voiceMode ?? VoiceRule.MODE
  }

  #nextMode() {
    const { ORDER } = VoiceRule
    const mode = ORDER[(ORDER.indexOf(this.#mode) + 1) % ORDER.length]
    this.#preferences.update({ voiceMode: mode })
    this.#panel.setVoiceMode(mode)
    if (mode === VoiceMode.OFF) this.#voice.stop()
  }

  // Only a live drive is spoken. It starts with the first step, such as "Leave from Geonzon".
  #begin({ steps, isLive }) {
    this.#isLive = isLive
    this.#said.clear()
    this.#lastSpeedAlertAt = -Infinity
    this.#voice.stop()
    if (isLive) this.#say(steps[0]?.message, { isExtra: true })
  }

  #update(state) {
    const { index, step, then, distanceToStep, hasArrived, lanes } = state
    if (!this.#isLive || !step) return
    if (hasArrived) {
      this.#once('arrived', step.message, { interrupt: true })
      return
    }
    this.#updateSpeed(state)
    this.#updateIncident(state.incidentAhead)
    // As it comes: with the next turn too when that follows straight after.
    if (distanceToStep <= VoiceRule.NOW_METERS) {
      const isClose = then && then.offset - step.offset <= VoiceRule.COMBINE_METERS
      const text = isClose && step.combinedMessage ? step.combinedMessage : step.message
      this.#once(`${index}:now`, text, { interrupt: true })
      this.#said.add(`${index}:early`)
      return
    }
    if (distanceToStep <= VoiceRule.EARLY_METERS) {
      const what = step.isArrival ? DriveMessage.SAY_DESTINATION_AHEAD : this.#lowerFirst(step.message)
      const lane = lanes ? Lanes.hint(lanes) : ''
      const text = `${DriveMessage.SAY_IN} ${this.#spoken(distanceToStep)}, ${what}.${lane ? ` ${lane}.` : ''}`
      this.#once(`${index}:early`, text, {
        isExtra: true,
      })
    }
  }

  // Over the limit: said in every mode but off, as a safety alert, and not too often.
  // A lower limit coming up is said once, if the driver is going faster than it.
  #updateSpeed({ speedKmh, speedLimit, isSpeeding, limitAhead }) {
    const now = performance.now()
    if (isSpeeding && now - this.#lastSpeedAlertAt >= SpeedRule.ALERT_GAP_MS) {
      this.#lastSpeedAlertAt = now
      this.#say(`${DriveMessage.SPEED_LIMIT} ${speedLimit}`)
    }
    if (limitAhead && speedKmh !== null && speedKmh > limitAhead.kmh + SpeedRule.TOLERANCE_KMH) {
      this.#once(`limit:${limitAhead.from}`, `${DriveMessage.SPEED_LIMIT} ${limitAhead.kmh} ${DriveMessage.SAY_AHEAD}`, {
        isExtra: true,
      })
    }
  }

  // An incident on the road ahead, once, as a hazard: in every mode but off.
  #updateIncident(ahead) {
    if (!ahead || ahead.distance > IncidentAheadRule.SAY_METERS) return
    const { incident, distance } = ahead
    const delay =
      incident.delaySeconds >= Time.SECONDS_PER_MINUTE
        ? ` ${DriveMessage.SAY_ABOUT} ${this.#minutes(incident.delaySeconds)} ${DriveMessage.SAY_DELAY}.`
        : ''
    this.#once(`incident:${incident.key}`, `${incident.title} ${DriveMessage.SAY_AHEAD_IN} ${this.#spoken(distance)}.${delay}`)
  }

  // Says something the first time only, for this route.
  #once(key, text, options) {
    if (this.#said.has(key)) return
    this.#said.add(key)
    this.#say(text, options)
  }

  // isExtra: more than the turns themselves, so left out in turns-only mode.
  #say(text, { interrupt = false, isExtra = false } = {}) {
    const mode = this.#mode
    if (mode === VoiceMode.OFF || (isExtra && mode === VoiceMode.TURNS)) return
    this.#voice.speak(text?.replace(VoiceRule.ROAD_NUMBER, ''), { interrupt })
  }

  // "400 metres" or "1.5 kilometres", in words a voice reads well.
  #spoken(meters) {
    const { ROUND_METERS, METERS_PER_KILOMETER } = VoiceRule
    const rounded = Math.max(ROUND_METERS, Math.round(meters / ROUND_METERS) * ROUND_METERS)
    if (rounded < METERS_PER_KILOMETER) return `${rounded} ${DriveMessage.SAY_METRES}`
    const kilometers = Number((rounded / METERS_PER_KILOMETER).toFixed(1))
    return `${kilometers} ${DriveMessage.SAY_KILOMETRES}`
  }

  #lowerFirst(text) {
    return text.charAt(0).toLowerCase() + text.slice(1)
  }
}
