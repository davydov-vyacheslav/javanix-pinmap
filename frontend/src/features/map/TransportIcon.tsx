import type { TransportMode } from './mapData'
import { TRANSPORT_PATHS } from './transportIcons'

/** The icon of a transport mode, decorative: the mode is always named next to it. */
export function TransportIcon({ mode, size = 22 }: { mode: TransportMode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={TRANSPORT_PATHS[mode]} />
    </svg>
  )
}
