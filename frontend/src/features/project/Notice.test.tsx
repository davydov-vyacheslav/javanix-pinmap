import { act, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConnectBanner, NOTICE_MS, NoticeBar, useNotice } from './Notice'
import { takeHint } from './hints'

afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})

describe('useNotice', () => {
  it('shows a message, replaces it with the next one, and clears it by itself', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useNotice())
    act(() => result.current.show({ kind: 'info', text: 'one' }))
    expect(result.current.notice?.text).toBe('one')
    act(() => result.current.show({ kind: 'error', text: 'two' }))
    expect(result.current.notice?.text).toBe('two')
    act(() => vi.advanceTimersByTime(NOTICE_MS.error + 10))
    expect(result.current.notice).toBeNull()
  })

  it('keeps a hint longer than an error', () => {
    expect(NOTICE_MS.hint).toBeGreaterThan(NOTICE_MS.error)
  })
})

describe('NoticeBar', () => {
  it('is an alert for an error and a status otherwise, with a dismiss button of at least 44 px', async () => {
    const onDismiss = vi.fn()
    const { rerender } = render(<NoticeBar notice={{ id: 1, kind: 'error', text: 'Bad' }} onDismiss={onDismiss} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Bad')
    rerender(<NoticeBar notice={{ id: 2, kind: 'info', text: 'Fine' }} onDismiss={onDismiss} />)
    expect(screen.getByRole('status')).toHaveTextContent('Fine')
    const dismiss = screen.getByRole('button', { name: 'Dismiss' })
    expect(dismiss.className).toContain('min-h-11')
    await userEvent.click(dismiss)
    expect(onDismiss).toHaveBeenCalled()
  })

  it('runs its action and goes away', async () => {
    const run = vi.fn()
    const onDismiss = vi.fn()
    render(
      <NoticeBar
        notice={{ id: 1, kind: 'info', text: 'Deleted', action: { label: 'Undo', run } }}
        onDismiss={onDismiss}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(run).toHaveBeenCalledTimes(1)
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})

describe('ConnectBanner', () => {
  it('says what to do and can be cancelled', async () => {
    const onCancel = vi.fn()
    render(<ConnectBanner text="Choose the pin" cancelLabel="Cancel" onCancel={onCancel} />)
    expect(screen.getByRole('status')).toHaveTextContent('Choose the pin')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalled()
  })
})

describe('takeHint', () => {
  it('is true the first time for a name and false afterwards, per name', () => {
    expect(takeHint('select-pin')).toBe(true)
    expect(takeHint('select-pin')).toBe(false)
    expect(takeHint('select-leg')).toBe(true)
  })

  it('shows the hint again, rather than never, when the browser has no storage', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(takeHint('x')).toBe(true)
    expect(takeHint('x')).toBe(true)
    get.mockRestore()
    set.mockRestore()
  })
})
