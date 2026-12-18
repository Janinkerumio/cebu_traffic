import { Component } from '../common/Component.js'

// Marks a starting point chosen instead of the current location. It can be dragged.
export class StartDot extends Component {
  render() {
    return `
      <div role="img" aria-label="Starting point" title="Drag to move the starting point"
        class="size-5 cursor-grab rounded-full border-4 border-slate-800 bg-white shadow-md active:cursor-grabbing"></div>
    `
  }
}
