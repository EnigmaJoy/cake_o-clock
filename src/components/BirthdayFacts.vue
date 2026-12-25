<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useBirthdayFacts } from '@/composables/useBirthdayFacts'

const props = defineProps<{ birthdate: string }>()
const { t } = useI18n()
const { facts } = useBirthdayFacts(props.birthdate)
</script>

<template>
  <section data-testid="birthday-facts" class="facts-section">
    <h2>{{ t('facts.title') }}</h2>
    <div class="dati">
      <div class="fact-card">
        <span class="fact-card-key">{{ t('facts.days_alive') }}</span>
        <span class="fact-card-value">{{ facts.daysAlive.toLocaleString() }}</span>
      </div>
      <div class="fact-card">
        <span class="fact-card-key">{{ t('facts.birth_weekday') }}</span>
        <span class="fact-card-value">{{ t(`weekdays.${facts.weekdayKey}`) }}</span>
      </div>
      <div class="fact-card">
        <span class="fact-card-key">{{ t('facts.birthstone') }}</span>
        <span class="fact-card-value">{{ t(`stones.${facts.birthstoneKey}`) }}</span>
      </div>
      <div class="fact-card">
        <span class="fact-card-key">{{ t('facts.season') }}</span>
        <span class="fact-card-value">{{ t(`seasons.${facts.seasonKey}`) }}</span>
      </div>
      <div class="fact-card">
        <span class="fact-card-key">{{ t('facts.zodiac') }}</span>
        <span class="fact-card-value">{{ t(`signs.${facts.zodiacKey}`) }}</span>
      </div>
      <div class="fact-card">
        <span class="fact-card-key">{{ t('facts.chinese_zodiac') }}</span>
        <span class="fact-card-value">{{ t(`animals.${facts.chineseZodiacKey}`) }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.facts-section h2 {
  font-size: 24px;
  font-family: var(--font-heading);
  margin: 0 0 12px;
}
</style>
