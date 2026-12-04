import { primaryClass } from '../../components/Section'
import { Link } from '../../components/Link'
import { useT } from '../../i18n'
import { useSessionEnded } from './sessionEnded'

/** Shown to a visitor without a session. The anonymous map and shared links stay reachable from here. */
export function LoginPage({ failed }: { failed: boolean }) {
  const t = useT()
  const ended = useSessionEnded()
  return (
    <main className="safe-pad mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-semibold">{t('login.title')}</h1>
        <p className="text-muted mt-2">{t('login.subtitle')}</p>
      </div>
      {ended && (
        <p role="alert" className="border-line bg-surface rounded-xl border p-3">
          {t('errors.unauthorized')}
        </p>
      )}
      {failed && (
        <p role="alert" className="text-danger">
          {t('login.error')}
        </p>
      )}
      <a href="/oauth2/authorization/idp" className={`${primaryClass} flex items-center justify-center`}>
        {t('login.button')}
      </a>
      <Link to="/map" className="text-accent flex min-h-11 items-center justify-center font-medium">
        {t('login.map')}
      </Link>
      <p className="text-muted text-sm">{t('login.sharedHint')}</p>
    </main>
  )
}
