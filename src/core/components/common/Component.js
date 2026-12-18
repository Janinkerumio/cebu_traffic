// Base class for everything that puts HTML on the page.
// Components announce user actions as events, so they never depend on controllers.
export class Component extends EventTarget {
  #element = null

  get element() {
    this.#element ??= this.#createElement()
    return this.#element
  }

  // Returns the HTML for one root element. Never insert outside data here:
  // set it through textContent instead, so it can't inject markup.
  render() {
    throw new Error(`${this.constructor.name} must implement render()`)
  }

  // Runs once the element is on the page.
  onMount() {}

  mount(parent) {
    parent.append(this.element)
    this.onMount()
  }

  find(selector) {
    return this.element.querySelector(selector)
  }

  emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }))
  }

  #createElement() {
    const template = document.createElement('template')
    template.innerHTML = this.render().trim()
    return template.content.firstElementChild
  }
}
