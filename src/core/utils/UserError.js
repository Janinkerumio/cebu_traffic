import { Message } from '../enums/index.js'

// An error whose message is written for the people using the app, such as "No road connects
// these places". Other errors are technical: they go to the console, never on screen.
export class UserError extends Error {
  constructor(message, options) {
    super(message, options)
    this.name = 'UserError'
  }

  // What to tell people about an error: its own words if it's a UserError, a note if the
  // device is offline, or else fallback. Logs it for the developer.
  static messageFor(error, fallback) {
    console.error(error)
    if (error instanceof UserError) return error.message
    if (!navigator.onLine) return Message.OFFLINE
    return fallback
  }
}
