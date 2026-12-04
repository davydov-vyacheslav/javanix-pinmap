import type { components } from './schema'

export type Problem = components['schemas']['Problem']

const CODES = [
  'validation',
  'unauthorized',
  'csrf',
  'forbidden',
  'not_found',
  'id_conflict',
  'connection_exists',
  'pin_has_connections',
  'pin_invalid',
  'self_connection',
  'limit_reached',
  'id_in_use',
  'payload_too_large',
] as const

export type ProblemKey = (typeof CODES)[number] | 'unknown'

/** A non-2xx API answer; the server only sends a stable `code`, the client translates it. */
export class ApiError extends Error {
  readonly key: ProblemKey
  readonly status: number | undefined
  readonly problem: Problem | undefined

  constructor(problem: unknown, status?: number) {
    super('api error')
    this.problem = problem as Problem | undefined
    this.status = status ?? this.problem?.status
    const code = this.problem?.code
    this.key = CODES.find((c) => c === code) ?? 'unknown'
  }
}

/** The translation key for any thrown error: a problem code, or the network when fetch itself failed. */
export function errorKey(error: unknown): `errors.${ProblemKey | 'network'}` {
  if (error instanceof ApiError) return `errors.${error.key}`
  return error instanceof TypeError ? 'errors.network' : 'errors.unknown'
}
