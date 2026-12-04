import { useSyncExternalStore } from 'react'

/**
 * Set when a request is answered with 401 while someone was signed in: the sign-in screen then says that the session has ended,
 * instead of just appearing. It lasts until the page is loaded again (signing in leaves the page).
 */
let ended = false
const listeners = new Set<() => void>()

export function markSessionEnded(): void {
  if (ended) return
  ended = true
  listeners.forEach((notify) => notify())
}

export function useSessionEnded(): boolean {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => ended,
  )
}

/** For tests: forget that a session ended. */
export function resetSessionEnded(): void {
  ended = false
  listeners.forEach((notify) => notify())
}
