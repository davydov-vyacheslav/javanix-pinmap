import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ModePopover } from './ModePopover'

function renderPopover(props: Partial<Parameters<typeof ModePopover>[0]> = {}) {
  const handlers = { onChoose: vi.fn(), onCancel: vi.fn(), ...props }
  render(
    <div style={{ position: 'relative' }}>
      <button type="button">outside</button>
      <ModePopover at={{ x: 20, y: 20 }} ends={['Budapest', 'Gorliz']} {...handlers} />
    </div>,
  )
  return handlers
}

describe('ModePopover (a connection that has just been drawn)', () => {
  it('names the two pins it connects', () => {
    renderPopover()
    expect(screen.getByRole('dialog', { name: 'Budapest – Gorliz' })).toBeInTheDocument()
  })

  it('offers the four modes by name, in order', () => {
    renderPopover()
    const modes = screen.getAllByRole('button').filter((b) => b.textContent !== 'outside' && b.textContent !== 'Cancel')
    expect(modes.map((b) => b.textContent)).toEqual(['Plane', 'Train', 'Car', 'Bus'])
  })

  it('makes the connection at once with the chosen mode', async () => {
    const { onChoose } = renderPopover()
    await userEvent.click(screen.getByRole('button', { name: 'Train' }))
    expect(onChoose).toHaveBeenCalledExactlyOnceWith('TRAIN')
  })

  it('has Cancel and nothing else: no Disconnect, no Delete', async () => {
    const { onCancel } = renderPopover()
    expect(screen.queryByRole('button', { name: /disconnect|delete/i })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('cancels on Escape and on a press outside, and changes nothing', async () => {
    const { onCancel, onChoose } = renderPopover()
    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: 'outside' }))
    expect(onCancel).toHaveBeenCalledTimes(2)
    expect(onChoose).not.toHaveBeenCalled()
  })

  it('cannot be used twice while a save is running', () => {
    renderPopover({ busy: true })
    expect(screen.getByRole('button', { name: 'Plane' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Bus' })).toBeDisabled()
  })
})
