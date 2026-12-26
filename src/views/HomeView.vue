<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { useTokenCodec } from '@/composables/useTokenCodec'
import { useBirthdayStore } from '@/stores/birthdayStore'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'
import SavedBirthdays from '@/components/SavedBirthdays.vue'
import CakeScene from '@/components/CakeScene.vue'
import type { BonusExtra, BirthdayPayload, Sponge, Glaze, Deco } from '@/types/birthday'

const { t } = useI18n()
const { encode } = useTokenCodec()
const store = useBirthdayStore()
const route = useRoute()

// ── State ────────────────────────────────────────────────────────────
const step = ref(1)
const name = ref(typeof route.query.for === 'string' ? route.query.for : '')
const birthdate = ref('')
const birthtime = ref('')
const sponge = ref<Sponge>('chocolate')
const glaze = ref<Glaze>('crema')
const deco = ref<Deco>('fresas')
const senderName = ref('')
const message = ref('')
const extraType = ref<'game' | 'fact' | 'none'>('none')
const gameTitle = ref('')
const gameLink = ref('')
const factText = ref('')
const generatedLink = ref('')
const copied = ref(false)
const missDate = ref(false)
const cakeRef = ref<InstanceType<typeof CakeScene> | null>(null)
const stepHeadingRef = ref<HTMLHeadingElement | null>(null)
const gameLinkError = ref(false)

// ── Swatch data ──────────────────────────────────────────────────────
const SPONGES = [
  { key: 'chocolate', label: 'Chocolate', color: '#5a2e18', d: 'M0 10h34v3H0zM0 21h34v3H0z', ink: '#fff0d6' },
  { key: 'vainilla',  label: 'Vainilla',  color: '#eec46f', d: 'M0 10h34v3H0zM0 21h34v3H0z', ink: '#fffaf1' },
  { key: 'velvet',    label: 'Red velvet', color: '#9c2a27', d: 'M0 10h34v3H0zM0 21h34v3H0z', ink: '#fff0d6' },
]
const GLAZES = [
  { key: 'crema',    label: 'Crema',    color: '#f6dab0' },
  { key: 'naranja',  label: 'Naranja',  color: '#cd6630' },
  { key: 'pistacho', label: 'Pistacho', color: '#99b06c' },
  { key: 'fresa',    label: 'Fresa',    color: '#e58884' },
]
const DECOS = [
  { key: 'perlas', label: 'Perlas', color: '#c08653',
    d: 'M11 9a4 4 0 1 0 .01 0zM23 9a4 4 0 1 0 .01 0zM17 18a4 4 0 1 0 .01 0z', ink: '#fffaf1' },
  { key: 'fresas', label: 'Fresas', color: '#f6dab0',
    d: 'M17 28C11 25 8 19 9 14C10 11 24 11 25 14C26 19 23 25 17 28Z', ink: '#c8322a',
    d2: 'M17 13L10 11L14 9L17 6L20 9L24 11Z', ink2: '#5d7a3a' },
  { key: 'flores', label: 'Flores', color: '#c08653',
    d: 'M17 5a5 5 0 1 0 .01 0zM25 11a5 5 0 1 0 .01 0zM22 19.500a5 5 0 1 0 .01 0zM12 19.500a5 5 0 1 0 .01 0zM9 11a5 5 0 1 0 .01 0z', ink: '#fffaf1',
    d2: 'M17 13.500a4 4 0 1 0 .01 0z', ink2: '#e8943a' },
]

// ── Computed ─────────────────────────────────────────────────────────
const today = computed(() => new Date().toISOString().slice(0, 10))

const heading = computed(() =>
  name.value.trim() ? `Un pastel para ${name.value.trim()}` : ''
)
const subtitle = computed(() => step.value <= 1 ? t('form.sub') : '')

const formattedNextBirthday = computed(() => {
  if (!birthdate.value) return ''
  const parts = birthdate.value.split('-').map(Number)
  const month = parts[1] ?? 1
  const day = parts[2] ?? 1
  const now = new Date()
  let year = now.getFullYear()
  const next = new Date(year, month - 1, day)
  if (next <= now) next.setFullYear(year + 1)
  const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }
  let formatted = next.toLocaleDateString('es', opts)
  if (birthtime.value) {
    const [h, m] = birthtime.value.split(':')
    formatted += ` a las ${h}:${m}`
  }
  return formatted
})

