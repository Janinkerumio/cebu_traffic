import { HttpStatus, TomTomProblem } from '../../enums/index.js'

// A failed TomTom request. Its message is for developers, in the console.

export class TomTomError extends Error {
  constructor(status) {
    super(TomTomError.#describe(status))
    this.name = 'TomTomError'
    this.status = status
  }

  static #describe(status) {
    switch (status) {
      case HttpStatus.UNAUTHORIZED:
      case HttpStatus.FORBIDDEN:
        return TomTomProblem.KEY_REJECTED
      case HttpStatus.TOO_MANY_REQUESTS:
        return TomTomProblem.LIMIT_REACHED
      default:
        return TomTomProblem.UNREACHABLE
    }
  }
}
