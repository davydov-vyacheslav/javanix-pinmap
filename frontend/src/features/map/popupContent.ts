import { countryName } from '../../i18n/format'
import type { Locale } from '../../i18n'
import type { NearbyCity } from './geoQueries'

export function distanceLabel(km: number): string {
  if (km < 1) {
    return '< 1 km'
  }
  return `${km.toFixed(km < 10 ? 1 : 0)} km`
}

/**
 * A city as a line of text: name, region, then the country. With a locale the country is named in that language and followed
 * by its code ("Bilbao, Basque Country, Spain (ES)"); without one only the code is shown.
 */
export function placeLabel(
  city: { name: string; region?: string | null; countryCode?: string | null },
  locale?: Locale,
): string {
  const code = city.countryCode
  const country = !code ? null : locale ? `${countryName(code, locale)} (${code})` : code
  return [city.name, city.region, country].filter(Boolean).join(', ')
}

export function cityLabel({ city, distanceKm }: NearbyCity, locale?: Locale): string {
  return `${placeLabel(city, locale)} (${distanceLabel(distanceKm)})`
}

export interface PopupText {
  title: string
  empty: string
  failed: (reason: string) => string
}

function section(title: string, lines: string[], emptyText: string): HTMLElement {
  const root = document.createElement('div')
  const heading = document.createElement('h4')
  heading.textContent = title
  root.append(heading)
  if (lines.length === 0) {
    const empty = document.createElement('p')
    empty.textContent = emptyText
    root.append(empty)
    return root
  }
  const list = document.createElement('ul')
  for (const line of lines) {
    const item = document.createElement('li')
    item.textContent = line // textContent: names come from data, never from markup
    list.append(item)
  }
  root.append(list)
  return root
}

/** The popup of the anonymous map: the cities near the tapped point, from the geo API. */
export function buildPopup(nearby: NearbyCity[] | Error, text: PopupText, locale?: Locale): HTMLElement {
  const root = document.createElement('div')
  root.className = 'place-popup'
  if (nearby instanceof Error) {
    root.append(section(text.title, [], text.failed(nearby.message)))
  } else {
    root.append(
      section(
        text.title,
        nearby.map((n) => cityLabel(n, locale)),
        text.empty,
      ),
    )
  }
  return root
}
