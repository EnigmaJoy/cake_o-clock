<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useBirthdayFacts } from '@/composables/useBirthdayFacts'
import FactCard from '@/components/FactCard.vue'

const props = defineProps<{ birthdate: string }>()
const { t } = useI18n()
const { facts } = useBirthdayFacts(props.birthdate)
</script>

<template>
  <section data-testid="birthday-facts" class="facts-section">
    <h2>{{ t('facts.title') }}</h2>
    <div class="dati">
      <FactCard :label="t('facts.days_alive')" :value="facts.daysAlive.toLocaleString()" />
      <FactCard :label="t('facts.birth_weekday')" :value="t(`weekdays.${facts.weekdayKey}`)" />
      <FactCard :label="t('facts.birthstone')" :value="t(`stones.${facts.birthstoneKey}`)" />
      <FactCard :label="t('facts.season')" :value="t(`seasons.${facts.seasonKey}`)" />
      <FactCard :label="t('facts.zodiac')" :value="t(`signs.${facts.zodiacKey}`)" />
      <FactCard :label="t('facts.chinese_zodiac')" :value="t(`animals.${facts.chineseZodiacKey}`)" />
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
