import { afterEach, describe, expect, it, vi } from 'vitest'
import { rememberPendingClone, takePendingClone } from './pendingClone'

afterEach(() => sessionStorage.clear())

describe('pending clone', () => {
  it('is handed back once', () => {
    rememberPendingClone('abc')
    expect(takePendingClone()).toBe('abc')
    expect(takePendingClone()).toBeNull()
  })

  it('does nothing when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => rememberPendingClone('abc')).not.toThrow()
    expect(takePendingClone()).toBeNull()
  })
})
