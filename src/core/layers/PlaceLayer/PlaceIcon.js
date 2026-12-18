import { PlaceIconSize } from '../../enums/index.js'

const { DIAMETER, GLYPH, PIXEL_RATIO } = PlaceIconSize

// Draws a category's marker: its white symbol on a coloured circle.
export class PlaceIcon {
  static async draw({ icon, color }) {
    const symbol = new Image()
    const svg = icon.replace('<svg', '<svg fill="#ffffff"')
    symbol.src = `data:image/svg+xml,${encodeURIComponent(svg)}`
    await symbol.decode()

    const size = DIAMETER * PIXEL_RATIO
    const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size })
    const context = canvas.getContext('2d')
    context.scale(PIXEL_RATIO, PIXEL_RATIO)
    context.beginPath()
    context.arc(DIAMETER / 2, DIAMETER / 2, DIAMETER / 2 - 1, 0, Math.PI * 2)
    context.fillStyle = color
    context.fill()
    context.strokeStyle = '#ffffff'
    context.lineWidth = 1.5
    context.stroke()
    const corner = (DIAMETER - GLYPH) / 2
    context.drawImage(symbol, corner, corner, GLYPH, GLYPH)
    return context.getImageData(0, 0, size, size)
  }
}
