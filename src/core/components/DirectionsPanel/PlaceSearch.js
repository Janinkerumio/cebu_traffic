import { AppEvent, Key, Message, SearchRule, Time } from '../../enums/index.js'
import { Format } from '../../utils/Format.js'
import { Component } from '../common/Component.js'

// Search box for a place, with suggestions, usable by mouse, touch or keyboard.
// An empty box means its placeholder, so "Your location" can be the starting point.
export class PlaceSearch extends Component {
  #options
  #places = []
  #items = [] // the places listed, after the map choice when there is one
  #activeIndex = -1
  #timer

  // id: unique on the page. suggestions: shortcuts shown while the box is empty.
  // mapChoice: a first option for picking the place on the map, { detail } for the line
  // under it, or null for none. isCompact: a lower box, for the starting point.
  constructor({ id, label, placeholder, clearLabel, suggestions = [], mapChoice = null, isCompact = false }) {
    super()
    this.#options = { id, label, placeholder, clearLabel, suggestions, mapChoice, isCompact }
  }

  render() {
    const { id, label, placeholder, clearLabel, suggestions, isCompact } = this.#options
    const size = isCompact
      ? 'py-2 placeholder:font-medium placeholder:text-blue-700'
      : 'py-2 placeholder:text-slate-500 md:py-3'
    return `
      <div class="group/search relative">
        <!-- Follows the smaller phone text. index.html's maximum-scale stops iPhones zooming in on focus. -->
        <input
          type="text" role="combobox" aria-label="${label}" aria-autocomplete="list"
          aria-expanded="false" aria-controls="${id}-list" autocomplete="off"
          placeholder="${placeholder}"
          class="w-full rounded-lg border border-slate-300 bg-white ${size} pr-11 pl-4 text-sm text-slate-900 group-aria-busy/search:pr-18 md:text-base focus:border-blue-600 focus:outline-2 focus:outline-blue-600"
        >
        <button
          type="button" data-clear aria-label="${clearLabel}" hidden
          class="absolute top-1/2 right-1 size-10 -translate-y-1/2 cursor-pointer rounded-md text-xl text-slate-500 hover:bg-slate-100"
        >×</button>
        <span data-loader role="status" hidden class="absolute top-1/2 right-11 grid size-6 -translate-y-1/2 place-items-center">
          <span class="size-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600 motion-reduce:animate-[spin_1.5s_linear_infinite]" aria-hidden="true"></span>
          <span class="sr-only">${Message.SEARCHING}</span>
        </span>
        <ul
          id="${id}-list" role="listbox" aria-label="Suggestions" hidden
          class="absolute inset-x-0 bottom-full z-10 mb-1 max-h-[min(18rem,30dvh)] overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        ></ul>
        <div data-suggestions aria-label="Suggestions" role="group" class="empty:hidden -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          ${suggestions.map(
            (text) => `
              <button type="button" class="shrink-0 cursor-pointer rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm whitespace-nowrap text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600">${text}</button>
            `,
          ).join('')}
        </div>
        <p data-message class="mt-2 text-sm text-slate-600 empty:hidden" role="status"></p>
      </div>
    `
  }

