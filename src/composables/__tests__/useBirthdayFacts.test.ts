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

  it('returns dog for Dec 2006', () => {
    const { facts } = useBirthdayFacts('2006-12-11')
    expect(facts.chineseZodiacKey).toBe('dog')
  })

  it('returns monkey for Feb 1 2005 (before CNY Feb 9 → still 2004 zodiac year)', () => {
    // CNY 2005 = Feb 9 → Feb 1, 2005 is still Year of the Monkey (2004)
    const { facts } = useBirthdayFacts('2005-02-01')
    expect(facts.chineseZodiacKey).toBe('monkey')
  })

  it('returns rooster for Feb 10 2005 (after CNY Feb 9 2005)', () => {
    // CNY 2005 = Feb 9 → Feb 10, 2005 is Year of the Rooster
    const { facts } = useBirthdayFacts('2005-02-10')
    expect(facts.chineseZodiacKey).toBe('rooster')
  })

  it('returns ox for Jan 2021 (before CNY Feb 12 2021 → still Year of the Rat)', () => {
    const { facts } = useBirthdayFacts('2021-01-15')
    expect(facts.chineseZodiacKey).toBe('rat')
  })

  it('returns ox for Feb 12 2021 (CNY day itself)', () => {
    const { facts } = useBirthdayFacts('2021-02-12')
    expect(facts.chineseZodiacKey).toBe('ox')
  })

  it('returns dragon for Feb 10 2024 (CNY day)', () => {
    const { facts } = useBirthdayFacts('2024-02-10')
    expect(facts.chineseZodiacKey).toBe('dragon')
  })

  it('returns rabbit for Jan 2024 (before CNY Feb 10 2024)', () => {
    const { facts } = useBirthdayFacts('2024-01-15')
    expect(facts.chineseZodiacKey).toBe('rabbit')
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
