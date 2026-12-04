import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../../api/client'
import { ApiError, errorKey } from '../../api/problems'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Row, Section, buttonClass, dangerOutlineClass } from '../../components/Section'
import { useT } from '../../i18n'
import { ME_KEY } from '../identity/queries'
import { PROJECTS_KEY } from '../projects/queries'
import { SETTINGS_KEY } from './queries'

/** The name the server gives the file, else a plain one. */
export function exportFileName(disposition: string | null): string {
  return /filename="?([^";]+)"?/.exec(disposition ?? '')?.[1] ?? 'pinmap-export.json'
}

/** Export of the user's data and deletion of the account, as in the sibling apps. */
export function DataSection() {
  const t = useT()
  const qc = useQueryClient()
  const [exportError, setExportError] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  async function exportData() {
    // a second press while the file is being made must not download it twice
    if (exporting) return
    setExporting(true)
    setExportError(null)
    try {
      const { data, error, response } = await api.GET('/api/v1/me/export', { parseAs: 'blob' })
      if (error !== undefined) throw new ApiError(error, response.status)
      const url = URL.createObjectURL(data as Blob)
      const link = document.createElement('a')
      link.href = url
      link.download = exportFileName(response.headers.get('Content-Disposition'))
      link.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setExportError(t(errorKey(e)))
    } finally {
      setExporting(false)
    }
  }

  async function deleteAccount() {
    setBusy(true)
    setDeleteError(null)
    try {
      const { error, response } = await api.DELETE('/api/v1/me')
      if (error !== undefined) throw new ApiError(error, response.status)
      // the session is gone with the account: forget everything of it and show the sign-in screen
      qc.removeQueries({ queryKey: SETTINGS_KEY })
      qc.removeQueries({ queryKey: PROJECTS_KEY })
      qc.removeQueries({ queryKey: ['project'] })
      qc.setQueryData(ME_KEY, null)
    } catch (e) {
      setDeleteError(t(errorKey(e)))
    } finally {
      setBusy(false)
    }
  }

  function closeDialog() {
    setConfirming(false)
    setDeleteError(null)
  }

  return (
    <Section title={t('data.title')}>
      <Row>
        <button
          type="button"
          className={`${buttonClass} w-full`}
          aria-busy={exporting}
          disabled={exporting}
          onClick={() => void exportData()}
        >
          {exporting ? t('data.exporting') : t('data.export')}
        </button>
      </Row>
      {exportError && (
        <p role="alert" className="text-danger px-4 py-2">
          {exportError}
        </p>
      )}
      <Row>
        <button type="button" className={`${dangerOutlineClass} w-full`} onClick={() => setConfirming(true)}>
          {t('data.delete')}
        </button>
      </Row>
      {confirming && (
        <ConfirmDialog
          title={t('data.deleteTitle')}
          body={t('data.deleteBody')}
          confirmLabel={t('data.deleteConfirm')}
          cancelLabel={t('common.cancel')}
          busy={busy}
          error={deleteError}
          onConfirm={() => void deleteAccount()}
          onCancel={closeDialog}
        />
      )}
    </Section>
  )
}
