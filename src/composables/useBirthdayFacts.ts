import type { BirthdayFacts } from '@/types/birthday'

const ZODIAC_SIGNS: { key: string; from: [number, number]; to: [number, number] }[] = [
  { key: 'capricorn',   from: [12, 22], to: [12, 31] },
  { key: 'capricorn',   from: [1,  1],  to: [1,  19] },
  { key: 'aquarius',    from: [1,  20], to: [2,  18] },
  { key: 'pisces',      from: [2,  19], to: [3,  20] },
  { key: 'aries',       from: [3,  21], to: [4,  19] },
  { key: 'taurus',      from: [4,  20], to: [5,  20] },
  { key: 'gemini',      from: [5,  21], to: [6,  20] },
  { key: 'cancer',      from: [6,  21], to: [7,  22] },
  { key: 'leo',         from: [7,  23], to: [8,  22] },
  { key: 'virgo',       from: [8,  23], to: [9,  22] },
  { key: 'libra',       from: [9,  23], to: [10, 22] },
  { key: 'scorpio',     from: [10, 23], to: [11, 21] },
  { key: 'sagittarius', from: [11, 22], to: [12, 21] },
]

const CHINESE_ZODIAC = ['rat','ox','tiger','rabbit','dragon','snake','horse','goat','monkey','rooster','dog','pig']

const BIRTHSTONES = ['garnet','amethyst','aquamarine','diamond','emerald','pearl','ruby','peridot','sapphire','opal','topaz','turquoise']

const WEEKDAYS = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday']

function getZodiac(month: number, day: number): string {
  const md = month * 100 + day
  for (const z of ZODIAC_SIGNS) {
    const [fm, fd] = z.from
    const [tm, td] = z.to
    const start = fm * 100 + fd
    const end   = tm * 100 + td
    if (md >= start && md <= end) return z.key
  }
  return 'unknown'
}

function getSeason(month: number, day: number): string {
  if ((month === 3 && day >= 20) || month === 4 || month === 5 || (month === 6 && day <= 20)) return 'spring'
  if ((month === 6 && day >= 21) || month === 7 || month === 8 || (month === 9 && day <= 22)) return 'summer'
  if ((month === 9 && day >= 23) || month === 10 || month === 11) return 'autumn'
  return 'winter'
}

export function useBirthdayFacts(birthdate: string): { facts: BirthdayFacts } {
  const date = new Date(birthdate)
  const month = date.getUTCMonth() + 1
  const day = date.getUTCDate()
  const year = date.getUTCFullYear()

  const facts: BirthdayFacts = {
    zodiacKey:        getZodiac(month, day),
    chineseZodiacKey: CHINESE_ZODIAC[(year - 1900) % 12] ?? 'rat',
    birthstoneKey:    BIRTHSTONES[month - 1] ?? 'garnet',
    seasonKey:        getSeason(month, day),
    daysAlive:        Math.floor((Date.now() - date.getTime()) / 86_400_000),
    weekdayKey:       WEEKDAYS[date.getUTCDay()] ?? 'monday',
  }

  return { facts }
}
