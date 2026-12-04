/** Where a tap landed on the map container, in CSS pixels, with the container's size. */
export interface ScreenPoint {
  x: number
  y: number
  width: number
  height: number
}

/** A tap on the map that waits to be confirmed: the "Add pin here" chip is shown for it. */
export interface AddHere {
  lat: number
  lon: number
  at: ScreenPoint
}

export type AddHereAction =
  { type: 'tap'; lat: number; lon: number; at: ScreenPoint } | { type: 'dismiss' } | { type: 'choose' }

/** A tap shows (or moves) the chip; dismissing and choosing it both clear it, so no form is open by accident. */
export function addHereReducer(_state: AddHere | null, action: AddHereAction): AddHere | null {
  return action.type === 'tap' ? { lat: action.lat, lon: action.lon, at: action.at } : null
}

export const CHIP_SIZE = { width: 168, height: 44 }
const MARGIN = 8
const GAP = 14

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, Math.max(min, max)))

/**
 * Position of the chip: above the tapped point, centred on it and kept inside the container; below the point when
 * there is no room above.
 */
export function chipPlacement(at: ScreenPoint): { left: number; top: number } {
  const left = clamp(at.x - CHIP_SIZE.width / 2, MARGIN, at.width - CHIP_SIZE.width - MARGIN)
  const above = at.y - CHIP_SIZE.height - GAP
  const top = above >= MARGIN ? above : clamp(at.y + GAP, MARGIN, at.height - CHIP_SIZE.height - MARGIN)
  return { left, top }
}
