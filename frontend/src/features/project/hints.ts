const KEY = 'pinmap.hints'

/** The names of the hints this browser has already shown. Storage can be blocked: then every hint is just shown. */
function seen(): string[] {
  try {
    return (localStorage.getItem(KEY) ?? '').split(',').filter(Boolean)
  } catch {
    return []
  }
}

/** True once, the first time it is asked for a name (and remembered for the next visits); false afterwards. */
export function takeHint(name: string): boolean {
  const names = seen()
  if (names.includes(name)) return false
  try {
    localStorage.setItem(KEY, [...names, name].join(','))
  } catch {
    // no storage: the hint will come again, which is better than no hint
  }
  return true
}
