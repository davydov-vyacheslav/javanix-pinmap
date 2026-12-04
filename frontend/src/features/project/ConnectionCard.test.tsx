import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConnectionCard } from './ConnectionCard'

function renderCard(props: Partial<Parameters<typeof ConnectionCard>[0]> = {}) {
  const handlers = { onChoose: vi.fn(), onClose: vi.fn(), ...props }
  render(
    <div style={{ position: 'relative' }}>
      <button type="button">outside</button>
      <ConnectionCard at={{ x: 20, y: 20 }} ends={['Budapest', 'Helsinki']} current="TRAIN" {...handlers} />
    </div>,
  )
  return handlers
}

describe('ConnectionCard (a click on a connection)', () => {
  it('names the two pins it joins and shows the current mode', () => {
    renderCard()
    const card = screen.getByRole('dialog', { name: 'Budapest – Helsinki' })
    expect(card).toHaveTextContent('Budapest – Helsinki')
    expect(card).toHaveTextContent('Train')
  })

  it('has one item, Transport, and no way to delete or disconnect', () => {
    renderCard()
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['outside', 'Transport▸'])
    expect(screen.queryByRole('button', { name: /delete|disconnect|cancel/i })).toBeNull()
  })

  it('lists the four modes under Transport, the current one marked', async () => {
    renderCard()
    expect(screen.queryByRole('radio')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /Transport/ }))
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual(['Plane', 'Train', 'Car', 'Bus'])
    expect(screen.getByRole('radio', { name: 'Train' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'Bus' })).toHaveAttribute('aria-checked', 'false')
  })

  it('saves a chosen mode at once', async () => {
    const { onChoose } = renderCard()
    await userEvent.click(screen.getByRole('button', { name: /Transport/ }))
    await userEvent.click(screen.getByRole('radio', { name: 'Bus' }))
    expect(onChoose).toHaveBeenCalledExactlyOnceWith('BUS')
  })

  it('closes on Escape and on a press outside, and changes nothing', async () => {
    const { onClose, onChoose } = renderCard()
    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: 'outside' }))
    expect(onClose).toHaveBeenCalledTimes(2)
    expect(onChoose).not.toHaveBeenCalled()
  })

  it('cannot save twice while a save is running', async () => {
    renderCard({ busy: true })
    await userEvent.click(screen.getByRole('button', { name: /Transport/ }))
    for (const radio of screen.getAllByRole('radio')) expect(radio).toBeDisabled()
  })
})
