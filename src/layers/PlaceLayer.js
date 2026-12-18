import {
  BaseMap,
  Color,
  Cursor,
  LayerId,
  LayerType,
  MapEvent,
  PlaceCategory,
  PlaceIconSize,
} from '../enums/index.js'
import { MapLayer } from './common/MapLayer.js'
import { PlaceIcon } from './PlaceLayer/PlaceIcon.js'

// Shops, restaurants, hospitals and other named places, with an icon for each category.
export class PlaceLayer extends MapLayer {
  #getMapType
  #categories = PlaceCategory.all
  #icons = new Map()

  constructor(map, { getMapType }) {
    super(map, BaseMap.SOURCE, [LayerId.PLACES])
    this.#getMapType = getMapType
  }

  add() {
    this.#addIcons()
    const { isDark } = this.#getMapType()
    this.map.addLayer(
      {
        id: LayerId.PLACES,
        type: LayerType.SYMBOL,
        source: this.sourceId,
        'source-layer': BaseMap.PLACES,
        minzoom: BaseMap.DETAIL_ZOOM,
        filter: this.#filter,
        layout: {
          'icon-image': this.#byCategory(({ imageId }) => imageId, ''),
          'symbol-sort-key': ['get', 'rank'], // better-known places win the space
          'text-field': ['get', 'name'],
          'text-font': [BaseMap.FONT],
          'text-size': 12,
          'text-max-width': 9,
          'text-anchor': 'top',
          'text-offset': [0, 1],
          'text-optional': true,
        },
        paint: {
          'text-color': isDark ? Color.PLACE_TEXT_DARK : this.#byCategory(({ color }) => color, Color.PLACE_TEXT),
          'text-halo-color': isDark ? Color.PLACE_HALO_DARK : Color.PLACE_HALO,
          'text-halo-width': 1.2,
        },
      },
      this.firstLabelId,
    )
  }

  async start() {
    this.map.on(MapEvent.MOUSE_ENTER, LayerId.PLACES, () => this.setCursor(Cursor.POINTER))
    this.map.on(MapEvent.MOUSE_LEAVE, LayerId.PLACES, () => this.setCursor(Cursor.DEFAULT))
    try {
      await Promise.all(
        PlaceCategory.all.map(async (category) => {
          this.#icons.set(category.imageId, await PlaceIcon.draw(category))
        }),
      )
      this.#addIcons()
    } catch (error) {
      this.handleError(error)
    }
  }

  showCategories(categories) {
    this.#categories = categories
    if (this.isReady && this.map.getLayer(LayerId.PLACES)) this.map.setFilter(LayerId.PLACES, this.#filter)
  }

  get #filter() {
    const classes = this.#categories.flatMap((category) => category.classes)
    return ['all', ['has', 'name'], ['in', ['get', 'class'], ['literal', classes]]]
  }

  // Builds a map expression that picks a value by the place's category.
  #byCategory(getValue, fallback) {
    const cases = PlaceCategory.all.flatMap((category) => [category.classes, getValue(category)])
    return ['match', ['get', 'class'], ...cases, fallback]
  }

  #addIcons() {
    for (const [id, image] of this.#icons) {
      if (!this.map.hasImage(id)) {
        this.map.addImage(id, image, { pixelRatio: PlaceIconSize.PIXEL_RATIO })
      }
    }
  }
}
