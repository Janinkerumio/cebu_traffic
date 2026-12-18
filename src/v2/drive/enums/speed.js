// The speed shown while driving, and the speed limit alerts.
export const SpeedRule = Object.freeze({
  KMH_PER_MPS: 3.6,
  // Over the limit by more than this counts as speeding, so a GPS wobble doesn't.
  TOLERANCE_KMH: 5,
  // The least time between two "Speed limit" prompts, so they don't nag.
  ALERT_GAP_MS: 30 * 1000,
  // A lower limit this close ahead is said before it comes.
  LIMIT_AHEAD_METERS: 200,
  // Without a speed from the device, it is worked out from two positions this far apart in time.
  MIN_FIX_GAP_MS: 500,
  MAX_FIX_GAP_MS: 10 * 1000,
  // A worked-out speed above this is a GPS jump, not driving, so it is ignored.
  MAX_KMH: 200,
})
