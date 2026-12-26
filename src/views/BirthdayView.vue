<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useTokenCodec } from '@/composables/useTokenCodec'
import { useCountdown } from '@/composables/useCountdown'
import { useDeviceShake } from '@/composables/useDeviceShake'
import CountdownTimer from '@/components/CountdownTimer.vue'
import BirthdayFacts from '@/components/BirthdayFacts.vue'
import CakeScene from '@/components/CakeScene.vue'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'
import type { BirthdayPayload } from '@/types/birthday'

const props = defineProps<{ token: string }>()

const { t } = useI18n()
const router = useRouter()
const { decode } = useTokenCodec()

type Stage = 'waiting' | 'cutting' | 'reading' | 'bonus' | 'slice'

// --- State ---
const error = ref(false)
const payload = ref<BirthdayPayload | null>(null)
const stage = ref<Stage>('waiting')
const cuts = ref(0)
const shakeOn = ref(false)
const shakeStatus = ref<'off' | 'on' | 'no'>('off')
const forName = ref('')
const isMobile = ref(false)
const cakeRef = ref<InstanceType<typeof CakeScene> | null>(null)

// --- Decode token synchronously in setup (required for useCountdown to run in setup context) ---
const decoded = decode(props.token)
if (!decoded) {
  error.value = true
} else {
  payload.value = decoded
}

// --- Countdown (must be called in setup context) ---
const { state: cdState } = useCountdown(
  decoded?.birthdate ?? '2000-01-01',
  decoded?.time
)

// Advance to 'cutting' as soon as the countdown is over
watch(
  () => cdState.isOver,
  (over) => {
    if (over && stage.value === 'waiting') stage.value = 'cutting'
  },
  { immediate: true }
)

// Reveal the real message when the gift is opened
watch(stage, (s) => {
  if (s === 'reading' && payload.value) {
    cakeRef.value?.set({ message: payload.value.message })
  }
})

// --- Detect mobile on mount ---
onMounted(() => {
  isMobile.value = window.matchMedia('(pointer: coarse)').matches
})

// --- Age helper ---
function computeAge(birthdate: string): number {
  const birth = new Date(birthdate)
  const now = new Date()
  let age = now.getFullYear() - birth.getUTCFullYear()
  if (
    now.getMonth() < birth.getUTCMonth() ||
    (now.getMonth() === birth.getUTCMonth() && now.getDate() < birth.getUTCDate())
  ) {
    age--
  }
  return age
}

// --- Computed headings ---
const heading = computed(() => {
  if (!payload.value) return ''
  const { name } = payload.value
  return cdState.isOver || stage.value !== 'waiting'
    ? t('view.happy_birthday', { name })
    : t('view.coming_in', { name })
})

const subtitle = computed(() => {
  if (!payload.value) return ''
  if (stage.value === 'waiting' && !cdState.isOver) {
    const sender = payload.value.from?.trim()
    return sender ? t('view.sender_sub', { name: sender }) : ''
  }
  if (stage.value !== 'waiting') {
    const age = computeAge(payload.value.birthdate)
    return t('view.age_sub_new', { age })
  }
  return ''
})

// --- Waiting panel date text ---
const waitingDayText = computed(() => {
  if (!payload.value) return ''
  const birth = new Date(payload.value.birthdate)
  const now = new Date()
  let y = now.getFullYear()
  const thisYear = new Date(y, birth.getUTCMonth(), birth.getUTCDate())
  if (thisYear < now) y++
  const target = new Date(y, birth.getUTCMonth(), birth.getUTCDate())
  const dateStr = target.toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })
  return payload.value.time ? `${dateStr}, ${payload.value.time}` : dateStr
})

// --- Second card computed ---
const secondCardTitle = computed(() => {
  if (!payload.value?.x) return ''
  if (payload.value.x.t === 'f') return 'Dato curioso'
  if (payload.value.x.t === 'g') return 'Un juego para ti'
  return ''
})

const secondCardText = computed(() => {
  if (!payload.value?.x) return ''
  if (payload.value.x.t === 'f') return payload.value.x.f
  if (payload.value.x.t === 'g') return payload.value.x.g
  return ''
})

const hasSecondCard = computed(() => !!secondCardTitle.value)

