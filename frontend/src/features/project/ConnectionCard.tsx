import { useT } from '../../i18n'
import type { TransportMode } from '../map/mapData'
import { TransportIcon } from '../map/TransportIcon'
import { MapPopover } from './MapPopover'
import type { Point } from './popoverPosition'

interface Props {
  at: Point
  /** The names of the two pins the connection joins. */
  ends: [string, string]
  current: TransportMode
  onClose: () => void
}

/**
 * What a press on a connection shows: which two pins it joins and by what. Read only: the mode is changed, and the
 * connection deleted, in the context menu. Escape or a press elsewhere closes it.
 */
export function ConnectionCard({ at, ends, current, onClose }: Props) {
  const t = useT()
  const title = t('conn.ends', { a: ends[0], b: ends[1] })
  return (
    <MapPopover at={at} role="dialog" label={title} onClose={onClose}>
      <p className="px-3 pt-1 font-semibold [overflow-wrap:anywhere]">{title}</p>
      <p className="text-muted flex items-center gap-2 px-3 pb-1 text-sm">
        <TransportIcon mode={current} />
        {t(`transport.${current}`)}
      </p>
    </MapPopover>
  )
}
