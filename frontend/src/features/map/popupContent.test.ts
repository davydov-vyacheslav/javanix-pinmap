import { describe, expect, it } from 'vitest'
import { buildPopup, cityLabel, distanceLabel, placeLabel } from './popupContent'

describe('distanceLabel', () => {
  it('shows less than one kilometre as a bound', () => {
    expect(distanceLabel(0.04)).toBe('< 1 km')
  })

  it('keeps a decimal below ten kilometres and rounds above', () => {
    expect(distanceLabel(7.26)).toBe('7.3 km')
    expect(distanceLabel(17.6)).toBe('18 km')
  })
})

describe('cityLabel', () => {
  const bilbao = {
    geonamesId: 3128026,
    name: 'Bilbao',
    countryCode: 'ES',
    region: 'Basque Country',
    lat: 43.26,
    lon: -2.92,
  }

  it('includes the region and the distance', () => {
    expect(cityLabel({ city: bilbao, distanceKm: 0 })).toBe('Bilbao, Basque Country, ES (< 1 km)')
  })

  it('works without a region', () => {
    expect(cityLabel({ city: { ...bilbao, region: null }, distanceKm: 12.3 })).toBe('Bilbao, ES (12 km)')
  })
})

describe('buildPopup', () => {
  const text = {
    title: 'Cities within 10 km',
    empty: 'No city within 10 km',
    failed: (r: string) => `Not available: ${r}`,
  }

  it('lists the cities as text, never as markup', () => {
    const city = { geonamesId: 1, name: '<img src=x onerror=alert(1)>', countryCode: 'ES', lat: 1, lon: 1 }
    const popup = buildPopup([{ city, distanceKm: 2 }], text)
    expect(popup.querySelectorAll('li')).toHaveLength(1)
    expect(popup.querySelector('img')).toBeNull()
    expect(popup.textContent).toContain('<img src=x onerror=alert(1)>')
  })

  it('says so when no city is near', () => {
    expect(buildPopup([], text).textContent).toContain('No city within 10 km')
  })

  it('shows the reason when the request failed', () => {
    expect(buildPopup(new Error('boom'), text).textContent).toContain('Not available: boom')
  })
})

describe('placeLabel', () => {
  const bilbao = { name: 'Bilbao', region: 'Basque Country', countryCode: 'ES' }

  it('names the country in the language of the app and keeps its code', () => {
    expect(placeLabel(bilbao, 'en')).toBe('Bilbao, Basque Country, Spain (ES)')
    expect(placeLabel(bilbao, 'ru')).toBe('Bilbao, Basque Country, Испания (ES)')
    expect(placeLabel(bilbao, 'uk')).toBe('Bilbao, Basque Country, Іспанія (ES)')
  })

  it('shows only the code without a locale, and leaves out what is missing', () => {
    expect(placeLabel(bilbao)).toBe('Bilbao, Basque Country, ES')
    expect(placeLabel({ name: 'Camp', region: null, countryCode: null }, 'en')).toBe('Camp')
  })

  it('falls back to the code for a code the browser does not know', () => {
    expect(placeLabel({ name: 'X', countryCode: 'ZZ' }, 'en')).toContain('ZZ')
  })
})
