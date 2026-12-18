// Events of the drive feature. The Start button's ROUTE_START is in the core AppEvent.
export const DriveEvent = Object.freeze({
  GUIDANCE_END: 'guidance-end',
  STEP_SELECT: 'step-select',
  RECENTER: 'recenter',
  HEADING_TOGGLE: 'heading-toggle',
  REROUTE: 'reroute',
  OFFER_ACCEPT: 'offer-accept',
  OFFER_DECLINE: 'offer-decline',
  VOICE_TOGGLE: 'voice-toggle',
  // From GuidanceController, for the voice. DriveMode passes on BEGIN, PROGRESS and STOP
  // to other features.
  GUIDANCE_BEGIN: 'guidance-begin',
  GUIDANCE_STOP: 'guidance-stop',
  PROGRESS: 'progress',
  ROUTE_REPLACED: 'route-replaced',
})
