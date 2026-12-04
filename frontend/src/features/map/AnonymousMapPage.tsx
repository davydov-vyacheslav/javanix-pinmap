import { Link } from '../../components/Link'
import { useT } from '../../i18n'
import { MapView } from './MapView'

/** The map for a visitor who is not signed in: our own tiles, and a tap lists the cities near the point. */
export function AnonymousMapPage() {
  const t = useT()
  return (
    <div className="relative h-dvh">
      <MapView nearbyPopup />
      <Link
        to="/login"
        className="bg-surface border-line absolute top-2 left-2 z-10 flex min-h-11 items-center rounded-xl border px-3 shadow"
      >
        ‹ {t('common.back')}
      </Link>
    </div>
  )
}