const gameUrl = computed(() => {
  if (payload.value?.x?.t === 'g') {
    const u = payload.value.x.u.trim()
    return /^https:\/\/\S+$/i.test(u) ? u : ''
  }
  return ''
})

const readingHasGame = computed(() =>
  stage.value === 'reading' && payload.value?.x?.t === 'g' && !!gameUrl.value
)
const bonusHasGame = computed(() =>
  stage.value === 'bonus' && payload.value?.x?.t === 'g' && !!gameUrl.value
)

// --- Panel title by stage ---
const panelTitle = computed(() => {
  if (stage.value === 'cutting') {
    const titles = [
      t('view.cutting_1'),
      t('view.cutting_2'),
      t('view.cutting_3'),
      t('view.gift_ready'),
    ]
    return titles[cuts.value] ?? titles[3]
  }
  if (stage.value === 'reading') return t('view.card_title')
  if (stage.value === 'bonus') return t('view.bonus_title')
  if (stage.value === 'slice') return t('view.leftover_title')
  return ''
})

// --- Cut button label ---
const cutBtnLabel = computed(() => {
  if (cuts.value === 3) return t('view.open_gift')
  const labels = [t('view.cut_1'), t('view.cut_2'), t('view.cut_3')]
  return labels[cuts.value] ?? t('view.cut_3')
})

// --- Cake actions ---
function cutOne() {
  if (cuts.value >= 3) return
  cakeRef.value?.cut()
  cuts.value++
}

function openGift() {
  cakeRef.value?.open()
  stage.value = 'reading'
}

function handleCutButton() {
  if (cuts.value < 3) cutOne()
  else openGift()
}

function forward() {
  if (hasSecondCard.value) {
    cakeRef.value?.show(1)
    stage.value = 'bonus'
  } else {
    cakeRef.value?.offer()
    stage.value = 'slice'
  }
}

function goSlice() {
  cakeRef.value?.offer()
  stage.value = 'slice'
}

function goRead() {
  cakeRef.value?.look(true)
  stage.value = 'reading'
}

function goRepeat() {
  cakeRef.value?.reset()
  stage.value = 'waiting'
  cuts.value = 0
}

function createForSomeone() {
  if (forName.value.trim()) {
    router.push({ path: '/', query: { for: forName.value.trim() } })
  } else {
    router.push('/')
  }
}

// --- Shake toggle ---
const { onShake, requestPermissionAndStart, cleanup: cleanupShake } = useDeviceShake()

onShake(() => {
  if (stage.value === 'cutting') {
    if (cuts.value < 3) cutOne()
    else openGift()
  }
})

async function toggleShake() {
  if (shakeStatus.value === 'on') {
    cleanupShake()
    shakeStatus.value = 'off'
    shakeOn.value = false
    return
  }
  const ok = await requestPermissionAndStart()
  shakeStatus.value = ok ? 'on' : 'no'
  shakeOn.value = ok
}

const shakeNote = computed(() => {
  if (shakeStatus.value === 'on') return t('view.shake_on')
  if (shakeStatus.value === 'no') return t('view.shake_no')
  return ''
})

onUnmounted(() => {
  cleanupShake()
})

// --- Clip path for cake scene ---
const isReading = computed(() => stage.value === 'reading' || stage.value === 'bonus')

// --- Screen reader live region ---
const spokenText = computed(() => {
  if (!payload.value) return ''
  if (stage.value === 'reading') {
    const from = payload.value.from?.trim()
    return `Para ${payload.value.name}. ${payload.value.message}${from ? ` Con cariño, ${from}` : ''}`
  }
  if (stage.value === 'bonus') {
    return `${secondCardTitle.value}. ${secondCardText.value}`
  }
  return ''
})

// --- WebGL fallback helpers ---
const flatTitle = computed(() => {
  if (stage.value === 'bonus') return secondCardTitle.value
  return `Para ${payload.value?.name ?? ''}`
})
const flatText = computed(() => {
  if (stage.value === 'bonus') return secondCardText.value
  return payload.value?.message ?? ''
})
const flatFrom = computed(() => {
  if (stage.value === 'bonus') return ''
  const from = payload.value?.from?.trim()
  return from ? `Con cariño, ${from}` : ''
})
</script>

