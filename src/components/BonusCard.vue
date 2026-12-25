<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { BonusExtra } from '@/types/birthday'

defineProps<{
  extra: BonusExtra | undefined
  unlocked: boolean
}>()

const { t } = useI18n()
</script>

<template>
  <template v-if="extra">
    <!-- Locked placeholder -->
    <div v-if="!unlocked" class="bonus-card bonus-card--locked">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        style="stroke-width:2.75;stroke-linecap:round;stroke-linejoin:round;color:var(--color-neutral-500);flex:none">
        <rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
      </svg>
      <span class="bonus-locked-text">{{ t('bonus.locked') }}</span>
    </div>

    <!-- Game revealed -->
    <div v-else-if="extra.t === 'g'" class="bonus-card bonus-card--game">
      <span class="card-kicker" style="color:var(--color-accent-700)">{{ t('bonus.game_kicker') }}</span>
      <span class="bonus-title">{{ extra.g }}</span>
      <span class="bonus-body">{{ t('bonus.game_body', { store: extra.s }) }}</span>
      <a
        :href="extra.u"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn-primary"
        style="align-self:flex-start;min-height:44px;padding:0 20px;font-size:15px"
      >{{ t('bonus.game_button') }}</a>
    </div>

    <!-- Fun fact revealed -->
    <div v-else-if="extra.t === 'f'" class="bonus-card bonus-card--fact" style="margin-top: 8px">
      <span class="card-kicker" style="color:var(--color-accent-2-700)">{{ t('bonus.fact_kicker') }}</span>
      <span class="bonus-intro">{{ t('bonus.fact_intro') }}</span>
      <span class="bonus-body">{{ extra.f }}</span>
    </div>
  </template>
</template>

<style scoped>
.bonus-card {
  border-radius: 28px;
  padding: 18px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.bonus-card--locked {
  background: var(--color-surface);
  flex-direction: row;
  align-items: center;
  gap: 12px;
  padding: 18px 20px;
}
.bonus-locked-text {
  font-size: 14px;
  color: var(--color-neutral-700);
}
.bonus-card--game { background: var(--color-accent-200); }
.bonus-card--fact { background: var(--color-accent-2-200); }
.bonus-title {
  font-family: var(--font-heading);
  font-size: 25px;
  line-height: 1.12;
}
.bonus-intro {
  font-family: var(--font-heading);
  font-size: 20px;
}
.bonus-body {
  font-size: 14px;
  color: var(--color-neutral-700);
  line-height: 1.6;
}
</style>
