<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useBirthdayStore } from '@/stores/birthdayStore'

const { t } = useI18n()
const store = useBirthdayStore()
const router = useRouter()

function open(token: string) {
  router.push(`/b/${token}`)
}
</script>

<template>
  <section>
    <h2>{{ t('saved.title') }}</h2>
    <p v-if="store.saved.length === 0">{{ t('saved.empty') }}</p>
    <ul v-else>
      <li v-for="item in store.saved" :key="item.token">
        <span>{{ item.label }}</span>
        <button @click="open(item.token)">{{ t('saved.open') }}</button>
        <button @click="store.remove(item.token)">{{ t('saved.delete') }}</button>
      </li>
    </ul>
  </section>
</template>
