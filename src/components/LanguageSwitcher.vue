<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { SUPPORTED_LOCALES, setLocale } from '@/i18n'

const { locale } = useI18n()

function onChange(e: Event) {
  setLocale((e.target as HTMLSelectElement).value)
}
</script>

<template>
  <select :value="locale" @change="onChange" aria-label="Language" class="lang-select">
    <option v-for="loc in SUPPORTED_LOCALES" :key="loc.code" :value="loc.code">
      {{ loc.label }}
    </option>
  </select>
</template>

<style scoped>
.lang-select {
  appearance: none;
  background: var(--color-surface);
  border: 1px solid var(--color-divider);
  border-radius: 999px;
  padding: 6px 14px;
  font: inherit;
  font-size: 13px;
  color: var(--color-text);
  cursor: pointer;
}
.lang-select:hover { border-color: color-mix(in srgb, var(--color-text) 45%, transparent); }
.lang-select:focus-visible { border-color: var(--color-accent); outline-offset: 0; }
</style>
