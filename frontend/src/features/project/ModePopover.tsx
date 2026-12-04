import { useT } from '../../i18n'
import type { TransportMode } from '../map/mapData'
import { TransportIcon } from '../map/TransportIcon'
import { TRANSPORT_ORDER } from '../map/transportIcons'
import { MapPopover } from './MapPopover'
import type { Point } from './popoverPosition'

interface Props {
  at: Point
  /** The names of the two pins that are being connected. */
  ends: [string, string]
  /** Choosing a mode is the whole job: the connection is made with it at once. */
  onChoose: (mode: TransportMode) => void
  onCancel: () => void
  busy?: boolean
}

const item = 'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-base disabled:opacity-50'

/** The four modes next to a connection that has just been drawn between two pins. Cancel: nothing else. */
export function ModePopover({ at, ends, onChoose, onCancel, busy = false }: Props) {
  const t = useT()
  const title = t('conn.ends', { a: ends[0], b: ends[1] })
  return (
    <MapPopover at={at} role="dialog" label={title} onClose={onCancel}>
      <p className="px-3 pt-1 font-semibold [overflow-wrap:anywhere]">{title}</p>
      <p className="text-muted px-3 pb-2 text-sm font-medium">{t('connect.mode')}</p>
      <div role="group" aria-label={t('connect.mode')} className="flex flex-col">
        {TRANSPORT_ORDER.map((mode) => (
          <button
            key={mode}
            type="button"
            disabled={busy}
            onClick={() => onChoose(mode)}
            className={`${item} hover:bg-accent-soft`}
          >
            <TransportIcon mode={mode} />
            {t(`transport.${mode}`)}
          </button>
        ))}
      </div>
      <div className="border-line mt-1 flex flex-col border-t pt-1">
        <button type="button" className={item} onClick={onCancel}>
          {t('common.cancel')}
        </button>
      </div>
    </MapPopover>
  )
}
