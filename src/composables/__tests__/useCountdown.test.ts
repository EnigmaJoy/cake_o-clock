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

  it('without time, isOver=true at midnight on birthday', () => {
    vi.setSystemTime(new Date('2026-12-11T00:00:00'))
    const { state, cleanup } = useCountdown('2006-12-11')
    expect(state.isOver).toBe(true)
    cleanup()
  })
})
