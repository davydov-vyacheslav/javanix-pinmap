import type { components } from '../../api/schema'

type Place = components['schemas']['Place']

/** The longest label a pin may have (the place name of the contract). */
export const LABEL_MAX = 120

/** A longitude brought into -180..180: the map keeps counting past the antimeridian when the world repeats. */
export function wrapLongitude(lon: number): number {
  if (lon >= -180 && lon <= 180) return lon
  const wrapped = ((((lon + 180) % 360) + 360) % 360) - 180
  return wrapped === -180 && lon > 0 ? 180 : wrapped
}

/**
 * The place of a pin that stands on a spot without a city: the label the user typed and the coordinates, and no
 * country, because nothing is guessed. Null while the label is empty or too long.
 */
export function barePlace(label: string, point: { lat: number; lon: number }): Place | null {
  const name = label.trim()
  if (name.length < 1 || name.length > LABEL_MAX) return null
  return { name, lat: Math.max(-90, Math.min(90, point.lat)), lon: wrapLongitude(point.lon) }
}
