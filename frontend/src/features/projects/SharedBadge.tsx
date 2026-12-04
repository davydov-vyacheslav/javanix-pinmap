import { useT } from '../../i18n'

/**
 * A small label for a project that has an active share link. It reads "Shared": the state is in the words, not in a colour,
 * and the link glyph is only an extra cue (hidden from assistive technology, the text is the accessible name).
 */
export function SharedBadge({ className = '' }: { className?: string }) {
  const t = useT()
  return (
    <span
      className={`border-line text-muted inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        width="12"
        height="12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path d="M6.5 9.5a2.5 2.5 0 0 0 3.5 0l2.5-2.5a2.5 2.5 0 0 0-3.5-3.5L8 4.5" strokeLinecap="round" />
        <path d="M9.5 6.5a2.5 2.5 0 0 0-3.5 0L3.5 9a2.5 2.5 0 0 0 3.5 3.5L8 11.5" strokeLinecap="round" />
      </svg>
      {t('projects.shared')}
    </span>
  )
}