const dateNote = computed(() => {
  if (!birthdate.value && missDate.value) return { text: t('form.date_note_missing'), error: true }
  if (!birthdate.value) return { text: t('form.date_note_empty'), error: false }
  return { text: t('form.date_note_set', { date: formattedNextBirthday.value }), error: false }
})

// ── Watchers ─────────────────────────────────────────────────────────
watch(step, async (newStep) => {
  window.scrollTo(0, 0)
  if (newStep === 2) {
    await nextTick()
    cakeRef.value?.cut()
  }
  await nextTick()
  stepHeadingRef.value?.focus()
})

// ── Helpers ───────────────────────────────────────────────────────────
function isValidHttpsUrl(url: string): boolean {
  return /^https:\/\/\S+$/i.test(url.trim())
}

function goTo(n: number) {
  step.value = n
}

function goStep1() {
  cakeRef.value?.reset()
  step.value = 1
  window.scrollTo(0, 0)
}

function goStep2FromStep3() {
  cakeRef.value?.reset()
  step.value = 2
  window.scrollTo(0, 0)
  nextTick(() => { cakeRef.value?.cut() })
}

function advanceFromStep1() {
  if (!name.value.trim() || !birthdate.value) {
    missDate.value = true
    return
  }
  missDate.value = false
  goTo(2)
}

function advanceFromStep4() {
  if (extraType.value === 'game' && gameLink.value.trim() && !isValidHttpsUrl(gameLink.value)) {
    gameLinkError.value = true
    return
  }
  gameLinkError.value = false
  generateLink()
  goTo(5)
}

function generateLink() {
  const x: BonusExtra | undefined =
    extraType.value === 'game' && gameTitle.value.trim() && isValidHttpsUrl(gameLink.value)
      ? { t: 'g', g: gameTitle.value.trim(), s: '', u: gameLink.value.trim() }
      : extraType.value === 'fact' && factText.value.trim()
      ? { t: 'f', f: factText.value.trim() }
      : undefined

  const payload: BirthdayPayload = {
    name: name.value.trim(),
    birthdate: birthdate.value,
    message: message.value.trim(),
    from: senderName.value.trim() || undefined,
    sponge: sponge.value,
    glaze: glaze.value,
    deco: deco.value,
    ...(birthtime.value ? { time: birthtime.value } : {}),
    ...(x ? { x } : {}),
  }
  const token = encode(payload)
  generatedLink.value = `${window.location.origin}${import.meta.env.BASE_URL}#/b/${token}`
  store.add(`${name.value.trim()} — ${birthdate.value}`, token)
}

async function copyLink() {
  await navigator.clipboard.writeText(generatedLink.value)
  copied.value = true
  setTimeout(() => (copied.value = false), 2000)
}

function selectSponge(key: string) {
  sponge.value = key as Sponge
  cakeRef.value?.set({ sponge: key })
}

function selectGlaze(key: string) {
  glaze.value = key as Glaze
  cakeRef.value?.set({ glaze: key })
}

function selectDeco(key: string) {
  deco.value = key as Deco
  cakeRef.value?.set({ deco: key })
}
</script>

