import { describe, it, expect } from 'vitest'
import { useBirthdayFacts } from '../useBirthdayFacts'

describe('useBirthdayFacts', () => {
  it('returns sagittarius for Dec 11', () => {
    const { facts } = useBirthdayFacts('2006-12-11')
    expect(facts.zodiacKey).toBe('sagittarius')
  })

  it('returns capricorn for Jan 5', () => {
    const { facts } = useBirthdayFacts('1990-01-05')
    expect(facts.zodiacKey).toBe('capricorn')
  })

  it('returns dog for 2006', () => {
    const { facts } = useBirthdayFacts('2006-12-11')
    expect(facts.chineseZodiacKey).toBe('dog')
  })

  it('returns turquoise for December', () => {
    const { facts } = useBirthdayFacts('2006-12-11')
    expect(facts.birthstoneKey).toBe('turquoise')
  })

  it('returns winter for Dec 11', () => {
    const { facts } = useBirthdayFacts('2006-12-11')
    expect(facts.seasonKey).toBe('winter')
  })

  it('returns a positive daysAlive', () => {
    const { facts } = useBirthdayFacts('2006-12-11')
    expect(facts.daysAlive).toBeGreaterThan(0)
  })

  it('returns monday for 2006-12-11', () => {
    const { facts } = useBirthdayFacts('2006-12-11')
    expect(facts.weekdayKey).toBe('monday')
  })
})
