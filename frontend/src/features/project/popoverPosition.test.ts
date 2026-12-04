import { describe, expect, it } from 'vitest'
import { popoverPosition } from './popoverPosition'

const bounds = { width: 800, height: 600 }
const size = { width: 200, height: 100 }

describe('popoverPosition', () => {
  it('goes below and to the right of the point', () => {
    expect(popoverPosition({ x: 100, y: 100 }, size, bounds)).toEqual({ left: 112, top: 112 })
  })

  it('flips to the left near the right edge and above near the bottom edge', () => {
    expect(popoverPosition({ x: 700, y: 550 }, size, bounds)).toEqual({ left: 488, top: 438 })
  })

  it('stays inside the map when it fits on neither side', () => {
    const tight = popoverPosition({ x: 5, y: 5 }, { width: 790, height: 590 }, bounds)
    expect(tight).toEqual({ left: 8, top: 8 })
  })

  it('never leaves the map at any point of it', () => {
    for (let x = 0; x <= 800; x += 50)
      for (let y = 0; y <= 600; y += 50) {
        const { left, top } = popoverPosition({ x, y }, size, bounds)
        expect(left).toBeGreaterThanOrEqual(8)
        expect(top).toBeGreaterThanOrEqual(8)
        expect(left + size.width).toBeLessThanOrEqual(792)
        expect(top + size.height).toBeLessThanOrEqual(592)
      }
  })
})
