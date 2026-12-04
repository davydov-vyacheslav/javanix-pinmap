import { useQuery } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { errorKey } from '../../api/problems'
import type { components } from '../../api/schema'
import { Dialog } from '@davydov-vyacheslav/widgets'
import { fieldClass } from '../../components/formFields'
import { buttonClass, primaryClass } from '../../components/Section'
import { useDebounced } from '../../components/useDebounced'
import { useLocale, useT } from '../../i18n'
import { findCitiesNearby, searchCities } from '../map/geoQueries'
import { cityLabel, placeLabel } from '../map/popupContent'
import { barePlace, LABEL_MAX } from './barePlace'

type Place = components['schemas']['Place']

interface Props {
  /** Set by a tap on the map: the cities near it are offered first. */
  point: { lat: number; lon: number } | null
  busy: boolean
  error: unknown
  onPick: (place: Place) => void
  onClose: () => void
}

const MIN_QUERY = 2
/** The cities near the tapped point that are listed at first; the rest is behind a control. */
export const NEARBY_SHOWN = 3
const row = 'border-line flex min-h-11 w-full items-center rounded-xl border px-3 py-2 text-left disabled:opacity-50'

/**
 * Add a pin: pick a city from the search, or from the cities near the tapped point, or use the tapped point itself. A spot
 * without a city has no name of its own, so the user types a label for it; no country is stored for it.
 *
 * For a tap on the map the tapped point comes first, then at most three of the nearest cities (the others behind a control), so
 * that the choices fit a phone screen without scrolling and do not move when the cities arrive. The search field is not focused by
 * itself then: on a touch screen the keyboard would cover the list.
 */
export function AddPinDialog({ point, busy, error, onPick, onClose }: Props) {
  const t = useT()
  const locale = useLocale()
  const [text, setText] = useState('')
  const [labelling, setLabelling] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [label, setLabel] = useState('')
  const hintId = useId()
  const query = useDebounced(text.trim(), 200)
  const search = useQuery({
    queryKey: ['cities', query],
    enabled: query.length >= MIN_QUERY,
    queryFn: ({ signal }) => searchCities(query, 10, signal),
  })
  const nearby = useQuery({
    queryKey: ['nearby', point?.lat, point?.lon],
    enabled: point != null,
    queryFn: ({ signal }) => findCitiesNearby(point!.lat, point!.lon, 10, signal),
  })

  const bare = point ? barePlace(label, point) : null
  const nearbyCities = nearby.data ?? []
  const shownCities = showAll ? nearbyCities : nearbyCities.slice(0, NEARBY_SHOWN)
  const searching = text.trim().length >= MIN_QUERY && (text.trim() !== query || search.isFetching)

  if (point && labelling) {
    return (
      <Dialog title={t('add.bareTitle')} onClose={onClose}>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (bare && !busy) onPick(bare)
          }}
        >
          <p className="text-muted text-sm">{t('add.bareHint')}</p>
          <label className="mt-3 block text-sm font-medium">
            {t('add.bareLabel')}
            <input
              className={fieldClass}
              type="text"
              value={label}
              placeholder={t('add.barePlaceholder')}
              maxLength={LABEL_MAX}
              autoComplete="off"
              aria-describedby={bare ? undefined : hintId}
              onChange={(e) => setLabel(e.target.value)}
            />
          </label>
          {bare == null && (
            <p id={hintId} className="text-muted mt-1 text-sm">
              {t('add.bareNeedsLabel')}
            </p>
          )}
          {error != null && (
            <p role="alert" className="text-danger mt-3">
              {t(errorKey(error))}
            </p>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className={buttonClass} onClick={() => setLabelling(false)}>
              {t('common.back')}
            </button>
            <button type="submit" className={primaryClass} disabled={busy || bare == null}>
              {t('add.bareSave')}
            </button>
          </div>
        </form>
      </Dialog>
    )
  }

  return (
    <Dialog title={t('add.title')} onClose={onClose}>
      <label className="block text-sm font-medium">
        {t('add.searchLabel')}
        <input
          className={fieldClass}
          type="search"
          value={text}
          placeholder={t('add.search')}
          maxLength={100}
          autoComplete="off"
          // after a tap on the map the first thing is the tapped point, not the keyboard
          autoFocus={point == null}
          onChange={(e) => setText(e.target.value)}
        />
      </label>

      {point && (
        <section className="mt-3">
          <h3 className="text-muted mb-1 text-sm font-medium">{t('add.nearby')}</h3>
          <ul className="flex flex-col gap-2">
            <li>
              <button type="button" autoFocus className={row} disabled={busy} onClick={() => setLabelling(true)}>
                {t('add.bare')}
              </button>
            </li>
            {shownCities.map((n) => (
              <li key={n.city.geonamesId}>
                <button
                  type="button"
                  className={row}
                  disabled={busy}
                  onClick={() =>
                    onPick({ name: n.city.name, countryCode: n.city.countryCode, lat: n.city.lat, lon: n.city.lon })
                  }
                >
                  {cityLabel(n, locale)}
                </button>
              </li>
            ))}
          </ul>
          {nearby.isPending && (
            <p role="status" className="text-muted mt-2 min-h-11">
              {t('add.nearbyLoading')}
            </p>
          )}
          {nearby.isSuccess && nearbyCities.length === 0 && (
            <p role="status" className="text-muted mt-2">
              {t('add.nearbyNone')}
            </p>
          )}
          {nearbyCities.length > NEARBY_SHOWN && (
            <button
              type="button"
              className="text-accent mt-1 min-h-11 px-1 text-base font-medium"
              aria-expanded={showAll}
              onClick={() => setShowAll((v) => !v)}
            >
              {showAll
                ? t('add.nearbyFewer')
                : t('add.nearbyMore', { count: String(nearbyCities.length - NEARBY_SHOWN) })}
            </button>
          )}
        </section>
      )}

      <section className="mt-3" aria-live="polite">
        {text.trim().length > 0 && text.trim().length < MIN_QUERY && <p className="text-muted">{t('add.tooShort')}</p>}
        {searching && (
          <p role="status" className="text-muted">
            {t('add.searching')}
          </p>
        )}
        {!searching && query.length >= MIN_QUERY && search.isSuccess && search.data.length === 0 && (
          <p className="text-muted">{t('add.none')}</p>
        )}
        <ul className="flex flex-col gap-2">
          {(query.length >= MIN_QUERY ? (search.data ?? []) : []).map((city) => (
            <li key={city.geonamesId}>
              <button
                type="button"
                className={row}
                disabled={busy}
                onClick={() => onPick({ name: city.name, countryCode: city.countryCode, lat: city.lat, lon: city.lon })}
              >
                {placeLabel(city, locale)}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {(error != null || search.isError || nearby.isError) && (
        <p role="alert" className="text-danger mt-3">
          {t(errorKey(error ?? search.error ?? nearby.error))}
        </p>
      )}
      <div className="mt-4 flex justify-end">
        <button type="button" className={buttonClass} onClick={onClose}>
          {t('common.cancel')}
        </button>
      </div>
    </Dialog>
  )
}
