import { BaseMap, LayerType, Message } from '../enums/index.js'

// A look for the map. Each one starts from an OpenFreeMap style and may adjust it.
export class MapType {
  constructor({ id, label, style, isDark = false, preview }) {
    this.id = id
    this.label = label
    this.style = style
    this.isDark = isDark
    this.preview = preview // Tailwind classes for the picker
  }

  // Places and 3D buildings are drawn by our own layers, so they work in every type.
  createStyle(style) {
    return {
      ...style,
      layers: style.layers.filter(
        (layer) =>
          layer['source-layer'] !== BaseMap.PLACES && layer.type !== LayerType.EXTRUSION,
      ),
    }
  }
}

// Pale roads keep the traffic colours readable; water and parks get natural colours.
export class DefaultMapType extends MapType {
  static #FILLS = {
    water: '#a5d8ea',
    park: '#cfe8cf',
    landcover_wood: '#d5e8d3',
    landuse_residential: '#f0f0ec',
  }

  createStyle(style) {
    const base = super.createStyle(style)
    return {
      ...base,
      layers: base.layers.map((layer) => {
        const color = DefaultMapType.#FILLS[layer.id]
        return color ? { ...layer, paint: { ...layer.paint, 'fill-color': color } } : layer
      }),
    }
  }
}

// Photos with street and place names on top.
export class SatelliteMapType extends MapType {
  static #SOURCE = 'satellite'

  createStyle(style, { satelliteUrl }) {
    const base = super.createStyle(style)
    const labels = base.layers
      .filter((layer) => layer.type === LayerType.SYMBOL)
      .map((layer) => ({
        ...layer,
        paint: {
          ...layer.paint,
          'text-color': '#ffffff',
          'text-halo-color': 'rgba(0, 0, 0, 0.75)',
          'text-halo-width': 1.2,
        },
      }))
    return {
      ...base,
      sources: {
        ...base.sources,
        [SatelliteMapType.#SOURCE]: {
          type: 'raster',
          tiles: [satelliteUrl],
          tileSize: 256,
          maxzoom: 19,
          attribution: Message.SATELLITE_ATTRIBUTION,
        },
      },
      layers: [
        { id: 'satellite', type: LayerType.RASTER, source: SatelliteMapType.#SOURCE },
        ...labels,
      ],
    }
  }
}

export const MAP_TYPES = Object.freeze([
  new DefaultMapType({ id: 'default', label: 'Default', style: 'positron', preview: 'from-sky-200 via-stone-100 to-green-200' }),
  new SatelliteMapType({ id: 'satellite', label: 'Satellite', style: 'positron', isDark: true, preview: 'from-emerald-900 via-stone-600 to-sky-950' }),
  new MapType({ id: 'detailed', label: 'Streets', style: 'liberty', preview: 'from-blue-300 via-amber-200 to-lime-200' }),
  new MapType({ id: 'dark', label: 'Dark', style: 'dark', isDark: true, preview: 'from-slate-700 via-slate-900 to-black' }),
])
