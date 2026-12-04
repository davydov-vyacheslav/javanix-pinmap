import type { NavItem } from '@davydov-vyacheslav/widgets'
import type { Key } from '../../i18n/en'
import { projectPath } from '../../router'
import { ColourDot } from '../projects/ColourSwatches'
import type { Project } from '../projects/queries'
import { GearIcon, MapIcon, PlusIcon } from './icons'

export const NAV_ALL = 'projects'
export const NAV_NEW = 'new-project'
export const NAV_SETTINGS = 'settings'
const NAV_PROJECT = 'p:'

type Translate = (key: Key) => string

/**
 * The side navigation: the projects page, then one entry per project (a dot in its colour, which is also its face in the
 * collapsed rail; a shared project's label ends with "· Shared"), "New project", and Settings. An entry without `href` is a button: the shell calls `onNavigate` for it.
 */
export function shellNav(projects: readonly Project[] | undefined, t: Translate): NavItem[] {
  return [
    { id: NAV_ALL, label: t('nav.projects'), href: '/', icon: <MapIcon /> },
    ...(projects ?? []).map((project) => ({
      id: `${NAV_PROJECT}${project.id}`,
      // a shared project says so in words (the entry has no room for a badge): "Spain trip · Shared"
      label: project.shared ? `${project.name} · ${t('projects.shared')}` : project.name,
      href: projectPath(project.id),
      icon: <ColourDot color={project.color} size={14} />,
    })),
    { id: NAV_NEW, label: t('projects.new'), icon: <PlusIcon /> },
    { id: NAV_SETTINGS, label: t('nav.settings'), href: '/settings', icon: <GearIcon /> },
  ]
}

const PROJECT_PATH = /^\/p\/([0-9a-f-]{36})\/?$/i

/** The entry of the current page: the open project, Settings, or the projects page for anything else. */
export function activeNavId(path: string): string {
  const project = PROJECT_PATH.exec(path)
  if (project) return `${NAV_PROJECT}${project[1]!.toLowerCase()}`
  if (path === '/settings') return NAV_SETTINGS
  return NAV_ALL
}
