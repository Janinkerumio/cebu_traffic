import { Component } from '../common/Component.js'

// The blue dot. With a heading it gets an arrow pointing the way the driver is going.
export class LocationDot extends Component {
  render() {
    return `
      <div role="img" aria-label="Your location" class="group/dot relative grid size-5 place-items-center">
        <svg viewBox="0 0 20 20" class="absolute -top-6 z-10 hidden size-5 fill-blue-600 stroke-white stroke-[1.5] drop-shadow group-data-heading/dot:block" aria-hidden="true">
          <path d="M10 2l6 12-6-3-6 3z" />
        </svg>
        <span class="size-5 rounded-full border-3 border-white bg-blue-600 shadow-md ring-8 ring-blue-600/20"></span>
      </div>
    `
  }

  showHeading(isShown) {
    this.element.toggleAttribute('data-heading', isShown)
  }
}
