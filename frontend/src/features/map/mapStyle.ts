import { layers, namedFlavor } from '@protomaps/basemaps'
import type { StyleSpecification } from 'maplibre-gl'
import type { Locale } from '../../i18n'

/**
 * The basemap style. Everything it refers to is on our own origin (ADR-0003): the tile archive is
 * served by the tiles nginx at /tiles, and so are glyphs and sprites, under /tiles/map (loaded onto its PVC by deploy/tools/map-assets.sh).
 * None of them is in the frontend sources or in the image.
 *
 * The place names follow the language of the app (`name:ru`, `name:uk`, `name:en` of the tiles) and fall back to the local
 * name where the tiles do not carry the language. The language is read when the map is created.
 */
export function buildStyle(origin: string, lang: Locale = 'en'): StyleSpecification {
  return {
    version: 8,
    glyphs: `${origin}/tiles/map/fonts/{fontstack}/{range}.pbf`,
    sprite: `${origin}/tiles/map/sprites/v4/light`,
    sources: {
      protomaps: {
        type: 'vector',
        url: `pmtiles://${origin}/tiles/world.pmtiles`,
        attribution:
          '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> · <a href="https://protomaps.com">Protomaps</a> · <a href="https://www.geonames.org">GeoNames</a>',
      },
    },
    layers: layers('protomaps', namedFlavor('light'), { lang }),
  }
}
