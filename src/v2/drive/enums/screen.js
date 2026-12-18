// Keeping the screen on while driving, with the Screen Wake Lock API.
export const ScreenRule = Object.freeze({
  WAKE_LOCK_TYPE: 'screen',
  VISIBLE: 'visible', // document.visibilityState when the page shows
  VISIBILITY_CHANGE: 'visibilitychange',
  RELEASE: 'release',
})
