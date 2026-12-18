import { AppEvent, Breakpoint, Key, MapOption, PlaceCategory } from '../enums/index.js'
import { MAP_TYPES } from '../models/MapType.js'
import { Component } from './common/Component.js'
import { InfoPanel } from './MapSidebar/InfoPanel.js'

const OPTIONS = [
  { id: MapOption.TRAFFIC, label: 'Traffic' },
  { id: MapOption.INCIDENTS, label: 'Incidents' },
  { id: MapOption.PLACES, label: 'Places', hint: 'Appear when you zoom in' },
  { id: MapOption.BUILDINGS, label: '3D buildings', hint: 'Appear when you zoom in' },
]

// Map options. Sits beside the map on large screens, and slides over it on smaller ones.
export class MapSidebar extends Component {
  info = new InfoPanel()
  #desktop = matchMedia(Breakpoint.DESKTOP)
  #isWanted = true // the choice for large screens

  render() {
    return `
      <div class="group/menu" data-menu>
        <div data-backdrop class="invisible fixed inset-x-0 top-14 bottom-0 z-30 bg-slate-900/40 opacity-0 transition-[opacity,visibility] duration-200 group-data-open/menu:visible group-data-open/menu:opacity-100 motion-reduce:transition-none lg:hidden"></div>
        <aside
          id="map-options" aria-label="Map options"
          class="fixed top-14 bottom-0 left-0 z-40 flex w-72 max-w-[85vw] -translate-x-full flex-col overflow-y-auto overscroll-contain bg-white px-4 pt-2 pb-6 text-slate-700 transition-transform duration-200 group-data-open/menu:translate-x-0 group-data-open/menu:shadow-xl motion-reduce:transition-none lg:w-64 lg:border-r lg:border-slate-200 lg:shadow-none!"
        >
          <fieldset class="mt-2">
            <legend class="text-sm font-semibold text-slate-900">Map type</legend>
            <div class="mt-2 grid grid-cols-2 gap-2">${MAP_TYPES.map(this.#renderType).join('')}</div>
          </fieldset>

          <fieldset class="group/options mt-6">
            <legend class="text-sm font-semibold text-slate-900">Show on map</legend>
            <div class="mt-1">${OPTIONS.map(this.#renderOption).join('')}</div>
            <div data-info class="group-has-[[value=traffic]:not(:checked)]/options:hidden"></div>
          </fieldset>

          <fieldset data-categories class="mt-6 disabled:opacity-50">
            <legend class="text-sm font-semibold text-slate-900">Place types</legend>
            <button
              type="button" data-toggle-all
              class="mt-1 -ml-2 cursor-pointer rounded-md px-2 py-1.5 text-sm font-medium text-blue-700 enabled:hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-default"
            ></button>
            ${PlaceCategory.all.map(this.#renderCategory).join('')}
          </fieldset>
        </aside>
      </div>
    `
  }

  onMount() {
    this.info.mount(this.find('[data-info]'))
    this.element.addEventListener('change', ({ target }) => this.#handleChange(target))
    document.addEventListener('keydown', ({ key }) => {
      if (key === Key.ESCAPE && this.#isOver) this.#setOpen(false)
    })
    this.find('[data-toggle-all]').addEventListener('click', () => this.#toggleAll())
    this.find('[data-backdrop]').addEventListener('click', () => this.#setOpen(false))
    this.#desktop.addEventListener('change', () => this.#setOpen(this.#desktop.matches && this.#isWanted))
    this.#setOpen(this.#desktop.matches)
  }

  // Shows the current choices without announcing them as changes.
  showChoices({ mapType, options, hiddenCategories, isSidebarOpen }) {
    this.#isWanted = isSidebarOpen
    this.#setOpen(this.#desktop.matches && isSidebarOpen)
    this.showType(mapType)
    this.#inputs('option').forEach((input) => (input.checked = options[input.value]))
    this.#inputs('category').forEach((input) => {
      input.checked = !hiddenCategories.includes(input.value)
    })
    this.#syncCategories()
  }

  showType(id) {
    this.#inputs('map-type').forEach((input) => (input.checked = input.value === id))
  }

  toggle() {
    const isOpen = !this.isOpen
    if (this.#desktop.matches) this.#isWanted = isOpen
    this.#setOpen(isOpen)
  }

  get isOpen() {
    return this.element.hasAttribute('data-open')
  }

  // Whether the choice for large screens is to keep the sidebar open.
  get isWanted() {
    return this.#isWanted
  }

  // Whether the menu is covering the map, as it does on small screens.
  get #isOver() {
    return this.isOpen && !this.#desktop.matches
  }

  #setOpen(isOpen) {
    const hadFocus = this.element.contains(document.activeElement)
    this.element.toggleAttribute('data-open', isOpen)
    this.#syncAccess()
    this.emit(AppEvent.MENU_CHANGE, { hadFocus })
  }

  #inputs(name) {
    return [...this.element.querySelectorAll(`input[name=${name}]`)]
  }

