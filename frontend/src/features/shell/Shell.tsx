import { AppShell, labelsByLocale, useSidebarCollapsed } from '@javanix-portal/widgets'
import { useEffect, useState, type ReactNode } from 'react'
import { useSignOut } from '../identity/queries'
import { NewProjectDialog } from '../projects/ProjectMenu'
import { useProjects } from '../projects/queries'
import { useLocale, useT } from '../../i18n'
import { navigate, useLocation } from '../../router'
import { BrandMark } from './icons'
import { ProjectActions } from './ProjectActions'
import { activeNavId, activeProjectId, NAV_NEW, shellNav } from './shellNav'
import { rememberLastProject } from './lastProject'
import { useAppsUrl } from './usePortal'
import { useShell } from './useShell'

const PINMAP_ENTRY = [{ id: 'pinmap', name: 'Pin-map', url: `${window.location.origin}/` }]

/**
 * The signed-in frame. From the shell gate (768 by 480) up it is the widgets shell: header, app switcher, profile menu
 * and a collapsible sidebar. Below it nothing but `main`, so the phone screens keep the whole screen for the map.
 */
export function Shell({ name, avatarUrl, children }: { name: string; avatarUrl?: string | null; children: ReactNode }) {
  const t = useT()
  const locale = useLocale()
  const { path } = useLocation()
  const shell = useShell()
  const [collapsed, setCollapsed] = useSidebarCollapsed({ storageKey: 'pinmap.sidebar' })
  const appsUrl = useAppsUrl(shell)
  const { signOut, failed } = useSignOut()
  const projects = useProjects()
  const [creating, setCreating] = useState(false)
  const nav = shellNav(projects.data, t)
  const openProject = activeProjectId(path)
  useEffect(() => {
    if (openProject) rememberLastProject(openProject)
  }, [openProject])
  return (
    <AppShell
      className={shell ? undefined : 'safe-pad'}
      appName="Pin-map"
      logo={<BrandMark />}
      hideChrome={!shell}
      layout="wide"
      nav={nav}
      activeNavId={activeNavId(path)}
      onNavigate={(item, event) => {
        // modified and middle clicks keep the browser's own behaviour (a new tab)
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        if (item.id === NAV_NEW) setCreating(true)
        else navigate(item.href!)
      }}
      sidebarCollapsible
      sidebarCollapsed={collapsed}
      onSidebarCollapsedChange={setCollapsed}
      actions={shell ? <ProjectActions projectId={openProject} /> : undefined}
      appsUrl={appsUrl}
      appsFallback={PINMAP_ENTRY}
      currentAppId="pinmap"
      user={{ name, avatarUrl: avatarUrl ?? undefined }}
      onLogout={signOut}
      labels={labelsByLocale[locale]}
    >
      {failed && (
        <p role="alert" className="text-danger px-4 py-2">
          {t('account.signOutFailed')}
        </p>
      )}
      {children}
      {creating && <NewProjectDialog onClose={() => setCreating(false)} />}
    </AppShell>
  )
}
