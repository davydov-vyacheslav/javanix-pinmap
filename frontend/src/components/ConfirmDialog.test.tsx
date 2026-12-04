import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from './ConfirmDialog'

function Host({ onConfirm = vi.fn() }: { onConfirm?: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        opener
      </button>
      <a href="#x">behind</a>
      {open && (
        <ConfirmDialog
          title="Delete it?"
          body="This goes."
          confirmLabel="Delete"
          cancelLabel="Cancel"
          busy={false}
          error={null}
          onConfirm={onConfirm}
          onCancel={() => setOpen(false)}
        />
      )}
    </div>
  )
}

describe('ConfirmDialog (a Dialog)', () => {
  it('is a modal dialog with focus on Cancel and the page behind made inert', async () => {
    render(<Host />)
    await userEvent.click(screen.getByRole('button', { name: 'opener' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete it?' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    // everything outside the dialog is inert while it is open, so Tab cannot leave it
    expect(document.querySelector('#root, body > div')).not.toBeNull()
    expect(screen.getByText('behind').closest('[inert]')).not.toBeNull()
  })

  it('closes on Escape and gives the focus back to the control that opened it', async () => {
    render(<Host />)
    const opener = screen.getByRole('button', { name: 'opener' })
    await userEvent.click(opener)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('confirms with the confirm button only', async () => {
    const onConfirm = vi.fn()
    render(<Host onConfirm={onConfirm} />)
    await userEvent.click(screen.getByRole('button', { name: 'opener' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })
})
