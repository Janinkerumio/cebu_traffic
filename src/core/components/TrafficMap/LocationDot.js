import { Component } from '../common/Component.js'

export class LocationDot extends Component {
  render() {
    return `
      <div role="img" aria-label="Your location"
        class="size-5 rounded-full border-3 border-white bg-blue-600 shadow-md ring-8 ring-blue-600/20"></div>
    `
  }
}
