import { useSyncExternalStore } from 'react'
import { SHELL_QUERY } from './breakpoints'

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', notify)
      return () => list.removeEventListener('change', notify)
    },
    () => window.matchMedia(query).matches,
  )
}

/** True when the widgets shell frames the app; below it the phone layout applies. */
export const useShell = () => useMedia(SHELL_QUERY)