  onMount() {
    this.#input.addEventListener('input', () => this.#handleInput())
    this.#input.addEventListener('focus', () => this.#render(this.#places))
    this.#input.addEventListener('keydown', (event) => this.#handleKey(event))
    this.#input.addEventListener('blur', () => this.#close())
    this.#clearButton.addEventListener('click', () => this.#clear())
    this.find('[data-suggestions]').addEventListener('click', ({ target }) => {
      const button = target.closest('button')
      if (button) this.#searchFor(button.textContent)
    })
    // Keep focus in the input, so blur doesn't close the list before the click lands.
    this.#list.addEventListener('mousedown', (event) => event.preventDefault())
    this.#list.addEventListener('click', (event) => {
      const option = event.target.closest('[role=option]')
      if (option) this.#select(Number(option.dataset.index))
    })
  }

  // The search results have come: the loader stops.
  showPlaces(places) {
    this.#setLoading(false)
    this.#render(places)
  }

  // While the box has focus, the map choice comes first.
  #render(places) {
    this.#places = places
    const { mapChoice } = this.#options
    const hasMapChoice = mapChoice && document.activeElement === this.#input
    this.#items = hasMapChoice
      ? [{ name: Message.CHOOSE_ON_MAP, address: mapChoice.detail, isMapChoice: true }, ...places]
      : places
    this.#list.replaceChildren(...this.#items.map((item, index) => this.#createOption(item, index)))
    this.#list.hidden = this.#items.length === 0
    this.#list.scrollTop = 0
    this.#input.setAttribute('aria-expanded', String(this.#items.length > 0))
    this.#setActive(-1)
  }

  // The chosen or typed place name, or '' when the box is empty.
  get value() {
    return this.#input.value
  }

  showMessage(message) {
    if (message) this.#setLoading(false)
    this.find('[data-message]').textContent = message
  }

  // Sets the destination, as if it had been picked from the suggestions.
  choose(place) {
    clearTimeout(this.#timer)
    this.#input.value = place.name
    this.#syncButtons()
    this.showMessage('')
    this.#close()
    this.emit(AppEvent.PLACE_SELECT, place)
  }

  // Fills in a suggestion and searches straight away, without waiting for typing.
  #searchFor(text) {
    clearTimeout(this.#timer)
    this.#input.value = text
    this.#syncButtons()
    this.showMessage('')
    this.#input.focus()
    this.#setLoading(true)
    this.emit(AppEvent.SEARCH, text)
  }

  // The clear button shows once there is text, the suggestions only while there is none.
  #syncButtons() {
    const isEmpty = this.#input.value === ''
    this.#clearButton.hidden = isEmpty
    this.find('[data-suggestions]').hidden = !isEmpty
  }

  // A spinner in the box while places are being looked up. There is text then, so it sits
  // beside the clear button.
  #setLoading(isLoading) {
    this.find('[data-loader]').hidden = !isLoading
    this.element.setAttribute('aria-busy', String(isLoading))
  }

  get #input() {
    return this.find('input')
  }

  get #list() {
    return this.find('[role=listbox]')
  }

  get #clearButton() {
    return this.find('[data-clear]')
  }

  #handleInput() {
    const text = this.#input.value.trim()
    this.#syncButtons()
    this.showMessage('')
    clearTimeout(this.#timer)
    if (text.length < SearchRule.MIN_LENGTH) {
      this.showPlaces([])
      this.emit(AppEvent.SEARCH, '')
      return
    }
    // Wait for a pause in typing, so each letter doesn't cost a request.
    this.#setLoading(true) // already while waiting for the pause
    this.#timer = setTimeout(() => this.emit(AppEvent.SEARCH, text), Time.SEARCH_DELAY_MS)
  }

  #handleKey(event) {
    if (event.key === Key.ESCAPE) this.#close()
    const count = this.#items.length
    if (count === 0) return

    if (event.key === Key.DOWN) this.#setActive((this.#activeIndex + 1) % count)
    else if (event.key === Key.UP) {
      this.#setActive(this.#activeIndex <= 0 ? count - 1 : this.#activeIndex - 1)
    } else if (event.key === Key.ENTER) {
      // With nothing highlighted, Enter takes the first place found, not "Choose on map".
      const firstPlace = this.#items.findIndex((item) => !item.isMapChoice)
      const index = this.#activeIndex >= 0 ? this.#activeIndex : firstPlace
      if (index === -1) return
      this.#select(index)
    } else return
    event.preventDefault()
  }

  #select(index) {
    const item = this.#items[index]
    this.#input.blur()
    if (item.isMapChoice) this.emit(AppEvent.CHOOSE_ON_MAP)
    else this.choose(item)
  }

  #clear() {
    clearTimeout(this.#timer)
    this.#input.value = ''
    this.#syncButtons()
    this.showMessage('')
    this.#close()
    this.emit(AppEvent.PLACE_CLEAR)
    this.#input.focus()
  }

  #close() {
    this.#setLoading(false)
    this.#places = []
    this.#items = []
    this.#list.replaceChildren()
    this.#list.hidden = true
    this.#input.setAttribute('aria-expanded', 'false')
    this.#setActive(-1)
  }

  #setActive(index) {
    this.#activeIndex = index
    const options = [...this.#list.children]
    options.forEach((option, i) => option.setAttribute('aria-selected', String(i === index)))
    options[index]?.scrollIntoView({ block: 'nearest' })
    if (index >= 0) this.#input.setAttribute('aria-activedescendant', options[index].id)
    else this.#input.removeAttribute('aria-activedescendant')
  }

  #createOption(place, index) {
    const option = document.createElement('li')
    option.id = `${this.#options.id}-option-${index}`
    option.setAttribute('role', 'option')
    option.dataset.index = index
    option.className = 'cursor-pointer px-4 py-2 hover:bg-slate-100 aria-selected:bg-blue-50'

    const name = document.createElement('p')
    name.className = place.isMapChoice ? 'font-medium text-blue-700' : 'font-medium text-slate-900'
    name.textContent = place.name

    const details = document.createElement('p')
    details.className = 'text-sm text-slate-600'
    const distance = place.distance === undefined ? '' : Format.distance(place.distance)
    details.textContent = [distance, place.address].filter(Boolean).join(' · ')

    option.append(name, details)
    return option
  }
}
