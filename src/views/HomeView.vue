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
const message = ref('')
const photoFile = ref<File | null>(null)
const generatedLink = ref('')
const copied = ref(false)
const photoError = ref('')

const isValid = computed(() =>
  name.value.trim() !== '' && birthdate.value !== '' && message.value.trim() !== ''
)

async function onPhotoChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (file.size > 2 * 1024 * 1024) {
    photoError.value = t('form.photo_error')
    return
  }
  photoError.value = ''
  photoFile.value = file
}

async function generate() {
  let photo: string | undefined
  if (photoFile.value) photo = await compressPhoto(photoFile.value)

  const payload = {
    name: name.value.trim(),
    birthdate: birthdate.value,
    message: message.value.trim(),
    ...(photo ? { photo } : {}),
  }
  const token = encode(payload)
  generatedLink.value = `${window.location.origin}/b/${token}`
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
</script>

<template>
  <div>
    <LanguageSwitcher />

    <form @submit.prevent="generate">
      <input
        data-testid="input-name"
        v-model="name"
        type="text"
        :placeholder="t('form.name')"
        required
      />
      <input
        data-testid="input-date"
        v-model="birthdate"
        type="date"
        required
      />
      <textarea
        data-testid="input-message"
        v-model="message"
        :placeholder="t('form.message')"
        required
      />
      <input type="file" accept="image/*" @change="onPhotoChange" />
      <span v-if="photoError">{{ photoError }}</span>

      <button data-testid="btn-generate" type="submit" :disabled="!isValid || undefined">
        {{ t('form.generate') }}
      </button>
    </form>

    <div v-if="generatedLink">
      <p>{{ t('form.link_ready') }}</p>
      <input type="text" readonly :value="generatedLink" />
      <button @click="copyLink">{{ copied ? t('form.copied') : t('form.copy') }}</button>
      <button @click="saveLink">{{ t('form.save') }}</button>
    </div>

    <SavedBirthdays />
  </div>
</template>
