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
  <section class="saved-section" data-testid="saved-birthdays">
    <h3>{{ t('saved.title') }}</h3>
    <p v-if="store.saved.length === 0" class="saved-empty">{{ t('saved.empty') }}</p>
    <ul v-else class="saved-list">
      <li v-for="item in store.saved" :key="item.token" class="saved-item">
        <span class="saved-label">{{ item.label }}</span>
        <div class="saved-actions">
          <button class="btn btn-primary" style="font-size:14px;min-height:38px;padding:0 16px" @click="open(item.token)">
            {{ t('saved.open') }}
          </button>
          <button class="btn btn-ghost" style="font-size:14px;min-height:38px" @click="store.remove(item.token)">
            {{ t('saved.delete') }}
          </button>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.saved-section { padding: 22px; border-top: 1px solid var(--color-divider); margin-top: auto; }
.saved-section h3 { margin-bottom: 14px; }
.saved-empty { color: var(--color-neutral-700); font-size: 14px; }
.saved-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.saved-item {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 12px 16px; border-radius: 999px; background: var(--color-surface);
}
.saved-label { font-size: 15px; font-weight: 600; }
.saved-actions { display: flex; gap: 6px; }
</style>
