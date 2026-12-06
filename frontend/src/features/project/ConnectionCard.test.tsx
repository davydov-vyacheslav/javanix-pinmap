import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConnectionCard } from './ConnectionCard'

function renderCard(props: Partial<Parameters<typeof ConnectionCard>[0]> = {}) {
  const handlers = { onClose: vi.fn(), ...props }
  render(
    <div style={{ position: 'relative' }}>
      <button type="button">outside</button>
      <ConnectionCard at={{ x: 20, y: 20 }} ends={['Budapest', 'Helsinki']} current="TRAIN" {...handlers} />
    </div>,
  )
  return handlers
}

describe('ConnectionCard (a press on a connection)', () => {
  it('names the two pins it joins and shows the current mode', () => {
    renderCard()
    const card = screen.getByRole('dialog', { name: 'Budapest – Helsinki' })
    expect(card).toHaveTextContent('Budapest – Helsinki')
    expect(card).toHaveTextContent('Train')
  })

  it('is read only: no mode choice, no delete', () => {
    renderCard()
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['outside'])
    expect(screen.queryByRole('radio')).toBeNull()
  })

  it('closes on Escape and on a press outside', async () => {
    const { onClose } = renderCard()
    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: 'outside' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
