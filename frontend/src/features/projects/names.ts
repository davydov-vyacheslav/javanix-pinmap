/** The longest name of a project, as the server accepts it (counted in characters, not in UTF-16 units). */
export const NAME_MAX = 120

const length = (text: string) => Array.from(text).length

/** The text cut to at most `max` characters, never in the middle of a character. */
export function truncateName(text: string, max = NAME_MAX): string {
  const chars = Array.from(text)
  return chars.length <= max ? text : chars.slice(0, max).join('')
}

/**
 * The name of a copy ("Copy of …"): the original name is shortened, not the wording around it, so that the result fits the limit
 * of project names and still ends the way the language writes it (for example with a closing quote).
 */
export function copyName(copyOf: (name: string) => string, name: string): string {
  const room = NAME_MAX - length(copyOf(''))
  return truncateName(copyOf(truncateName(name, Math.max(0, room))))
}
