import { useCallback, useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n'

/** A short message over the map: a hint, the result of an action (with an Undo), or an error. One at a time. */
export interface Notice {
  id: number
  kind: 'hint' | 'info' | 'error'
  text: string
  action?: { label: string; run: () => void }
}

/** How long a message stays: an error or an undo long enough to read and to act, a hint a little longer. */
export const NOTICE_MS = { hint: 12000, info: 8000, error: 8000 } as const

/** The message that is shown now, if any: a new one replaces the old one and every one goes away by itself. */
export function useNotice() {
  const [notice, setNotice] = useState<Notice | null>(null)
  const counter = useRef(0)
  const show = useCallback((next: Omit<Notice, 'id'>) => setNotice({ ...next, id: ++counter.current }), [])
  const dismiss = useCallback(() => setNotice(null), [])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), NOTICE_MS[notice.kind])
    return () => clearTimeout(timer)
  }, [notice])
  return { notice, show, dismiss }
}

const box =
  'bg-surface border-line absolute inset-x-3 bottom-28 z-30 mx-auto flex max-w-md items-center gap-2 rounded-xl border py-1 pr-1 pl-4 shadow-lg'
const button = 'min-h-11 min-w-11 rounded-lg px-3 text-base font-medium'

/** The message bar: its text, an optional action, and a button that dismisses it. */
export function NoticeBar({ notice, onDismiss }: { notice: Notice; onDismiss: () => void }) {
  const t = useT()
  return (
    <div role={notice.kind === 'error' ? 'alert' : 'status'} className={box}>
      <p className={`flex-1 py-2 [overflow-wrap:anywhere] ${notice.kind === 'error' ? 'text-danger' : ''}`}>
        {notice.text}
      </p>
      {notice.action && (
        <button
          type="button"
          className={`${button} text-accent`}
          onClick={() => {
            notice.action!.run()
            onDismiss()
          }}
        >
          {notice.action.label}
        </button>
      )}
      <button
        type="button"
        aria-label={t('common.dismiss')}
        title={t('common.dismiss')}
        className={`${button} text-muted`}
        onClick={onDismiss}
      >
        ×
      </button>
    </div>
  )
}

/** The banner while the other end of a connection is being chosen; it stays until the choice is made or cancelled. */
export function ConnectBanner({
  text,
  cancelLabel,
  onCancel,
}: {
  text: string
  cancelLabel: string
  onCancel: () => void
}) {
  return (
    <div role="status" className={box}>
      <p className="flex-1 py-2 [overflow-wrap:anywhere]">{text}</p>
      <button type="button" className={`${button} text-accent`} onClick={onCancel}>
        {cancelLabel}
      </button>
    </div>
  )
}
