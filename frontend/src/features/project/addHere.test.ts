import { describe, expect, it } from 'vitest'
import { CHIP_SIZE, addHereReducer, chipPlacement, type ScreenPoint } from './addHere'

const at = (x: number, y: number, width = 360, height = 640): ScreenPoint => ({ x, y, width, height })

describe('addHereReducer', () => {
  it('shows the chip for a tap and nothing else opens', () => {
    expect(addHereReducer(null, { type: 'tap', lat: 43.3, lon: -2.9, at: at(100, 200) })).toEqual({
      lat: 43.3,
      lon: -2.9,
      at: at(100, 200),
    })
  })
  it('moves the chip to the next tap', () => {
    const first = addHereReducer(null, { type: 'tap', lat: 1, lon: 2, at: at(10, 20) })
    expect(addHereReducer(first, { type: 'tap', lat: 3, lon: 4, at: at(30, 40) })).toMatchObject({ lat: 3, lon: 4 })
  })
  it('clears the chip when it is dismissed', () => {
    const shown = addHereReducer(null, { type: 'tap', lat: 1, lon: 2, at: at(10, 20) })
    expect(addHereReducer(shown, { type: 'dismiss' })).toBeNull()
  })
  it('clears the chip when it is chosen', () => {
    const shown = addHereReducer(null, { type: 'tap', lat: 1, lon: 2, at: at(10, 20) })
    expect(addHereReducer(shown, { type: 'choose' })).toBeNull()
  })
  it('stays empty when dismissed with no chip', () => expect(addHereReducer(null, { type: 'dismiss' })).toBeNull())
})

describe('chipPlacement', () => {
  it('centres the chip above the tapped point', () => {
    const { left, top } = chipPlacement(at(180, 300))
    expect(left).toBe(180 - CHIP_SIZE.width / 2)
    expect(top).toBeLessThan(300 - CHIP_SIZE.height)
  })
  it('keeps the chip inside on the left edge', () => expect(chipPlacement(at(5, 300)).left).toBe(8))
  it('keeps the chip inside on the right edge', () =>
    expect(chipPlacement(at(355, 300)).left).toBe(360 - CHIP_SIZE.width - 8))
  it('goes below the point when there is no room above', () => {
    const { top } = chipPlacement(at(180, 20))
    expect(top).toBeGreaterThan(20)
  })
  it('stays inside a container smaller than the chip', () => {
    const { left } = chipPlacement(at(50, 100, 120, 200))
    expect(left).toBe(8)
  })
})
