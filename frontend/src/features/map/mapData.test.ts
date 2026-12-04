import { describe, expect, it } from 'vitest'
import {
  boundsOf,
  iconCollection,
  midpoint,
  pinCollection,
  threadCollection,
  threadCoordinates,
  type MapConnection,
  type MapPin,
} from './mapData'

const pin = (id: string, lat: number, lon: number): MapPin => ({ id, name: id, lat, lon })
const link = (
  id: string,
  pinAId: string,
  pinBId: string,
  transport: MapConnection['transport'] = 'CAR',
): MapConnection => ({
  id,
  pinAId,
  pinBId,
  transport,
})

describe('threadCollection', () => {
  it('draws no thread for pins without connections', () => {
    expect(threadCollection([pin('a', 47.5, 19)], []).features).toEqual([])
  })

  it('draws one straight line between the two pins of a connection, whatever the mode', () => {
    for (const mode of ['PLANE', 'TRAIN', 'CAR', 'BUS'] as const) {
      const { features } = threadCollection([pin('a', 47.5, 19), pin('b', 43.3, -2.9)], [link('c', 'a', 'b', mode)])
      expect(features).toHaveLength(1)
      expect(features[0]!.properties).toEqual({ connectionId: 'c', transport: mode, selected: false })
      expect(features[0]!.geometry).toEqual({
        type: 'LineString',
        coordinates: [
          [19, 47.5],
          [-2.9, 43.3],
        ],
      })
    }
  })

  it('marks the selected connection by its own id', () => {
    const pins = [pin('a', 0, 0), pin('b', 1, 1), pin('c', 2, 2)]
    const connections = [link('x', 'a', 'b'), link('y', 'b', 'c')]
    expect(threadCollection(pins, connections, 'y').features.map((f) => f.properties.selected)).toEqual([false, true])
  })

  it('draws a thread for every connection, also when a pin has several and when they close a loop', () => {
    const pins = [pin('a', 0, 0), pin('b', 1, 1), pin('c', 2, 2)]
    const loop = [link('x', 'a', 'b'), link('y', 'b', 'c'), link('z', 'c', 'a')]
    expect(threadCollection(pins, loop).features.map((f) => f.properties.connectionId)).toEqual(['x', 'y', 'z'])
  })

  it('has no direction: the pins stay in the order of the connection', () => {
    const pins = [pin('a', 0, 0), pin('b', 1, 5)]
    const [ab] = threadCollection(pins, [link('x', 'a', 'b')]).features
    const [ba] = threadCollection(pins, [link('x', 'b', 'a')]).features
    expect(ab!.geometry.coordinates).toEqual([
      [0, 0],
      [5, 1],
    ])
    expect(ba!.geometry.coordinates).toEqual([
      [5, 1],
      [0, 0],
    ])
  })

  it('ignores a connection whose pin is not in the list', () => {
    expect(threadCollection([pin('b', 1, 1)], [link('x', 'a', 'b')]).features).toEqual([])
  })
})

describe('threadCoordinates', () => {
  it('takes the short way over the antimeridian', () => {
    expect(threadCoordinates([170, 10], [-170, 20])).toEqual([
      [170, 10],
      [190, 20],
    ])
    expect(threadCoordinates([-170, 10], [170, 20])).toEqual([
      [-170, 10],
      [-190, 20],
    ])
  })

  it('leaves an ordinary line alone', () => {
    expect(threadCoordinates([10, 0], [-100, 0])).toEqual([
      [10, 0],
      [-100, 0],
    ])
  })
})

describe('midpoint', () => {
  it('is the average of the longitudes and sits on the equator for symmetric latitudes', () => {
    const [lon, lat] = midpoint([0, 10], [20, -10])
    expect(lon).toBeCloseTo(10, 6)
    expect(lat).toBeCloseTo(0, 6)
  })

  it('is closer to the pole than the plain average of the latitudes (the map stretches towards it)', () => {
    const [, lat] = midpoint([0, 0], [0, 60])
    expect(lat).toBeGreaterThan(30)
    expect(lat).toBeLessThan(60)
  })

  it('stays within the world across the antimeridian', () => {
    const [lon] = midpoint([170, 0], [-170, 0])
    expect(Math.abs(lon)).toBeCloseTo(180, 6)
  })

  it('does not fail at the poles', () => {
    const [, lat] = midpoint([0, 90], [0, -90])
    expect(Number.isFinite(lat)).toBe(true)
  })
})

describe('iconCollection', () => {
  it('puts one icon with the mode in the middle of each thread', () => {
    const { features } = iconCollection([pin('a', 0, 0), pin('b', 0, 20)], [link('x', 'a', 'b', 'TRAIN')])
    expect(features).toHaveLength(1)
    expect(features[0]!.properties).toEqual({ connectionId: 'x', transport: 'TRAIN' })
    expect(features[0]!.geometry.coordinates[0]).toBeCloseTo(10, 6)
  })
})

describe('pinCollection', () => {
  const pins = [pin('a', 1, 2), pin('b', 3, 4), pin('c', 5, 6)]

  it('marks the selected pin and keeps lon before lat', () => {
    const { features } = pinCollection(pins, 'b')
    expect(features.map((f) => f.properties.selected)).toEqual([false, true, false])
    expect(features[0]!.geometry.coordinates).toEqual([2, 1])
  })

  it('dims what cannot take the thread while one is dragged, and marks the one under the pointer', () => {
    const { features } = pinCollection(pins, 'a', { targets: new Set(['b']), hotId: 'b' })
    expect(features.map((f) => f.properties.dim)).toEqual([true, false, true])
    expect(features.map((f) => f.properties.valid)).toEqual([false, true, false])
    expect(features.map((f) => f.properties.hot)).toEqual([false, true, false])
  })

  it('dims nothing outside a drag', () => {
    expect(
      pinCollection(pins, null).features.some((f) => f.properties.dim || f.properties.valid || f.properties.hot),
    ).toBe(false)
  })
})

describe('boundsOf', () => {
  it('is null without points and a box around them otherwise', () => {
    expect(boundsOf([])).toBeNull()
    expect(
      boundsOf([
        { lat: 1, lon: 5 },
        { lat: -2, lon: 3 },
      ]),
    ).toEqual([
      [3, -2],
      [5, 1],
    ])
  })
})
