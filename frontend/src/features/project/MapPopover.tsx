import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { popoverPosition, type Point } from './popoverPosition'

interface Props {
  /** The point of the map the popover belongs to, relative to the map. */
  at: Point
  role: 'dialog' | 'menu'
  label: string
  onClose: () => void
  children: ReactNode
}

/**
 * A small panel that sits next to a point of the map: it stays inside the map, closes on Escape or on a press outside it,
 * and moves focus in. Both the mode popover and the context menu are made of it.
 */
export function MapPopover({ at, role, label, onClose, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  // the parent passes a new function on every render; the listeners below must not be re-made (or the focus moved) for that
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  useLayoutEffect(() => {
    const element = ref.current
    const area = element?.offsetParent
    if (!element || !area) return
    const { left, top } = popoverPosition(
      at,
      { width: element.offsetWidth, height: element.offsetHeight },
      { width: area.clientWidth, height: area.clientHeight },
    )
    element.style.left = `${left}px`
    element.style.top = `${top}px`
  }, [at])

  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) close.current()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      close.current()
    }
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('keydown', onKey, true)
    // the current choice if there is one, else the first thing that can be used
    const area = ref.current
    ;(
      area?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]') ??
      area?.querySelector<HTMLElement>('button:not([disabled])')
    )?.focus()
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [])

  return (
    <div
      ref={ref}
      role={role}
      aria-label={label}
      style={{ left: at.x, top: at.y }}
      className="bg-surface border-line absolute z-20 w-56 max-w-[calc(100%-1rem)] rounded-xl border p-2 shadow-lg"
    >
      {children}
    </div>
  )
}
