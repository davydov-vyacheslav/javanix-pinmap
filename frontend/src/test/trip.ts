import type { Connection, Pin } from '../features/projects/queries'

export const PROJECT = '3f2b1c9e-8a4d-4e6f-9b1a-0c2d3e4f5a6b'

let tick = 0

export const pin = (id: string, country: string | null = 'ES', at = tick++): Pin => ({
  id,
  projectId: PROJECT,
  place: { name: id[0]!.toUpperCase() + id.slice(1), countryCode: country, lat: at, lon: at },
  createdAt: `2026-01-01T00:00:${String(at).padStart(2, '0')}Z`,
})

export const connection = (
  id: string,
  pinAId: string,
  pinBId: string,
  transport: Connection['transport'],
): Connection => ({
  id,
  projectId: PROJECT,
  pinAId,
  pinBId,
  transport,
  createdAt: '2026-01-01T00:01:00Z',
})

/**
 * The sample trip, as the graph of its five legs, and a lone Paris:
 * Budapest - Bilbao (plane), Bilbao - Gorliz (train), Budapest - Barcelona (plane), Barcelona - Arenys (car), Arenys - Cadaques (car).
 * Budapest, Bilbao, Barcelona and Arenys have two connections each, Gorliz and Cadaques one, Paris none.
 */
export const TRIP_PINS: Pin[] = [
  pin('budapest', 'HU', 1),
  pin('bilbao', 'ES', 2),
  pin('gorliz', 'ES', 3),
  pin('barcelona', 'ES', 4),
  pin('arenys', 'ES', 5),
  pin('cadaques', 'ES', 6),
  pin('paris', 'FR', 7),
]

export const TRIP_CONNECTIONS: Connection[] = [
  connection('c1', 'budapest', 'bilbao', 'PLANE'),
  connection('c2', 'bilbao', 'gorliz', 'TRAIN'),
  connection('c3', 'budapest', 'barcelona', 'PLANE'),
  connection('c4', 'barcelona', 'arenys', 'CAR'),
  connection('c5', 'arenys', 'cadaques', 'CAR'),
]