<template>
  <!-- Error state -->
  <div v-if="error" class="error-page">
    <p>{{ t('errors.invalid_token') }}</p>
    <button class="btn btn-primary" @click="router.push('/')">← Home</button>
  </div>

  <!-- Main layout -->
  <div v-else-if="payload" class="duo">

    <!-- Left: cake scene -->
    <div class="scena" :class="{ 'scena--card': isReading }">
      <CakeScene
        ref="cakeRef"
        :to="payload.name"
        :message="''"
        :from="payload.from ?? ''"
        :sponge="payload.sponge ?? 'chocolate'"
        :glaze="payload.glaze ?? 'crema'"
        :deco="payload.deco ?? 'fresas'"
        :extraTitle="secondCardTitle"
        :extraText="secondCardText"
        style="width:100%;height:100%"
      >
        <template #fallback>
          <div
            v-if="stage === 'reading' || stage === 'bonus'"
            class="flat-card"
          >
            <div class="flat-card-inner">
              <div class="flat-card-title">{{ flatTitle }}</div>
              <p class="flat-card-text">{{ flatText }}</p>
              <div class="flat-card-from">{{ flatFrom }}</div>
            </div>
          </div>
          <div
            v-else
            class="flat-card"
            style="display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;font-size:18px;font-weight:600;color:#5a3521"
          >
            Este dispositivo no puede mostrar el pastel en 3D. Puedes abrir el regalo igualmente.
          </div>
        </template>
      </CakeScene>
    </div>

    <!-- Screen reader live region -->
    <div aria-live="polite" class="sr-only">{{ spokenText }}</div>

    <!-- Right: scrollable content column -->
    <div class="lato">

      <!-- Header -->
      <header class="page-header">
        <span class="page-brand">{{ t('app.name') }}</span>
        <LanguageSwitcher />
      </header>

      <!-- H1 + subtitle -->
      <div class="heading-block">
        <h1>{{ heading }}</h1>
        <p v-if="subtitle" class="heading-sub">{{ subtitle }}</p>
      </div>

      <!-- Countdown timer (waiting only) -->
      <CountdownTimer
        v-if="stage === 'waiting'"
        :birthdate="payload.birthdate"
        :time="payload.time"
        @countdown-over="stage = 'cutting'"
      />

      <!-- Panel -->
      <div class="panel" :class="{ 'panel--reading': isReading }">

        <!-- WAITING -->
        <template v-if="stage === 'waiting'">
          <p style="font-size:17px;color:var(--color-panel-text)">{{ t('view.waiting_panel') }}</p>
          <p style="font-size:15px;color:var(--color-panel-text);opacity:0.75">{{ waitingDayText }}</p>
        </template>

        <!-- CUTTING -->
        <template v-else-if="stage === 'cutting'">
          <h2>{{ panelTitle }}</h2>

          <!-- Candle indicator -->
          <div class="candle-row">
            <svg
              v-for="i in [0, 1, 2]"
              :key="i"
              width="16"
              height="34"
              viewBox="0 0 16 34"
              aria-hidden="true"
            >
              <!-- flame -->
              <path
                d="M8 1C13 7 12 11 8 11C4 11 3 7 8 1Z"
                fill="#ffb43a"
                stroke="#b2501f"
                stroke-width="1.2"
                :opacity="i < cuts ? 0 : 1"
              />
              <!-- smoke -->
              <path
                d="M8 11c-5 -4 4 -5 0 -10"
                fill="none"
                stroke="#5c4a3a"
                stroke-width="1.8"
                stroke-linecap="round"
                :opacity="i < cuts ? 1 : 0"
              />
              <!-- wick -->
              <path d="M8 11v4" stroke="#201e1d" stroke-width="1.6" />
              <!-- candle body -->
              <rect x="4" y="15" width="8" height="18" rx="2" fill="#fffaf1" stroke="#8c491a" stroke-width="1.4" />
              <!-- stripes -->
              <path d="M4.7 21l6.6 -3v3l-6.6 3zM4.7 28l6.6 -3v3l-6.6 3z" fill="#b8322b" />
            </svg>
            <span role="status" style="margin-left:4px">{{ t('view.slices_count', { n: cuts }) }}</span>
          </div>

          <!-- Main action button -->
          <button class="btn btn-primary btn-cta" @click="handleCutButton">
            {{ cutBtnLabel }}
          </button>

          <!-- Shake toggle (mobile only) -->
          <button
            v-if="isMobile"
            type="button"
            role="switch"
            :aria-checked="shakeOn ? 'true' : 'false'"
            class="toggle-btn"
            :style="{ color: shakeOn ? '#8c491a' : '#5c4a3a' }"
            @click="toggleShake"
          >
            {{ t('view.shake_toggle') }}
            <span class="toggle-track" :data-on="shakeOn ? 'true' : 'false'" aria-hidden="true">
              <span class="toggle-thumb" />
            </span>
          </button>
          <div
            v-if="isMobile && shakeNote"
            role="status"
            style="font-size:16px;color:#5c4a3a;margin-top:-6px"
          >
            {{ shakeNote }}
          </div>
        </template>

        <!-- READING -->
        <template v-else-if="stage === 'reading'">
          <h2>{{ panelTitle }}</h2>
          <template v-if="readingHasGame">
            <a
              :href="gameUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-primary btn-full"
            >
              Abrir el juego
            </a>
            <button class="btn btn-secondary btn-full" @click="forward">
              {{ t('view.card_continue') }}
            </button>
          </template>
          <template v-else>
            <button class="btn btn-primary btn-cta" @click="forward">
              {{ hasSecondCard ? t('view.card_next_fact') : t('view.card_continue') }}
            </button>
          </template>
        </template>

        <!-- BONUS -->
        <template v-else-if="stage === 'bonus'">
          <h2>{{ panelTitle }}</h2>
          <template v-if="bonusHasGame">
            <a
              :href="gameUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-primary btn-full"
            >
              Abrir el juego
            </a>
            <button class="btn btn-secondary btn-full" @click="goSlice">
              {{ t('view.card_continue') }}
            </button>
          </template>
          <template v-else>
            <button class="btn btn-primary btn-cta" @click="goSlice">
              {{ t('view.card_continue') }}
            </button>
          </template>
        </template>

        <!-- SLICE -->
        <template v-else-if="stage === 'slice'">
          <h2>{{ panelTitle }}</h2>
          <p style="font-size:16px;color:var(--color-panel-text)">{{ t('view.leftover_text') }}</p>

          <div class="field">
            <label class="field-label" for="for-name">{{ t('view.leftover_label') }}</label>
            <input
              id="for-name"
              v-model="forName"
              class="input"
              type="text"
              maxlength="40"
              :placeholder="t('view.leftover_label')"
            />
          </div>

          <button class="btn btn-primary btn-cta" @click="createForSomeone">
            {{ forName.trim() ? t('view.leftover_make', { name: forName.trim() }) : t('view.leftover_make_anon') }}
          </button>

          <div class="ghost-row">
            <button class="btn btn-ghost" @click="goRead">{{ t('view.read_again') }}</button>
            <button class="btn btn-ghost" @click="goRepeat">{{ t('view.repeat') }}</button>
          </div>
        </template>

      </div><!-- /panel -->

      <!-- Birthday facts (waiting only) -->
      <BirthdayFacts
        v-if="stage === 'waiting'"
        :birthdate="payload.birthdate"
      />

    </div><!-- /lato -->
  </div><!-- /duo -->
</template>

<style scoped>
.error-page {
  padding: 44px 22px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 400px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1.5px solid rgba(122, 50, 16, 0.18);
}

.page-brand {
  font-family: var(--font-heading);
  font-size: 20px;
  color: var(--color-title);
}

.heading-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.heading-sub {
  font-size: 17px;
  color: var(--color-sub);
}

/* Clip-path variants for the scene */
.scena--card {
  clip-path: inset(0 16px round 28px);
}

@media (min-width: 880px) {
  .scena--card {
    clip-path: inset(8px -200px 8px 32px round 36px);
  }
}

/* Panel reading variant — tighten top margin on mobile */
.panel--reading {
  /* handled by gap in .lato; override margin on mobile if needed */
}

@media (max-width: 880px) {
  .panel--reading {
    margin-top: 12px;
  }
}

/* Ghost button row */
.ghost-row {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
</style>
