import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SharedBadge } from './SharedBadge'

describe('SharedBadge', () => {
  it('reads "Shared": the state is a word, not a colour', () => {
    render(<SharedBadge />)
    expect(screen.getByText('Shared')).toBeInTheDocument()
  })

  it('hides its glyph from assistive technology, so the text is the whole name', () => {
    const { container } = render(<SharedBadge />)
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('takes an extra class for its place in a row', () => {
    render(<SharedBadge className="ml-auto" />)
    expect(screen.getByText('Shared').className).toContain('ml-auto')
  })
})
