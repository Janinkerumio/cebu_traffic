import { ProviderProblem, ProviderRule } from '../../enums/index.js'
import { UserError } from '../../utils/UserError.js'

// Asks providers in order and answers with the first one that works. A provider that
// fails rests for a while, so one out of credits isn't asked on every keystroke.
export class FallbackChain {
  #providers
  #failedAt = new Map() // provider → time it last failed

  constructor(providers) {
    this.#providers = providers
  }

  // task(provider) asks one provider. Throws the last error when none of them work.
  async run(task, signal) {
    let lastError
    for (const provider of this.#ready) {
      try {
        const answer = await task(provider)
        this.#failedAt.delete(provider)
        return answer
      } catch (error) {
        // A cancelled request, or a real answer such as "no route", ends the search.
        if (signal?.aborted || error instanceof UserError) throw error
        console.warn(`${provider.name} ${ProviderProblem.FAILED}`, error)
        this.#failedAt.set(provider, Date.now())
        lastError = error
      }
    }
    throw lastError
  }

  // Rested providers keep their order. When all are resting, try them all anyway.
  get #ready() {
    const now = Date.now()
    const ready = this.#providers.filter(
      (provider) => now - (this.#failedAt.get(provider) ?? -Infinity) >= ProviderRule.REST_MS,
    )
    return ready.length > 0 ? ready : this.#providers
  }
}
