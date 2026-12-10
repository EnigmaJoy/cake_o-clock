import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import { createRouter, createMemoryHistory } from 'vue-router'
import HomeView from '../HomeView.vue'
import en from '@/i18n/locales/en.json'

function makeWrapper() {
  setActivePinia(createPinia())
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: HomeView }] })
  return mount(HomeView, { global: { plugins: [i18n, router, createPinia()] } })
}

describe('HomeView', () => {
  it('renders name input', () => {
    const w = makeWrapper()
    expect(w.find('input[data-testid="input-name"]').exists()).toBe(true)
  })

  it('renders date input', () => {
    const w = makeWrapper()
    expect(w.find('input[data-testid="input-date"]').exists()).toBe(true)
  })

  it('renders message textarea', () => {
    const w = makeWrapper()
    expect(w.find('textarea[data-testid="input-message"]').exists()).toBe(true)
  })

  it('generate button is disabled when form is empty', () => {
    const w = makeWrapper()
    expect(w.find('button[data-testid="btn-generate"]').attributes('disabled')).toBeDefined()
  })

  it('generate button enabled when name and date are filled', async () => {
    const w = makeWrapper()
    await w.find('input[data-testid="input-name"]').setValue('Anna')
    await w.find('input[data-testid="input-date"]').setValue('2006-12-11')
    await w.find('textarea[data-testid="input-message"]').setValue('Buon compleanno!')
    expect(w.find('button[data-testid="btn-generate"]').attributes('disabled')).toBeUndefined()
  })
})
