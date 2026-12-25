<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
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
const motionEnabled = ref(false)
const coverRef = ref<HTMLCanvasElement | null>(null)
const coverOpacity = ref(1)
let ro: ResizeObserver | null = null

function paintCover() {
  const c = coverRef.value
  if (!c) return
  const w = c.offsetWidth
  const h = c.offsetHeight
  if (!w || !h) return
  const dpr = 2
  c.width = w * dpr
  c.height = h * dpr
  const ctx = c.getContext('2d')!
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = '#c67139'
  ctx.fillRect(0, 0, w, h)
  const spots: [number, number, number, string][] = [
    [0.88, 0.1, 0.42, '#d67f48'],
    [0.05, 0.95, 0.5, '#b2622d'],
    [0.98, 0.98, 0.22, '#7a8a5e'],
  ]
  spots.forEach(([x, y, r, col]) => {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.arc(x * w, y * h, r * Math.max(w, h), 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.fillStyle = '#f6a06b'
  for (let y = 12, row = 0; y < h; y += 22, row++) {
    for (let x = row % 2 ? 19 : 8; x < w; x += 22) {
      ctx.beginPath()
      ctx.arc(x, y, 2.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function reveal() {
  if (revealed.value) return
  revealed.value = true
  // Fade out cover
  const start = performance.now()
  const dur = 600
  function fade(t: number) {
    const p = Math.min(1, (t - start) / dur)
    coverOpacity.value = 1 - p
    if (p < 1) requestAnimationFrame(fade)
  }
  requestAnimationFrame(fade)
}

onShake(reveal)

watch(() => props.unlocked, async (unlocked) => {
  if (!unlocked || !hasDeviceMotion.value || motionEnabled.value) return
  // iOS requires requestPermission() to be called from a user gesture —
  // skip here (a Vue watcher has no gesture context). The button handles it.
  if (typeof (DeviceMotionEvent as any).requestPermission === 'function') return
  // Android / desktop: no permission dialog needed, start immediately.
  motionEnabled.value = await requestPermissionAndStart()
})

function handleRevealClick() {
  // On iOS, requestPermission() must come from a user gesture. Call it
  // fire-and-forget so reveal() runs immediately — the browser still sees
  // requestPermission() as gesture-triggered because it executes synchronously
  // before the first internal await inside requestPermissionAndStart().
  if (hasDeviceMotion.value && !motionEnabled.value) {
    requestPermissionAndStart()
      .then(granted => { motionEnabled.value = granted; if (!granted) permissionDenied.value = true })
      .catch(() => {})
  }
  reveal()
}

onMounted(() => {
  if (coverRef.value) {
    paintCover()
    ro = new ResizeObserver(paintCover)
    ro.observe(coverRef.value)
  }
})

onUnmounted(() => {
  cleanup()
  if (ro) { ro.disconnect(); ro = null }
})
</script>

<template>
  <div data-testid="scratch-card" class="scratch-card">
    <div class="scratch-card__header">
      <h3>{{ t('scratch.title') }}</h3>
      <span
        class="tag"
        :class="{
          'tag-neutral': !unlocked,
          'tag-accent': unlocked && !revealed,
          'tag-accent-2': revealed
        }"
      >{{ !unlocked ? t('scratch.status_locked') : revealed ? t('scratch.status_opened') : t('scratch.status_ready') }}</span>
    </div>

    <div
      class="scratch-card__body"
      :class="{ 'scratch-card__body--jolt': unlocked && !revealed }"
    >
      <!-- Content underneath -->
      <div class="scratch-card__content">
        <div
          v-if="photo"
          class="scratch-card__photo washed"
          :style="{ backgroundImage: `url(${photo})` }"
        />
        <div v-else class="scratch-card__photo scratch-card__photo--empty" />
        <p class="scratch-card__message">{{ message }}</p>
      </div>

      <!-- Canvas cover (shown until revealed) -->
      <canvas
        v-if="!revealed || coverOpacity > 0"
        ref="coverRef"
        class="scratch-card__cover"
        :style="{ opacity: coverOpacity, transition: 'opacity 0.6s ease' }"
      />

      <!-- Locked overlay -->
      <div v-if="!unlocked" class="scratch-card__overlay">
        <div class="scratch-card__bubble">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" style="stroke-width:2.75;stroke-linecap:round;stroke-linejoin:round;color:var(--color-accent)" class="lock-icon">
            <rect width="18" height="11" x="3" y="11" rx="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
          <span class="scratch-card__bubble-title">{{ t('scratch.locked') }}</span>
          <span class="scratch-card__bubble-sub">{{ t('scratch.countdown_sub') }}</span>
        </div>
      </div>

      <!-- Unlocked overlay (before reveal) -->
      <div v-else-if="!revealed" class="scratch-card__overlay">
        <div class="scratch-card__bubble">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" style="stroke-width:2.75;stroke-linecap:round;stroke-linejoin:round;color:var(--color-accent-2-700)" class="phone-icon">
            <rect width="14" height="20" x="5" y="2" rx="2"></rect>
            <path d="M12 18h.01"></path>
          </svg>
          <span class="scratch-card__bubble-title">{{ t('scratch.hint') }}</span>
          <p v-if="permissionDenied" class="scratch-card__bubble-sub">{{ t('scratch.permission_denied') }}</p>
          <p v-else class="scratch-card__bubble-sub">{{ t('scratch.mobile_hint') }}</p>
          <button data-testid="btn-reveal" class="btn btn-primary" @click="handleRevealClick" style="min-height:46px;padding:0 26px;font-size:16px;margin-top:4px">
            {{ t('scratch.reveal') }}
          </button>
        </div>
      </div>
    </div>

    <p v-if="revealed" class="scratch-card__caption">{{ t('scratch.revealed_caption') }}</p>
  </div>
</template>

<style scoped>
@keyframes cakeJolt {
  0%, 100% { transform: translate(0, 0) rotate(0); }
  20% { transform: translate(-7px, 2px) rotate(-1.5deg); }
  40% { transform: translate(7px, -2px) rotate(1.5deg); }
  60% { transform: translate(-4px, 1px) rotate(-1deg); }
  80% { transform: translate(3px, 0) rotate(0.5deg); }
}
@keyframes lockWiggle {
  0%, 70%, 100% { transform: rotate(0); }
  75% { transform: rotate(-14deg); }
  80% { transform: rotate(11deg); }
  85% { transform: rotate(-8deg); }
  90% { transform: rotate(5deg); }
}
@keyframes phoneShake {
  0%, 55%, 100% { transform: rotate(0) translateX(0); }
  10% { transform: rotate(-16deg) translateX(-3px); }
  20% { transform: rotate(14deg) translateX(3px); }
  30% { transform: rotate(-11deg) translateX(-2px); }
  40% { transform: rotate(8deg) translateX(2px); }
}

.scratch-card { display: flex; flex-direction: column; gap: 12px; }
.scratch-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.scratch-card__header h3 { margin: 0; }
.scratch-card__body {
  position: relative;
  border-radius: 36px;
  overflow: hidden;
  background: var(--color-neutral-100);
  min-height: 380px;
  box-shadow: var(--shadow-md);
  cursor: pointer;
}
.scratch-card__body--jolt {
  animation: cakeJolt 0.7s ease-in-out;
}
.scratch-card__content {
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.scratch-card__photo {
  width: 160px;
  height: 160px;
  border-radius: 58% 42% 52% 48% / 48% 56% 44% 52%;
  background: center / cover no-repeat;
  flex-shrink: 0;
}
.scratch-card__photo--empty {
  background: repeating-linear-gradient(
    135deg,
    var(--color-neutral-200) 0 8px,
    var(--color-neutral-100) 8px 16px
  );
  display: grid;
  place-items: center;
  font-family: ui-monospace, Menlo, monospace;
  font-size: 11px;
  color: var(--color-neutral-700);
}
.scratch-card__message {
  margin: 0;
  font-size: 19px;
  line-height: 1.5;
  white-space: pre-wrap;
}
.scratch-card__cover {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.scratch-card__overlay {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 24px;
}
.scratch-card__bubble {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
  padding: 22px 24px;
  border-radius: 32px;
  background: var(--color-bg);
  box-shadow: var(--shadow-md);
  max-width: 290px;
}
.scratch-card__bubble-title {
  font-family: var(--font-heading);
  font-size: 21px;
  line-height: 1.15;
}
.scratch-card__bubble-sub {
  margin: 0;
  font-size: 14px;
  color: var(--color-neutral-700);
}
.lock-icon { animation: lockWiggle 2.6s infinite; }
.phone-icon { animation: phoneShake 1.8s infinite; }
.scratch-card__caption {
  margin: 0;
  padding-left: 8px;
  font-size: 14px;
  color: var(--color-neutral-700);
}
</style>
