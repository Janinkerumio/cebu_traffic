// Spoken prompts while driving.
export const VoiceMode = Object.freeze({
  ALL: 'all',
  TURNS: 'turns', // only turns as they come, arriving and rerouting: no early or extra prompts
  OFF: 'off',
})

export const VoiceRule = Object.freeze({
  // Kept in the core PreferencesService as voiceMode.
  MODE: VoiceMode.ALL,
  ORDER: [VoiceMode.ALL, VoiceMode.TURNS, VoiceMode.OFF], // what the voice button steps through
  // The early prompt for a turn, and the one as it comes.
  EARLY_METERS: 400,
  NOW_METERS: 50,
  // A turn this soon after the one before is said together with it.
  COMBINE_METERS: 60,
  // Spoken distances are rounded to this, which sounds more natural than "370 metres".
  ROUND_METERS: 50,
  METERS_PER_KILOMETER: 1000,
  // The same English as TomTom's instructions.
  LANGUAGE: 'en-GB',
  LANGUAGE_FAMILY: 'en',
  // Road numbers after a street name, such as "Juan Luna Avenue/815": shown, but not said.
  ROAD_NUMBER: /\/[A-Z]*\d+[A-Z]*/g,
})
