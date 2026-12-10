<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { SUPPORTED_LOCALES, setLocale } from '@/i18n'

const { locale } = useI18n()

function onChange(e: Event) {
  setLocale((e.target as HTMLSelectElement).value)
}
</script>

<template>
  <select :value="locale" @change="onChange" aria-label="Language">
    <option v-for="loc in SUPPORTED_LOCALES" :key="loc.code" :value="loc.code">
      {{ loc.label }}
    </option>
  </select>
</template>
