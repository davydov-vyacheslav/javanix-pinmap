import { useState } from 'react'
import { errorKey } from '../../api/problems'
import { Link } from '../../components/Link'
import { buttonClass, primaryClass } from '../../components/Section'
import { formatDateTime } from '../../i18n/format'
import { useLocale, usePlural, useT } from '../../i18n'
import { projectPath } from '../../router'
import { AccountMenu } from '../shell/AccountMenu'
import { useShell } from '../shell/useShell'
import { ColourDot } from './ColourSwatches'
import { NewProjectDialog, ProjectMenu } from './ProjectMenu'
import { SharedBadge } from './SharedBadge'
import { useProjects, type Project } from './queries'

export function ProjectsPage() {
  const t = useT()
  const plural = usePlural()
  const locale = useLocale()
  const projects = useProjects()
  const shell = useShell()
  const [creating, setCreating] = useState(false)
  const [menu, setMenu] = useState<Project | null>(null)

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t('projects.title')}</h1>
        <div className="flex items-center gap-2">
          {!shell && <AccountMenu />}
          <button type="button" className={primaryClass} onClick={() => setCreating(true)}>
            {t('projects.new')}
          </button>
        </div>
      </div>
      {projects.isPending ? (
        <p role="status" className="text-muted">
          {t('common.loading')}
        </p>
      ) : projects.isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-danger">{t(errorKey(projects.error))}</p>
          <button type="button" className={buttonClass} onClick={() => void projects.refetch()}>
            {t('common.retry')}
          </button>
        </div>
      ) : projects.data.length === 0 ? (
        <div className="border-line bg-surface rounded-xl border p-6 text-center">
          <p className="text-muted mb-4">{t('projects.empty')}</p>
          <button type="button" className={primaryClass} onClick={() => setCreating(true)}>
            {t('projects.new')}
          </button>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.data.map((project) => (
            <li key={project.id} className="border-line bg-surface flex items-stretch rounded-xl border">
              <Link
                to={projectPath(project.id)}
                className="flex min-h-16 min-w-0 flex-1 flex-col justify-center gap-1 px-4 py-3"
              >
                <span className="flex min-w-0 items-center gap-2 font-semibold">
                  <ColourDot color={project.color} />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{project.name}</span>
                  {project.shared && <SharedBadge className="ml-auto" />}
                </span>
                <span className="text-muted text-sm">
                  {plural('projects.pins', project.pinCount)} · {formatDateTime(project.updatedAt, locale)}
                </span>
              </Link>
              <button
                type="button"
                aria-label={`${t('projects.menu')}: ${project.name}`}
                className="min-h-11 min-w-11 px-3 text-xl"
                onClick={() => setMenu(project)}
              >
                …
              </button>
            </li>
          ))}
        </ul>
      )}
      {creating && <NewProjectDialog onClose={() => setCreating(false)} />}
      {menu && <ProjectMenu project={menu} onClose={() => setMenu(null)} />}
    </div>
  )
}
