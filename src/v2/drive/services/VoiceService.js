import { VoiceRule } from '../enums/index.js'

// Speaks with the browser's own speech, so nothing is downloaded or sent anywhere.
export class VoiceService {
  #voice = null

  get isSupported() {
    return 'speechSynthesis' in window
  }

  // interrupt: stops whatever is being said first, for what matters now, such as a turn.
  speak(text, { interrupt = false } = {}) {
    if (!this.isSupported || !text) return
    if (interrupt) speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = VoiceRule.LANGUAGE
    this.#voice ??= this.#findVoice()
    if (this.#voice) utterance.voice = this.#voice
    speechSynthesis.speak(utterance)
  }

  stop() {
    if (this.isSupported) speechSynthesis.cancel()
  }

  // The same English as the instructions, or any English. null leaves it to the browser.
  // The list can be empty until the browser has loaded it, so this is tried again later.
  #findVoice() {
    const voices = speechSynthesis.getVoices()
    return (
      voices.find((voice) => voice.lang === VoiceRule.LANGUAGE) ??
      voices.find((voice) => voice.lang.startsWith(VoiceRule.LANGUAGE_FAMILY)) ??
      null
    )
  }
}
