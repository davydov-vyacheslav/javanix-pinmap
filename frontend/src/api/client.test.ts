import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, onUnauthorized, readCookie } from './client'

function stubFetch(status = 200, body: unknown = {}) {
  const requests: Request[] = []
  vi.stubGlobal('fetch', async (request: Request) => {
    requests.push(request)
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
  })
  return requests
}

afterEach(() => {
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT'
})

describe('readCookie', () => {
  it('reads and decodes a cookie', () => {
    document.cookie = 'XSRF-TOKEN=a%2Fb'
    expect(readCookie('XSRF-TOKEN')).toBe('a/b')
    expect(readCookie('missing')).toBeUndefined()
  })
})

describe('api client', () => {
  it('sends the CSRF token on a write and not on a read', async () => {
    document.cookie = 'XSRF-TOKEN=secret'
    const requests = stubFetch(200, { redirectUrl: '/' })
    await api.POST('/api/v1/auth/logout')
    expect(requests[0]!.headers.get('X-XSRF-TOKEN')).toBe('secret')
    await api.GET('/api/v1/info')
    expect(requests[1]!.headers.get('X-XSRF-TOKEN')).toBeNull()
  })

  it('tells the identity gate about a 401', async () => {
    const handler = vi.fn()
    onUnauthorized(handler)
    stubFetch(401, { title: 'x', status: 401, code: 'unauthorized' })
    await api.GET('/api/v1/me')
    expect(handler).toHaveBeenCalledOnce()
  })
})
