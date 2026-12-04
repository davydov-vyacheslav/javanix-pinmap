import { describe, expect, it } from 'vitest'
import { hasShellChrome, SHELL_QUERY, usesBottomSheet } from './breakpoints'

describe('hasShellChrome', () => {
  it('is false on a 360px phone', () => expect(hasShellChrome(360, 780)).toBe(false))
  it('is false on a phone in landscape (wide but short)', () => expect(hasShellChrome(844, 390)).toBe(false))
  it('is false just below 768px wide', () => expect(hasShellChrome(767, 900)).toBe(false))
  it('is true from 768 by 480', () => expect(hasShellChrome(768, 480)).toBe(true))
  it('is true on a desktop', () => expect(hasShellChrome(1440, 900)).toBe(true))
  it('uses the same gate as the media query', () =>
    expect(SHELL_QUERY).toBe('(min-width: 48rem) and (min-height: 30rem)'))
})

describe('usesBottomSheet', () => {
  it('is true on a 360px phone', () => expect(usesBottomSheet(360)).toBe(true))
  it('is true at 639px', () => expect(usesBottomSheet(639)).toBe(true))
  it('is false from 640px (a centred dialog)', () => expect(usesBottomSheet(640)).toBe(false))
})
