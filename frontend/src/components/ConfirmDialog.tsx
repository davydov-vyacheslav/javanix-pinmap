import { Dialog } from './Dialog'
import { buttonClass, dangerClass } from './Section'

interface Props {
  title: string
  body: string
  confirmLabel: string
  cancelLabel: string
  busy: boolean
  error: string | null
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Modal confirmation. It is a `Dialog`: the page behind is inert, focus stays inside, Escape closes it and focus goes back to the
 * opener. Focus starts on Cancel; an error keeps the dialog open.
 */
export function ConfirmDialog({ title, body, confirmLabel, cancelLabel, busy, error, onConfirm, onCancel }: Props) {
  return (
    <Dialog title={title} onClose={onCancel}>
      <p className="text-muted break-words">{body}</p>
      {error && (
        <p role="alert" className="text-danger mt-3">
          {error}
        </p>
      )}
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" autoFocus className={buttonClass} onClick={onCancel}>
          {cancelLabel}
        </button>
        <button type="button" className={dangerClass} disabled={busy} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  )
}
