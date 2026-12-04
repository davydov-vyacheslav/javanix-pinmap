import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { markShared, PROJECTS_KEY, projectKey, type Project, type ProjectWithPins } from './queries'

const project = (id: string, shared = false): Project => ({
  id,
  name: id,
  color: 'red',
  role: 'OWNER',
  shared,
  pinCount: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
})

describe('markShared', () => {
  it('flips the flag of that project in the list and in its read, and no other', () => {
    const qc = new QueryClient()
    qc.setQueryData(PROJECTS_KEY, [project('a'), project('b')])
    qc.setQueryData<ProjectWithPins>(projectKey('a'), { project: project('a'), pins: [], connections: [] })

    markShared(qc, 'a', true)

    expect(qc.getQueryData<Project[]>(PROJECTS_KEY)!.map((p) => p.shared)).toEqual([true, false])
    expect(qc.getQueryData<ProjectWithPins>(projectKey('a'))!.project.shared).toBe(true)
  })

  it('clears it again when the link is revoked', () => {
    const qc = new QueryClient()
    qc.setQueryData(PROJECTS_KEY, [project('a', true)])

    markShared(qc, 'a', false)

    expect(qc.getQueryData<Project[]>(PROJECTS_KEY)![0]!.shared).toBe(false)
  })

  it('does nothing to caches that are not loaded', () => {
    const qc = new QueryClient()

    markShared(qc, 'a', true)

    expect(qc.getQueryData(PROJECTS_KEY)).toBeUndefined()
    expect(qc.getQueryData(projectKey('a'))).toBeUndefined()
  })

  it('marks the cache stale so that the server has the last word', () => {
    const qc = new QueryClient()
    qc.setQueryData(PROJECTS_KEY, [project('a')])

    markShared(qc, 'a', true)

    expect(qc.getQueryState(PROJECTS_KEY)!.isInvalidated).toBe(true)
  })
})
