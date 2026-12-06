import { lazy, Suspense } from 'react'
import { errorKey, ApiError } from '../../api/problems'
import { Loading } from '../../components/Loading'
import { SAFE_SCREEN, UNDER_HEADER } from '../../components/screen'
import { Link } from '../../components/Link'
import { buttonClass } from '../../components/Section'
import { useT } from '../../i18n'
import { navigate } from '../../router'
import { useProject } from '../projects/queries'
import { AccountMenu } from '../shell/AccountMenu'
import { useShell } from '../shell/useShell'

// the project screen holds the map: its code is loaded when a project is opened, not with the sign-in or the list
const ProjectView = lazy(() => import('./ProjectView').then((m) => ({ default: m.ProjectView })))

const backClass = 'border-line bg-surface flex min-h-11 items-center rounded-xl border px-3 shadow'

/** The signed-in owner's project. Its height is what is left under the widgets header, or the whole screen. */
export function ProjectPage({ id }: { id: string }) {
  const t = useT()
  const shell = useShell()
  const project = useProject(id)
  // under the widgets header, or the whole screen without the safe areas that the phone frame pads itself
  const height = shell ? UNDER_HEADER : SAFE_SCREEN

  if (project.isPending) return <Loading />
  if (project.isError) {
    const gone = project.error instanceof ApiError && project.error.status === 404
    return (
      <div role="alert" className="mx-auto flex max-w-xl flex-col items-start gap-3 p-4">
        <p>{gone ? t('project.notFound') : t(errorKey(project.error))}</p>
        <Link to="/" className={`${buttonClass} flex items-center`}>
          {t('settings.back')}
        </Link>
      </div>
    )
  }
  return (
    <div className={height}>
      <Suspense fallback={<Loading className="h-full" />}>
        <ProjectView
          // a new screen per project: the selection, the open panels and the fit of the map belong to one project
          key={project.data.project.id}
          data={project.data}
          readOnly={project.data.project.role === 'VIEWER'}
          // where the side navigation shows the project (its name and its menu) the map has no bar of its own
          topBar={!shell}
          back={
            <Link to="/" className={backClass}>
              ‹ {t('nav.projects')}
            </Link>
          }
          onDeleted={() => navigate('/', true)}
          account={shell ? undefined : <AccountMenu align="left" />}
        />
      </Suspense>
    </div>
  )
}
