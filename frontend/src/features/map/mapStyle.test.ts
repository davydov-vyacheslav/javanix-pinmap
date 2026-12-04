import { describe, expect, it } from 'vitest'
import { buildStyle } from './mapStyle'

const ORIGIN = 'https://pinmap.example.org'

describe('buildStyle', () => {
  const style = buildStyle(ORIGIN)

  it('reads the tile archive from /tiles on the app origin', () => {
    const source = style.sources.protomaps
    expect(source).toMatchObject({ type: 'vector', url: `pmtiles://${ORIGIN}/tiles/world.pmtiles` })
  })

  it('reads glyphs and sprites from /tiles/map, next to the tiles, not from the app files', () => {
    expect(style.glyphs).toBe(`${ORIGIN}/tiles/map/fonts/{fontstack}/{range}.pbf`)
    expect(style.sprite).toBe(`${ORIGIN}/tiles/map/sprites/v4/light`)
  })

  it('refers to no other origin: no third-party map service', () => {
    const urls = JSON.stringify([style.glyphs, style.sprite, style.sources])
    const hosts = [...urls.matchAll(/https?:\/\/[^/"\\]+/g)].map((m) => m[0]).filter((h) => h !== ORIGIN)
    // the attribution links are text for the reader, not requests
    expect(hosts.filter((h) => !/openstreetmap\.org|protomaps\.com|geonames\.org/.test(h))).toEqual([])
  })

  it('shows the attribution', () => {
    const attribution = (style.sources.protomaps as { attribution?: string }).attribution ?? ''
    expect(attribution).toContain('OpenStreetMap')
    expect(attribution).toContain('GeoNames')
  })

  it('draws layers from the protomaps source only', () => {
    const sources = new Set(style.layers.map((l) => ('source' in l ? l.source : undefined)).filter(Boolean))
    expect([...sources]).toEqual(['protomaps'])
  })

  it('writes the place names in the language of the app, falling back to the local name', () => {
    const text = (lang: 'en' | 'ru' | 'uk') => JSON.stringify(buildStyle(ORIGIN, lang).layers)
    expect(text('ru')).toContain('name:ru')
    expect(text('uk')).toContain('name:uk')
    expect(text('en')).toContain('name:en')
    expect(text('ru')).not.toContain('name:uk')
  })
})
