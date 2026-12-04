import { describe, expect, it } from 'vitest'
import { TRIP_CONNECTIONS as connections, TRIP_PINS as pins } from '../../test/trip'
import { deleteAction, deleteItem } from './menus'

describe('deleteItem', () => {
  it('is enabled for a pin with one connection and for a pin with none', () => {
    expect(deleteItem(pins, connections, { kind: 'pin', id: 'gorliz' })).toEqual({ enabled: true, blocked: null })
    expect(deleteItem(pins, connections, { kind: 'pin', id: 'cadaques' })).toEqual({ enabled: true, blocked: null })
    expect(deleteItem(pins, connections, { kind: 'pin', id: 'paris' })).toEqual({ enabled: true, blocked: null })
  })

  it('is disabled, with the reason, for a connecting pin (two or more connections)', () => {
    expect(deleteItem(pins, connections, { kind: 'pin', id: 'budapest' })).toEqual({
      enabled: false,
      blocked: 'connectingPin',
    })
    expect(deleteItem(pins, connections, { kind: 'pin', id: 'bilbao' })).toEqual({
      enabled: false,
      blocked: 'connectingPin',
    })
  })

  it('is enabled again once the pin is freed down to one connection', () => {
    const freed = connections.filter((c) => c.id !== 'c3')
    expect(deleteItem(pins, freed, { kind: 'pin', id: 'budapest' })).toEqual({ enabled: true, blocked: null })
  })

  it('is enabled for every connection, whatever lies beyond it', () => {
    for (const c of connections)
      expect(deleteItem(pins, connections, { kind: 'leg', connectionId: c.id }).enabled).toBe(true)
  })

  it('is disabled for something that is not there', () => {
    expect(deleteItem(pins, connections, { kind: 'pin', id: 'gone' }).enabled).toBe(false)
    expect(deleteItem(pins, connections, { kind: 'leg', connectionId: 'gone' }).enabled).toBe(false)
  })
})

describe('deleteAction (the Delete key and the menu item)', () => {
  it('removes a connection without asking and asks before deleting a pin', () => {
    expect(deleteAction(pins, connections, { kind: 'leg', connectionId: 'c2' })).toEqual({
      kind: 'disconnect',
      connectionId: 'c2',
    })
    expect(deleteAction(pins, connections, { kind: 'pin', id: 'gorliz' })).toEqual({
      kind: 'deletePin',
      pinId: 'gorliz',
    })
  })

  it('does nothing for a connecting pin, for no selection and for an unknown target', () => {
    expect(deleteAction(pins, connections, { kind: 'pin', id: 'budapest' })).toBeNull()
    expect(deleteAction(pins, connections, null)).toBeNull()
    expect(deleteAction(pins, connections, { kind: 'pin', id: 'gone' })).toBeNull()
    expect(deleteAction(pins, connections, { kind: 'leg', connectionId: 'gone' })).toBeNull()
  })
})
