import { describe, expect, it } from 'vitest'
import { ApiError, errorKey } from './problems'

describe('errorKey', () => {
  it('maps a problem code to its translation key', () => {
    expect(errorKey(new ApiError({ title: 't', status: 409, code: 'connection_exists' }))).toBe(
      'errors.connection_exists',
    )
    expect(errorKey(new ApiError({ title: 't', status: 403, code: 'forbidden' }))).toBe('errors.forbidden')
  })

  it('knows the codes of the pin graph', () => {
    for (const code of ['connection_exists', 'pin_has_connections', 'pin_invalid', 'self_connection']) {
      expect(errorKey(new ApiError({ title: 't', status: 409, code }))).toBe(`errors.${code}`)
    }
  })

  it('no longer knows the codes of the forest', () => {
    for (const code of ['parent_invalid', 'transport_invalid', 'would_create_cycle']) {
      expect(errorKey(new ApiError({ title: 't', status: 422, code }))).toBe('errors.unknown')
    }
  })

  it('falls back to unknown for a code it does not know, or none', () => {
    expect(errorKey(new ApiError({ title: 't', status: 500, code: 'something_new' }))).toBe('errors.unknown')
    expect(errorKey(new ApiError(undefined, 502))).toBe('errors.unknown')
  })

  it('tells a network failure from other errors', () => {
    expect(errorKey(new TypeError('Failed to fetch'))).toBe('errors.network')
    expect(errorKey(new Error('x'))).toBe('errors.unknown')
  })

  it('keeps the status of the answer', () => {
    expect(new ApiError(undefined, 404).status).toBe(404)
    expect(new ApiError({ title: 't', status: 409 }).status).toBe(409)
  })
})
