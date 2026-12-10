# Birthday Countdown Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a birthday countdown Vue 3 app with shareable encoded URLs, birthday facts, multilingual support (12 languages), and a shake-to-reveal scratch card.

**Architecture:** Two routes (`/` form, `/b/:token` read-only view). Data travels entirely in a Base64 URL-safe token — no backend. UI styling is intentionally minimal/functional; visual design is handled separately via frontend-design skill.

**Tech Stack:** Vue 3, TypeScript, Vite, vue-router, pinia, vue-i18n, vitest, @vue/test-utils, happy-dom

---

## Task 1: Install dependencies & configure Vitest

**Files:**
- Modify: `package.json`
- Modify: `vite.config.ts`
- Modify: `tsconfig.app.json`

- [ ] **Step 1: Install packages**

```bash
npm install vue-router@4 pinia vue-i18n@9
npm install -D vitest @vue/test-utils happy-dom @vitest/coverage-v8
```

- [ ] **Step 2: Update `vite.config.ts`**

```ts
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'happy-dom',
    globals: true,
  },
})
```

- [ ] **Step 3: Add test script to `package.json`**

Add inside `"scripts"`:
```json
"test": "vitest",
"test:run": "vitest run"
```

- [ ] **Step 4: Update `tsconfig.app.json` — add vitest globals**

Add `"types": ["vitest/globals"]` inside `compilerOptions`.

- [ ] **Step 5: Verify setup**

```bash
npm run test:run
```
Expected: `No test files found` (no errors).

- [ ] **Step 6: Commit**

```bash
git init
git add .
git commit -m "chore: initial scaffold + add vue-router, pinia, vue-i18n, vitest"
```

---

## Task 2: TypeScript types

**Files:**
- Create: `src/types/birthday.ts`

- [ ] **Step 1: Create `src/types/birthday.ts`**

```ts
export interface BirthdayPayload {
  name: string
  birthdate: string // YYYY-MM-DD
  message: string
  photo?: string   // base64 data URL (compressed)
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
```

- [ ] **Step 2: Commit**

```bash
git add src/types/birthday.ts
git commit -m "feat: add shared TypeScript types"
```

---

## Task 3: `useTokenCodec` composable

**Files:**
- Create: `src/composables/useTokenCodec.ts`
- Create: `src/composables/__tests__/useTokenCodec.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/composables/__tests__/useTokenCodec.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { useTokenCodec } from '../useTokenCodec'

const { encode, decode } = useTokenCodec()

const payload = {
  name: 'Anna',
  birthdate: '2006-12-11',
  message: 'Buon compleanno! 🎂',
}

describe('useTokenCodec', () => {
  it('encodes payload to a URL-safe string with no +/= chars', () => {
    const token = encode(payload)
    expect(token).not.toContain('+')
    expect(token).not.toContain('/')
    expect(token).not.toContain('=')
  })

  it('decodes token back to original payload', () => {
    const token = encode(payload)
    const result = decode(token)
    expect(result).toEqual(payload)
  })

  it('handles unicode in message', () => {
    const p = { ...payload, message: '日本語テスト 🎉' }
    expect(decode(encode(p))).toEqual(p)
  })

  it('returns null for malformed token', () => {
    expect(decode('not-valid-base64!!!!')).toBeNull()
  })

  it('returns null if required fields missing', () => {
    const bad = btoa(JSON.stringify({ name: 'x' }))
    expect(decode(bad)).toBeNull()
  })
})
```

- [ ] **Step 2: Run — confirm FAIL**

```bash
npm run test:run -- src/composables/__tests__/useTokenCodec.test.ts
```
Expected: `Cannot find module '../useTokenCodec'`

- [ ] **Step 3: Implement `src/composables/useTokenCodec.ts`**

```ts
import type { BirthdayPayload } from '@/types/birthday'

export function useTokenCodec() {
  function encode(payload: BirthdayPayload): string {
    const json = JSON.stringify(payload)
    const bytes = new TextEncoder().encode(json)
    let binary = ''
    bytes.forEach(b => (binary += String.fromCharCode(b)))
    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')
  }

  function decode(token: string): BirthdayPayload | null {
    try {
      const base64 = token.replace(/-/g, '+').replace(/_/g, '/')
      const binary = atob(base64)
      const bytes = Uint8Array.from(binary, c => c.charCodeAt(0))
      const json = new TextDecoder().decode(bytes)
      const payload = JSON.parse(json)
      if (!payload.name || !payload.birthdate || !payload.message) return null
      return payload as BirthdayPayload
    } catch {
      return null
    }
  }

  async function compressPhoto(file: File): Promise<string> {
    const MAX_SIDE = 400
    const QUALITY = 0.6
    return new Promise((resolve, reject) => {
      const img = new Image()
      const url = URL.createObjectURL(file)
      img.onload = () => {
        URL.revokeObjectURL(url)
        const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/webp', QUALITY))
      }
      img.onerror = reject
      img.src = url
    })
  }

  return { encode, decode, compressPhoto }
}
```

- [ ] **Step 4: Run — confirm PASS**

```bash
npm run test:run -- src/composables/__tests__/useTokenCodec.test.ts
```
Expected: `5 passed`

- [ ] **Step 5: Commit**

```bash
git add src/composables/useTokenCodec.ts src/composables/__tests__/useTokenCodec.test.ts
git commit -m "feat: add useTokenCodec with Base64 URL-safe encode/decode"
```

---

## Task 4: `useBirthdayFacts` composable

**Files:**
- Create: `src/composables/useBirthdayFacts.ts`
- Create: `src/composables/__tests__/useBirthdayFacts.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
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
```

- [ ] **Step 2: Run — confirm FAIL**

```bash
npm run test:run -- src/composables/__tests__/useBirthdayFacts.test.ts
```

- [ ] **Step 3: Implement `src/composables/useBirthdayFacts.ts`**

```ts
import type { BirthdayFacts } from '@/types/birthday'

const ZODIAC_SIGNS = [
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
  for (const z of ZODIAC_SIGNS) {
    const [fm, fd] = z.from
    const [tm, td] = z.to
    if (month === fm && day >= fd) return z.key
    if (month === tm && day <= td) return z.key
  }
  return 'unknown'
}

function getSeason(month: number, day: number): string {
  if ((month === 3 && day >= 20) || month === 4 || month === 5 || (month === 6 && day <= 20)) return 'spring'
  if ((month === 6 && day >= 21) || month === 7 || month === 8 || (month === 9 && day <= 22)) return 'summer'
  if ((month === 9 && day >= 23) || month === 10 || month === 11 || (month === 12 && day <= 20)) return 'autumn'
  return 'winter'
}

export function useBirthdayFacts(birthdate: string): { facts: BirthdayFacts } {
  const date = new Date(birthdate)
  const month = date.getUTCMonth() + 1
  const day = date.getUTCDate()
  const year = date.getUTCFullYear()

  const facts: BirthdayFacts = {
    zodiacKey:        getZodiac(month, day),
    chineseZodiacKey: CHINESE_ZODIAC[(year - 1900) % 12],
    birthstoneKey:    BIRTHSTONES[month - 1],
    seasonKey:        getSeason(month, day),
    daysAlive:        Math.floor((Date.now() - date.getTime()) / 86_400_000),
    weekdayKey:       WEEKDAYS[date.getUTCDay()],
  }

  return { facts }
}
```

- [ ] **Step 4: Run — confirm PASS**

```bash
npm run test:run -- src/composables/__tests__/useBirthdayFacts.test.ts
```
Expected: `7 passed`

- [ ] **Step 5: Commit**

```bash
git add src/composables/useBirthdayFacts.ts src/composables/__tests__/useBirthdayFacts.test.ts
git commit -m "feat: add useBirthdayFacts (zodiac, birthstone, season, days alive)"
```

---

## Task 5: `useCountdown` composable

**Files:**
- Create: `src/composables/useCountdown.ts`
- Create: `src/composables/__tests__/useCountdown.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useCountdown } from '../useCountdown'

describe('useCountdown', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('returns isOver=true when birthday is today at midnight', () => {
    // Set "now" to exactly midnight of a birthday
    vi.setSystemTime(new Date('2026-12-11T00:00:00'))
    const { state, cleanup } = useCountdown('2006-12-11')
    expect(state.isOver).toBe(true)
    cleanup()
  })

  it('returns positive days when birthday is in the future', () => {
    vi.setSystemTime(new Date('2026-01-01T12:00:00'))
    const { state, cleanup } = useCountdown('2006-12-11')
    expect(state.days).toBeGreaterThan(0)
    expect(state.isOver).toBe(false)
    cleanup()
  })

  it('targets the NEXT occurrence when birthday already passed this year', () => {
    // Birthday is Dec 11, we're in Dec 15 — next is Dec 11 next year
    vi.setSystemTime(new Date('2026-12-15T12:00:00'))
    const { state, cleanup } = useCountdown('2006-12-11')
    expect(state.days).toBeGreaterThan(300)
    cleanup()
  })
})
```

- [ ] **Step 2: Run — confirm FAIL**

```bash
npm run test:run -- src/composables/__tests__/useCountdown.test.ts
```

- [ ] **Step 3: Implement `src/composables/useCountdown.ts`**

