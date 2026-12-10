<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useTokenCodec } from '@/composables/useTokenCodec'
import type { BirthdayPayload } from '@/types/birthday'
import CountdownTimer from '@/components/CountdownTimer.vue'
import BirthdayFacts from '@/components/BirthdayFacts.vue'
import BirthdayAnimation from '@/components/BirthdayAnimation.vue'
import ScratchCard from '@/components/ScratchCard.vue'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'

const props = defineProps<{ token: string }>()

const { t } = useI18n()
const router = useRouter()
const { decode } = useTokenCodec()

const payload = ref<BirthdayPayload | null>(null)
const error = ref(false)
const scratchUnlocked = ref(false)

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
  <div>
    <LanguageSwitcher />

    <div v-if="error">
      <p>{{ t('errors.invalid_token') }}</p>
      <button @click="router.push('/')">← Home</button>
    </div>

    <template v-else-if="payload">
      <h1>{{ payload.name }}</h1>

      <CountdownTimer
        :birthdate="payload.birthdate"
        @countdown-over="onCountdownOver"
      />

      <BirthdayAnimation :name="payload.name" />

      <BirthdayFacts :birthdate="payload.birthdate" />

      <ScratchCard
        :message="payload.message"
        :photo="payload.photo ?? null"
        :unlocked="scratchUnlocked"
      />
    </template>
  </div>
</template>
