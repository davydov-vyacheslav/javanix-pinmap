import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { MapPopover } from './MapPopover'
import type { Point } from './popoverPosition'

export interface MenuEntry {
  id: string
  label: string
  /** Disabled entries stay in the menu and can be focused, so that the hint below them is read. */
  disabled?: boolean
  hint?: string
  danger?: boolean
  /** A choice among several (the current transport): the item is a radio and says whether it is the chosen one. */
  checked?: boolean
  /** An item that opens more items below it, such as "Transport": says whether they are shown. */
  expanded?: boolean
  /** An item that belongs to the expandable item above it. */
  indent?: boolean
  icon?: ReactNode
  onSelect: () => void
}

interface Props {
  at: Point
  label: string
  entries: MenuEntry[]
  onClose: () => void
}

/** The menu of a right click or a long press: arrow keys move, Enter and Space choose, Escape or a press outside closes. */
export function ContextMenu({ at, label, entries, onClose }: Props) {
  const list = useRef<HTMLDivElement>(null)
  const baseId = useId()

  function onKeyDown(event: KeyboardEvent) {
    const items = [...(list.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])]
    const index = items.indexOf(document.activeElement as HTMLElement)
    const move = (to: number) => {
      event.preventDefault()
      items[(to + items.length) % items.length]?.focus()
    }
    if (event.key === 'ArrowDown') move(index + 1)
    else if (event.key === 'ArrowUp') move(index < 0 ? -1 : index - 1)
    else if (event.key === 'Home') move(0)
    else if (event.key === 'End') move(items.length - 1)
  }

  return (
    <MapPopover at={at} role="menu" label={label} onClose={onClose}>
      <div ref={list} onKeyDown={onKeyDown} className="flex flex-col">
        {entries.map((entry) => {
          const hintId = `${baseId}-${entry.id}`
          return (
            <div key={entry.id}>
              <button
                type="button"
                role={entry.checked === undefined ? 'menuitem' : 'menuitemradio'}
                aria-checked={entry.checked}
                aria-haspopup={entry.expanded === undefined ? undefined : 'true'}
                aria-expanded={entry.expanded}
                aria-disabled={entry.disabled || undefined}
                aria-describedby={entry.hint ? hintId : undefined}
                onClick={() => {
                  if (entry.disabled) return
                  entry.onSelect()
                }}
                className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-base ${
                  entry.indent ? 'pl-7' : ''
                } ${entry.checked ? 'bg-accent-soft font-semibold' : ''} ${
                  entry.disabled
                    ? 'text-muted cursor-not-allowed'
                    : entry.danger
                      ? 'text-danger hover:bg-accent-soft'
                      : 'hover:bg-accent-soft'
                }`}
              >
                {entry.icon}
                <span className="flex-1">{entry.label}</span>
                {entry.expanded !== undefined && (
                  <span aria-hidden="true" className="text-muted">
                    {entry.expanded ? '▾' : '▸'}
                  </span>
                )}
              </button>
              {entry.hint && (
                <p id={hintId} className="text-muted px-3 pb-1 text-sm">
                  {entry.hint}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </MapPopover>
  )
}
