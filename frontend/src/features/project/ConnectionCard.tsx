import { useId, useState } from 'react'
import { useT } from '../../i18n'
import type { TransportMode } from '../map/mapData'
import { TransportIcon } from '../map/TransportIcon'
import { TRANSPORT_ORDER } from '../map/transportIcons'
import { MapPopover } from './MapPopover'
import type { Point } from './popoverPosition'

interface Props {
  at: Point
  /** The names of the two pins the connection joins. */
  ends: [string, string]
  current: TransportMode
  busy?: boolean
  /** Choosing a mode saves it at once; the card closes. */
  onChoose: (mode: TransportMode) => void
  onClose: () => void
}

const item = 'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-base disabled:opacity-50'

/**
 * What a click on a connection shows: which two pins it joins and by what, and one item, "Transport", to change the mode.
 * There is no delete here: that is in the context menu. Escape or a press elsewhere closes it.
 */
export function ConnectionCard({ at, ends, current, busy = false, onChoose, onClose }: Props) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const listId = useId()
  const title = t('conn.ends', { a: ends[0], b: ends[1] })
  return (
    <MapPopover at={at} role="dialog" label={title} onClose={onClose}>
      <p className="px-3 pt-1 font-semibold [overflow-wrap:anywhere]">{title}</p>
      <p className="text-muted flex items-center gap-2 px-3 pb-2 text-sm">
        <TransportIcon mode={current} />
        {t(`transport.${current}`)}
      </p>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        className={`${item} hover:bg-accent-soft border-line border-t`}
        onClick={() => setOpen((now) => !now)}
      >
        <span className="flex-1">{t('conn.transport')}</span>
        <span aria-hidden="true" className="text-muted">
          {open ? '▾' : '▸'}
        </span>
      </button>
      {open && (
        <div id={listId} role="radiogroup" aria-label={t('conn.transport')} className="flex flex-col">
          {TRANSPORT_ORDER.map((mode) => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={current === mode}
              disabled={busy}
              onClick={() => onChoose(mode)}
              className={`${item} pl-7 ${current === mode ? 'bg-accent-soft font-semibold' : 'hover:bg-accent-soft'}`}
            >
              <TransportIcon mode={mode} />
              {t(`transport.${mode}`)}
            </button>
          ))}
        </div>
      )}
    </MapPopover>
  )
}
