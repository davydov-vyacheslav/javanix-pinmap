import { useSyncExternalStore } from 'react'

// A handful of routes do not justify a router library: the location is the source of truth.
const EVENT = 'app:navigate'

function subscribe(callback: () => void): () => void {
  window.addEventListener('popstate', callback)
  window.addEventListener(EVENT, callback)
  return () => {
    window.removeEventListener('popstate', callback)
    window.removeEventListener(EVENT, callback)
  }
}

const snapshot = () => window.location.pathname + window.location.search

export function useLocation(): { path: string; search: URLSearchParams } {
  const url = useSyncExternalStore(subscribe, snapshot)
  const [path = '/', query = ''] = url.split('?')
  return { path, search: new URLSearchParams(query) }
}

export function navigate(to: string, replace = false): void {
  if (replace) window.history.replaceState(null, '', to)
  else window.history.pushState(null, '', to)
  window.dispatchEvent(new Event(EVENT))
}

export type Route =
  | { name: 'projects' }
  | { name: 'project'; id: string }
  | { name: 'shared'; token: string }
  | { name: 'settings' }
  | { name: 'map' }
  | { name: 'login' }
  | { name: 'unknown' }

const PROJECT = /^\/p\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i
const SHARED = /^\/s\/([A-Za-z0-9_-]{22,64})$/

/** The screen a path stands for; a trailing slash is ignored, anything else unknown. */
export function matchRoute(path: string): Route {
  const clean = path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path
  if (clean === '/') return { name: 'projects' }
  if (clean === '/settings') return { name: 'settings' }
  if (clean === '/map') return { name: 'map' }
  if (clean === '/login') return { name: 'login' }
  const project = PROJECT.exec(clean)
  if (project) return { name: 'project', id: project[1]!.toLowerCase() }
  const shared = SHARED.exec(clean)
  if (shared) return { name: 'shared', token: shared[1]! }
  return { name: 'unknown' }
}

export const projectPath = (id: string) => `/p/${id}`
export const sharedPath = (token: string) => `/s/${token}`
