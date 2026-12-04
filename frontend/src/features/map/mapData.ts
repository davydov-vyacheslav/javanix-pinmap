import type { components } from '../../api/schema'

export type TransportMode = components['schemas']['TransportMode']

export type Position = [number, number]

/** A pin as the map draws it: a flag with its name. */
export interface MapPin {
  id: string
  name: string
  lat: number
  lon: number
}

/** A connection as the map draws it: a thread between two pins, with an icon of its mode. It has no direction. */
export interface MapConnection {
  id: string
  pinAId: string
  pinBId: string
  transport: TransportMode
}

export interface Collection<F> {
  type: 'FeatureCollection'
  features: F[]
}

export interface PinFeature {
  type: 'Feature'
  properties: { id: string; name: string; selected: boolean; dim: boolean; valid: boolean; hot: boolean }
  geometry: { type: 'Point'; coordinates: Position }
}

export interface ThreadFeature {
  type: 'Feature'
  properties: { connectionId: string; transport: TransportMode; selected: boolean }
  geometry: { type: 'LineString'; coordinates: Position[] }
}

export interface IconFeature {
  type: 'Feature'
  properties: { connectionId: string; transport: TransportMode }
  geometry: { type: 'Point'; coordinates: Position }
}

/** What the map shows of a drag that connects one pin to another. */
export interface DragState {
  /** The pins the thread may end on; every other pin is dimmed. */
  targets: ReadonlySet<string>
  /** The valid pin under the pointer. */
  hotId: string | null
}

/**
 * The thread between two places as the map draws it: a straight line, which is what a thread pulled between two pins on a
 * wall map is. The second end is moved by whole turns of longitude so that the line takes the short way round the world.
 */
export function threadCoordinates(from: Position, to: Position): Position[] {
  let lon = to[0]
  while (lon - from[0] > 180) lon -= 360
  while (lon - from[0] < -180) lon += 360
  return [from, [lon, to[1]]]
}

const MAX_LAT = 85.0511
const mercatorY = (lat: number) =>
  Math.log(Math.tan(Math.PI / 4 + (Math.max(-MAX_LAT, Math.min(MAX_LAT, lat)) * Math.PI) / 360))
const latOfMercatorY = (y: number) => ((2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180) / Math.PI

/** The middle of the thread as it looks on the map (a straight line in the projection, not in latitude). */
export function midpoint(from: Position, to: Position): Position {
  const [, end] = threadCoordinates(from, to)
  let lon = (from[0] + end![0]) / 2
  if (lon > 180) lon -= 360
  if (lon < -180) lon += 360
  return [lon, latOfMercatorY((mercatorY(from[1]) + mercatorY(end![1])) / 2)]
}

export function pinCollection(
  pins: MapPin[],
  selectedId: string | null | undefined,
  drag?: DragState | null,
): Collection<PinFeature> {
  return {
    type: 'FeatureCollection',
    features: pins.map((pin) => ({
      type: 'Feature',
      properties: {
        id: pin.id,
        name: pin.name,
        selected: pin.id === selectedId,
        dim: drag != null && !drag.targets.has(pin.id),
        valid: drag != null && drag.targets.has(pin.id),
        hot: drag?.hotId === pin.id,
      },
      geometry: { type: 'Point', coordinates: [pin.lon, pin.lat] },
    })),
  }
}

/** The ends of each connection; a connection whose pin is not in the list is left out (a list can be stale). */
function legs(
  pins: MapPin[],
  connections: MapConnection[],
): { connection: MapConnection; from: Position; to: Position }[] {
  const byId = new Map(pins.map((pin) => [pin.id, pin]))
  const found: { connection: MapConnection; from: Position; to: Position }[] = []
  for (const connection of connections) {
    const a = byId.get(connection.pinAId)
    const b = byId.get(connection.pinBId)
    if (!a || !b) continue
    found.push({ connection, from: [a.lon, a.lat], to: [b.lon, b.lat] })
  }
  return found
}

/** One straight thread for each connection; the id of the connection names it. */
export function threadCollection(
  pins: MapPin[],
  connections: MapConnection[],
  selectedConnectionId?: string | null,
): Collection<ThreadFeature> {
  return {
    type: 'FeatureCollection',
    features: legs(pins, connections).map(({ connection, from, to }) => ({
      type: 'Feature',
      properties: {
        connectionId: connection.id,
        transport: connection.transport,
        selected: connection.id === selectedConnectionId,
      },
      geometry: { type: 'LineString', coordinates: threadCoordinates(from, to) },
    })),
  }
}

/** The transport icon in the middle of each thread. */
export function iconCollection(pins: MapPin[], connections: MapConnection[]): Collection<IconFeature> {
  return {
    type: 'FeatureCollection',
    features: legs(pins, connections).map(({ connection, from, to }) => ({
      type: 'Feature',
      properties: { connectionId: connection.id, transport: connection.transport },
      geometry: { type: 'Point', coordinates: midpoint(from, to) },
    })),
  }
}

/** South-west and north-east corners around the points, or null for none. */
export function boundsOf(points: { lat: number; lon: number }[]): [Position, Position] | null {
  if (points.length === 0) return null
  let west = Infinity
  let south = Infinity
  let east = -Infinity
  let north = -Infinity
  for (const p of points) {
    west = Math.min(west, p.lon)
    east = Math.max(east, p.lon)
    south = Math.min(south, p.lat)
    north = Math.max(north, p.lat)
  }
  return [
    [west, south],
    [east, north],
  ]
}
