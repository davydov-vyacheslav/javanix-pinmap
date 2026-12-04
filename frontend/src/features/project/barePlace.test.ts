import { describe, expect, it } from 'vitest'
import { barePlace, LABEL_MAX, wrapLongitude } from './barePlace'

const point = { lat: 36.12, lon: -5.35 }

describe('barePlace', () => {
  it('is the typed label and the coordinates, with no country', () => {
    const place = barePlace('Camp by the lake', point)
    expect(place).toEqual({ name: 'Camp by the lake', lat: 36.12, lon: -5.35 })
    expect(place).not.toHaveProperty('countryCode')
  })

  it('trims the label', () => {
    expect(barePlace('  Anchorage  ', point)?.name).toBe('Anchorage')
  })

  it('is null while the label is empty or only spaces', () => {
    expect(barePlace('', point)).toBeNull()
    expect(barePlace('   ', point)).toBeNull()
  })

  it('accepts a label of 120 characters and refuses one of 121', () => {
    expect(barePlace('x'.repeat(LABEL_MAX), point)).not.toBeNull()
    expect(barePlace('x'.repeat(LABEL_MAX + 1), point)).toBeNull()
  })

  it('keeps the point inside the ranges of the contract', () => {
    expect(barePlace('A', { lat: 95, lon: 10 })?.lat).toBe(90)
    expect(barePlace('A', { lat: -95, lon: 10 })?.lat).toBe(-90)
    expect(barePlace('A', { lat: 0, lon: 190 })?.lon).toBe(-170)
  })
})

describe('wrapLongitude', () => {
  it('leaves a longitude in range alone and wraps one the repeated world produced', () => {
    expect(wrapLongitude(10)).toBe(10)
    expect(wrapLongitude(-180)).toBe(-180)
    expect(wrapLongitude(180)).toBe(180)
    expect(wrapLongitude(190)).toBe(-170)
    expect(wrapLongitude(-190)).toBe(170)
    expect(wrapLongitude(540)).toBe(180)
  })
})
