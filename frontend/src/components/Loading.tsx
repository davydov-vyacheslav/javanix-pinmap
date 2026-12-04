import { useT } from '../i18n'

/** A spinner for a screen that is still loading; the text is for screen readers (and the spinner stands still for reduced motion). */
export function Loading({ className = 'min-h-40' }: { className?: string }) {
  const t = useT()
  return (
    <div role="status" className={`flex items-center justify-center p-6 ${className}`}>
      <span aria-hidden="true" className="border-line border-t-accent h-8 w-8 animate-spin rounded-full border-4" />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  )
}
