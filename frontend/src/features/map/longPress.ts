export const LONG_PRESS_MS = 500
export const LONG_PRESS_TOLERANCE = 8

interface Options {
  /** Called once, with where the finger is, when it stayed in place long enough. */
  onLongPress: (x: number, y: number) => void
  delay?: number
  /** How far (in pixels) the finger may wander before the press counts as a drag and not a long press. */
  tolerance?: number
}

/**
 * The timing of a long press, apart from the events: `start` at the touch, `move` as the finger moves, `end` when it
 * lifts. The press fires once after `delay` unless it moved more than `tolerance` or ended first.
 */
export function createLongPress({ onLongPress, delay = LONG_PRESS_MS, tolerance = LONG_PRESS_TOLERANCE }: Options) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let origin: { x: number; y: number } | null = null
  let last = { x: 0, y: 0 }

  const cancel = () => {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    origin = null
  }

  return {
    start(x: number, y: number) {
      cancel()
      origin = { x, y }
      last = { x, y }
      timer = setTimeout(() => {
        timer = undefined
        origin = null
        onLongPress(last.x, last.y)
      }, delay)
    },
    move(x: number, y: number) {
      if (!origin) return
      last = { x, y }
      if (Math.hypot(x - origin.x, y - origin.y) > tolerance) cancel()
    },
    end: cancel,
    cancel,
  }
}