  // Keeps the keyboard out of a closed menu, and out of whatever an open one covers.
  #syncAccess() {
    this.find('aside').inert = !this.isOpen
    for (const sibling of this.element.parentElement.children) {
      const isCovered = sibling !== this.element && !sibling.matches('header')
      if (isCovered) sibling.inert = this.#isOver
    }
  }

  #handleChange({ name, value, checked }) {
    if (name === 'map-type') this.emit(AppEvent.MAP_TYPE_CHANGE, value)
    if (name === 'option') this.emit(AppEvent.OPTION_CHANGE, { option: value, isShown: checked })
    if (name === 'category') this.#emitCategories()
    this.#syncCategories()
  }

  #toggleAll() {
    const inputs = this.#inputs('category')
    const showAll = !inputs.some((input) => input.checked)
    inputs.forEach((input) => (input.checked = showAll))
    this.#emitCategories()
    this.#syncCategories()
  }

  #emitCategories() {
    const hidden = this.#inputs('category').filter((input) => !input.checked)
    this.emit(
      AppEvent.CATEGORY_CHANGE,
      hidden.map((input) => input.value),
    )
  }

  #syncCategories() {
    const places = this.#inputs('option').find((input) => input.value === MapOption.PLACES)
    this.find('[data-categories]').disabled = !places.checked
    const anyShown = this.#inputs('category').some((input) => input.checked)
    this.find('[data-toggle-all]').textContent = anyShown ? 'Hide all' : 'Show all'
  }

  #renderType({ id, label, preview }) {
    return `
      <label class="cursor-pointer text-center text-sm">
        <input type="radio" name="map-type" value="${id}" class="peer sr-only">
        <span class="block h-12 rounded-lg bg-linear-to-br ${preview} ring-1 ring-slate-300 peer-checked:ring-3 peer-checked:ring-blue-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-blue-600"></span>
        <span class="mt-1.5 block peer-checked:font-semibold peer-checked:text-blue-700">${label}</span>
      </label>
    `
  }

  #renderOption({ id, label, hint = '' }) {
    return `
      <label class="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm">
        <span>
          <span class="block">${label}</span>
          <span class="block text-xs text-slate-500 empty:hidden">${hint}</span>
        </span>
        <input type="checkbox" role="switch" name="option" value="${id}" class="peer sr-only">
        <span class="relative h-6 w-10 shrink-0 rounded-full bg-slate-400 transition-colors peer-checked:bg-blue-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4 motion-reduce:after:transition-none"></span>
      </label>
    `
  }

  #renderCategory({ id, label, color, icon }) {
    return `
      <label class="flex min-h-10 cursor-pointer items-center gap-3 text-sm in-disabled:cursor-default">
        <span class="grid size-6 shrink-0 place-items-center rounded-full [&>svg]:size-3.5 [&>svg]:fill-white" style="background: ${color}" aria-hidden="true">${icon}</span>
        <span class="flex-1">${label}</span>
        <input type="checkbox" name="category" value="${id}" class="size-4 cursor-pointer accent-blue-600">
      </label>
    `
  }
}
