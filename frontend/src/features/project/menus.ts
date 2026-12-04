import { canDeletePin } from './graph'
import type { Connection, Pin } from '../projects/queries'

/** What a context menu or a key press acts on: a pin, or a connection (named by its id). */
export type Target = { kind: 'pin'; id: string } | { kind: 'leg'; connectionId: string }

/** The state of the "Delete" item of the context menu of a target. */
export interface DeleteItem {
  enabled: boolean
  /** Why it is disabled, for the hint under the item. */
  blocked: 'connectingPin' | null
}

/** A connection can always be deleted (both pins stay); a pin only when it has at most one connection. */
export function deleteItem(pins: Pin[], connections: Connection[], target: Target): DeleteItem {
  if (target.kind === 'leg') return { enabled: connections.some((c) => c.id === target.connectionId), blocked: null }
  if (!pins.some((p) => p.id === target.id)) return { enabled: false, blocked: null }
  return canDeletePin(connections, target.id)
    ? { enabled: true, blocked: null }
    : { enabled: false, blocked: 'connectingPin' }
}

export type DeleteAction = { kind: 'disconnect'; connectionId: string } | { kind: 'deletePin'; pinId: string }

/** What the Delete item or the Delete key does for a target, or null when it does nothing. Deleting a pin still asks first. */
export function deleteAction(pins: Pin[], connections: Connection[], target: Target | null): DeleteAction | null {
  if (!target || !deleteItem(pins, connections, target).enabled) return null
  return target.kind === 'leg'
    ? { kind: 'disconnect', connectionId: target.connectionId }
    : { kind: 'deletePin', pinId: target.id }
}
