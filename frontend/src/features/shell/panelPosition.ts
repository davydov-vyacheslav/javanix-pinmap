/**
 * Where a panel of `width` that belongs to a button goes, in viewport coordinates: under the button, its right edge on the button's
 * right edge (or its left edge on the button's left edge), and then moved so that no part of it is outside the viewport. A button
 * near the left edge of a phone would otherwise push a right-aligned panel off the screen.
 */
export function panelPosition(
  button: { left: number; right: number; bottom: number },
  width: number,
  viewportWidth: number,
  align: 'left' | 'right',
  margin = 8,
  gap = 4,
): { left: number; top: number; width: number } {
  const w = Math.min(width, Math.max(0, viewportWidth - 2 * margin))
  const wanted = align === 'right' ? button.right - w : button.left
  const left = Math.max(margin, Math.min(wanted, viewportWidth - w - margin))
  return { left, top: button.bottom + gap, width: w }
}
