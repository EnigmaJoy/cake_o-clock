<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useTokenCodec } from '@/composables/useTokenCodec'
import type { BirthdayPayload } from '@/types/birthday'
import CountdownTimer from '@/components/CountdownTimer.vue'
import BirthdayFacts from '@/components/BirthdayFacts.vue'
import BirthdayAnimation from '@/components/BirthdayAnimation.vue'
import ScratchCard from '@/components/ScratchCard.vue'
import BonusCard from '@/components/BonusCard.vue'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'

const props = defineProps<{ token: string }>()

const { t } = useI18n()
const router = useRouter()
const { decode } = useTokenCodec()

const payload = ref<BirthdayPayload | null>(null)
const error = ref(false)
const scratchUnlocked = ref(false)

const age = computed(() => {
  if (!payload.value) return 0
  const birth = new Date(payload.value.birthdate)
  const now = new Date()
  let a = now.getFullYear() - birth.getUTCFullYear()
  if (now.getMonth() < birth.getUTCMonth() ||
      (now.getMonth() === birth.getUTCMonth() && now.getDate() < birth.getUTCDate())) {
    a--
  }
  return a
})

onMounted(() => {
  const result = decode(props.token)
  if (!result) {
    error.value = true
    return
  }
  payload.value = result
})

function onCountdownOver() {
  scratchUnlocked.value = true
}
</script>

<template>
  <div class="birthday-page">
    <header class="birthday-header">
      <span class="birthday-brand">{{ t('app.name') }}</span>
      <LanguageSwitcher />
    </header>

    <!-- Error state -->
    <div v-if="error" class="birthday-error">
      <p>{{ t('errors.invalid_token') }}</p>
      <button class="btn btn-primary" @click="router.push('/')">← Home</button>
    </div>

    <!-- Valid birthday view -->
    <template v-else-if="payload">
      <div class="birthday-layout">
        <!-- Countdown area -->
        <div class="area-count">
          <div v-if="!scratchUnlocked" class="count-heading">
            <span class="tag tag-accent">For {{ payload.name }}</span>
            <h1 class="count-h1">{{ t('view.coming_in') }}</h1>
          </div>
          <div v-else class="count-heading">
<!--            <span class="tag tag-accent-2">{{ t('view.its_today') }}</span>-->
            <h1 class="count-h1 count-h1--birthday">{{ t('view.happy_birthday', { name: payload.name }) }}</h1>
            <p class="count-sub">{{ t('view.age_sub', { age: age }) }}</p>
          </div>

          <CountdownTimer
            :birthdate="payload.birthdate"
            :time="payload.time"
            @countdown-over="onCountdownOver"
          />

          <BirthdayAnimation :name="payload.name" />
        </div>

        <!-- Scratch card area -->
        <div class="area-card">
          <ScratchCard
            :message="payload.message"
            :photo="payload.photo ?? null"
            :unlocked="scratchUnlocked"
          />
        </div>

        <!-- Facts area -->
        <div class="area-facts">
          <BirthdayFacts :birthdate="payload.birthdate" />
          <BonusCard :extra="payload.x" :unlocked="scratchUnlocked" style="margin-top:24px" />
        </div>
      </div>

      <div class="birthday-footer">
        <router-link to="/" class="make-own-chip">{{ t('view.make_own') }}</router-link>
      </div>
    </template>
  </div>
</template>

<style scoped>
.birthday-page { min-height: 100vh; display: flex; flex-direction: column; }
.birthday-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px 22px; border-bottom: 1px solid var(--color-divider);
}
.birthday-brand { font-family: var(--font-heading); font-size: 20px; }
.birthday-error {
  padding: 44px 22px; display: flex; flex-direction: column; gap: 16px; max-width: 400px;
}
.birthday-layout {
  padding: 22px 22px 48px;
  display: grid;
  grid-template-areas: "count" "card" "facts";
  gap: 34px;
  align-items: start;
}
@media (min-width: 768px) {
  .birthday-layout {
    padding: 44px 64px 72px;
    grid-template-columns: 1.1fr 1fr;
    grid-template-areas: "count card" "facts card";
    gap: 44px 56px;
  }
}
.area-count { grid-area: count; display: flex; flex-direction: column; gap: 20px; }
.area-card { grid-area: card; }
.area-facts { grid-area: facts; }
.count-heading { display: flex; flex-direction: column; gap: 10px; }
.count-h1 { margin: 0; font-size: clamp(28px, 5vw, 52px); }
.count-h1--birthday { color: var(--color-accent-700); font-size: clamp(32px, 6vw, 74px); line-height: 1.02; }
.count-sub { margin: 0; font-size: 17px; color: var(--color-neutral-700); }
.birthday-footer {
  display: flex;
  justify-content: center;
  padding: 0 22px 56px;
}
.make-own-chip {
  font-size: 13px;
  color: var(--color-neutral-700);
  text-decoration: none;
  border: 1px solid var(--color-divider);
  border-radius: 999px;
  padding: 7px 16px;
  transition: background 0.15s, color 0.15s;
}
.make-own-chip:hover {
  background: var(--color-surface);
  color: var(--color-text);
}
</style>
