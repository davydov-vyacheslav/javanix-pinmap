import type { Map } from 'maplibre-gl'
import type { TransportMode } from './mapData'
import { TRANSPORT_ORDER, TRANSPORT_PATHS } from './transportIcons'

// The images the symbol layers draw, made on a canvas at twice the CSS size (pixelRatio 2).
const RATIO = 2

export const FLAG_IMAGE = 'flag'
export const modeImage = (mode: TransportMode) => `mode-${mode}`

/** Where the pole of the flag stands inside the image, in CSS pixels: the layer shifts the icon by this much so the pole's foot is on the place. */
export const FLAG_POLE_X = 3.5

function canvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const element = document.createElement('canvas')
  element.width = width
  element.height = height
  const context = element.getContext('2d')
  if (!context) throw new Error('Canvas is not available')
  return [element, context]
}

/** A flag on a pole in the colour of the project, with a white outline so it reads on any map colour. */
export function flagImage(color: string): ImageData {
  const [, ctx] = canvas(56, 80)
  const pole = () => ctx.rect(5, 6, 4, 74)
  const pennant = () => {
    ctx.moveTo(9, 8)
    ctx.lineTo(52, 25)
    ctx.lineTo(9, 42)
    ctx.closePath()
  }
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 6
  ctx.beginPath()
  pole()
  pennant()
  ctx.stroke()
  ctx.fillStyle = color
  ctx.beginPath()
  pole()
  pennant()
  ctx.fill()
  return ctx.getImageData(0, 0, 56, 80)
}

/** The icon on a thread: the mode's glyph on a white disc, the same for every project. */
export function modeBadge(mode: TransportMode): ImageData {
  const [, ctx] = canvas(48, 48)
  ctx.beginPath()
  ctx.arc(24, 24, 22, 0, Math.PI * 2)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#546e7a'
  ctx.stroke()
  ctx.translate(9.6, 9.6)
  ctx.scale(1.2, 1.2)
  ctx.fillStyle = '#263238'
  ctx.fill(new Path2D(TRANSPORT_PATHS[mode]))
  return ctx.getImageData(0, 0, 48, 48)
}

function put(map: Map, name: string, data: ImageData) {
  if (map.hasImage(name)) map.updateImage(name, data)
  else map.addImage(name, data, { pixelRatio: RATIO })
}

/** Adds the four badges once and the flag in the given colour; calling it again with another colour recolours the flags. */
export function registerImages(map: Map, flagColor: string) {
  put(map, FLAG_IMAGE, flagImage(flagColor))
  for (const mode of TRANSPORT_ORDER) if (!map.hasImage(modeImage(mode))) put(map, modeImage(mode), modeBadge(mode))
}
