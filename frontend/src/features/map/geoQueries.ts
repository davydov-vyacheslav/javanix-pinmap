import { api } from '../../api/client'
import { ApiError } from '../../api/problems'
import type { components } from '../../api/schema'

export type City = components['schemas']['City']
export type NearbyCity = components['schemas']['NearbyCity']

export const DEFAULT_RADIUS_KM = 10

/** Cities near a point, nearest first (public endpoint). */
export async function findCitiesNearby(
  lat: number,
  lon: number,
  radiusKm: number = DEFAULT_RADIUS_KM,
  signal?: AbortSignal,
): Promise<NearbyCity[]> {
  const { data, error, response } = await api.GET('/api/v1/geo/cities/nearby', {
    params: { query: { lat, lon, radiusKm } },
    signal,
  })
  if (!data) throw new ApiError(error, response.status)
  return data
}

/** Cities whose name starts with the query, best match first (public endpoint). */
export async function searchCities(q: string, limit = 10, signal?: AbortSignal): Promise<City[]> {
  const { data, error, response } = await api.GET('/api/v1/geo/cities', {
    params: { query: { q, limit } },
    signal,
  })
  if (!data) throw new ApiError(error, response.status)
  return data
}
