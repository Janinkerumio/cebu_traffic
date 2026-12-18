// Cebu Province Executive Order 28 (signed 12 May 2026): one set of truck-ban hours for
// national highways and provincial roads across the province.
export const TruckBanRule = Object.freeze({
  MIN_WEIGHT_KG: 4500, // vehicles heavier than this
  // The ban windows each day, in minutes after midnight, Philippine time.
  WINDOWS: Object.freeze([
    Object.freeze({ from: 6 * 60, to: 8 * 60 }),
    Object.freeze({ from: 17 * 60, to: 19 * 60 }),
  ]),
  FREE_WEEKDAYS: Object.freeze([0]), // Sunday. Holidays are free too.
  TIME_ZONE: 'Asia/Manila',
  UTC_OFFSET_MINUTES: 8 * 60, // Manila has no daylight saving
  // How far ahead to look for the next ban: past a long weekend of holidays.
  LOOK_AHEAD_DAYS: 10,
  // The status is brought up to date this often.
  REFRESH_MS: 60 * 1000,
  // While driving, a ban this close is said again: "Truck ban starts in 10 minutes".
  SOON_MINUTES: 10,
  // Until the driver chooses. Kept in the core PreferencesService as isTruck.
  IS_TRUCK: false,
})

export const TruckEvent = Object.freeze({
  TRUCK_TOGGLE: 'truck-toggle',
})
