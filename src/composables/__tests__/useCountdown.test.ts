import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useCountdown } from '../useCountdown'

describe('useCountdown', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('returns isOver=true when birthday is today at midnight', () => {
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
    vi.setSystemTime(new Date('2026-12-15T12:00:00'))
    const { state, cleanup } = useCountdown('2006-12-11')
    expect(state.days).toBeGreaterThan(300)
    cleanup()
  })

  it('when time provided, isOver=false if birthday is today but time is in the future', () => {
    vi.setSystemTime(new Date('2026-12-11T09:00:00'))
    const { state, cleanup } = useCountdown('2006-12-11', '10:00')
    expect(state.isOver).toBe(false)
    expect(state.hours).toBe(1)
    cleanup()
  })

  it('when time provided, isOver=true once that time has passed today', () => {
    vi.setSystemTime(new Date('2026-12-11T11:00:00'))
    const { state, cleanup } = useCountdown('2006-12-11', '10:00')
    expect(state.isOver).toBe(true)
    cleanup()
  })

  it('leap year birthday in a leap year counts down to Feb 29', () => {
    vi.setSystemTime(new Date('2028-01-01T00:00:00'))
    const { state, cleanup } = useCountdown('2000-02-29')
    // From Jan 1 2028 to Feb 29 2028 = 59 days
    expect(state.days).toBe(59)
    expect(state.isOver).toBe(false)
    cleanup()
  })

  it('leap year birthday in a non-leap year overflows to Mar 1', () => {
    // JS: new Date(2026, 1, 29) = Mar 1 2026 — the countdown targets that day
    vi.setSystemTime(new Date('2026-01-01T00:00:00'))
    const { state, cleanup } = useCountdown('2000-02-29')
    // From Jan 1 2026 to Mar 1 2026 = 59 days
    expect(state.days).toBe(59)
    expect(state.isOver).toBe(false)
    cleanup()
  })

  it('interval stops ticking once isOver=true', () => {
    vi.setSystemTime(new Date('2026-12-11T00:00:00'))
    const { state, cleanup } = useCountdown('2006-12-11')
    expect(state.isOver).toBe(true)
    // Advance 5 seconds — interval should not cause any re-computation
    vi.advanceTimersByTime(5000)
    expect(state.isOver).toBe(true)
    cleanup()
  })

})
