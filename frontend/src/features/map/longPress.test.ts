import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createLongPress, LONG_PRESS_MS } from './longPress'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('createLongPress', () => {
  it('fires once after the delay, with the place of the finger', () => {
    const fired = vi.fn()
    const press = createLongPress({ onLongPress: fired })
    press.start(10, 20)
    vi.advanceTimersByTime(LONG_PRESS_MS - 1)
    expect(fired).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(fired).toHaveBeenCalledExactlyOnceWith(10, 20)
    vi.advanceTimersByTime(5000)
    expect(fired).toHaveBeenCalledTimes(1)
  })

  it('does not fire when the finger lifts early', () => {
    const fired = vi.fn()
    const press = createLongPress({ onLongPress: fired })
    press.start(0, 0)
    vi.advanceTimersByTime(300)
    press.end()
    vi.advanceTimersByTime(1000)
    expect(fired).not.toHaveBeenCalled()
  })

  it('does not fire when the finger wanders off (a pan or a scroll)', () => {
    const fired = vi.fn()
    const press = createLongPress({ onLongPress: fired })
    press.start(0, 0)
    press.move(20, 0)
    vi.advanceTimersByTime(1000)
    expect(fired).not.toHaveBeenCalled()
  })

  it('forgives a small tremor and reports where the finger ended up', () => {
    const fired = vi.fn()
    const press = createLongPress({ onLongPress: fired })
    press.start(100, 100)
    press.move(103, 104)
    vi.advanceTimersByTime(LONG_PRESS_MS)
    expect(fired).toHaveBeenCalledExactlyOnceWith(103, 104)
  })

  it('starts over with a new touch and can be cancelled', () => {
    const fired = vi.fn()
    const press = createLongPress({ onLongPress: fired, delay: 100 })
    press.start(1, 1)
    vi.advanceTimersByTime(60)
    press.start(2, 2)
    vi.advanceTimersByTime(60)
    expect(fired).not.toHaveBeenCalled()
    press.cancel()
    vi.advanceTimersByTime(500)
    expect(fired).not.toHaveBeenCalled()
  })
})