```ts
import { reactive, onUnmounted } from 'vue'
import type { CountdownResult } from '@/types/birthday'

function getNextBirthday(birthdate: string): Date {
  const now = new Date()
  const birth = new Date(birthdate)
  const next = new Date(now.getFullYear(), birth.getUTCMonth(), birth.getUTCDate(), 0, 0, 0, 0)
  if (next.getTime() <= now.getTime()) next.setFullYear(now.getFullYear() + 1)
  return next
}

function computeDiff(target: Date): CountdownResult {
  const diff = target.getTime() - Date.now()
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, isOver: true }
  return {
    days:    Math.floor(diff / 86_400_000),
    hours:   Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000)  / 60_000),
    seconds: Math.floor((diff % 60_000)     / 1_000),
    isOver:  false,
  }
}

export function useCountdown(birthdate: string) {
  const target = getNextBirthday(birthdate)
  const state = reactive<CountdownResult>(computeDiff(target))

  const timer = setInterval(() => {
    const result = computeDiff(target)
    Object.assign(state, result)
  }, 1000)

  function cleanup() { clearInterval(timer) }
  onUnmounted(cleanup)

  return { state, cleanup }
}
```

- [ ] **Step 4: Run — confirm PASS**

```bash
npm run test:run -- src/composables/__tests__/useCountdown.test.ts
```
Expected: `3 passed`

- [ ] **Step 5: Commit**

```bash
git add src/composables/useCountdown.ts src/composables/__tests__/useCountdown.test.ts
git commit -m "feat: add useCountdown with reactive timer"
```

---

## Task 6: `useDeviceShake` composable

**Files:**
- Create: `src/composables/useDeviceShake.ts`
- Create: `src/composables/__tests__/useDeviceShake.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect, vi } from 'vitest'
import { useDeviceShake } from '../useDeviceShake'

describe('useDeviceShake', () => {
  it('calls shake callback when threshold exceeded 3 times in 300ms', () => {
    const { onShake, _simulateMotion, cleanup } = useDeviceShake()
    const cb = vi.fn()
    onShake(cb)

    const now = Date.now()
    _simulateMotion(20, now)
    _simulateMotion(20, now + 100)
    _simulateMotion(20, now + 200)

    expect(cb).toHaveBeenCalledTimes(1)
    cleanup()
  })

  it('does not call callback below threshold', () => {
    const { onShake, _simulateMotion, cleanup } = useDeviceShake()
    const cb = vi.fn()
    onShake(cb)

    _simulateMotion(5, Date.now())

    expect(cb).not.toHaveBeenCalled()
    cleanup()
  })

  it('resets count when gap > 300ms between events', () => {
    const { onShake, _simulateMotion, cleanup } = useDeviceShake()
    const cb = vi.fn()
    onShake(cb)

    const now = Date.now()
    _simulateMotion(20, now)
    _simulateMotion(20, now + 400) // gap > 300ms, resets count
    _simulateMotion(20, now + 500)

    expect(cb).not.toHaveBeenCalled()
    cleanup()
  })
})
```

- [ ] **Step 2: Run — confirm FAIL**

```bash
npm run test:run -- src/composables/__tests__/useDeviceShake.test.ts
```

- [ ] **Step 3: Implement `src/composables/useDeviceShake.ts`**

```ts
const THRESHOLD = 15   // m/s²
const WINDOW_MS = 300  // ms between shakes
const REQUIRED   = 3   // consecutive detections

export function useDeviceShake() {
  const callbacks: Array<() => void> = []
  let lastTime = 0
  let count = 0

  function _processMotion(magnitude: number, timestamp: number) {
    if (magnitude < THRESHOLD) return
    if (timestamp - lastTime < WINDOW_MS) {
      count++
      if (count >= REQUIRED) {
        count = 0
        callbacks.forEach(cb => cb())
      }
    } else {
      count = 1
    }
    lastTime = timestamp
  }

  function _simulateMotion(magnitude: number, timestamp: number) {
    _processMotion(magnitude, timestamp)
  }

  function onShake(cb: () => void) {
    callbacks.push(cb)
  }

  function handleMotion(e: DeviceMotionEvent) {
    const a = e.accelerationIncludingGravity
    if (!a) return
    const mag = Math.sqrt((a.x ?? 0) ** 2 + (a.y ?? 0) ** 2 + (a.z ?? 0) ** 2)
    _processMotion(mag, Date.now())
  }

  async function requestPermissionAndStart(): Promise<boolean> {
    if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
      const result = await (DeviceMotionEvent as any).requestPermission()
      if (result !== 'granted') return false
    }
    window.addEventListener('devicemotion', handleMotion)
    return true
  }

  function cleanup() {
    window.removeEventListener('devicemotion', handleMotion)
  }

  return { onShake, requestPermissionAndStart, cleanup, _simulateMotion }
}
```

- [ ] **Step 4: Run — confirm PASS**

```bash
npm run test:run -- src/composables/__tests__/useDeviceShake.test.ts
```
Expected: `3 passed`

- [ ] **Step 5: Commit**

```bash
git add src/composables/useDeviceShake.ts src/composables/__tests__/useDeviceShake.test.ts
git commit -m "feat: add useDeviceShake with threshold-based shake detection"
```

---

## Task 7: `birthdayStore` (Pinia)

**Files:**
- Create: `src/stores/birthdayStore.ts`
- Create: `src/stores/__tests__/birthdayStore.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useBirthdayStore } from '../birthdayStore'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('birthdayStore', () => {
  it('starts empty', () => {
    const store = useBirthdayStore()
    expect(store.saved).toHaveLength(0)
  })

  it('adds a birthday', () => {
    const store = useBirthdayStore()
    store.add('Anna — 11/12/2006', 'abc123')
    expect(store.saved).toHaveLength(1)
    expect(store.saved[0].label).toBe('Anna — 11/12/2006')
  })

  it('removes a birthday by token', () => {
    const store = useBirthdayStore()
    store.add('Anna', 'tok1')
    store.add('Marco', 'tok2')
    store.remove('tok1')
    expect(store.saved).toHaveLength(1)
    expect(store.saved[0].label).toBe('Marco')
  })

  it('persists to localStorage on add', () => {
    const store = useBirthdayStore()
    store.add('Anna', 'tok1')
    const persisted = JSON.parse(localStorage.getItem('mbc-saved') ?? '[]')
    expect(persisted[0].label).toBe('Anna')
  })
})
```

- [ ] **Step 2: Run — confirm FAIL**

```bash
npm run test:run -- src/stores/__tests__/birthdayStore.test.ts
```

- [ ] **Step 3: Implement `src/stores/birthdayStore.ts`**

```ts
import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { SavedBirthday } from '@/types/birthday'

const KEY = 'mbc-saved'

export const useBirthdayStore = defineStore('birthday', () => {
  const saved = ref<SavedBirthday[]>(
    JSON.parse(localStorage.getItem(KEY) ?? '[]')
  )

  watch(saved, val => localStorage.setItem(KEY, JSON.stringify(val)), { deep: true })

  function add(label: string, token: string) {
    saved.value.unshift({ label, token, createdAt: Date.now() })
  }

  function remove(token: string) {
    saved.value = saved.value.filter(s => s.token !== token)
  }

  return { saved, add, remove }
})
```

- [ ] **Step 4: Run — confirm PASS**

```bash
npm run test:run -- src/stores/__tests__/birthdayStore.test.ts
```
Expected: `4 passed`

- [ ] **Step 5: Commit**

```bash
git add src/stores/birthdayStore.ts src/stores/__tests__/birthdayStore.test.ts
git commit -m "feat: add birthdayStore with localStorage persistence"
```

---

## Task 8: i18n setup + locale files

**Files:**
- Create: `src/i18n/index.ts`
- Create: `src/i18n/locales/en.json` (and 11 more)

- [ ] **Step 1: Create `src/i18n/locales/en.json`**

```json
{
  "countdown": { "days": "Days", "hours": "Hours", "minutes": "Minutes", "seconds": "Seconds" },
  "facts": {
    "title": "Birthday Facts",
    "zodiac": "Zodiac Sign", "chinese_zodiac": "Chinese Zodiac",
    "birthstone": "Birthstone", "season": "Season",
    "days_alive": "Days Alive", "birth_weekday": "Born on a"
  },
  "signs": {
    "aries": "Aries ♈", "taurus": "Taurus ♉", "gemini": "Gemini ♊", "cancer": "Cancer ♋",
    "leo": "Leo ♌", "virgo": "Virgo ♍", "libra": "Libra ♎", "scorpio": "Scorpio ♏",
    "sagittarius": "Sagittarius ♐", "capricorn": "Capricorn ♑", "aquarius": "Aquarius ♒", "pisces": "Pisces ♓"
  },
  "animals": {
    "rat": "Rat 🐭", "ox": "Ox 🐂", "tiger": "Tiger 🐯", "rabbit": "Rabbit 🐰",
    "dragon": "Dragon 🐲", "snake": "Snake 🐍", "horse": "Horse 🐴", "goat": "Goat 🐐",
    "monkey": "Monkey 🐒", "rooster": "Rooster 🐓", "dog": "Dog 🐕", "pig": "Pig 🐖"
  },
  "stones": {
    "garnet": "Garnet", "amethyst": "Amethyst", "aquamarine": "Aquamarine", "diamond": "Diamond",
    "emerald": "Emerald", "pearl": "Pearl", "ruby": "Ruby", "peridot": "Peridot",
    "sapphire": "Sapphire", "opal": "Opal", "topaz": "Topaz", "turquoise": "Turquoise"
  },
  "seasons": { "spring": "Spring 🌸", "summer": "Summer ☀️", "autumn": "Autumn 🍂", "winter": "Winter ❄️" },
  "weekdays": {
    "monday": "Monday", "tuesday": "Tuesday", "wednesday": "Wednesday", "thursday": "Thursday",
    "friday": "Friday", "saturday": "Saturday", "sunday": "Sunday"
  },
  "scratch": {
    "locked": "Available when the countdown ends",
    "hint": "Shake your phone to reveal your gift! 📳",
    "reveal": "Reveal",
    "permission_denied": "Permission denied — use the Reveal button"
  },
  "form": {
    "name": "Name", "date": "Date of Birth", "message": "Message",
    "photo": "Photo (optional)", "generate": "Generate Link",
    "copy": "Copy Link", "save": "Save", "link_ready": "Your shareable link is ready!",
    "photo_error": "Photo too large (max 2MB)", "copied": "Copied!"
  },
  "saved": { "title": "Saved Birthdays", "empty": "No saved birthdays yet", "delete": "Delete", "open": "Open" },
  "errors": { "invalid_token": "Invalid link — please check the URL" }
}
```

