import { useState, type FormEvent } from 'react'
import { errorKey } from '../../api/problems'
import { ConfirmDialog } from '@javanix-portal/widgets'
import { Dialog } from '@javanix-portal/widgets'
import { FormFooter, fieldClass } from '../../components/formFields'
import { buttonClass, dangerOutlineClass } from '../../components/Section'
import { useT } from '../../i18n'
import { copyName } from './names'
import { navigate, projectPath } from '../../router'
import { ShareDialog } from '../share/ShareDialog'
import { ColourDot, ColourSwatches } from './ColourSwatches'
import { newId } from './ids'
import { useCloneProject, useDeleteProject, useUpsertProject, type Project } from './queries'

export type ProjectStep = 'menu' | 'rename' | 'colour' | 'share' | 'delete'

/** A copy of a project under a new id, which is then opened. */
export function useDuplicateProject() {
  const t = useT()
  const clone = useCloneProject()
  return {
    duplicate: (project: Project, then?: () => void) =>
      clone.mutate(
        {
          id: project.id,
          newProjectId: newId(),
          name: copyName((n) => t('clone.copyOf', { name: n }), project.name),
        },
        {
          onSuccess: (copy) => {
            then?.()
            navigate(projectPath(copy.id))
          },
        },
      ),
    pending: clone.isPending || clone.isSuccess,
    error: clone.isError ? clone.error : null,
  }
}

export function NewProjectDialog({ onClose }: { onClose: () => void }) {
  const t = useT()
  const upsert = useUpsertProject()
  const [name, setName] = useState('')
  function submit(event: FormEvent) {
    event.preventDefault()
    // pressing save again while the request runs, or before the dialog is gone, must not make a second project
    if (upsert.isPending || upsert.isSuccess) return
    upsert.mutate(
      { id: newId(), name: name.trim() },
      {
        onSuccess: (project) => {
          // the dialog may live in the shell, which stays mounted when the route changes: close it here
          onClose()
          navigate(projectPath(project.id))
        },
      },
    )
  }
  return (
    <Dialog title={t('projects.new')} onClose={onClose}>
      <form onSubmit={submit}>
        <label className="block text-sm font-medium">
          {t('projects.name')}
          <input
            className={fieldClass}
            value={name}
            maxLength={120}
            required
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <FormFooter
          error={upsert.isError ? t(errorKey(upsert.error)) : null}
          busy={upsert.isPending || upsert.isSuccess}
          disabled={name.trim() === ''}
          submitLabel={t('projects.create')}
          onCancel={onClose}
        />
      </form>
    </Dialog>
  )
}

/**
 * The actions of one project (rename, duplicate, share, delete), shared by the list and the project screen. Only the
 * owner has them; a viewer never gets here.
 */
export function ProjectMenu({
  project,
  initialStep = 'menu',
  onClose,
  onDeleted,
}: {
  project: Project
  /** The dialog to open at once (the side navigation has its own menu); the whole menu by default. */
  initialStep?: ProjectStep
  onClose: () => void
  onDeleted?: () => void
}) {
  const t = useT()
  const [step, setStep] = useState<ProjectStep>(initialStep)
  const [name, setName] = useState(project.name)
  const upsert = useUpsertProject()
  const copy = useDuplicateProject()
  const remove = useDeleteProject()

  if (step === 'share') return <ShareDialog projectId={project.id} name={project.name} onClose={onClose} />
  if (step === 'delete')
    return (
      <ConfirmDialog
        title={t('projects.deleteTitle', { name: project.name })}
        body={t('projects.deleteBody')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        busy={remove.isPending}
        error={remove.isError ? t(errorKey(remove.error)) : null}
        onConfirm={() =>
          remove.mutate(project.id, {
            onSuccess: () => {
              onClose()
              onDeleted?.()
            },
          })
        }
        onCancel={onClose}
      />
    )
  if (step === 'colour')
    return (
      <Dialog title={t('projects.colour')} onClose={onClose}>
        <ColourSwatches
          value={project.color}
          disabled={upsert.isPending || upsert.isSuccess}
          // saved at once: choosing a colour is the whole job
          onChange={(color) =>
            upsert.mutate(
              { id: project.id, name: project.name, description: project.description, color },
              { onSuccess: onClose },
            )
          }
        />
        {upsert.isError && (
          <p role="alert" className="text-danger mt-3">
            {t(errorKey(upsert.error))}
          </p>
        )}
        <div className="mt-4 flex justify-end">
          <button type="button" className={buttonClass} onClick={onClose}>
            {t('common.cancel')}
          </button>
        </div>
      </Dialog>
    )
  if (step === 'rename')
    return (
      <Dialog title={t('projects.rename')} onClose={onClose}>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (upsert.isPending || upsert.isSuccess) return
            upsert.mutate(
              { id: project.id, name: name.trim(), description: project.description, color: project.color },
              { onSuccess: onClose },
            )
          }}
        >
          <label className="block text-sm font-medium">
            {t('projects.name')}
            <input
              className={fieldClass}
              value={name}
              maxLength={120}
              required
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <FormFooter
            error={upsert.isError ? t(errorKey(upsert.error)) : null}
            busy={upsert.isPending || upsert.isSuccess}
            disabled={name.trim() === ''}
            submitLabel={t('common.save')}
            onCancel={onClose}
          />
        </form>
      </Dialog>
    )

  return (
    <Dialog title={project.name} onClose={onClose}>
      <div className="flex flex-col gap-2">
        <button type="button" className={buttonClass} onClick={() => setStep('rename')}>
          {t('projects.rename')}
        </button>
        <button
          type="button"
          className={`${buttonClass} flex items-center justify-between gap-2`}
          onClick={() => setStep('colour')}
        >
          <span>{t('projects.colour')}</span>
          <span className="text-muted flex items-center gap-2 text-sm font-normal">
            <ColourDot color={project.color} size={14} />
            {t(`colour.${project.color}`)}
          </span>
        </button>
        <button
          type="button"
          className={buttonClass}
          disabled={copy.pending}
          onClick={() => copy.duplicate(project, onClose)}
        >
          {t('projects.duplicate')}
        </button>
        <button type="button" className={buttonClass} onClick={() => setStep('share')}>
          {t('projects.share')}
        </button>
        <button type="button" className={dangerOutlineClass} onClick={() => setStep('delete')}>
          {t('projects.delete')}
        </button>
      </div>
      {copy.error != null && (
        <p role="alert" className="text-danger mt-3">
          {t(errorKey(copy.error))}
        </p>
      )}
      <div className="mt-4 flex justify-end">
        <button type="button" className={buttonClass} onClick={onClose}>
          {t('common.close')}
        </button>
      </div>
    </Dialog>
  )
}
