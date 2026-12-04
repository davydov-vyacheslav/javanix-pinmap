const KEY = 'pinmap.pendingClone'

/** A visitor who asked to clone a shared project before signing in: the token waits for the way back from the IdP. */
export function rememberPendingClone(token: string): void {
  try {
    sessionStorage.setItem(KEY, token)
  } catch {
    // storage can be blocked; the visitor then clones again after signing in
  }
}

export function takePendingClone(): string | null {
  try {
    const token = sessionStorage.getItem(KEY)
    if (token) sessionStorage.removeItem(KEY)
    return token
  } catch {
    return null
  }
}
