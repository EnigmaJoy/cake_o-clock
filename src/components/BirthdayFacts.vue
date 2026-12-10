<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useBirthdayFacts } from '@/composables/useBirthdayFacts'

const props = defineProps<{ birthdate: string }>()
const { t } = useI18n()
const { facts } = useBirthdayFacts(props.birthdate)
</script>

<template>
  <section data-testid="birthday-facts">
    <h2>{{ t('facts.title') }}</h2>
    <ul>
      <li>
        <span>{{ t('facts.zodiac') }}</span>
        <span>{{ t(`signs.${facts.zodiacKey}`) }}</span>
      </li>
      <li>
        <span>{{ t('facts.chinese_zodiac') }}</span>
        <span>{{ t(`animals.${facts.chineseZodiacKey}`) }}</span>
      </li>
      <li>
        <span>{{ t('facts.birthstone') }}</span>
        <span>{{ t(`stones.${facts.birthstoneKey}`) }}</span>
      </li>
      <li>
        <span>{{ t('facts.season') }}</span>
        <span>{{ t(`seasons.${facts.seasonKey}`) }}</span>
      </li>
      <li>
        <span>{{ t('facts.days_alive') }}</span>
        <span>{{ facts.daysAlive.toLocaleString() }}</span>
      </li>
      <li>
        <span>{{ t('facts.birth_weekday') }}</span>
        <span>{{ t(`weekdays.${facts.weekdayKey}`) }}</span>
      </li>
    </ul>
  </section>
</template>
