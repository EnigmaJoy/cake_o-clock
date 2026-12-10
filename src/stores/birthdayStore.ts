import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { SavedBirthday } from '@/types/birthday'

const KEY = 'mbc-saved'

export const useBirthdayStore = defineStore('birthday', () => {
  const saved = ref<SavedBirthday[]>(
    JSON.parse(localStorage.getItem(KEY) ?? '[]')
  )

  watch(saved, val => localStorage.setItem(KEY, JSON.stringify(val)), { deep: true })

  function add(label: string, token: string) {
    saved.value.unshift({ label, token, createdAt: Date.now() })
  }

  function remove(token: string) {
    saved.value = saved.value.filter(s => s.token !== token)
  }

  return { saved, add, remove }
})
