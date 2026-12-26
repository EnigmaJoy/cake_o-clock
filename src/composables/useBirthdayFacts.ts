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

// Chinese New Year dates [month, day] for each Gregorian year (1900–2030).
// CNY always falls between Jan 21 and Feb 20.
// Source: standard lunisolar calendar tables.
const CNY: Record<number, [number, number]> = {
  1900:[1,31], 1901:[2,19], 1902:[2, 8], 1903:[1,29], 1904:[2,16],
  1905:[2, 4], 1906:[1,25], 1907:[2,13], 1908:[2, 2], 1909:[1,22],
  1910:[2,10], 1911:[1,30], 1912:[2,18], 1913:[2, 6], 1914:[1,26],
  1915:[2,14], 1916:[2, 3], 1917:[1,23], 1918:[2,11], 1919:[2, 1],
  1920:[2,20], 1921:[2, 8], 1922:[1,28], 1923:[2,16], 1924:[2, 5],
  1925:[1,25], 1926:[2,13], 1927:[2, 2], 1928:[1,23], 1929:[2,10],
  1930:[1,30], 1931:[2,17], 1932:[2, 6], 1933:[1,26], 1934:[2,14],
  1935:[2, 4], 1936:[1,24], 1937:[2,11], 1938:[1,31], 1939:[2,19],
  1940:[2, 8], 1941:[1,27], 1942:[2,15], 1943:[2, 5], 1944:[1,25],
  1945:[2,13], 1946:[2, 2], 1947:[1,22], 1948:[2,10], 1949:[1,29],
  1950:[2,17], 1951:[2, 6], 1952:[1,27], 1953:[2,14], 1954:[2, 3],
  1955:[1,24], 1956:[2,12], 1957:[1,31], 1958:[2,18], 1959:[2, 8],
  1960:[1,28], 1961:[2,15], 1962:[2, 5], 1963:[1,25], 1964:[2,13],
  1965:[2, 2], 1966:[1,21], 1967:[2, 9], 1968:[1,30], 1969:[2,17],
  1970:[2, 6], 1971:[1,27], 1972:[2,15], 1973:[2, 3], 1974:[1,23],
  1975:[2,11], 1976:[1,31], 1977:[2,18], 1978:[2, 7], 1979:[1,28],
  1980:[2,16], 1981:[2, 5], 1982:[1,25], 1983:[2,13], 1984:[2, 2],
  1985:[2,20], 1986:[2, 9], 1987:[1,29], 1988:[2,17], 1989:[2, 6],
  1990:[1,27], 1991:[2,15], 1992:[2, 4], 1993:[1,23], 1994:[2,10],
  1995:[1,31], 1996:[2,19], 1997:[2, 7], 1998:[1,28], 1999:[2,16],
  2000:[2, 5], 2001:[1,24], 2002:[2,12], 2003:[2, 1], 2004:[1,22],
  2005:[2, 9], 2006:[1,29], 2007:[2,18], 2008:[2, 7], 2009:[1,26],
  2010:[2,14], 2011:[2, 3], 2012:[1,23], 2013:[2,10], 2014:[1,31],
  2015:[2,19], 2016:[2, 8], 2017:[1,28], 2018:[2,16], 2019:[2, 5],
  2020:[1,25], 2021:[2,12], 2022:[2, 1], 2023:[1,22], 2024:[2,10],
  2025:[1,29], 2026:[2,17], 2027:[2, 6], 2028:[1,26], 2029:[2,13],
  2030:[2, 3],
}

function getChineseZodiacIndex(year: number, month: number, day: number): number {
  const cny = CNY[year]
  let zodiacYear = year
  if (cny) {
    if (month * 100 + day < cny[0] * 100 + cny[1]) zodiacYear = year - 1
  } else {
    // Fallback for years outside table: use 立春 (Feb 4) as approximate cutoff
    if (month === 1 || (month === 2 && day < 4)) zodiacYear = year - 1
  }
  return ((zodiacYear - 1900) % 12 + 12) % 12
}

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
    chineseZodiacKey: CHINESE_ZODIAC[getChineseZodiacIndex(year, month, day)] ?? 'rat',
    birthstoneKey:    BIRTHSTONES[month - 1] ?? 'garnet',
    seasonKey:        getSeason(month, day),
    daysAlive:        Math.floor((Date.now() - date.getTime()) / 86_400_000),
    weekdayKey:       WEEKDAYS[date.getUTCDay()] ?? 'monday',
  }

  return { facts }
}
