import type { MapConnection, MapPin } from '../map/mapData'

/** The sample trip every new account gets (the same places as the server's), as a static fixture for the sign-in backdrop. */
export const SAMPLE_PINS: MapPin[] = [
  { id: 'budapest', name: 'Budapest', lat: 47.4979, lon: 19.0402 },
  { id: 'bilbao', name: 'Bilbao', lat: 43.263, lon: -2.935 },
  { id: 'gorliz', name: 'Gorliz', lat: 43.4167, lon: -2.9333 },
  { id: 'barcelona', name: 'Barcelona', lat: 41.3874, lon: 2.1686 },
  { id: 'arenys', name: 'Arenys', lat: 41.5811, lon: 2.55 },
  { id: 'cadaques', name: 'Cadaqués', lat: 42.2886, lon: 3.2775 },
]

export const SAMPLE_CONNECTIONS: MapConnection[] = [
  { id: 'c1', pinAId: 'budapest', pinBId: 'bilbao', transport: 'PLANE' },
  { id: 'c2', pinAId: 'bilbao', pinBId: 'gorliz', transport: 'TRAIN' },
  { id: 'c3', pinAId: 'budapest', pinBId: 'barcelona', transport: 'PLANE' },
  { id: 'c4', pinAId: 'barcelona', pinBId: 'arenys', transport: 'CAR' },
  { id: 'c5', pinAId: 'arenys', pinBId: 'cadaques', transport: 'CAR' },
]

/** The projects of the fake side panel behind the sign-in card. Names are sample text, never translated. */
export const SAMPLE_PROJECTS = [
  { name: 'Spain trip', color: 'red', current: true, shared: false },
  { name: 'Lisbon weekend', color: 'teal', current: false, shared: false },
  { name: 'Alps by car', color: 'green', current: false, shared: true },
] as const
