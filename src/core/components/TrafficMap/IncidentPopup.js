import { Popup } from 'maplibre-gl'
import { MapDefaults } from '../../enums/index.js'
import { Component } from '../common/Component.js'

export class IncidentPopup extends Component {
  #incident
  #popup

  // anchor: the side of the popup that touches the marker. By default, whichever fits.
  constructor(incident, { anchor } = {}) {
    super()
    this.#popup = new Popup({ offset: MapDefaults.POPUP_OFFSET, anchor })
    this.#incident = incident
  }

  render() {
    return `
      <div class="space-y-1 pr-4 text-sm text-slate-700">
        <h2 data-title class="font-semibold text-slate-900"></h2>
        <p data-description class="empty:hidden"></p>
        <p data-road class="empty:hidden"></p>
        <p data-details class="text-slate-500 empty:hidden"></p>
      </div>
    `
  }

  open(map) {
    const { title, description, road, details, position } = this.#incident
    this.find('[data-title]').textContent = title
    this.find('[data-description]').textContent = description
    this.find('[data-road]').textContent = road
    this.find('[data-details]').textContent = details

    this.#popup.setLngLat(position).setDOMContent(this.element).addTo(map)
  }

  close() {
    this.#popup.remove()
  }
}
