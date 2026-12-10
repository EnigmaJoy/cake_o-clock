<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTokenCodec } from '@/composables/useTokenCodec'
import { useBirthdayStore } from '@/stores/birthdayStore'
import LanguageSwitcher from '@/components/LanguageSwitcher.vue'
import SavedBirthdays from '@/components/SavedBirthdays.vue'

const { t } = useI18n()
const { encode, compressPhoto } = useTokenCodec()
const store = useBirthdayStore()

const name = ref('')
const birthdate = ref('')
const birthtime = ref('')
const message = ref('')
const photoFile = ref<File | null>(null)
const photoPreview = ref<string | null>(null)
const photoKB = ref(0)
const generatedLink = ref('')
const copied = ref(false)
const photoError = ref('')
const saveLocal = ref(true)

const isValid = computed(() =>
  name.value.trim() !== '' && birthdate.value !== '' && message.value.trim() !== ''
)

const msgCount = computed(() => message.value.length)
const nameOr = computed(() => name.value.trim() || 'them')

async function onPhotoChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (file.size > 2 * 1024 * 1024) {
    photoError.value = t('form.photo_error')
    return
  }
  photoError.value = ''
  photoFile.value = file
  photoPreview.value = URL.createObjectURL(file)
}

function removePhoto() {
  photoFile.value = null
  photoPreview.value = null
  photoKB.value = 0
  photoError.value = ''
}

async function generate() {
  let photo: string | undefined
  if (photoFile.value) {
    photo = await compressPhoto(photoFile.value)
    photoKB.value = Math.round((photo.length * 3) / 4 / 1024)
  }

  const payload = {
    name: name.value.trim(),
    birthdate: birthdate.value,
    message: message.value.trim(),
    ...(birthtime.value ? { time: birthtime.value } : {}),
    ...(photo ? { photo } : {}),
  }
  const token = encode(payload)
  generatedLink.value = `${window.location.origin}${import.meta.env.BASE_URL}b/${token}`
  if (saveLocal.value) {
    store.add(`${name.value} — ${birthdate.value}`, token)
  }
}

async function copyLink() {
  await navigator.clipboard.writeText(generatedLink.value)
  copied.value = true
  setTimeout(() => (copied.value = false), 2000)
}

function saveLink() {
  const label = `${name.value} — ${birthdate.value}`
  const token = generatedLink.value.split('/b/')[1] ?? ''
  store.add(label, token)
}

const tokenChars = computed(() =>
  generatedLink.value ? generatedLink.value.split('/b/')[1]?.length ?? 0 : 0
)

const linkShort = computed(() => {
  const link = generatedLink.value
  if (!link) return ''
  return link.length > 42 ? link.slice(0, 36) + '…' + link.slice(-6) : link
})
</script>