- [ ] **Step 2: Create `src/i18n/locales/it.json`**

```json
{
  "countdown": { "days": "Giorni", "hours": "Ore", "minutes": "Minuti", "seconds": "Secondi" },
  "facts": {
    "title": "Fatti sul compleanno",
    "zodiac": "Segno zodiacale", "chinese_zodiac": "Zodiaco cinese",
    "birthstone": "Pietra portafortuna", "season": "Stagione",
    "days_alive": "Giorni vissuti", "birth_weekday": "Nato/a di"
  },
  "signs": {
    "aries": "Ariete ♈", "taurus": "Toro ♉", "gemini": "Gemelli ♊", "cancer": "Cancro ♋",
    "leo": "Leone ♌", "virgo": "Vergine ♍", "libra": "Bilancia ♎", "scorpio": "Scorpione ♏",
    "sagittarius": "Sagittario ♐", "capricorn": "Capricorno ♑", "aquarius": "Acquario ♒", "pisces": "Pesci ♓"
  },
  "animals": {
    "rat": "Ratto 🐭", "ox": "Bue 🐂", "tiger": "Tigre 🐯", "rabbit": "Coniglio 🐰",
    "dragon": "Drago 🐲", "snake": "Serpente 🐍", "horse": "Cavallo 🐴", "goat": "Capra 🐐",
    "monkey": "Scimmia 🐒", "rooster": "Gallo 🐓", "dog": "Cane 🐕", "pig": "Maiale 🐖"
  },
  "stones": {
    "garnet": "Granato", "amethyst": "Ametista", "aquamarine": "Acquamarina", "diamond": "Diamante",
    "emerald": "Smeraldo", "pearl": "Perla", "ruby": "Rubino", "peridot": "Peridoto",
    "sapphire": "Zaffiro", "opal": "Opale", "topaz": "Topazio", "turquoise": "Turchese"
  },
  "seasons": { "spring": "Primavera 🌸", "summer": "Estate ☀️", "autumn": "Autunno 🍂", "winter": "Inverno ❄️" },
  "weekdays": {
    "monday": "Lunedì", "tuesday": "Martedì", "wednesday": "Mercoledì", "thursday": "Giovedì",
    "friday": "Venerdì", "saturday": "Sabato", "sunday": "Domenica"
  },
  "scratch": {
    "locked": "Disponibile quando il countdown termina",
    "hint": "Agita il telefono per scoprire il tuo regalo! 📳",
    "reveal": "Rivela",
    "permission_denied": "Permesso negato — usa il pulsante Rivela"
  },
  "form": {
    "name": "Nome", "date": "Data di nascita", "message": "Messaggio",
    "photo": "Foto (opzionale)", "generate": "Genera link",
    "copy": "Copia link", "save": "Salva", "link_ready": "Il tuo link condivisibile è pronto!",
    "photo_error": "Foto troppo grande (max 2MB)", "copied": "Copiato!"
  },
  "saved": { "title": "Compleanni salvati", "empty": "Nessun compleanno salvato", "delete": "Elimina", "open": "Apri" },
  "errors": { "invalid_token": "Link non valido — controlla l'URL" }
}
```

- [ ] **Step 3: Create the remaining 10 locale files**

Create `src/i18n/locales/es.json`:
```json
{
  "countdown": { "days": "Días", "hours": "Horas", "minutes": "Minutos", "seconds": "Segundos" },
  "facts": { "title": "Datos del cumpleaños", "zodiac": "Signo del zodiaco", "chinese_zodiac": "Zodiaco chino", "birthstone": "Piedra natal", "season": "Estación", "days_alive": "Días vividos", "birth_weekday": "Nacido/a un" },
  "signs": { "aries": "Aries ♈", "taurus": "Tauro ♉", "gemini": "Géminis ♊", "cancer": "Cáncer ♋", "leo": "Leo ♌", "virgo": "Virgo ♍", "libra": "Libra ♎", "scorpio": "Escorpio ♏", "sagittarius": "Sagitario ♐", "capricorn": "Capricornio ♑", "aquarius": "Acuario ♒", "pisces": "Piscis ♓" },
  "animals": { "rat": "Rata 🐭", "ox": "Buey 🐂", "tiger": "Tigre 🐯", "rabbit": "Conejo 🐰", "dragon": "Dragón 🐲", "snake": "Serpiente 🐍", "horse": "Caballo 🐴", "goat": "Cabra 🐐", "monkey": "Mono 🐒", "rooster": "Gallo 🐓", "dog": "Perro 🐕", "pig": "Cerdo 🐖" },
  "stones": { "garnet": "Granate", "amethyst": "Amatista", "aquamarine": "Aguamarina", "diamond": "Diamante", "emerald": "Esmeralda", "pearl": "Perla", "ruby": "Rubí", "peridot": "Peridoto", "sapphire": "Zafiro", "opal": "Ópalo", "topaz": "Topacio", "turquoise": "Turquesa" },
  "seasons": { "spring": "Primavera 🌸", "summer": "Verano ☀️", "autumn": "Otoño 🍂", "winter": "Invierno ❄️" },
  "weekdays": { "monday": "Lunes", "tuesday": "Martes", "wednesday": "Miércoles", "thursday": "Jueves", "friday": "Viernes", "saturday": "Sábado", "sunday": "Domingo" },
  "scratch": { "locked": "Disponible cuando termine la cuenta atrás", "hint": "¡Agita el teléfono para revelar tu regalo! 📳", "reveal": "Revelar", "permission_denied": "Permiso denegado — usa el botón Revelar" },
  "form": { "name": "Nombre", "date": "Fecha de nacimiento", "message": "Mensaje", "photo": "Foto (opcional)", "generate": "Generar enlace", "copy": "Copiar enlace", "save": "Guardar", "link_ready": "¡Tu enlace para compartir está listo!", "photo_error": "Foto demasiado grande (máx 2MB)", "copied": "¡Copiado!" },
  "saved": { "title": "Cumpleaños guardados", "empty": "No hay cumpleaños guardados", "delete": "Eliminar", "open": "Abrir" },
  "errors": { "invalid_token": "Enlace no válido — comprueba la URL" }
}
```

Create `src/i18n/locales/fr.json`:
```json
{
  "countdown": { "days": "Jours", "hours": "Heures", "minutes": "Minutes", "seconds": "Secondes" },
  "facts": { "title": "Faits d'anniversaire", "zodiac": "Signe du zodiaque", "chinese_zodiac": "Zodiaque chinois", "birthstone": "Pierre de naissance", "season": "Saison", "days_alive": "Jours vécus", "birth_weekday": "Né(e) un" },
  "signs": { "aries": "Bélier ♈", "taurus": "Taureau ♉", "gemini": "Gémeaux ♊", "cancer": "Cancer ♋", "leo": "Lion ♌", "virgo": "Vierge ♍", "libra": "Balance ♎", "scorpio": "Scorpion ♏", "sagittarius": "Sagittaire ♐", "capricorn": "Capricorne ♑", "aquarius": "Verseau ♒", "pisces": "Poissons ♓" },
  "animals": { "rat": "Rat 🐭", "ox": "Bœuf 🐂", "tiger": "Tigre 🐯", "rabbit": "Lapin 🐰", "dragon": "Dragon 🐲", "snake": "Serpent 🐍", "horse": "Cheval 🐴", "goat": "Chèvre 🐐", "monkey": "Singe 🐒", "rooster": "Coq 🐓", "dog": "Chien 🐕", "pig": "Cochon 🐖" },
  "stones": { "garnet": "Grenat", "amethyst": "Améthyste", "aquamarine": "Aigue-marine", "diamond": "Diamant", "emerald": "Émeraude", "pearl": "Perle", "ruby": "Rubis", "peridot": "Péridot", "sapphire": "Saphir", "opal": "Opale", "topaz": "Topaze", "turquoise": "Turquoise" },
  "seasons": { "spring": "Printemps 🌸", "summer": "Été ☀️", "autumn": "Automne 🍂", "winter": "Hiver ❄️" },
  "weekdays": { "monday": "Lundi", "tuesday": "Mardi", "wednesday": "Mercredi", "thursday": "Jeudi", "friday": "Vendredi", "saturday": "Samedi", "sunday": "Dimanche" },
  "scratch": { "locked": "Disponible quand le compte à rebours se termine", "hint": "Secouez votre téléphone pour révéler votre cadeau ! 📳", "reveal": "Révéler", "permission_denied": "Permission refusée — utilisez le bouton Révéler" },
  "form": { "name": "Prénom", "date": "Date de naissance", "message": "Message", "photo": "Photo (facultative)", "generate": "Générer le lien", "copy": "Copier le lien", "save": "Enregistrer", "link_ready": "Votre lien à partager est prêt !", "photo_error": "Photo trop grande (max 2 Mo)", "copied": "Copié !" },
  "saved": { "title": "Anniversaires sauvegardés", "empty": "Aucun anniversaire sauvegardé", "delete": "Supprimer", "open": "Ouvrir" },
  "errors": { "invalid_token": "Lien invalide — vérifiez l'URL" }
}
```

