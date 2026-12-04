import { describe, expect, it } from 'vitest'
import { copyName, NAME_MAX, truncateName } from './names'

describe('truncateName', () => {
  it('leaves a name that fits alone', () => {
    expect(truncateName('Spain trip')).toBe('Spain trip')
  })

  it('cuts to the limit in characters, never in the middle of one', () => {
    const emoji = '🙂'.repeat(130) // one character is two UTF-16 units
    expect(Array.from(truncateName(emoji)).length).toBe(NAME_MAX)
    expect(truncateName(emoji).endsWith('🙂')).toBe(true)
  })
})

describe('copyName', () => {
  const english = (name: string) => `Copy of ${name}`
  const russian = (name: string) => `Копия «${name}»`

  it('writes a short copy name as it is', () => {
    expect(copyName(english, 'Trip')).toBe('Copy of Trip')
  })

  it('shortens the original, not the wording, so that the copy fits and still ends well', () => {
    const copy = copyName(russian, 'я'.repeat(120))
    expect(Array.from(copy).length).toBeLessThanOrEqual(NAME_MAX)
    expect(copy.startsWith('Копия «')).toBe(true)
    expect(copy.endsWith('»')).toBe(true)
  })

  it('fits exactly for a name of 120 characters', () => {
    const copy = copyName(english, 'x'.repeat(120))
    expect(Array.from(copy).length).toBe(NAME_MAX)
    expect(copy.startsWith('Copy of x')).toBe(true)
  })
})