<template>
  <div class="home-page">
    <header class="home-header">
      <span class="home-brand">{{ t('app.name') }}</span>
      <LanguageSwitcher />
    </header>

    <!-- Create form -->
    <div v-if="!generatedLink" class="home-create">
      <div class="create-form">
        <div class="form-heading">
          <span class="tag tag-accent-2">{{ t('form.step1') }}</span>
          <h1 class="form-h1">{{ t('form.heading') }}</h1>
          <p class="form-sub">{{ t('form.sub') }}</p>
        </div>

        <form class="form-fields" @submit.prevent="generate">
          <div class="field">
            <label>{{ t('form.name') }}</label>
            <input
              data-testid="input-name"
              v-model="name"
              type="text"
              class="input"
              :placeholder="t('form.name_placeholder')"
              style="min-height:48px;font-size:16px"
              required
            />
          </div>

          <div class="field">
            <label>{{ t('form.date') }}</label>
            <div class="date-time-row">
              <input
                data-testid="input-date"
                v-model="birthdate"
                type="date"
                class="input"
                style="min-height:48px;font-size:16px"
                required
              />
              <input
                data-testid="input-time"
                v-model="birthtime"
                type="time"
                class="input input--time"
                style="min-height:48px;font-size:16px"
                :placeholder="t('form.time_placeholder')"
                :aria-label="t('form.time_placeholder')"
              />
            </div>
            <span class="field-hint">{{ t('form.time_hint') }}</span>
          </div>

          <div class="field">
            <label>{{ t('form.message') }}</label>
            <textarea
              data-testid="input-message"
              v-model="message"
              class="input"
              maxlength="500"
              style="min-height:128px;border-radius:28px;padding:14px 18px;font-size:16px;line-height:1.5"
              required
            />
            <div class="msg-counter">{{ msgCount }}/500 · {{ t('form.msg_hint') }}</div>
          </div>

          <div class="field">
            <label>{{ t('form.photo') }}</label>
            <div>
              <label
                v-if="!photoPreview"
                class="photo-dropzone"
                :class="{ 'photo-dropzone--error': photoError }"
              >
                <span class="photo-icon-wrap">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" style="stroke-width:2.75;stroke-linecap:round;stroke-linejoin:round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="17 8 12 3 7 8"></polyline>
                    <line x1="12" x2="12" y1="3" y2="15"></line>
                  </svg>
                </span>
                <span class="photo-dropzone-text">
                  <span class="photo-dropzone-title">{{ t('form.photo_add_title') }}</span>
                  <span class="photo-dropzone-sub">{{ t('form.photo_add_sub') }}</span>
                </span>
                <input type="file" accept="image/*" @change="onPhotoChange" style="display:none" />
              </label>
              <div v-else class="photo-preview-row">
                <div
                  class="photo-thumb washed"
                  :style="{ backgroundImage: `url(${photoPreview})` }"
                />
                <span class="photo-preview-info">
                  <span class="photo-preview-title">{{ t('form.photo_squashed') }}</span>
                  <span class="photo-preview-sub">{{ photoKB ? t('form.photo_kb', { kb: photoKB }) : '…' }}</span>
                </span>
                <button type="button" class="btn btn-ghost" @click="removePhoto" style="font-size:14px;min-height:44px;padding:0 12px">{{ t('form.photo_remove') }}</button>
              </div>
              <span v-if="photoError" class="photo-error">{{ photoError }}</span>
            </div>
          </div>

          <button
            data-testid="btn-generate"
            type="submit"
            class="btn btn-primary"
            :disabled="!isValid || undefined"
            style="min-height:52px;font-size:17px;margin-top:4px"
          >
            {{ t('form.generate') }}
          </button>
        </form>
      </div>
    </div>

    <!-- Link generated -->
    <div v-else class="home-link">
      <div class="link-heading">
        <span class="tag tag-accent-2">{{ t('form.step2') }}</span>
        <h1 class="form-h1">{{ t('form.link_ready') }}</h1>
        <p class="form-sub">{{ t('form.link_sub', { name: nameOr }) }}</p>
      </div>

      <div class="link-panel">
        <div class="link-row">
          <div class="link-display">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" style="stroke-width:2.75;stroke-linecap:round;stroke-linejoin:round;flex:none;color:var(--color-accent)">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
            </svg>
            <span class="link-text">{{ linkShort }}</span>
          </div>
          <button class="btn btn-primary" @click="copyLink" style="min-height:50px;padding:0 24px;font-size:16px;flex:1 0 auto">
            <svg v-if="copied" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" style="stroke-width:2.75;stroke-linecap:round;stroke-linejoin:round">
              <path d="M20 6 9 17l-5-5"></path>
            </svg>
            <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" style="stroke-width:2.75;stroke-linecap:round;stroke-linejoin:round">
              <rect width="14" height="14" x="8" y="8" rx="2"></rect>
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>
            </svg>
            {{ copied ? t('form.copied') : t('form.copy') }}
          </button>
        </div>
        <div class="link-tags">
          <span class="tag tag-neutral">{{ tokenChars }} {{ t('form.chars') }}</span>
          <span class="tag tag-accent-2">{{ t('form.no_server') }}</span>
        </div>
      </div>

      <label class="save-toggle">
        <span
          class="toggle-track"
          :class="{ 'toggle-track--on': saveLocal }"
          @click="saveLocal = !saveLocal"
        >
          <span class="toggle-knob" :class="{ 'toggle-knob--on': saveLocal }" />
        </span>
        <span class="save-toggle-text">
          <span class="save-toggle-title">{{ t('form.save') }}</span>
          <span class="save-toggle-sub">{{ t('form.save_sub') }}</span>
        </span>
      </label>

      <div class="link-actions">
        <button class="btn btn-secondary" @click="generatedLink = ''" style="min-height:48px;padding:0 20px;font-size:15px">
          {{ t('form.edit') }}
        </button>
      </div>
    </div>

    <SavedBirthdays />
  </div>
</template>

