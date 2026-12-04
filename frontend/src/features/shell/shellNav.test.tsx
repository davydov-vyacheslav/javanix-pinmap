import { describe, expect, it } from 'vitest'
import { translate } from '../../i18n'
import type { Project } from '../projects/queries'
import { activeNavId, NAV_ALL, NAV_NEW, NAV_SETTINGS, shellNav } from './shellNav'

const project = (id: string, name: string, color: Project['color']): Project => ({
  id,
  name,
  color,
  role: 'OWNER',
  shared: false,
  pinCount: 0,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
})

const a = '3f2b1c9e-8a4d-4e6f-9b1a-0c2d3e4f5a6b'
const b = '7a1d2c3e-1111-4222-8333-444455556666'
const t = (key: Parameters<typeof translate>[1]) => translate('en', key)

describe('shellNav', () => {
  it('lists the projects page, each project, New project and Settings, in that order', () => {
    const items = shellNav([project(a, 'Spain trip', 'red'), project(b, 'Italy', 'teal')], t)
    expect(items.map((i) => i.id)).toEqual([NAV_ALL, `p:${a}`, `p:${b}`, NAV_NEW, NAV_SETTINGS])
    expect(items.map((i) => i.label)).toEqual(['Projects', 'Spain trip', 'Italy', 'New project', 'Settings'])
  })

  it('links a project to its page and leaves New project a button', () => {
    const items = shellNav([project(a, 'Spain trip', 'red')], t)
    expect(items[1]!.href).toBe(`/p/${a}`)
    expect(items.find((i) => i.id === NAV_NEW)!.href).toBeUndefined()
    expect(items.find((i) => i.id === NAV_SETTINGS)!.href).toBe('/settings')
  })

  it('says in words that a shared project is shared, and leaves a private one alone', () => {
    const items = shellNav([{ ...project(a, 'Spain trip', 'red'), shared: true }, project(b, 'Italy', 'teal')], t)
    expect(items[1]!.label).toBe('Spain trip · Shared')
    expect(items[2]!.label).toBe('Italy')
    const ru = shellNav([{ ...project(a, 'Испания', 'red'), shared: true }], (key) => translate('ru', key))
    expect(ru[1]!.label).toBe('Испания · Доступ по ссылке')
  })

  it('gives every project a dot as its icon, and still works before the projects have loaded', () => {
    const items = shellNav([project(a, 'Spain trip', 'red')], t)
    expect(items[1]!.icon).toBeTruthy()
    expect(shellNav(undefined, t).map((i) => i.id)).toEqual([NAV_ALL, NAV_NEW, NAV_SETTINGS])
  })
})

describe('activeNavId', () => {
  it('is the open project, so that its entry is highlighted', () => {
    expect(activeNavId(`/p/${a}`)).toBe(`p:${a}`)
    expect(activeNavId(`/p/${a.toUpperCase()}/`)).toBe(`p:${a}`)
  })

  it('is Settings on its page and the projects page for everything else', () => {
    expect(activeNavId('/settings')).toBe(NAV_SETTINGS)
    expect(activeNavId('/')).toBe(NAV_ALL)
    expect(activeNavId('/whatever')).toBe(NAV_ALL)
  })
})