Create `src/i18n/locales/de.json`:
```json
{
  "countdown": { "days": "Tage", "hours": "Stunden", "minutes": "Minuten", "seconds": "Sekunden" },
  "facts": { "title": "Geburtstagsfakten", "zodiac": "Sternzeichen", "chinese_zodiac": "Chinesisches Tierzeichen", "birthstone": "Geburtsstein", "season": "Jahreszeit", "days_alive": "Gelebte Tage", "birth_weekday": "Geboren an einem" },
  "signs": { "aries": "Widder ♈", "taurus": "Stier ♉", "gemini": "Zwillinge ♊", "cancer": "Krebs ♋", "leo": "Löwe ♌", "virgo": "Jungfrau ♍", "libra": "Waage ♎", "scorpio": "Skorpion ♏", "sagittarius": "Schütze ♐", "capricorn": "Steinbock ♑", "aquarius": "Wassermann ♒", "pisces": "Fische ♓" },
  "animals": { "rat": "Ratte 🐭", "ox": "Ochse 🐂", "tiger": "Tiger 🐯", "rabbit": "Hase 🐰", "dragon": "Drache 🐲", "snake": "Schlange 🐍", "horse": "Pferd 🐴", "goat": "Ziege 🐐", "monkey": "Affe 🐒", "rooster": "Hahn 🐓", "dog": "Hund 🐕", "pig": "Schwein 🐖" },
  "stones": { "garnet": "Granat", "amethyst": "Amethyst", "aquamarine": "Aquamarin", "diamond": "Diamant", "emerald": "Smaragd", "pearl": "Perle", "ruby": "Rubin", "peridot": "Peridot", "sapphire": "Saphir", "opal": "Opal", "topaz": "Topas", "turquoise": "Türkis" },
  "seasons": { "spring": "Frühling 🌸", "summer": "Sommer ☀️", "autumn": "Herbst 🍂", "winter": "Winter ❄️" },
  "weekdays": { "monday": "Montag", "tuesday": "Dienstag", "wednesday": "Mittwoch", "thursday": "Donnerstag", "friday": "Freitag", "saturday": "Samstag", "sunday": "Sonntag" },
  "scratch": { "locked": "Verfügbar wenn der Countdown endet", "hint": "Schüttele dein Telefon um dein Geschenk zu enthüllen! 📳", "reveal": "Enthüllen", "permission_denied": "Berechtigung verweigert — nutze den Enthüllen-Button" },
  "form": { "name": "Name", "date": "Geburtsdatum", "message": "Nachricht", "photo": "Foto (optional)", "generate": "Link erstellen", "copy": "Link kopieren", "save": "Speichern", "link_ready": "Dein teilbarer Link ist bereit!", "photo_error": "Foto zu groß (max 2 MB)", "copied": "Kopiert!" },
  "saved": { "title": "Gespeicherte Geburtstage", "empty": "Keine gespeicherten Geburtstage", "delete": "Löschen", "open": "Öffnen" },
  "errors": { "invalid_token": "Ungültiger Link — bitte URL prüfen" }
}
```

Create `src/i18n/locales/pt.json`:
```json
{
  "countdown": { "days": "Dias", "hours": "Horas", "minutes": "Minutos", "seconds": "Segundos" },
  "facts": { "title": "Fatos do aniversário", "zodiac": "Signo do zodíaco", "chinese_zodiac": "Zodíaco chinês", "birthstone": "Pedra natal", "season": "Estação", "days_alive": "Dias vividos", "birth_weekday": "Nascido/a numa" },
  "signs": { "aries": "Áries ♈", "taurus": "Touro ♉", "gemini": "Gêmeos ♊", "cancer": "Câncer ♋", "leo": "Leão ♌", "virgo": "Virgem ♍", "libra": "Libra ♎", "scorpio": "Escorpião ♏", "sagittarius": "Sagitário ♐", "capricorn": "Capricórnio ♑", "aquarius": "Aquário ♒", "pisces": "Peixes ♓" },
  "animals": { "rat": "Rato 🐭", "ox": "Boi 🐂", "tiger": "Tigre 🐯", "rabbit": "Coelho 🐰", "dragon": "Dragão 🐲", "snake": "Cobra 🐍", "horse": "Cavalo 🐴", "goat": "Cabra 🐐", "monkey": "Macaco 🐒", "rooster": "Galo 🐓", "dog": "Cão 🐕", "pig": "Porco 🐖" },
  "stones": { "garnet": "Granada", "amethyst": "Ametista", "aquamarine": "Água-marinha", "diamond": "Diamante", "emerald": "Esmeralda", "pearl": "Pérola", "ruby": "Rubi", "peridot": "Peridoto", "sapphire": "Safira", "opal": "Opala", "topaz": "Topázio", "turquoise": "Turquesa" },
  "seasons": { "spring": "Primavera 🌸", "summer": "Verão ☀️", "autumn": "Outono 🍂", "winter": "Inverno ❄️" },
  "weekdays": { "monday": "Segunda-feira", "tuesday": "Terça-feira", "wednesday": "Quarta-feira", "thursday": "Quinta-feira", "friday": "Sexta-feira", "saturday": "Sábado", "sunday": "Domingo" },
  "scratch": { "locked": "Disponível quando a contagem regressiva terminar", "hint": "Agite o telefone para revelar o seu presente! 📳", "reveal": "Revelar", "permission_denied": "Permissão negada — use o botão Revelar" },
  "form": { "name": "Nome", "date": "Data de nascimento", "message": "Mensagem", "photo": "Foto (opcional)", "generate": "Gerar link", "copy": "Copiar link", "save": "Guardar", "link_ready": "O seu link para partilhar está pronto!", "photo_error": "Foto muito grande (máx 2MB)", "copied": "Copiado!" },
  "saved": { "title": "Aniversários guardados", "empty": "Nenhum aniversário guardado", "delete": "Eliminar", "open": "Abrir" },
  "errors": { "invalid_token": "Link inválido — verifique o URL" }
}
```

Create `src/i18n/locales/ar.json`:
```json
{
  "countdown": { "days": "أيام", "hours": "ساعات", "minutes": "دقائق", "seconds": "ثواني" },
  "facts": { "title": "حقائق عيد الميلاد", "zodiac": "برج الزودياك", "chinese_zodiac": "الزودياك الصيني", "birthstone": "حجر الميلاد", "season": "الموسم", "days_alive": "الأيام المعاشة", "birth_weekday": "وُلد/ت يوم" },
  "signs": { "aries": "الحمل ♈", "taurus": "الثور ♉", "gemini": "الجوزاء ♊", "cancer": "السرطان ♋", "leo": "الأسد ♌", "virgo": "العذراء ♍", "libra": "الميزان ♎", "scorpio": "العقرب ♏", "sagittarius": "القوس ♐", "capricorn": "الجدي ♑", "aquarius": "الدلو ♒", "pisces": "الحوت ♓" },
  "animals": { "rat": "الفأر 🐭", "ox": "الثور 🐂", "tiger": "النمر 🐯", "rabbit": "الأرنب 🐰", "dragon": "التنين 🐲", "snake": "الثعبان 🐍", "horse": "الحصان 🐴", "goat": "الماعز 🐐", "monkey": "القرد 🐒", "rooster": "الديك 🐓", "dog": "الكلب 🐕", "pig": "الخنزير 🐖" },
  "stones": { "garnet": "الياقوت الأحمر", "amethyst": "الجمشت", "aquamarine": "الأكوامارين", "diamond": "الماس", "emerald": "الزمرد", "pearl": "اللؤلؤ", "ruby": "الياقوت", "peridot": "الزبرجد", "sapphire": "الياقوت الأزرق", "opal": "الأوبال", "topaz": "التوباز", "turquoise": "الفيروز" },
  "seasons": { "spring": "الربيع 🌸", "summer": "الصيف ☀️", "autumn": "الخريف 🍂", "winter": "الشتاء ❄️" },
  "weekdays": { "monday": "الاثنين", "tuesday": "الثلاثاء", "wednesday": "الأربعاء", "thursday": "الخميس", "friday": "الجمعة", "saturday": "السبت", "sunday": "الأحد" },
  "scratch": { "locked": "متاح عند انتهاء العد التنازلي", "hint": "هز هاتفك للكشف عن هديتك! 📳", "reveal": "كشف", "permission_denied": "تم رفض الإذن — استخدم زر الكشف" },
  "form": { "name": "الاسم", "date": "تاريخ الميلاد", "message": "رسالة", "photo": "صورة (اختياري)", "generate": "إنشاء رابط", "copy": "نسخ الرابط", "save": "حفظ", "link_ready": "رابطك القابل للمشاركة جاهز!", "photo_error": "الصورة كبيرة جدًا (الحد الأقصى 2 ميجابايت)", "copied": "تم النسخ!" },
  "saved": { "title": "أعياد الميلاد المحفوظة", "empty": "لا توجد أعياد ميلاد محفوظة", "delete": "حذف", "open": "فتح" },
  "errors": { "invalid_token": "رابط غير صالح — يرجى التحقق من URL" }
}
```

