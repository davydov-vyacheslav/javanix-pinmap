import { describe, expect, it } from 'vitest'
import { panelPosition } from './panelPosition'

describe('panelPosition', () => {
  it('puts a right-aligned panel under the button with their right edges together', () => {
    const at = panelPosition({ left: 300, right: 344, bottom: 50 }, 256, 1000, 'right')
    expect(at).toEqual({ left: 88, top: 54, width: 256 })
  })

  it('keeps a panel inside the screen when the button is near the left edge of a phone', () => {
    // the bug: a button at x 20..64 on a 360 px screen put a 256 px panel at x -192 (the first letters were cut off)
    const at = panelPosition({ left: 20, right: 64, bottom: 50 }, 256, 360, 'right')
    expect(at.left).toBe(8)
    expect(at.left + at.width).toBeLessThanOrEqual(360 - 8)
  })

  it('keeps a left-aligned panel inside the screen near the right edge', () => {
    const at = panelPosition({ left: 330, right: 374, bottom: 50 }, 256, 390, 'left')
    expect(at.left + at.width).toBeLessThanOrEqual(390 - 8)
    expect(at.left).toBeGreaterThanOrEqual(8)
  })

  it('narrows a panel that is wider than the screen', () => {
    const at = panelPosition({ left: 0, right: 44, bottom: 50 }, 256, 200, 'right')
    expect(at).toEqual({ left: 8, top: 54, width: 184 })
  })
})