<style scoped>
.home-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  gap: 0;
}
.home-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 22px;
  border-bottom: 1px solid var(--color-divider);
}
.home-brand {
  font-family: var(--font-heading);
  font-size: 20px;
}
.home-create,
.home-link {
  padding: 10px 22px 48px;
  max-width: 580px;
}
@media (min-width: 768px) {
  .home-create, .home-link { padding: 44px 64px 72px; }
}
.create-form { display: flex; flex-direction: column; gap: 0; }
.form-heading { display: flex; flex-direction: column; gap: 10px; margin-bottom: 22px; }
.form-h1 { margin: 0; font-size: clamp(28px, 5vw, 52px); }
.form-sub { margin: 0; font-size: 16px; color: var(--color-neutral-700); }
.form-fields { display: flex; flex-direction: column; gap: 22px; }
.msg-counter { font-size: 12px; color: var(--color-neutral-700); margin-top: 6px; padding-left: 18px; }

/* Photo dropzone */
.photo-dropzone {
  display: flex; align-items: center; gap: 14px;
  padding: 16px 18px;
  border: 1.5px dashed var(--color-neutral-500);
  border-radius: 28px;
  cursor: pointer;
  background: var(--color-neutral-100);
  transition: border-color 0.15s, background 0.15s;
}
.photo-dropzone:hover {
  border-color: var(--color-accent);
  background: var(--color-accent-100);
}
.photo-dropzone--error { border-color: var(--color-accent-600); }
.photo-icon-wrap {
  width: 46px; height: 46px; border-radius: 50%;
  background: var(--color-accent-200); color: var(--color-accent-800);
  display: grid; place-items: center; flex: none;
}
.photo-dropzone-text { display: flex; flex-direction: column; gap: 2px; }
.photo-dropzone-title { font-weight: 600; font-size: 15px; }
.photo-dropzone-sub { font-size: 13px; color: var(--color-neutral-700); }
.photo-preview-row {
  display: flex; align-items: center; gap: 14px;
  padding: 12px 14px 12px 12px;
  border-radius: 28px; background: var(--color-surface);
}
.photo-thumb {
  width: 60px; height: 60px; border-radius: 50%; flex: none;
  background: center / cover no-repeat;
}
.photo-preview-info { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
.photo-preview-title { font-weight: 600; font-size: 15px; }
.photo-preview-sub { font-size: 13px; color: var(--color-neutral-700); }
.photo-error { font-size: 13px; color: var(--color-accent-700); padding-left: 4px; }

/* Link generated */
.link-heading { display: flex; flex-direction: column; gap: 10px; margin-bottom: 26px; }
.link-panel {
  background: var(--color-surface); border-radius: 34px; padding: 18px;
  display: flex; flex-direction: column; gap: 14px; margin-bottom: 20px;
}
.link-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.link-display {
  flex: 1 1 220px; min-width: 0; min-height: 50px;
  display: flex; align-items: center; gap: 10px; padding: 0 18px;
  border-radius: 999px; background: var(--color-bg);
  font-family: ui-monospace, Menlo, monospace; font-size: 13px;
  white-space: nowrap; overflow: hidden;
}
.link-text { overflow: hidden; text-overflow: ellipsis; }
.link-tags { display: flex; flex-wrap: wrap; gap: 8px; padding-left: 4px; }

/* Save toggle */
.save-toggle {
  display: flex; align-items: center; gap: 14px;
  cursor: pointer; margin-bottom: 20px;
}
.toggle-track {
  width: 48px; height: 30px; border-radius: 999px;
  background: var(--color-neutral-400); position: relative; flex: none;
  transition: background 0.2s; cursor: pointer;
}
.toggle-track--on { background: var(--color-accent-2); }
.toggle-knob {
  position: absolute; top: 4px; left: 4px;
  width: 22px; height: 22px; border-radius: 50%;
  background: var(--color-neutral-100); box-shadow: var(--shadow-sm);
  transition: left 0.2s;
}
.toggle-knob--on { left: 22px; }
.save-toggle-text { display: flex; flex-direction: column; gap: 2px; }
.save-toggle-title { font-weight: 600; font-size: 15px; }
.save-toggle-sub { font-size: 13px; color: var(--color-neutral-700); }
.link-actions { display: flex; flex-wrap: wrap; gap: 10px; }

.date-time-row {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.date-time-row .input { flex: 1 1 140px; }
.input--time { max-width: 140px; }
.field-hint { font-size: 12px; color: var(--color-neutral-700); margin-top: 6px; padding-left: 18px; }
</style>
