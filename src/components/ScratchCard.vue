<script setup lang="ts">
import { ref, onUnmounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useDeviceShake } from '@/composables/useDeviceShake'

const props = defineProps<{
  message: string
  photo: string | null
  unlocked: boolean
}>()

const { t } = useI18n()
const { onShake, requestPermissionAndStart, cleanup } = useDeviceShake()

const revealed = ref(false)
const permissionDenied = ref(false)
const hasDeviceMotion = ref(typeof DeviceMotionEvent !== 'undefined')

function reveal() {
  revealed.value = true
}

onShake(reveal)

watch(() => props.unlocked, async (unlocked) => {
  if (!unlocked) return
  if (!hasDeviceMotion.value) return
  const granted = await requestPermissionAndStart()
  if (!granted) permissionDenied.value = true
})

onUnmounted(cleanup)
</script>

<template>
  <div data-testid="scratch-card">
    <!-- Locked -->
    <div v-if="!unlocked">
      <span>locked</span>
      <p>{{ t('scratch.locked') }}</p>
    </div>

    <!-- Unlocked but not revealed -->
    <div v-else-if="!revealed">
      <p>{{ t('scratch.hint') }}</p>
      <p v-if="permissionDenied">{{ t('scratch.permission_denied') }}</p>
      <button data-testid="btn-reveal" @click="reveal">
        {{ t('scratch.reveal') }}
      </button>
    </div>

    <!-- Revealed -->
    <div v-else>
      <p>{{ message }}</p>
      <img v-if="photo" :src="photo" alt="" />
    </div>
  </div>
</template>
