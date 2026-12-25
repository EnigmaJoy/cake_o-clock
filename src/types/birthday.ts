export type BonusExtra =
  | { t: 'g'; g: string; s: string; u: string }
  | { t: 'f'; f: string }

export type Sponge = 'chocolate' | 'vainilla' | 'velvet'
export type Glaze = 'crema' | 'naranja' | 'pistacho' | 'fresa'
export type Deco = 'perlas' | 'fresas' | 'flores'

export interface BirthdayPayload {
  name: string
  birthdate: string // YYYY-MM-DD
  message: string
  photo?: string    // base64 data URL (compressed) — kept for backward compat, not shown in UI
  time?: string     // HH:MM (optional — countdown ends at this time)
  from?: string     // sender name, e.g. "Ana"
  sponge?: Sponge   // defaults to 'chocolate'
  glaze?: Glaze     // defaults to 'crema'
  deco?: Deco       // defaults to 'fresas'
  x?: BonusExtra
}

export interface SavedBirthday {
  label: string    // e.g. "Anna — 11/12/2006"
  token: string
  createdAt: number
}

export interface BirthdayFacts {
  zodiacKey: string        // e.g. 'sagittarius'
  chineseZodiacKey: string // e.g. 'dragon'
  birthstoneKey: string    // e.g. 'turquoise'
  seasonKey: string        // e.g. 'winter'
  daysAlive: number
  weekdayKey: string       // e.g. 'monday'
}

export interface CountdownResult {
  days: number
  hours: number
  minutes: number
  seconds: number
  isOver: boolean
}
