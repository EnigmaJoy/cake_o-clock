import { reactive, onUnmounted } from 'vue'
import type { CountdownResult } from '@/types/birthday'

function getNextBirthday(birthdate: string, time?: string): Date {
  const now = new Date()
  const birth = new Date(birthdate)
  const [h, m] = time ? time.split(':').map(Number) : [0, 0]
  const next = new Date(now.getFullYear(), birth.getUTCMonth(), birth.getUTCDate(), h, m, 0, 0)
  // Only advance to next year when the birthday date itself is strictly in the past
  // (i.e. the calendar date has passed, not just the time-of-day).
  // If today IS the birthday but the time has already passed, leave `next` as-is so
  // computeDiff sees diff <= 0 and returns isOver: true.
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  const nextMidnight  = new Date(now.getFullYear(), birth.getUTCMonth(), birth.getUTCDate(), 0, 0, 0, 0)
  if (nextMidnight.getTime() < todayMidnight.getTime()) next.setFullYear(now.getFullYear() + 1)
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

export function useCountdown(birthdate: string, time?: string) {
  const target = getNextBirthday(birthdate, time)
  const state = reactive<CountdownResult>(computeDiff(target))

  const timer = setInterval(() => {
    if (state.isOver) { clearInterval(timer); return }
    const result = computeDiff(target)
    Object.assign(state, result)
    if (state.isOver) clearInterval(timer)
  }, 1000)

  function cleanup() { clearInterval(timer) }
  onUnmounted(cleanup)

  return { state, cleanup }
}
