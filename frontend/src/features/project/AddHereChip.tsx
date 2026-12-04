import { useEffect, useRef } from 'react'
import { useT } from '../../i18n'
import { chipPlacement, type AddHere } from './addHere'

interface Props {
  chip: AddHere
  onChoose: () => void
  onDismiss: () => void
}

/**
 * The "Add pin here" chip over the tapped point. Nothing opens until it is chosen; Escape or a press anywhere else
 * dismisses it (a press on the map starts a pan or a new tap, which replaces the chip).
 */
export function AddHereChip({ chip, onChoose, onDismiss }: Props) {
  const t = useT()
  const ref = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) onDismiss()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [onDismiss])

  const { left, top } = chipPlacement(chip.at)
  return (
    <>
      <span
        aria-hidden="true"
        className="border-accent bg-surface pointer-events-none absolute z-10 h-3 w-3 rounded-full border-2"
        style={{ left: chip.at.x - 6, top: chip.at.y - 6 }}
      />
      <button
        ref={ref}
        type="button"
        className="bg-accent text-accent-fg absolute z-20 min-h-11 rounded-xl px-4 text-base font-semibold shadow-lg"
        style={{ left, top, width: 168 }}
        onClick={onChoose}
      >
        {t('project.addHere')}
      </button>
    </>
  )
}
