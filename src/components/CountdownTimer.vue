<script setup lang="ts">
import { watch, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCountdown } from '@/composables/useCountdown'

const props = defineProps<{ birthdate: string; time?: string }>()
const emit = defineEmits<{ (e: 'countdown-over'): void }>()

const { t } = useI18n()
const { state } = useCountdown(props.birthdate, props.time)

const birth = new Date(props.birthdate)
function isBirthdayToday() {
  const n = new Date()
  return n.getMonth() === birth.getUTCMonth() && n.getDate() === birth.getUTCDate()
}

watch(() => state.isOver, (over) => {
  if (over) emit('countdown-over')
})

onMounted(() => {
  if (state.isOver || (isBirthdayToday() && !props.time)) emit('countdown-over')
})
</script>

<template>
  <div data-testid="countdown-timer" class="countdown-timer">
    <div class="unit days">
      <span class="number">{{ state.days }}</span>
      <span class="label">{{ t('countdown.days') }}</span>
    </div>
    <div class="unit hours">
      <span class="number">{{ state.hours }}</span>
      <span class="label">{{ t('countdown.hours') }}</span>
    </div>
    <div class="unit minutes">
      <span class="number">{{ state.minutes }}</span>
      <span class="label">{{ t('countdown.minutes') }}</span>
    </div>
    <div class="unit seconds">
      <span class="number">{{ state.seconds }}</span>
      <span class="label">{{ t('countdown.seconds') }}</span>
    </div>
  </div>
</template>

<style scoped>
.countdown-timer {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  max-width: 520px;
}
.unit {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.number {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-family: var(--font-heading);
  font-size: clamp(28px, 10cqi, 56px);
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.unit.days .number    { background: var(--color-accent); color: var(--color-bg); }
.unit.hours .number   { background: var(--color-accent-2); color: var(--color-bg); }
.unit.minutes .number { background: var(--color-surface); color: var(--color-text); }
.unit.seconds .number { background: var(--color-neutral-100); color: var(--color-accent-700); }
.label {
  font-size: 13px;
  color: var(--color-neutral-700);
}
</style>
