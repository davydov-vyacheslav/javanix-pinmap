import { describe, expect, it } from 'vitest'
import { matchRoute } from './router'

const id = '3f2b1c9e-8a4d-4e6f-9b1a-0c2d3e4f5a6b'
const token = 'AbCdEfGhIjKlMnOpQrStUv'

describe('matchRoute', () => {
  it('knows the screens', () => {
    expect(matchRoute('/')).toEqual({ name: 'projects' })
    expect(matchRoute('/settings')).toEqual({ name: 'settings' })
    expect(matchRoute('/map')).toEqual({ name: 'map' })
    expect(matchRoute('/login')).toEqual({ name: 'login' })
    expect(matchRoute(`/p/${id}`)).toEqual({ name: 'project', id })
    expect(matchRoute(`/s/${token}`)).toEqual({ name: 'shared', token })
  })

  it('ignores a trailing slash and the case of an id', () => {
    expect(matchRoute('/settings/')).toEqual({ name: 'settings' })
    expect(matchRoute(`/p/${id.toUpperCase()}`)).toEqual({ name: 'project', id })
  })

  it('treats anything else as unknown', () => {
    expect(matchRoute('/p/not-a-uuid')).toEqual({ name: 'unknown' })
    expect(matchRoute('/s/short')).toEqual({ name: 'unknown' })
    expect(matchRoute('/s/has spaces in it......')).toEqual({ name: 'unknown' })
    expect(matchRoute('/nope')).toEqual({ name: 'unknown' })
  })
})
