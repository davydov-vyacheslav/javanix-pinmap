import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { en, type Key } from './en'
import { ru } from './ru'
import { uk } from './uk'

export type Locale = 'en' | 'ru' | 'uk'

export const LOCALES: readonly Locale[] = ['en', 'ru', 'uk']

/** Each language named in its own language. */
export const LANGUAGE_NAMES: Record<Locale, string> = { en: 'English', ru: 'Русский', uk: 'Українська' }

const dictionaries: Record<Locale, Record<Key, string>> = { en, ru, uk }

/** The first supported language of the device (en, ru, uk), else English. */
export function deviceLocale(): Locale {
  const preferred = navigator.languages?.length ? navigator.languages : [navigator.language]
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0]
    const found = LOCALES.find((l) => l === base)
    if (found) return found
  }
  return 'en'
}

export function translate(locale: Locale, key: Key, params?: Record<string, string>): string {
  const text: string = dictionaries[locale][key] ?? en[key]
  return params ? text.replace(/\{(\w+)\}/g, (_, name: string) => params[name] ?? '') : text
}

/** `base.one|few|many|other` by the plural rule of the locale; `{count}` is filled in. */
export function translatePlural(locale: Locale, base: 'projects.pins', count: number): string {
  const form = new Intl.PluralRules(locale).select(count)
  return translate(locale, `${base}.${form}` as Key, { count: String(count) })
}

const LocaleContext = createContext<Locale>('en')

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useLocale(): Locale {
  return useContext(LocaleContext)
}

export function useT(): (key: Key, params?: Record<string, string>) => string {
  const locale = useLocale()
  return useMemo(() => (key, params) => translate(locale, key, params), [locale])
}

export function usePlural(): (base: 'projects.pins', count: number) => string {
  const locale = useLocale()
  return useMemo(() => (base, count) => translatePlural(locale, base, count), [locale])
}
