import { describe, expect, it } from 'vitest'
import { handlePlacement } from './handlePlacement'

const area = { width: 400, height: 600 }

describe('handlePlacement', () => {
  it('puts the handle right of the flag when there is room', () => {
    expect(handlePlacement({ x: 100, y: 300 }, [], area)).toEqual({ x: 134, y: 274 })
  })

  it('moves to the left side near the right edge, so that the whole hit area stays on the map', () => {
    // a 44 px target centred at x 369 would end at 391 of 400: fine; at 380 it would not
    const near = handlePlacement({ x: 350, y: 300 }, [], area)
    expect(near.x).toBe(316)
    expect(near.x + 22).toBeLessThanOrEqual(area.width)
  })

  it('moves below when the flag is at the top edge', () => {
    const at = handlePlacement({ x: 100, y: 30 }, [], area)
    expect(at.y - 22).toBeGreaterThanOrEqual(0)
  })

  it('avoids covering a neighbouring flag where there is room', () => {
    // another flag stands right where the usual place is
    const at = handlePlacement({ x: 100, y: 300 }, [{ x: 125, y: 300 }], area)
    expect(at).not.toEqual({ x: 134, y: 274 })
  })

  it('still answers when nothing fits', () => {
    const at = handlePlacement({ x: 10, y: 10 }, [{ x: 40, y: 10 }], { width: 40, height: 40 })
    expect(Number.isFinite(at.x) && Number.isFinite(at.y)).toBe(true)
  })
})
