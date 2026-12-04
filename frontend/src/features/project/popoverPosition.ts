export interface Point {
  x: number
  y: number
}
export interface Size {
  width: number
  height: number
}

/**
 * Where to put a popover of `size` that belongs to the point `at`, inside a map of `bounds`: below and to the right of the
 * point, flipped to the other side when it would not fit, and never outside the map (a `margin` from every edge).
 */
export function popoverPosition(
  at: Point,
  size: Size,
  bounds: Size,
  margin = 8,
  gap = 12,
): { left: number; top: number } {
  let left = at.x + gap
  if (left + size.width > bounds.width - margin) left = at.x - gap - size.width
  let top = at.y + gap
  if (top + size.height > bounds.height - margin) top = at.y - gap - size.height
  return {
    left: Math.max(margin, Math.min(left, bounds.width - size.width - margin)),
    top: Math.max(margin, Math.min(top, bounds.height - size.height - margin)),
  }
}
