import { AppEvent, Message, Time } from '../enums/index.js'

// Follows the device's position and announces changes. The app covers only Cebu, so a
// position outside it counts as no location.
export class LocationService extends EventTarget {
  #current = null
  #region

  // region: the RegionService, to tell whether a position is in Cebu.
  constructor(region) {
    super()
    this.#region = region
  }

  // { position: [longitude, latitude], accuracy: meters, heading: degrees from north or null,
  // speed: meters per second or null, time: when it was measured in ms }, or null until
  // found. Heading and speed are only known on some devices, and heading only while moving.
  get current() {
    return this.#current
  }

  start() {
    if (!navigator.geolocation) {
      this.#fail(Message.LOCATION_FAILED)
      return
    }
    navigator.geolocation.watchPosition(
      async ({ coords, timestamp }) => {
        const position = [coords.longitude, coords.latitude]
        // The outline decides, not Cebu's rectangle, which takes in part of Bohol.
        await this.#region.load().catch((error) => console.error(error))
        if (!this.#region.contains(position)) {
          this.#current = null
          this.#fail(Message.LOCATION_OUTSIDE)
          return
        }
        const heading = Number.isFinite(coords.heading) ? coords.heading : null
        const speed = Number.isFinite(coords.speed) ? coords.speed : null
        this.#current = { position, accuracy: coords.accuracy, heading, speed, time: timestamp }
        this.dispatchEvent(new CustomEvent(AppEvent.LOCATION_CHANGE, { detail: this.#current }))
      },
      (error) => {
        const denied = error.code === error.PERMISSION_DENIED
        // A brief signal loss doesn't matter once a position is known.
        if (denied || !this.#current) {
          this.#fail(denied ? Message.LOCATION_DENIED : Message.LOCATION_FAILED)
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: Time.LOCATION_MAX_AGE_MS,
        timeout: Time.LOCATION_TIMEOUT_MS,
      },
    )
  }

  #fail(message) {
    this.dispatchEvent(new CustomEvent(AppEvent.LOCATION_ERROR, { detail: message }))
  }
}
