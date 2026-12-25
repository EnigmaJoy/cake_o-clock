<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useBirthdayFacts } from '@/composables/useBirthdayFacts'

const props = defineProps<{ birthdate: string }>()
const { t } = useI18n()
const { facts } = useBirthdayFacts(props.birthdate)
</script>

<template>
  <section data-testid="birthday-facts" class="facts-section">
    <h3>{{ t('facts.title') }}</h3>
    <div class="facts-grid">
      <div class="fact-card">
        <span class="fact-kicker">{{ t('facts.days_alive') }}</span>
        <span class="fact-value">{{ facts.daysAlive.toLocaleString() }}</span>
      </div>
      <div class="fact-card">
        <span class="fact-kicker">{{ t('facts.birth_weekday') }}</span>
        <span class="fact-value">{{ t(`weekdays.${facts.weekdayKey}`) }}</span>
      </div>
      <div class="fact-card">
        <span class="fact-kicker">{{ t('facts.birthstone') }}</span>
        <span class="fact-value">{{ t(`stones.${facts.birthstoneKey}`) }}</span>
      </div>
      <div class="fact-card">
        <span class="fact-kicker">{{ t('facts.season') }}</span>
        <span class="fact-value">{{ t(`seasons.${facts.seasonKey}`) }}</span>
      </div>
      <div class="fact-card fact-card--wide">
        <span class="fact-kicker">{{ t('facts.zodiac') }}</span>
        <span class="fact-value">{{ t(`signs.${facts.zodiacKey}`) }}</span>
      </div>
      <div class="fact-card fact-card--wide">
        <span class="fact-kicker">{{ t('facts.chinese_zodiac') }}</span>
        <span class="fact-value">{{ t(`animals.${facts.chineseZodiacKey}`) }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.facts-section h3 {
  margin: 0 0 14px;
}
.facts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 10px;
}
.fact-card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: 18px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  box-shadow: var(--shadow-sm);
}
.fact-card--wide {
  grid-column: span 2;
}
.fact-kicker {
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--color-accent-700);
}
.fact-value {
  font-family: var(--font-heading);
  font-size: 25px;
  line-height: 1.1;
}
</style>
