import { useQueryClient } from '@tanstack/react-query'
import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { onUnauthorized } from './api/client'
import { errorKey } from './api/problems'
import { Loading } from './components/Loading'
import { buttonClass } from './components/Section'
import { LoginPage } from './features/identity/LoginPage'
import { ME_KEY, useMe } from './features/identity/queries'
import { markSessionEnded } from './features/identity/sessionEnded'
import { ProjectPage } from './features/project/ProjectPage'
import { ProjectsPage } from './features/projects/ProjectsPage'
import { SettingsPage } from './features/settings/SettingsPage'
import { useSettings, type UserSettings } from './features/settings/queries'
import { takePendingClone } from './features/share/pendingClone'
import { SharedPage } from './features/share/SharedPage'
import { Shell } from './features/shell/Shell'
import { LocaleProvider, deviceLocale, useT } from './i18n'
import { matchRoute, navigate, sharedPath, useLocation, type Route } from './router'

// the map code (MapLibre and its worker) is only downloaded by the screens that show a map
const AnonymousMapPage = lazy(() =>
  import('./features/map/AnonymousMapPage').then((m) => ({ default: m.AnonymousMapPage })),
)

function Retry({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useT()
  return (
    <main className="safe-pad mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-4">
      <p role="alert">{t(errorKey(error))}</p>
      <button type="button" className={`${buttonClass} min-h-11`} onClick={onRetry}>
        {t('common.retry')}
      </button>
    </main>
  )
}

function SignedIn({
  route,
  search,
  name,
  avatarUrl,
  settings,
  settingsError,
}: {
  route: Route
  search: URLSearchParams
  name: string
  avatarUrl?: string | null
  settings: UserSettings | undefined
  settingsError: unknown
}) {
  // the way back from the IdP for a clone started before sign-in, and anything unknown lands on the list
  useEffect(() => {
    const token = takePendingClone()
    if (token) navigate(`${sharedPath(token)}?clone=1`, true)
  }, [])
  useEffect(() => {
    if (route.name === 'unknown' || route.name === 'login' || route.name === 'map') navigate('/', true)
  }, [route.name])

  let content: ReactNode = null
  switch (route.name) {
    case 'projects':
      content = <ProjectsPage />
      break
    case 'project':
      content = <ProjectPage key={route.id} id={route.id} />
      break
    case 'shared':
      content = <SharedPage key={route.token} token={route.token} signedIn autoClone={search.get('clone') === '1'} />
      break
    case 'settings':
      content = <SettingsPage name={name} settings={settings} settingsError={settingsError} />
      break
  }
  return (
    <Shell name={name} avatarUrl={avatarUrl}>
      {content}
    </Shell>
  )
}

export default function App() {
  const qc = useQueryClient()
  const me = useMe()
  const { path, search } = useLocation()
  const route = matchRoute(path)
  // the stored user locale once settings have loaded; the device locale before, when signed out and when they fail
  const settings = useSettings(me.data != null)
  const locale = (me.data ? settings.data?.locale : undefined) ?? deviceLocale()

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  useEffect(() => {
    onUnauthorized(() => {
      // a 401 for someone who was signed in is the end of the session: say so on the sign-in screen
      if (qc.getQueryData(ME_KEY)) markSessionEnded()
      qc.setQueryData(ME_KEY, null)
    })
  }, [qc])

  let content: ReactNode
  if (me.isPending) content = <Loading className="min-h-dvh" />
  else if (me.isError) content = <Retry error={me.error} onRetry={() => void me.refetch()} />
  else if (me.data === null) {
    // signed out: the map and a shared project are public, everything else is the sign-in page
    if (route.name === 'shared')
      content = <SharedPage key={route.token} token={route.token} signedIn={false} autoClone={false} />
    else if (route.name === 'map')
      content = (
        <Suspense fallback={<Loading className="min-h-dvh" />}>
          <AnonymousMapPage />
        </Suspense>
      )
    else content = <LoginPage failed={route.name === 'login' && search.has('error')} />
  } else
    content = (
      <SignedIn
        route={route}
        search={search}
        name={me.data.displayName}
        avatarUrl={me.data.avatarUrl}
        settings={settings.data}
        settingsError={settings.error}
      />
    )

  return <LocaleProvider locale={locale}>{content}</LocaleProvider>
}