Create `src/i18n/locales/zh.json`:
```json
{
  "countdown": { "days": "天", "hours": "小时", "minutes": "分钟", "seconds": "秒" },
  "facts": { "title": "生日趣事", "zodiac": "星座", "chinese_zodiac": "生肖", "birthstone": "诞生石", "season": "季节", "days_alive": "已活天数", "birth_weekday": "出生于" },
  "signs": { "aries": "白羊座 ♈", "taurus": "金牛座 ♉", "gemini": "双子座 ♊", "cancer": "巨蟹座 ♋", "leo": "狮子座 ♌", "virgo": "处女座 ♍", "libra": "天秤座 ♎", "scorpio": "天蝎座 ♏", "sagittarius": "射手座 ♐", "capricorn": "摩羯座 ♑", "aquarius": "水瓶座 ♒", "pisces": "双鱼座 ♓" },
  "animals": { "rat": "鼠 🐭", "ox": "牛 🐂", "tiger": "虎 🐯", "rabbit": "兔 🐰", "dragon": "龙 🐲", "snake": "蛇 🐍", "horse": "马 🐴", "goat": "羊 🐐", "monkey": "猴 🐒", "rooster": "鸡 🐓", "dog": "狗 🐕", "pig": "猪 🐖" },
  "stones": { "garnet": "石榴石", "amethyst": "紫水晶", "aquamarine": "海蓝宝石", "diamond": "钻石", "emerald": "祖母绿", "pearl": "珍珠", "ruby": "红宝石", "peridot": "橄榄石", "sapphire": "蓝宝石", "opal": "蛋白石", "topaz": "黄玉", "turquoise": "绿松石" },
  "seasons": { "spring": "春天 🌸", "summer": "夏天 ☀️", "autumn": "秋天 🍂", "winter": "冬天 ❄️" },
  "weekdays": { "monday": "星期一", "tuesday": "星期二", "wednesday": "星期三", "thursday": "星期四", "friday": "星期五", "saturday": "星期六", "sunday": "星期日" },
  "scratch": { "locked": "倒计时结束后可用", "hint": "摇动手机揭开你的礼物！ 📳", "reveal": "揭开", "permission_denied": "权限被拒绝 — 请使用揭开按钮" },
  "form": { "name": "姓名", "date": "出生日期", "message": "留言", "photo": "照片（可选）", "generate": "生成链接", "copy": "复制链接", "save": "保存", "link_ready": "你的分享链接已准备好！", "photo_error": "照片太大（最大 2MB）", "copied": "已复制！" },
  "saved": { "title": "已保存的生日", "empty": "还没有保存的生日", "delete": "删除", "open": "打开" },
  "errors": { "invalid_token": "无效链接 — 请检查 URL" }
}
```

Create `src/i18n/locales/ja.json`:
```json
{
  "countdown": { "days": "日", "hours": "時間", "minutes": "分", "seconds": "秒" },
  "facts": { "title": "誕生日の豆知識", "zodiac": "星座", "chinese_zodiac": "干支", "birthstone": "誕生石", "season": "季節", "days_alive": "生きた日数", "birth_weekday": "生まれた曜日" },
  "signs": { "aries": "牡羊座 ♈", "taurus": "牡牛座 ♉", "gemini": "双子座 ♊", "cancer": "蟹座 ♋", "leo": "獅子座 ♌", "virgo": "乙女座 ♍", "libra": "天秤座 ♎", "scorpio": "蠍座 ♏", "sagittarius": "射手座 ♐", "capricorn": "山羊座 ♑", "aquarius": "水瓶座 ♒", "pisces": "魚座 ♓" },
  "animals": { "rat": "ネズミ 🐭", "ox": "牛 🐂", "tiger": "虎 🐯", "rabbit": "兎 🐰", "dragon": "龍 🐲", "snake": "蛇 🐍", "horse": "馬 🐴", "goat": "羊 🐐", "monkey": "猿 🐒", "rooster": "鶏 🐓", "dog": "犬 🐕", "pig": "猪 🐖" },
  "stones": { "garnet": "ガーネット", "amethyst": "アメジスト", "aquamarine": "アクアマリン", "diamond": "ダイヤモンド", "emerald": "エメラルド", "pearl": "パール", "ruby": "ルビー", "peridot": "ペリドット", "sapphire": "サファイア", "opal": "オパール", "topaz": "トパーズ", "turquoise": "ターコイズ" },
  "seasons": { "spring": "春 🌸", "summer": "夏 ☀️", "autumn": "秋 🍂", "winter": "冬 ❄️" },
  "weekdays": { "monday": "月曜日", "tuesday": "火曜日", "wednesday": "水曜日", "thursday": "木曜日", "friday": "金曜日", "saturday": "土曜日", "sunday": "日曜日" },
  "scratch": { "locked": "カウントダウンが終わったら使えます", "hint": "スマホを振ってプレゼントを見つけよう！ 📳", "reveal": "公開", "permission_denied": "許可が拒否されました — 公開ボタンを使ってください" },
  "form": { "name": "名前", "date": "生年月日", "message": "メッセージ", "photo": "写真（任意）", "generate": "リンクを生成", "copy": "リンクをコピー", "save": "保存", "link_ready": "共有リンクの準備ができました！", "photo_error": "写真が大きすぎます（最大 2MB）", "copied": "コピーしました！" },
  "saved": { "title": "保存した誕生日", "empty": "まだ保存された誕生日はありません", "delete": "削除", "open": "開く" },
  "errors": { "invalid_token": "無効なリンク — URLを確認してください" }
}
```

Create `src/i18n/locales/ko.json`:
```json
{
  "countdown": { "days": "일", "hours": "시간", "minutes": "분", "seconds": "초" },
  "facts": { "title": "생일 정보", "zodiac": "별자리", "chinese_zodiac": "띠", "birthstone": "탄생석", "season": "계절", "days_alive": "살아온 날수", "birth_weekday": "태어난 요일" },
  "signs": { "aries": "양자리 ♈", "taurus": "황소자리 ♉", "gemini": "쌍둥이자리 ♊", "cancer": "게자리 ♋", "leo": "사자자리 ♌", "virgo": "처녀자리 ♍", "libra": "천칭자리 ♎", "scorpio": "전갈자리 ♏", "sagittarius": "사수자리 ♐", "capricorn": "염소자리 ♑", "aquarius": "물병자리 ♒", "pisces": "물고기자리 ♓" },
  "animals": { "rat": "쥐 🐭", "ox": "소 🐂", "tiger": "호랑이 🐯", "rabbit": "토끼 🐰", "dragon": "용 🐲", "snake": "뱀 🐍", "horse": "말 🐴", "goat": "양 🐐", "monkey": "원숭이 🐒", "rooster": "닭 🐓", "dog": "개 🐕", "pig": "돼지 🐖" },
  "stones": { "garnet": "가넷", "amethyst": "자수정", "aquamarine": "아쿠아마린", "diamond": "다이아몬드", "emerald": "에메랄드", "pearl": "진주", "ruby": "루비", "peridot": "페리도트", "sapphire": "사파이어", "opal": "오팔", "topaz": "토파즈", "turquoise": "터키석" },
  "seasons": { "spring": "봄 🌸", "summer": "여름 ☀️", "autumn": "가을 🍂", "winter": "겨울 ❄️" },
  "weekdays": { "monday": "월요일", "tuesday": "화요일", "wednesday": "수요일", "thursday": "목요일", "friday": "금요일", "saturday": "토요일", "sunday": "일요일" },
  "scratch": { "locked": "카운트다운이 끝나면 이용 가능합니다", "hint": "폰을 흔들어 선물을 확인하세요! 📳", "reveal": "공개", "permission_denied": "권한이 거부되었습니다 — 공개 버튼을 사용하세요" },
  "form": { "name": "이름", "date": "생년월일", "message": "메시지", "photo": "사진 (선택)", "generate": "링크 생성", "copy": "링크 복사", "save": "저장", "link_ready": "공유 링크가 준비되었습니다!", "photo_error": "사진이 너무 큽니다 (최대 2MB)", "copied": "복사됨!" },
  "saved": { "title": "저장된 생일", "empty": "저장된 생일이 없습니다", "delete": "삭제", "open": "열기" },
  "errors": { "invalid_token": "유효하지 않은 링크 — URL을 확인하세요" }
}
```

