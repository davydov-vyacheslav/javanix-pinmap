import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { errorKey } from '../../api/problems'
import { LANGUAGE_NAMES, LOCALES, useLocale, useT, type Locale } from '../../i18n'
import { navigate } from '../../router'
import { useSignOut } from '../identity/queries'
import { useUpdateSettings } from '../settings/queries'
import { MenuIcon } from './icons'
import { panelPosition } from './panelPosition'

const item = 'flex min-h-11 w-full items-center rounded-lg px-3 text-left text-base hover:bg-black/5'
const PANEL_WIDTH = 256

/**
 * Settings, language and Sign out for the screens where the widgets shell has no chrome (phones): a menu button
 * with an accessible name and a 44px target. It is a disclosure, not a modal: Escape or a press anywhere else closes it.
 */
export function AccountMenu({ align = 'right' }: { align?: 'left' | 'right' }) {
  const t = useT()
  const locale = useLocale()
  const panelId = useId()
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<{ left: number; top: number; width: number } | null>(null)
  const update = useUpdateSettings()
  const { signOut, failed } = useSignOut()

  // the panel is fixed to the viewport and kept inside it: a button near the left edge of a phone must not push it off the screen
  const place = useCallback(() => {
    const box = button.current?.getBoundingClientRect()
    if (box) setPosition(panelPosition(box, PANEL_WIDTH, window.innerWidth, align))
  }, [align])

  useEffect(() => {
    if (!open) return
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, place])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const choose = (next: Locale) => {
    update.mutate({ locale: next })
    setOpen(false)
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-label={t('menu.open')}
        aria-expanded={open}
        aria-controls={panelId}
        className="border-line bg-surface flex min-h-11 min-w-11 items-center justify-center rounded-xl border shadow"
        onClick={() => {
          if (!open) place()
          setOpen((v) => !v)
        }}
      >
        <MenuIcon />
      </button>
      {open && (
        <div
          id={panelId}
          style={
            position ? { left: position.left, top: position.top, width: position.width } : { visibility: 'hidden' }
          }
          className="bg-surface border-line fixed z-20 rounded-xl border p-2 shadow-lg"
        >
          <button
            type="button"
            className={item}
            onClick={() => {
              setOpen(false)
              navigate('/settings')
            }}
          >
            {t('nav.settings')}
          </button>
          <div role="group" aria-label={t('prefs.language')} className="border-line my-1 border-y py-1">
            {LOCALES.map((l) => (
              <button
                key={l}
                type="button"
                lang={l}
                aria-pressed={l === locale}
                className={`${item} ${l === locale ? 'font-semibold' : ''}`}
                onClick={() => choose(l)}
              >
                {LANGUAGE_NAMES[l]}
              </button>
            ))}
          </div>
          <button type="button" className={item} onClick={signOut}>
            {t('account.signOut')}
          </button>
          {failed && (
            <p role="alert" className="text-danger px-3 py-2">
              {t('account.signOutFailed')}
            </p>
          )}
          {update.isError && (
            <p role="alert" className="text-danger px-3 py-2">
              {t(errorKey(update.error))}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