<template>
  <div class="duo">
    <!-- Left column: cake always visible -->
    <div class="scena">
      <CakeScene
        ref="cakeRef"
        :sponge="sponge"
        :glaze="glaze"
        :deco="deco"
        :to="name"
        :message="message"
        :from="senderName"
      />
    </div>

    <!-- Right column: scrollable form -->
    <div class="lato home-lato">
    <!-- Header -->
    <header style="display:flex;align-items:center;justify-content:space-between;min-height:40px">
      <span style="font-family:var(--font-heading);font-size:22px;color:var(--color-title)">{{ t('app.name') }}</span>
      <LanguageSwitcher />
    </header>

    <!-- Page heading -->
    <div style="display:flex;flex-direction:column;gap:4px">
      <h1 v-if="heading" ref="stepHeadingRef" tabindex="-1" style="outline:none">{{ heading }}</h1>
      <div v-if="subtitle" style="font-size:17px;color:var(--color-sub)">{{ subtitle }}</div>
    </div>

    <!-- ── Step 1: Who? ─────────────────────────────────────────── -->
    <div v-if="step === 1" class="panel">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <h2>{{ t('form.who') }}</h2>
        <span class="step-indicator">{{ t('form.step_1_of_4') }}</span>
      </div>

      <div class="field">
        <label for="input-name">{{ t('form.name_label') }}</label>
        <input
          id="input-name"
          data-testid="input-name"
          v-model="name"
          type="text"
          class="input"
          maxlength="40"
          style="height:48px"
          @input="missDate = false"
        />
      </div>

      <div class="date-time-row">
        <div class="field">
          <label for="input-date">{{ t('form.date_label') }}</label>
          <input
            id="input-date"
            data-testid="input-date"
            v-model="birthdate"
            type="date"
            class="input"
            :max="today"
            style="height:48px"
            @change="missDate = false"
          />
        </div>
        <div class="field">
          <label for="input-time">{{ t('form.time_label') }}</label>
          <input
            id="input-time"
            data-testid="input-time"
            v-model="birthtime"
            type="time"
            class="input"
            style="height:48px"
          />
        </div>
      </div>

      <p
        role="status"
        style="min-height:44px;font-size:16px;padding:4px 0"
        :style="{ color: dateNote.error ? '#b8322b' : 'var(--color-panel-text)' }"
      >{{ dateNote.text }}</p>

      <button
        data-testid="btn-next"
        type="button"
        class="btn btn-primary btn-full"
        :disabled="!name.trim() || !birthdate"
        @click="advanceFromStep1"
      >{{ t('form.next') }}</button>
    </div>

    <!-- ── Step 2: Decorate ─────────────────────────────────────── -->
    <div v-else-if="step === 2" class="panel">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <h2>{{ t('form.decorate') }}</h2>
        <span class="step-indicator">{{ t('form.step_2_of_4') }}</span>
      </div>

      <!-- Bizcocho -->
      <fieldset style="border:none;padding:0;margin:0;display:flex;flex-direction:column;gap:6px">
        <legend style="font-size:16px;font-weight:700;color:var(--color-text);padding:0;margin-bottom:2px">{{ t('form.sponge') }}</legend>
        <div class="swatch-row">
          <button
            v-for="opt in SPONGES"
            :key="opt.key"
            type="button"
            class="swatch-btn"
            :aria-pressed="sponge === opt.key"
            :style="{ fontWeight: sponge === opt.key ? 700 : 500 }"
            @click="selectSponge(opt.key)"
          >
            <span
              class="swatch-ring"
              :data-selected="sponge === opt.key ? 'true' : 'false'"
            >
              <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true" style="display:block;border-radius:50%">
                <circle cx="17" cy="17" r="16.4" :fill="opt.color" stroke="#5c4a3a" stroke-width="1.2"/>
                <path v-if="opt.d" :d="opt.d" :fill="opt.ink || 'none'"/>
              </svg>
            </span>
            <span>{{ opt.label }}</span>
          </button>
        </div>
      </fieldset>

      <!-- Glaseado -->
      <fieldset style="border:none;padding:0;margin:0;display:flex;flex-direction:column;gap:6px">
        <legend style="font-size:16px;font-weight:700;color:var(--color-text);padding:0;margin-bottom:2px">{{ t('form.glaze') }}</legend>
        <div class="swatch-row">
          <button
            v-for="opt in GLAZES"
            :key="opt.key"
            type="button"
            class="swatch-btn"
            :aria-pressed="glaze === opt.key"
            :style="{ fontWeight: glaze === opt.key ? 700 : 500 }"
            @click="selectGlaze(opt.key)"
          >
            <span
              class="swatch-ring"
              :data-selected="glaze === opt.key ? 'true' : 'false'"
            >
              <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true" style="display:block;border-radius:50%">
                <circle cx="17" cy="17" r="16.4" :fill="opt.color" stroke="#5c4a3a" stroke-width="1.2"/>
              </svg>
            </span>
            <span>{{ opt.label }}</span>
          </button>
        </div>
      </fieldset>

      <!-- Decoracion -->
      <fieldset style="border:none;padding:0;margin:0;display:flex;flex-direction:column;gap:6px">
        <legend style="font-size:16px;font-weight:700;color:var(--color-text);padding:0;margin-bottom:2px">{{ t('form.deco') }}</legend>
        <div class="swatch-row">
          <button
            v-for="opt in DECOS"
            :key="opt.key"
            type="button"
            class="swatch-btn"
            :aria-pressed="deco === opt.key"
            :style="{ fontWeight: deco === opt.key ? 700 : 500 }"
            @click="selectDeco(opt.key)"
          >
            <span
              class="swatch-ring"
              :data-selected="deco === opt.key ? 'true' : 'false'"
            >
              <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true" style="display:block;border-radius:50%">
                <circle cx="17" cy="17" r="16.4" :fill="opt.color" stroke="#5c4a3a" stroke-width="1.2"/>
                <path v-if="opt.d" :d="opt.d" :fill="(opt as any).ink || 'none'"/>
                <path v-if="(opt as any).d2" :d="(opt as any).d2" :fill="(opt as any).ink2 || 'none'"/>
              </svg>
            </span>
            <span>{{ opt.label }}</span>
          </button>
        </div>
      </fieldset>

      <div style="display:flex;gap:10px;margin-top:4px">
        <button type="button" class="btn btn-secondary" style="flex:1" @click="goStep1">{{ t('form.back') }}</button>
        <button type="button" class="btn btn-primary" style="flex:2" @click="goTo(3)">{{ t('form.next') }}</button>
      </div>
    </div>

    <!-- ── Step 3: Write card ────────────────────────────────────── -->
    <div v-else-if="step === 3" class="panel">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <h2>{{ t('form.write_card') }}</h2>
        <span class="step-indicator">{{ t('form.step_3_of_4') }}</span>
      </div>

      <div class="field">
        <label for="input-sender">{{ t('form.sender_name') }}</label>
        <input
          id="input-sender"
          v-model="senderName"
          type="text"
          class="input"
          maxlength="40"
          style="height:48px"
        />
      </div>

      <div class="field">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <label for="input-message" style="font-size:16px;font-weight:700;color:var(--color-text)">{{ t('form.message_label') }}</label>
          <span style="font-size:14px;color:var(--color-panel-text)">{{ message.length }}/500</span>
        </div>
        <textarea
          id="input-message"
          data-testid="input-message"
          v-model="message"
          class="input"
          maxlength="500"
          rows="4"
          style="height:108px"
        />
      </div>

      <div style="display:flex;gap:10px;margin-top:4px">
        <button type="button" class="btn btn-secondary" style="flex:1" @click="goStep2FromStep3">{{ t('form.back') }}</button>
        <button type="button" class="btn btn-primary" style="flex:2" @click="goTo(4)">{{ t('form.next') }}</button>
      </div>
    </div>

    <!-- ── Step 4: Bonus ─────────────────────────────────────────── -->
    <div v-else-if="step === 4" class="panel">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <h2>{{ t('form.bonus_step') }}</h2>
        <span class="step-indicator">{{ t('form.step_4_of_4') }}</span>
      </div>

      <fieldset style="border:none;padding:0;margin:0;display:flex;flex-direction:column;gap:8px">
        <legend style="font-size:16px;font-weight:700;color:var(--color-text);padding:0;margin-bottom:4px">{{ t('form.second_card') }}</legend>
        <div style="display:flex;flex-direction:column;gap:8px">
          <button
            type="button"
            :aria-pressed="extraType === 'game'"
            style="background:#f5ead8;min-height:48px;border-radius:16px;padding:0 16px;font-size:16px;font-family:var(--font-body);cursor:pointer;text-align:left;width:100%"
            :style="{ border: extraType === 'game' ? '3px solid #8c491a' : '3px solid #f5ead8' }"
            @click="extraType = 'game'"
          >{{ t('form.extra_game') }}</button>
          <button
            type="button"
            :aria-pressed="extraType === 'fact'"
            style="background:#f5ead8;min-height:48px;border-radius:16px;padding:0 16px;font-size:16px;font-family:var(--font-body);cursor:pointer;text-align:left;width:100%"
            :style="{ border: extraType === 'fact' ? '3px solid #8c491a' : '3px solid #f5ead8' }"
            @click="extraType = 'fact'"
          >{{ t('form.extra_fact') }}</button>
          <button
            type="button"
            :aria-pressed="extraType === 'none'"
            style="background:#f5ead8;min-height:48px;border-radius:16px;padding:0 16px;font-size:16px;font-family:var(--font-body);cursor:pointer;text-align:left;width:100%"
            :style="{ border: extraType === 'none' ? '3px solid #8c491a' : '3px solid #f5ead8' }"
            @click="extraType = 'none'"
          >{{ t('form.extra_none') }}</button>
        </div>
      </fieldset>

      <!-- Fact textarea -->
      <div v-if="extraType === 'fact'" class="field">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <label for="input-fact" style="font-size:16px;font-weight:700;color:var(--color-text)">{{ t('form.fact_label') }}</label>
          <span style="font-size:14px;color:var(--color-panel-text)">{{ factText.length }}/200</span>
        </div>
        <textarea
          id="input-fact"
          v-model="factText"
          class="input"
          maxlength="200"
          rows="3"
          style="height:84px"
        />
      </div>

      <!-- Game inputs -->
      <template v-if="extraType === 'game'">
        <div class="field">
          <label for="input-game-title">{{ t('form.game_title') }}</label>
          <input
            id="input-game-title"
            v-model="gameTitle"
            type="text"
            class="input"
            maxlength="80"
            style="height:48px"
          />
        </div>
        <div class="field">
          <label for="input-game-link">{{ t('form.game_link') }}</label>
          <input
            id="input-game-link"
            v-model="gameLink"
            type="text"
            inputmode="url"
            class="input"
            maxlength="300"
            style="height:48px"
            :style="{ borderColor: gameLinkError ? '#b8322b' : '' }"
            @input="gameLinkError = false"
          />
          <span v-if="gameLinkError" style="font-size:14px;color:#b8322b;padding-left:4px">El enlace debe empezar con https://</span>
        </div>
      </template>

      <div style="display:flex;gap:10px;margin-top:4px">
        <button type="button" class="btn btn-secondary" style="flex:1" @click="goTo(3)">{{ t('form.back') }}</button>
        <button
          data-testid="btn-generate"
          type="button"
          class="btn btn-primary"
          style="flex:2"
          @click="advanceFromStep4"
        >{{ t('form.generate_link') }}</button>
      </div>
    </div>

    <!-- ── Step 5: Link generated ────────────────────────────────── -->
    <div v-else-if="step === 5" class="panel">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <h2>{{ t('form.link_ready_title') }}</h2>
      </div>

      <p style="font-size:16px;color:var(--color-panel-text)">{{ t('form.link_send', { name: name.trim() }) }}</p>

      <div
        style="border:2px solid #8a7156;border-radius:16px;padding:10px 12px;user-select:all;overflow-wrap:anywhere;font-size:15px;font-family:ui-monospace,Menlo,monospace;color:var(--color-text);background:var(--color-panel)"
      >{{ generatedLink }}</div>

      <p style="font-size:14px;color:var(--color-panel-text)">{{ t('form.link_tagline') }}</p>

      <p role="status" style="min-height:24px;font-size:15px;color:var(--color-accent);font-weight:600">
        {{ copied ? t('form.link_copied') : '' }}
      </p>

      <div style="display:flex;gap:10px;margin-top:4px">
        <button type="button" class="btn btn-secondary" style="flex:1" @click="goTo(4)">{{ t('form.back') }}</button>
        <button
          data-testid="btn-copy"
          type="button"
          class="btn btn-primary btn-full"
          style="flex:2"
          @click="copyLink"
        >{{ t('form.copy_link') }}</button>
      </div>
    </div>

    <!-- Saved birthdays below the wizard -->
    <SavedBirthdays v-if="step === 5 || step === 1" />
    </div><!-- /.lato -->
  </div><!-- /.duo -->
</template>

<style scoped>
/* Prevent global .lato auto-centering — form should start at top */
.home-lato > :first-child { margin-top: 0; }
.home-lato > :last-child  { margin-bottom: 0; }

/* Date + time row: side by side on wide screens, stacked on mobile */
.date-time-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
@media (max-width: 480px) {
  .date-time-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