Create `src/i18n/locales/ru.json`:
```json
{
  "countdown": { "days": "Дней", "hours": "Часов", "minutes": "Минут", "seconds": "Секунд" },
  "facts": { "title": "Факты о дне рождения", "zodiac": "Знак зодиака", "chinese_zodiac": "Китайский зодиак", "birthstone": "Камень-талисман", "season": "Сезон", "days_alive": "Прожитых дней", "birth_weekday": "Родился/ась в" },
  "signs": { "aries": "Овен ♈", "taurus": "Телец ♉", "gemini": "Близнецы ♊", "cancer": "Рак ♋", "leo": "Лев ♌", "virgo": "Дева ♍", "libra": "Весы ♎", "scorpio": "Скорпион ♏", "sagittarius": "Стрелец ♐", "capricorn": "Козерог ♑", "aquarius": "Водолей ♒", "pisces": "Рыбы ♓" },
  "animals": { "rat": "Крыса 🐭", "ox": "Бык 🐂", "tiger": "Тигр 🐯", "rabbit": "Кролик 🐰", "dragon": "Дракон 🐲", "snake": "Змея 🐍", "horse": "Лошадь 🐴", "goat": "Коза 🐐", "monkey": "Обезьяна 🐒", "rooster": "Петух 🐓", "dog": "Собака 🐕", "pig": "Свинья 🐖" },
  "stones": { "garnet": "Гранат", "amethyst": "Аметист", "aquamarine": "Аквамарин", "diamond": "Алмаз", "emerald": "Изумруд", "pearl": "Жемчуг", "ruby": "Рубин", "peridot": "Перидот", "sapphire": "Сапфир", "opal": "Опал", "topaz": "Топаз", "turquoise": "Бирюза" },
  "seasons": { "spring": "Весна 🌸", "summer": "Лето ☀️", "autumn": "Осень 🍂", "winter": "Зима ❄️" },
  "weekdays": { "monday": "Понедельник", "tuesday": "Вторник", "wednesday": "Среда", "thursday": "Четверг", "friday": "Пятница", "saturday": "Суббота", "sunday": "Воскресенье" },
  "scratch": { "locked": "Доступно когда обратный отсчёт завершится", "hint": "Встряхни телефон чтобы открыть подарок! 📳", "reveal": "Открыть", "permission_denied": "Разрешение отклонено — используйте кнопку Открыть" },
  "form": { "name": "Имя", "date": "Дата рождения", "message": "Сообщение", "photo": "Фото (необязательно)", "generate": "Создать ссылку", "copy": "Копировать ссылку", "save": "Сохранить", "link_ready": "Ваша ссылка для публикации готова!", "photo_error": "Фото слишком большое (макс 2 МБ)", "copied": "Скопировано!" },
  "saved": { "title": "Сохранённые дни рождения", "empty": "Нет сохранённых дней рождения", "delete": "Удалить", "open": "Открыть" },
  "errors": { "invalid_token": "Недействительная ссылка — проверьте URL" }
}
```

Create `src/i18n/locales/ca.json`:
```json
{
  "countdown": { "days": "Dies", "hours": "Hores", "minutes": "Minuts", "seconds": "Segons" },
  "facts": { "title": "Fets de l'aniversari", "zodiac": "Signe del zodíac", "chinese_zodiac": "Zodíac xinès", "birthstone": "Pedra natal", "season": "Estació", "days_alive": "Dies viscuts", "birth_weekday": "Nascut/da un" },
  "signs": { "aries": "Àries ♈", "taurus": "Taure ♉", "gemini": "Bessons ♊", "cancer": "Cranc ♋", "leo": "Lleó ♌", "virgo": "Verge ♍", "libra": "Balança ♎", "scorpio": "Escorpió ♏", "sagittarius": "Sagitari ♐", "capricorn": "Capricorn ♑", "aquarius": "Aquari ♒", "pisces": "Peixos ♓" },
  "animals": { "rat": "Rata 🐭", "ox": "Bou 🐂", "tiger": "Tigre 🐯", "rabbit": "Conill 🐰", "dragon": "Drac 🐲", "snake": "Serp 🐍", "horse": "Cavall 🐴", "goat": "Cabra 🐐", "monkey": "Mico 🐒", "rooster": "Gall 🐓", "dog": "Gos 🐕", "pig": "Porc 🐖" },
  "stones": { "garnet": "Granat", "amethyst": "Ametista", "aquamarine": "Aiguamarina", "diamond": "Diamant", "emerald": "Maragda", "pearl": "Perla", "ruby": "Robí", "peridot": "Peridot", "sapphire": "Safir", "opal": "Òpal", "topaz": "Topazi", "turquoise": "Turquesa" },
  "seasons": { "spring": "Primavera 🌸", "summer": "Estiu ☀️", "autumn": "Tardor 🍂", "winter": "Hivern ❄️" },
  "weekdays": { "monday": "Dilluns", "tuesday": "Dimarts", "wednesday": "Dimecres", "thursday": "Dijous", "friday": "Divendres", "saturday": "Dissabte", "sunday": "Diumenge" },
  "scratch": { "locked": "Disponible quan acabi el compte enrere", "hint": "Agita el telèfon per descobrir el teu regal! 📳", "reveal": "Revelar", "permission_denied": "Permís denegat — usa el botó Revelar" },
  "form": { "name": "Nom", "date": "Data de naixement", "message": "Missatge", "photo": "Foto (opcional)", "generate": "Generar enllaç", "copy": "Copiar enllaç", "save": "Desar", "link_ready": "El teu enllaç per compartir està llest!", "photo_error": "Foto massa gran (màx 2MB)", "copied": "Copiat!" },
  "saved": { "title": "Aniversaris desats", "empty": "No hi ha aniversaris desats", "delete": "Eliminar", "open": "Obrir" },
  "errors": { "invalid_token": "Enllaç no vàlid — comprova l'URL" }
}
```

- [ ] **Step 4: Create `src/i18n/index.ts`**

```ts
import { createI18n } from 'vue-i18n'
import en from './locales/en.json'
import it from './locales/it.json'
import es from './locales/es.json'
import fr from './locales/fr.json'
import de from './locales/de.json'
import pt from './locales/pt.json'
import ar from './locales/ar.json'
import zh from './locales/zh.json'
import ja from './locales/ja.json'
import ko from './locales/ko.json'
import ru from './locales/ru.json'
import ca from './locales/ca.json'

const STORAGE_KEY = 'mbc-locale'

function detectLocale(): string {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved) return saved
  const lang = navigator.language.split('-')[0]
  const supported = ['en','it','es','fr','de','pt','ar','zh','ja','ko','ru','ca']
  return supported.includes(lang) ? lang : 'en'
}

export const i18n = createI18n({
  legacy: false,
  locale: detectLocale(),
  fallbackLocale: 'en',
  messages: { en, it, es, fr, de, pt, ar, zh, ja, ko, ru, ca },
})

export function setLocale(lang: string) {
  (i18n.global.locale as any).value = lang
  localStorage.setItem(STORAGE_KEY, lang)
}

export const SUPPORTED_LOCALES = [
  { code: 'en', label: 'English' },
  { code: 'it', label: 'Italiano' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'pt', label: 'Português' },
  { code: 'ar', label: 'العربية' },
  { code: 'zh', label: '中文' },
  { code: 'ja', label: '日本語' },
  { code: 'ko', label: '한국어' },
  { code: 'ru', label: 'Русский' },
  { code: 'ca', label: 'Català' },
]
```

- [ ] **Step 5: Commit**

```bash
git add src/i18n/
git commit -m "feat: add vue-i18n with 12 locale files (EN, IT, ES, FR, DE, PT, AR, ZH, JA, KO, RU, CA)"
```

---

## Task 9: Router setup

**Files:**
- Create: `src/router/index.ts`

- [ ] **Step 1: Create `src/router/index.ts`**

```ts
import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import BirthdayView from '@/views/BirthdayView.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: HomeView },
    { path: '/b/:token', component: BirthdayView, props: true },
  ],
})
```

**Note:** `createWebHistory` requires a server that redirects 404s to `index.html`. In Vite dev server this works automatically. For production add to `vite.config.ts`:
```ts
// inside defineConfig:
// preview: { historyApiFallback: true }
```

- [ ] **Step 2: Update `src/main.ts`**

```ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { i18n } from './i18n'

createApp(App)
  .use(createPinia())
  .use(router)
  .use(i18n)
  .mount('#app')
```

- [ ] **Step 3: Replace `src/App.vue`**

```vue
<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <RouterView />
</template>
```

- [ ] **Step 4: Verify dev server starts**

```bash
npm run dev
```
Expected: app loads at `http://localhost:5173`, no console errors.

- [ ] **Step 5: Commit**

```bash
git add src/router/index.ts src/main.ts src/App.vue
git commit -m "feat: add vue-router with / and /b/:token routes"
```

---

## Task 10: `LanguageSwitcher.vue`

**Files:**
- Create: `src/components/LanguageSwitcher.vue`

- [ ] **Step 1: Create `src/components/LanguageSwitcher.vue`**

```vue
<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { SUPPORTED_LOCALES, setLocale } from '@/i18n'

const { locale } = useI18n()

function onChange(e: Event) {
  setLocale((e.target as HTMLSelectElement).value)
}
</script>

<template>
  <select :value="locale" @change="onChange" aria-label="Language">
    <option v-for="loc in SUPPORTED_LOCALES" :key="loc.code" :value="loc.code">
      {{ loc.label }}
    </option>
  </select>
</template>
```

- [ ] **Step 2: Commit**

```bash
git add src/components/LanguageSwitcher.vue
git commit -m "feat: add LanguageSwitcher component"
```

---

## Task 11: `HomeView.vue`

**Files:**
- Create: `src/views/HomeView.vue`
- Create: `src/views/__tests__/HomeView.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import { createRouter, createMemoryHistory } from 'vue-router'
import HomeView from '../HomeView.vue'
import en from '@/i18n/locales/en.json'

function makeWrapper() {
  setActivePinia(createPinia())
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: HomeView }] })
  return mount(HomeView, { global: { plugins: [i18n, router, createPinia()] } })
}

describe('HomeView', () => {
  it('renders name input', () => {
    const w = makeWrapper()
    expect(w.find('input[data-testid="input-name"]').exists()).toBe(true)
  })

  it('renders date input', () => {
    const w = makeWrapper()
    expect(w.find('input[data-testid="input-date"]').exists()).toBe(true)
  })

  it('renders message textarea', () => {
    const w = makeWrapper()
    expect(w.find('textarea[data-testid="input-message"]').exists()).toBe(true)
  })

  it('generate button is disabled when form is empty', () => {
    const w = makeWrapper()
    expect(w.find('button[data-testid="btn-generate"]').attributes('disabled')).toBeDefined()
  })

  it('generate button enabled when name and date are filled', async () => {
    const w = makeWrapper()
    await w.find('input[data-testid="input-name"]').setValue('Anna')
    await w.find('input[data-testid="input-date"]').setValue('2006-12-11')
    await w.find('textarea[data-testid="input-message"]').setValue('Buon compleanno!')
    expect(w.find('button[data-testid="btn-generate"]').attributes('disabled')).toBeUndefined()
  })
})
```

