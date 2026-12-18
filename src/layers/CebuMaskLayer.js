import { CebuArea, Color, GeoJsonType, LayerId, LayerType, SourceId, SourceType } from '../enums/index.js'
import { MapLayer } from './common/MapLayer.js'

// Covers everything outside Cebu, labels included, so only Cebu can be explored.
export class CebuMaskLayer extends MapLayer {
  #region
  #getMapType

  // region: the RegionService with Cebu's outline.
  constructor(map, { region, getMapType }) {
    super(map, SourceId.CEBU_MASK, [LayerId.CEBU_MASK])
    this.#region = region
    this.#getMapType = getMapType
  }

  // Added on top of everything, labels included. Empty until the outline has loaded.
  add() {
    this.map.addSource(this.sourceId, { type: SourceType.GEOJSON, data: this.#data() })
    this.map.addLayer({
      id: LayerId.CEBU_MASK,
      type: LayerType.FILL,
      source: this.sourceId,
      paint: {
        'fill-color': this.#getMapType()?.isDark ? Color.OUTSIDE_CEBU_DARK : Color.OUTSIDE_CEBU,
        'fill-opacity': CebuArea.MASK_OPACITY,
      },
    })
  }

  async start() {
    try {
      await this.#region.load()
      this.source?.setData(this.#data())
    } catch (error) {
      this.handleError(error)
    }
  }

  #data() {
    return this.#region.isLoaded ? this.#region.outside : { type: GeoJsonType.FEATURE_COLLECTION, features: [] }
  }
}
