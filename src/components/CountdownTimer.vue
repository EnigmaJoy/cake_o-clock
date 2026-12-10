<script setup lang="ts">
import { watch, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCountdown } from '@/composables/useCountdown'

const props = defineProps<{ birthdate: string }>()
const emit = defineEmits<{ (e: 'countdown-over'): void }>()

const { t } = useI18n()
const { state } = useCountdown(props.birthdate)

function isBirthdayToday(): boolean {
  const now = new Date()
  const birth = new Date(props.birthdate)
  return now.getMonth() === birth.getUTCMonth() && now.getDate() === birth.getUTCDate()
}

watch(() => state.isOver, (over) => {
  if (over) emit('countdown-over')
})

onMounted(() => {
  if (state.isOver || isBirthdayToday()) emit('countdown-over')
})

// Also watch for the birthday arriving during the countdown
watch(() => [state.days, state.hours, state.minutes, state.seconds], () => {
  if (isBirthdayToday()) emit('countdown-over')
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