- [ ] **Step 2: Run — confirm FAIL**

```bash
npm run test:run -- src/views/__tests__/HomeView.test.ts
```

- [ ] **Step 3: Create `src/views/HomeView.vue`**

```vue
<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTokenCodec } from '@/composables/useTokenCodec'
import { useBirthdayStore } from '@/stores/birthdayStore'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'
import SavedBirthdays from '@/components/SavedBirthdays.vue'

const { t } = useI18n()
const { encode, compressPhoto } = useTokenCodec()
const store = useBirthdayStore()

const name = ref('')
const birthdate = ref('')
const message = ref('')
const photoFile = ref<File | null>(null)
const generatedLink = ref('')
const copied = ref(false)
const photoError = ref('')

const isValid = computed(() =>
  name.value.trim() !== '' && birthdate.value !== '' && message.value.trim() !== ''
)

async function onPhotoChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (file.size > 2 * 1024 * 1024) {
    photoError.value = t('form.photo_error')
    return
  }
  photoError.value = ''
  photoFile.value = file
}

async function generate() {
  let photo: string | undefined
  if (photoFile.value) photo = await compressPhoto(photoFile.value)

  const payload = {
    name: name.value.trim(),
    birthdate: birthdate.value,
    message: message.value.trim(),
    ...(photo ? { photo } : {}),
  }
  const token = encode(payload)
  generatedLink.value = `${window.location.origin}/b/${token}`
}

async function copyLink() {
  await navigator.clipboard.writeText(generatedLink.value)
  copied.value = true
  setTimeout(() => (copied.value = false), 2000)
}

function saveLink() {
  const label = `${name.value} — ${birthdate.value}`
  const token = generatedLink.value.split('/b/')[1]
  store.add(label, token)
}
</script>

<template>
  <div>
    <LanguageSwitcher />

    <form @submit.prevent="generate">
      <input
        data-testid="input-name"
        v-model="name"
        type="text"
        :placeholder="t('form.name')"
        required
      />
      <input
        data-testid="input-date"
        v-model="birthdate"
        type="date"
        required
      />
      <textarea
        data-testid="input-message"
        v-model="message"
        :placeholder="t('form.message')"
        required
      />
      <input type="file" accept="image/*" @change="onPhotoChange" />
      <span v-if="photoError">{{ photoError }}</span>

      <button data-testid="btn-generate" type="submit" :disabled="!isValid || undefined">
        {{ t('form.generate') }}
      </button>
    </form>

    <div v-if="generatedLink">
      <p>{{ t('form.link_ready') }}</p>
      <input type="text" readonly :value="generatedLink" />
      <button @click="copyLink">{{ copied ? t('form.copied') : t('form.copy') }}</button>
      <button @click="saveLink">{{ t('form.save') }}</button>
    </div>

    <SavedBirthdays />
  </div>
</template>
```

- [ ] **Step 4: Run — confirm PASS**

```bash
npm run test:run -- src/views/__tests__/HomeView.test.ts
```
Expected: `5 passed`

- [ ] **Step 5: Commit**

```bash
git add src/views/HomeView.vue src/views/__tests__/HomeView.test.ts
git commit -m "feat: add HomeView with form, link generation, and copy/save"
```

---

## Task 12: `SavedBirthdays.vue`

**Files:**
- Create: `src/components/SavedBirthdays.vue`

- [ ] **Step 1: Create `src/components/SavedBirthdays.vue`**

```vue
<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useBirthdayStore } from '@/stores/birthdayStore'

const { t } = useI18n()
const store = useBirthdayStore()
const router = useRouter()

function open(token: string) {
  router.push(`/b/${token}`)
}
</script>

<template>
  <section>
    <h2>{{ t('saved.title') }}</h2>
    <p v-if="store.saved.length === 0">{{ t('saved.empty') }}</p>
    <ul v-else>
      <li v-for="item in store.saved" :key="item.token">
        <span>{{ item.label }}</span>
        <button @click="open(item.token)">{{ t('saved.open') }}</button>
        <button @click="store.remove(item.token)">{{ t('saved.delete') }}</button>
      </li>
    </ul>
  </section>
</template>
```

- [ ] **Step 2: Commit**

```bash
git add src/components/SavedBirthdays.vue
git commit -m "feat: add SavedBirthdays component"
```

---

## Task 13: `CountdownTimer.vue`

**Files:**
- Create: `src/components/CountdownTimer.vue`
- Create: `src/components/__tests__/CountdownTimer.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import CountdownTimer from '../CountdownTimer.vue'
import en from '@/i18n/locales/en.json'

const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })

describe('CountdownTimer', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('renders days/hours/minutes/seconds labels', () => {
    vi.setSystemTime(new Date('2026-01-01'))
    const w = mount(CountdownTimer, {
      props: { birthdate: '2006-12-11' },
      global: { plugins: [i18n] },
    })
    expect(w.text()).toContain('Days')
    expect(w.text()).toContain('Hours')
    expect(w.text()).toContain('Minutes')
    expect(w.text()).toContain('Seconds')
  })

  it('emits countdown-over when isOver becomes true', async () => {
    vi.setSystemTime(new Date('2026-12-11T00:00:01'))
    const w = mount(CountdownTimer, {
      props: { birthdate: '2026-12-11' },
      global: { plugins: [i18n] },
    })
    // tick 2 seconds so timer fires and detects isOver
    vi.advanceTimersByTime(2000)
    await w.vm.$nextTick()
    expect(w.emitted('countdown-over')).toBeTruthy()
  })
})
```

- [ ] **Step 2: Run — confirm FAIL**

```bash
npm run test:run -- src/components/__tests__/CountdownTimer.test.ts
```

- [ ] **Step 3: Create `src/components/CountdownTimer.vue`**

```vue
<script setup lang="ts">
import { watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCountdown } from '@/composables/useCountdown'

const props = defineProps<{ birthdate: string }>()
const emit = defineEmits<{ (e: 'countdown-over'): void }>()

const { t } = useI18n()
const { state } = useCountdown(props.birthdate)

watch(() => state.isOver, (over) => {
  if (over) emit('countdown-over')
})
</script>

<template>
  <div data-testid="countdown-timer">
    <div>
      <span>{{ state.days }}</span>
      <span>{{ t('countdown.days') }}</span>
    </div>
    <div>
      <span>{{ state.hours }}</span>
      <span>{{ t('countdown.hours') }}</span>
    </div>
    <div>
      <span>{{ state.minutes }}</span>
      <span>{{ t('countdown.minutes') }}</span>
    </div>
    <div>
      <span>{{ state.seconds }}</span>
      <span>{{ t('countdown.seconds') }}</span>
    </div>
  </div>
</template>
```

- [ ] **Step 4: Run — confirm PASS**

```bash
npm run test:run -- src/components/__tests__/CountdownTimer.test.ts
```
Expected: `2 passed`

- [ ] **Step 5: Commit**

```bash
git add src/components/CountdownTimer.vue src/components/__tests__/CountdownTimer.test.ts
git commit -m "feat: add CountdownTimer component with countdown-over emit"
```

---

## Task 14: `BirthdayFacts.vue`

**Files:**
- Create: `src/components/BirthdayFacts.vue`

- [ ] **Step 1: Create `src/components/BirthdayFacts.vue`**

```vue
<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useBirthdayFacts } from '@/composables/useBirthdayFacts'

const props = defineProps<{ birthdate: string }>()
const { t } = useI18n()
const { facts } = useBirthdayFacts(props.birthdate)
</script>

<template>
  <section data-testid="birthday-facts">
    <h2>{{ t('facts.title') }}</h2>
    <ul>
      <li>
        <span>{{ t('facts.zodiac') }}</span>
        <span>{{ t(`signs.${facts.zodiacKey}`) }}</span>
      </li>
      <li>
        <span>{{ t('facts.chinese_zodiac') }}</span>
        <span>{{ t(`animals.${facts.chineseZodiacKey}`) }}</span>
      </li>
      <li>
        <span>{{ t('facts.birthstone') }}</span>
        <span>{{ t(`stones.${facts.birthstoneKey}`) }}</span>
      </li>
      <li>
        <span>{{ t('facts.season') }}</span>
        <span>{{ t(`seasons.${facts.seasonKey}`) }}</span>
      </li>
      <li>
        <span>{{ t('facts.days_alive') }}</span>
        <span>{{ facts.daysAlive.toLocaleString() }}</span>
      </li>
      <li>
        <span>{{ t('facts.birth_weekday') }}</span>
        <span>{{ t(`weekdays.${facts.weekdayKey}`) }}</span>
      </li>
    </ul>
  </section>
</template>
```

- [ ] **Step 2: Commit**

```bash
git add src/components/BirthdayFacts.vue
git commit -m "feat: add BirthdayFacts component"
```

---

## Task 15: `BirthdayAnimation.vue` (placeholder)

**Files:**
- Create: `src/components/BirthdayAnimation.vue`

- [ ] **Step 1: Create placeholder**

