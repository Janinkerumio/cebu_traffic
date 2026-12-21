export const Time = Object.freeze({
  SECONDS_PER_MINUTE: 60,
  MINUTES_PER_HOUR: 60,
  MS_PER_SECOND: 1000,
  // Traffic and incidents are downloaded again this often. Every refresh costs TomTom
  // credits for each traffic tile in view, so not more often.
  REFRESH_MS: 10 * 60 * 1000,
  REFRESH_CHECK_MS: 30 * 1000,
  SEARCH_DELAY_MS: 500, // a pause in typing, so each word costs one request
  LOCATION_MAX_AGE_MS: 10 * 1000,
  LOCATION_TIMEOUT_MS: 20 * 1000,
})
