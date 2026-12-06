import { afterEach, describe, expect, it, vi } from 'vitest'
import { forgetLastProject, lastProject, rememberLastProject } from './lastProject'

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('lastProject', () => {
  it('remembers the last open project and forgets it only when it is that one', () => {
    expect(lastProject()).toBeNull()
    rememberLastProject('a')
    expect(lastProject()).toBe('a')
    forgetLastProject('b')
    expect(lastProject()).toBe('a')
    forgetLastProject('a')
    expect(lastProject()).toBeNull()
  })

  it('works without storage', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => rememberLastProject('a')).not.toThrow()
    expect(lastProject()).toBeNull()
    expect(() => forgetLastProject('a')).not.toThrow()
  })
})
