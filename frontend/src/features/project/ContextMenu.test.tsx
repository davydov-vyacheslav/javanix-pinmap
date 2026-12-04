import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ContextMenu, type MenuEntry } from './ContextMenu'

const entry = (over: Partial<MenuEntry> = {}): MenuEntry => ({
  id: 'delete',
  label: 'Delete pin',
  onSelect: vi.fn(),
  ...over,
})

function renderMenu(entries: MenuEntry[], onClose = vi.fn()) {
  render(
    <div style={{ position: 'relative' }}>
      <button type="button">outside</button>
      <ContextMenu at={{ x: 10, y: 10 }} label="Actions" entries={entries} onClose={onClose} />
    </div>,
  )
  return onClose
}

describe('ContextMenu', () => {
  it('is a menu with its items, and the first one has the focus', () => {
    renderMenu([entry()])
    expect(screen.getByRole('menu', { name: 'Actions' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Delete pin' })).toHaveFocus()
  })

  it('runs the item on click and on Enter', async () => {
    const onSelect = vi.fn()
    renderMenu([entry({ onSelect })])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Delete pin' }))
    await userEvent.keyboard('{Enter}')
    expect(onSelect).toHaveBeenCalledTimes(2)
  })

  it('keeps a disabled item in the menu with its hint, focusable, and does nothing for it', async () => {
    const onSelect = vi.fn()
    renderMenu([entry({ disabled: true, hint: 'Not available for this item.', onSelect })])
    const item = screen.getByRole('menuitem', { name: 'Delete pin' })
    expect(item).toHaveAttribute('aria-disabled', 'true')
    expect(item).toHaveAccessibleDescription('Not available for this item.')
    expect(screen.getByText('Not available for this item.')).toBeVisible()
    await userEvent.click(item)
    await userEvent.keyboard('{Enter}')
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('moves with the arrow keys, wrapping round', async () => {
    renderMenu([entry({ id: 'a', label: 'One' }), entry({ id: 'b', label: 'Two' })])
    expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus()
    await userEvent.keyboard('{End}')
    expect(screen.getByRole('menuitem', { name: 'Two' })).toHaveFocus()
  })

  it('closes on Escape and on a press outside it', async () => {
    const onClose = renderMenu([entry()])
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'outside' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('does not close on a press inside it', async () => {
    const onClose = renderMenu([entry({ disabled: true })])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Delete pin' }))
    expect(onClose).not.toHaveBeenCalled()
  })

  it('shows an expandable item and its choices, the current one marked', () => {
    renderMenu([
      entry({ id: 'transport', label: 'Transport', expanded: true }),
      entry({ id: 'plane', label: 'Plane', checked: false, indent: true }),
      entry({ id: 'train', label: 'Train', checked: true, indent: true }),
    ])
    expect(screen.getByRole('menuitem', { name: 'Transport' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('menuitemradio', { name: 'Train' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('menuitemradio', { name: 'Plane' })).toHaveAttribute('aria-checked', 'false')
  })

  it('moves over the choices with the arrow keys too', async () => {
    renderMenu([
      entry({ id: 'transport', label: 'Transport', expanded: true }),
      entry({ id: 'plane', label: 'Plane', checked: false }),
    ])
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitemradio', { name: 'Plane' })).toHaveFocus()
  })
})
