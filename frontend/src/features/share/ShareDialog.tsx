import { useRef, useState } from 'react'
import { errorKey } from '../../api/problems'
import { ConfirmDialog } from '@davydov-vyacheslav/widgets'
import { Dialog } from '@davydov-vyacheslav/widgets'
import { fieldClass } from '../../components/formFields'
import { buttonClass, primaryClass } from '../../components/Section'
import { useT } from '../../i18n'
import { useCreateShare, useRevokeShare, useShareLink } from './queries'

/** Create, copy and revoke the read-only link of a project. */
export function ShareDialog({ projectId, name, onClose }: { projectId: string; name: string; onClose: () => void }) {
  const t = useT()
  const link = useShareLink(projectId)
  const create = useCreateShare(projectId)
  const revoke = useRevokeShare(projectId)
  const [confirming, setConfirming] = useState(false)
  const [copied, setCopied] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const error = link.error ?? create.error ?? revoke.error

  async function copy() {
    field.current?.select()
    try {
      await navigator.clipboard.writeText(link.data?.url ?? '')
      setCopied(true)
    } catch {
      // the field stays selected, so the user can copy it by hand
    }
  }

  if (confirming) {
    return (
      <ConfirmDialog
        title={t('share.stopTitle')}
        body={t('share.stopBody')}
        confirmLabel={t('share.stop')}
        cancelLabel={t('common.cancel')}
        busy={revoke.isPending}
        error={revoke.isError ? t(errorKey(revoke.error)) : null}
        onConfirm={() => revoke.mutate(undefined, { onSuccess: () => setConfirming(false) })}
        onCancel={() => setConfirming(false)}
      />
    )
  }

  return (
    <Dialog title={t('share.title', { name })} onClose={onClose}>
      <p className="text-muted mb-3">{t('share.hint')}</p>
      {link.isPending ? (
        <p role="status">{t('common.loading')}</p>
      ) : link.data ? (
        <>
          <label className="block text-sm font-medium">
            {t('share.linkLabel')}
            <input
              ref={field}
              readOnly
              value={link.data.url}
              className={fieldClass}
              onFocus={(e) => e.target.select()}
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={primaryClass} onClick={() => void copy()}>
              {copied ? t('share.copied') : t('share.copy')}
            </button>
            <button type="button" className={buttonClass} onClick={() => setConfirming(true)}>
              {t('share.stop')}
            </button>
          </div>
        </>
      ) : (
        <button type="button" className={primaryClass} disabled={create.isPending} onClick={() => create.mutate()}>
          {t('share.create')}
        </button>
      )}
      {error && (
        <p role="alert" className="text-danger mt-3">
          {t(errorKey(error))}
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
