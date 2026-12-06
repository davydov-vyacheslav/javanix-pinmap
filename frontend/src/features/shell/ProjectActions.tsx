import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { errorKey } from '../../api/problems'
import { useT } from '../../i18n'
import { navigate } from '../../router'
import { ColourDot } from '../projects/ColourSwatches'
import { ProjectMenu, useDuplicateProject, type ProjectStep } from '../projects/ProjectMenu'
import { useProjects } from '../projects/queries'

type Action = ProjectStep | 'duplicate'

/**
 * The header of the widgets shell for the open project: its name, which opens a drop-down list of the actions over it
 * (rename, colour, duplicate, share, delete) right under it; each of them is then a small dialog or, for Duplicate, done
 * at once. Nothing for a page that is not a project, or while the project is not known.
 */
export function ProjectActions({ projectId }: { projectId: string | null }) {
  const t = useT()
  const projects = useProjects()
  const copy = useDuplicateProject()
  const root = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [dialog, setDialog] = useState<ProjectStep | null>(null)
  const project = projectId ? projects.data?.find((p) => p.id === projectId) : undefined

  useEffect(() => {
    if (!open) return
    root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    const onPointer = (e: PointerEvent) => {
      if (e.target instanceof Node && !root.current?.contains(e.target)) setOpen(false)
    }
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      root.current?.querySelector<HTMLElement>('button')?.focus()
    }
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!project) return null

  const entries: { id: Action; label: string; danger?: boolean }[] = [
    { id: 'rename', label: t('projects.rename') },
    { id: 'colour', label: t('projects.colour') },
    { id: 'duplicate', label: t('projects.duplicate') },
    { id: 'share', label: t('projects.share') },
    { id: 'delete', label: t('projects.delete'), danger: true },
  ]
  function choose(action: Action) {
    setOpen(false)
    if (action === 'duplicate') copy.duplicate(project!)
    else setDialog(action)
  }
  function onKeyDown(event: KeyboardEvent) {
    const items = [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    const index = items.indexOf(document.activeElement as HTMLElement)
    if (event.key === 'ArrowDown') items[(index + 1) % items.length]?.focus()
    else if (event.key === 'ArrowUp') items[(index - 1 + items.length) % items.length]?.focus()
    else return
    event.preventDefault()
  }

  return (
    <div ref={root} className="relative min-w-0" onKeyDown={onKeyDown}>
      <button
        type="button"
        aria-label={`${t('projects.menu')}: ${project.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="hover:bg-accent-soft flex min-h-11 max-w-[40vw] items-center gap-2 rounded-xl px-3 font-semibold"
        onClick={() => setOpen((now) => !now)}
      >
        <ColourDot color={project.color} size={12} />
        <span className="truncate">{project.name}</span>
        <span aria-hidden="true" className="text-muted text-sm">
          ▾
        </span>
      </button>
      {open && (
        <div
          role="menu"
          aria-label={`${t('projects.menu')}: ${project.name}`}
          className="bg-surface border-line absolute top-full right-0 z-40 mt-1 flex min-w-48 flex-col rounded-xl border p-1 shadow-lg"
        >
          {entries.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="menuitem"
              className={`hover:bg-accent-soft min-h-11 rounded-lg px-3 text-left text-base ${entry.danger ? 'text-danger' : ''}`}
              onClick={() => choose(entry.id)}
            >
              {entry.label}
            </button>
          ))}
        </div>
      )}
      {copy.error != null && (
        <p role="alert" className="text-danger absolute top-full right-0 mt-1 text-sm whitespace-nowrap">
          {t(errorKey(copy.error))}
        </p>
      )}
      {dialog && (
        <ProjectMenu
          project={project}
          initialStep={dialog}
          onClose={() => setDialog(null)}
          onDeleted={() => navigate('/', true)}
        />
      )}
    </div>
  )
}