```vue
<script setup lang="ts">
defineProps<{ name: string }>()
</script>

<template>
  <!-- WIP: animation to be defined — receives name prop for personalization -->
  <div data-testid="birthday-animation" />
</template>
```

- [ ] **Step 2: Commit**

```bash
git add src/components/BirthdayAnimation.vue
git commit -m "feat: add BirthdayAnimation placeholder (WIP)"
```

---

## Task 16: `ScratchCard.vue`

**Files:**
- Create: `src/components/ScratchCard.vue`
- Create: `src/components/__tests__/ScratchCard.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import ScratchCard from '../ScratchCard.vue'
import en from '@/i18n/locales/en.json'

const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })

describe('ScratchCard', () => {
  it('shows locked state when unlocked=false', () => {
    const w = mount(ScratchCard, {
      props: { message: 'Hello!', photo: null, unlocked: false },
      global: { plugins: [i18n] },
    })
    expect(w.text()).toContain('Available when the countdown ends')
  })

  it('shows hint when unlocked=true', () => {
    const w = mount(ScratchCard, {
      props: { message: 'Hello!', photo: null, unlocked: true },
      global: { plugins: [i18n] },
    })
    expect(w.text()).toContain('Shake your phone')
  })

  it('shows reveal button when unlocked=true (desktop fallback)', () => {
    const w = mount(ScratchCard, {
      props: { message: 'Hello!', photo: null, unlocked: true },
      global: { plugins: [i18n] },
    })
    expect(w.find('button[data-testid="btn-reveal"]').exists()).toBe(true)
  })

  it('reveals message after clicking reveal button', async () => {
    const w = mount(ScratchCard, {
      props: { message: 'Hello!', photo: null, unlocked: true },
      global: { plugins: [i18n] },
    })
    await w.find('button[data-testid="btn-reveal"]').trigger('click')
    expect(w.text()).toContain('Hello!')
  })
})
```

- [ ] **Step 2: Run — confirm FAIL**

```bash
npm run test:run -- src/components/__tests__/ScratchCard.test.ts
```

- [ ] **Step 3: Create `src/components/ScratchCard.vue`**

```vue
<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useDeviceShake } from '@/composables/useDeviceShake'

const props = defineProps<{
  message: string
  photo: string | null
  unlocked: boolean
}>()

const { t } = useI18n()
const { onShake, requestPermissionAndStart, cleanup } = useDeviceShake()

const revealed = ref(false)
const permissionDenied = ref(false)
const hasDeviceMotion = ref(typeof DeviceMotionEvent !== 'undefined')

function reveal() {
  revealed.value = true
}

onShake(reveal)

watch(() => props.unlocked, async (unlocked) => {
  if (!unlocked) return
  if (!hasDeviceMotion.value) return
  const granted = await requestPermissionAndStart()
  if (!granted) permissionDenied.value = true
})

onUnmounted(cleanup)
</script>

<template>
  <div data-testid="scratch-card">
    <!-- Locked -->
    <div v-if="!unlocked">
      <span>🔒</span>
      <p>{{ t('scratch.locked') }}</p>
    </div>

    <!-- Unlocked but not revealed -->
    <div v-else-if="!revealed">
      <p>{{ t('scratch.hint') }}</p>
      <p v-if="permissionDenied">{{ t('scratch.permission_denied') }}</p>
      <button data-testid="btn-reveal" @click="reveal">
        {{ t('scratch.reveal') }}
      </button>
    </div>

    <!-- Revealed -->
    <div v-else>
      <p>{{ message }}</p>
      <img v-if="photo" :src="photo" alt="" />
    </div>
  </div>
</template>
```

- [ ] **Step 4: Run — confirm PASS**

```bash
npm run test:run -- src/components/__tests__/ScratchCard.test.ts
```
Expected: `4 passed`

- [ ] **Step 5: Commit**

```bash
git add src/components/ScratchCard.vue src/components/__tests__/ScratchCard.test.ts
git commit -m "feat: add ScratchCard with shake-to-reveal and desktop fallback"
```

---

## Task 17: `BirthdayView.vue`

**Files:**
- Create: `src/views/BirthdayView.vue`
- Create: `src/views/__tests__/BirthdayView.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia } from 'pinia'
import BirthdayView from '../BirthdayView.vue'
import en from '@/i18n/locales/en.json'
import { useTokenCodec } from '@/composables/useTokenCodec'

const { encode } = useTokenCodec()
const validToken = encode({ name: 'Anna', birthdate: '2006-12-11', message: 'Happy!' })

function makeWrapper(token: string) {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/b/:token', component: BirthdayView, props: true }],
  })
  return mount(BirthdayView, {
    props: { token },
    global: { plugins: [i18n, router, createPinia()] },
  })
}

describe('BirthdayView', () => {
  it('renders name from token', async () => {
    const w = makeWrapper(validToken)
    await flushPromises()
    expect(w.text()).toContain('Anna')
  })

  it('renders countdown timer', async () => {
    const w = makeWrapper(validToken)
    await flushPromises()
    expect(w.find('[data-testid="countdown-timer"]').exists()).toBe(true)
  })

  it('renders birthday facts', async () => {
    const w = makeWrapper(validToken)
    await flushPromises()
    expect(w.find('[data-testid="birthday-facts"]').exists()).toBe(true)
  })

  it('renders scratch card', async () => {
    const w = makeWrapper(validToken)
    await flushPromises()
    expect(w.find('[data-testid="scratch-card"]').exists()).toBe(true)
  })

  it('shows error message for invalid token', async () => {
    const w = makeWrapper('invalid-token!!')
    await flushPromises()
    expect(w.text()).toContain('Invalid link')
  })
})
```

- [ ] **Step 2: Run — confirm FAIL**

```bash
npm run test:run -- src/views/__tests__/BirthdayView.test.ts
```

- [ ] **Step 3: Create `src/views/BirthdayView.vue`**

```vue
<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useTokenCodec } from '@/composables/useTokenCodec'
import type { BirthdayPayload } from '@/types/birthday'
import CountdownTimer from '@/components/CountdownTimer.vue'
import BirthdayFacts from '@/components/BirthdayFacts.vue'
import BirthdayAnimation from '@/components/BirthdayAnimation.vue'
import ScratchCard from '@/components/ScratchCard.vue'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'

const props = defineProps<{ token: string }>()

const { t } = useI18n()
const router = useRouter()
const { decode } = useTokenCodec()

const payload = ref<BirthdayPayload | null>(null)
const error = ref(false)
const scratchUnlocked = ref(false)

onMounted(() => {
  const result = decode(props.token)
  if (!result) {
    error.value = true
    return
  }
  payload.value = result
})

function onCountdownOver() {
  scratchUnlocked.value = true
}
</script>

<template>
  <div>
    <LanguageSwitcher />

    <div v-if="error">
      <p>{{ t('errors.invalid_token') }}</p>
      <button @click="router.push('/')">← Home</button>
    </div>

    <template v-else-if="payload">
      <h1>{{ payload.name }}</h1>

      <CountdownTimer
        :birthdate="payload.birthdate"
        @countdown-over="onCountdownOver"
      />

      <BirthdayAnimation :name="payload.name" />

      <BirthdayFacts :birthdate="payload.birthdate" />

      <ScratchCard
        :message="payload.message"
        :photo="payload.photo ?? null"
        :unlocked="scratchUnlocked"
      />
    </template>
  </div>
</template>
```

- [ ] **Step 4: Run — confirm PASS**

```bash
npm run test:run -- src/views/__tests__/BirthdayView.test.ts
```
Expected: `5 passed`

- [ ] **Step 5: Run all tests**

```bash
npm run test:run
```
Expected: all tests pass, no failures.

- [ ] **Step 6: Commit**

```bash
git add src/views/BirthdayView.vue src/views/__tests__/BirthdayView.test.ts
git commit -m "feat: add BirthdayView — read-only countdown page"
```

---

## Task 18: Final verification

- [ ] **Step 1: Run all tests**

```bash
npm run test:run
```
Expected: all suites green.

- [ ] **Step 2: Start dev server and verify manually**

```bash
npm run dev
```

Manual checks:
1. Open `http://localhost:5173` → form renders
2. Fill name + date + message → "Generate Link" button activates
3. Click Generate → link appears (long Base64 URL, no readable params)
4. Click Copy → link copied to clipboard
5. Open link in new tab → birthday view renders with name, countdown, facts, locked scratch card
6. Switch language via dropdown → labels update instantly
7. Save a birthday → appears in Saved Birthdays list
8. Delete from list → removed

- [ ] **Step 3: Verify `.gitignore` excludes brainstorm files**

Add to `.gitignore` if not present:
```
.superpowers/
```

- [ ] **Step 4: Final commit**

```bash
git add .gitignore
git commit -m "chore: exclude .superpowers/ from git"
```

---

## Spec coverage check

| Requirement | Covered by |
|---|---|
| Countdown live (days/hours/min/sec) | Task 5, 13 |
| Birthday facts (zodiac, birthstone, etc.) | Task 4, 14 |
| URL condivisibile con dati codificati | Task 3, 11 |
| Salvataggio in localStorage | Task 7, 12 |
| Multilingua 12 lingue | Task 8, 10 |
| Gratta e vinci sbloccabile con shake | Task 6, 16 |
| Fallback desktop per shake | Task 16 |
| Gestione token malformato | Task 17 |
| Foto compressa nel token | Task 3 (compressPhoto) |
| Foto troppo grande → errore | Task 11 |
| iOS DeviceMotion permission | Task 6 |
