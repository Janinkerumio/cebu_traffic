import { Component } from './common/Component.js'

// One message for problems the user should know about, wherever the panels are.
export class Notice extends Component {
  render() {
    return `
      <p
        role="alert"
        class="fixed inset-x-3 top-17 z-20 mx-auto w-fit max-w-md rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800 shadow-lg ring-1 ring-red-200 empty:hidden lg:left-[calc(var(--sidebar-width)+0.75rem)]"
      ></p>
    `
  }

  show(message) {
    this.element.textContent = message
  }

  clear() {
    this.show('')
  }
}
