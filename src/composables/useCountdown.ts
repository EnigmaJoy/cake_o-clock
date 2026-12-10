import { reactive, onUnmounted } from 'vue'
import type { CountdownResult } from '@/types/birthday'

function getNextBirthday(birthdate: string): Date {
  const now = new Date()
  const birth = new Date(birthdate)
  const next = new Date(now.getFullYear(), birth.getUTCMonth(), birth.getUTCDate(), 0, 0, 0, 0)
  // If birthday was strictly before now (not at midnight today), push to next year
  if (next.getTime() < now.getTime()) next.setFullYear(now.getFullYear() + 1)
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
