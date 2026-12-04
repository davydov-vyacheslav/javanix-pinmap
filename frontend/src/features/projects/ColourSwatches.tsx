import { useT } from '../../i18n'
import { PROJECT_COLORS, shade, type ProjectColor } from '../map/palette'

interface Props {
  value: ProjectColor
  onChange: (color: ProjectColor) => void
  disabled?: boolean
}

/** The eight colours of the palette as radio buttons, each named (the colour is never the only signal). */
export function ColourSwatches({ value, onChange, disabled = false }: Props) {
  const t = useT()
  return (
    <div role="radiogroup" aria-label={t('projects.colour')} className="grid grid-cols-4 gap-2">
      {PROJECT_COLORS.map((color) => {
        const selected = color === value
        return (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={t(`colour.${color}`)}
            title={t(`colour.${color}`)}
            disabled={disabled}
            onClick={() => onChange(color)}
            className={`flex min-h-11 items-center justify-center rounded-xl border disabled:opacity-50 ${
              selected ? 'border-accent bg-accent-soft' : 'border-line bg-surface'
            }`}
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-white"
              style={{ backgroundColor: shade(color) }}
              aria-hidden="true"
            >
              {selected ? '✓' : ''}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** A small dot in the colour of a project, for lists. Decorative: the project's name is next to it. */
export function ColourDot({ color, size = 12 }: { color: ProjectColor; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 rounded-full"
      // the same shade as the thread on the map; a thin light ring keeps it visible on a dark page
      style={{
        width: size,
        height: size,
        backgroundColor: shade(color),
        boxShadow: '0 0 0 1.5px rgba(255, 255, 255, 0.85)',
      }}
    />
  )
}
