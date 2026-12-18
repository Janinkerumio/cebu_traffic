import { CebuMaskLayer } from '../layers/CebuMaskLayer.js'

// Keeps the map on Cebu: covers everything outside it.
export class AreaController {
  #layer

  // region: the RegionService with Cebu's outline.
  constructor({ map, region }) {
    this.#layer = new CebuMaskLayer(map.instance, { region, getMapType: () => map.type })
  }

  start() {
    this.#layer.connect()
  }
}
