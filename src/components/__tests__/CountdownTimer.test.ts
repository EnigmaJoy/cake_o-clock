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
    expect(w.text()).toContain('days')
    expect(w.text()).toContain('hours')
    expect(w.text()).toContain('minutes')
    expect(w.text()).toContain('seconds')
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

  it('does not emit countdown-over when time is in the future on birthday', async () => {
    // Birthday is today, but time is 2 hours ahead → still counting down
    vi.setSystemTime(new Date('2026-12-11T08:00:00'))
    const w = mount(CountdownTimer, {
      props: { birthdate: '2026-12-11', time: '10:00' },
      global: { plugins: [i18n] },
    })
    vi.advanceTimersByTime(2000)
    await w.vm.$nextTick()
    expect(w.emitted('countdown-over')).toBeFalsy()
  })
})
