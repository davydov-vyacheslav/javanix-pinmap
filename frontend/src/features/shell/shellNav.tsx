import type { NavItem } from '@javanix-portal/widgets'
import type { Key } from '../../i18n/en'
import { projectPath } from '../../router'
import { ColourDot } from '../projects/ColourSwatches'
import type { Project } from '../projects/queries'
import { GearIcon, PlusIcon } from './icons'

export const NAV_NEW = 'new-project'
export const NAV_SETTINGS = 'settings'
const NAV_PROJECT = 'p:'

type Translate = (key: Key) => string

/**
 * The side navigation: one entry per project (a dot in its colour, which is also its face in the
 * collapsed rail; a shared project carries a badge), "New project", and Settings. An entry without `href` is a button: the shell calls `onNavigate` for it.
 */
export function shellNav(projects: readonly Project[] | undefined, t: Translate): NavItem[] {
  return [
    ...(projects ?? []).map((project) => ({
      id: `${NAV_PROJECT}${project.id}`,
      label: project.name,
      // a shared project is marked by the widgets' badge (a dot, also on the dot of its colour in the rail); the text is only
      // for assistive technology
      badge: project.shared,
      badgeLabel: project.shared ? t('projects.shared') : undefined,
      href: projectPath(project.id),
      icon: <ColourDot color={project.color} size={14} />,
    })),
    { id: NAV_NEW, label: t('projects.new'), icon: <PlusIcon /> },
    { id: NAV_SETTINGS, label: t('nav.settings'), href: '/settings', icon: <GearIcon /> },
  ]
}

const PROJECT_PATH = /^\/p\/([0-9a-f-]{36})\/?$/i

/** The id of the open project for a path, if the path is a project. */
export function activeProjectId(path: string): string | null {
  const match = PROJECT_PATH.exec(path)
  return match ? match[1]!.toLowerCase() : null
}

/** The entry of the current page: the open project or Settings; none for anything else. */
export function activeNavId(path: string): string | undefined {
  const project = PROJECT_PATH.exec(path)
  if (project) return `${NAV_PROJECT}${project[1]!.toLowerCase()}`
  if (path === '/settings') return NAV_SETTINGS
  return undefined
}
