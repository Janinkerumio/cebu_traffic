import { HttpStatus, Message } from '../../enums/index.js'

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
        return Message.KEY_REJECTED
      case HttpStatus.TOO_MANY_REQUESTS:
        return Message.LIMIT_REACHED
      default:
        return Message.UNREACHABLE
    }
  }
}
