export interface Px {
  x: number
  y: number
}

export interface Box {
  width: number
  height: number
}

/** Half of the 44 px hit area of the handle. */
export const HANDLE_HALF = 22
/** The radius of the visible disc of the handle. */
const DISC = 14
/** Where a flag stands relative to its foot: it reaches about 28 px to the right and 40 px up. */
const FLAG = { left: 0, right: 30, top: -42, bottom: 0 }

/** Offsets from the foot of the selected flag to try, the usual place (right of the flag) first. */
const CANDIDATES: readonly Px[] = [
  { x: 34, y: -26 },
  { x: -34, y: -26 },
  { x: 34, y: 12 },
  { x: -34, y: 12 },
  { x: 0, y: -62 },
  { x: 0, y: 30 },
]

const inside = (p: Px, area: Box) =>
  p.x - HANDLE_HALF >= 0 &&
  p.x + HANDLE_HALF <= area.width &&
  p.y - HANDLE_HALF >= 0 &&
  p.y + HANDLE_HALF <= area.height

/** True when the disc of the handle at `p` touches the flag whose foot is at `foot`. */
function touchesFlag(p: Px, foot: Px): boolean {
  const x = Math.max(foot.x + FLAG.left, Math.min(p.x, foot.x + FLAG.right))
  const y = Math.max(foot.y + FLAG.top, Math.min(p.y, foot.y + FLAG.bottom))
  return Math.hypot(p.x - x, p.y - y) < DISC
}

/**
 * Where the connect handle of a selected flag goes, in pixels of the map. Its usual place is right of the flag; near an edge it
 * moves to the other side (a handle outside the map cannot be reached), and where another flag would be covered it moves to
 * a place that covers fewer of them. `others` are the feet of the other flags.
 */
export function handlePlacement(foot: Px, others: readonly Px[], area: Box): Px {
  let best = { score: Infinity, at: { x: foot.x + CANDIDATES[0]!.x, y: foot.y + CANDIDATES[0]!.y } }
  CANDIDATES.forEach((offset, index) => {
    const at = { x: foot.x + offset.x, y: foot.y + offset.y }
    const covered = others.filter((o) => touchesFlag(at, o)).length
    const score = (inside(at, area) ? 0 : 1000) + covered * 100 + index
    if (score < best.score) best = { score, at }
  })
  return best.at
}
