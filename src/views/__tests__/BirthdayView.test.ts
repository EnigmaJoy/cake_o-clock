import { describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia } from 'pinia'
import BirthdayView from '../BirthdayView.vue'
import en from '@/i18n/locales/en.json'
import { useTokenCodec } from '@/composables/useTokenCodec'

const { encode } = useTokenCodec()
const validToken = encode({ name: 'Anna', birthdate: '2006-12-11', message: 'Happy!' })

function makeWrapper(token: string) {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/b/:token', component: BirthdayView, props: true }],
  })
  return mount(BirthdayView, {
    props: { token },
    global: { plugins: [i18n, router, createPinia()] },
  })
}

describe('BirthdayView', () => {
  it('renders name from token', async () => {
    const w = makeWrapper(validToken)
    await flushPromises()
    expect(w.text()).toContain('Anna')
  })

  it('renders countdown timer', async () => {
    const w = makeWrapper(validToken)
    await flushPromises()
    expect(w.find('[data-testid="countdown-timer"]').exists()).toBe(true)
  })

  it('renders birthday facts', async () => {
    const w = makeWrapper(validToken)
    await flushPromises()
    expect(w.find('[data-testid="birthday-facts"]').exists()).toBe(true)
  })

  it('renders scratch card', async () => {
    const w = makeWrapper(validToken)
    await flushPromises()
    expect(w.find('[data-testid="scratch-card"]').exists()).toBe(true)
  })

  it('shows error message for invalid token', async () => {
    const w = makeWrapper('invalid-token!!')
    await flushPromises()
    expect(w.text()).toContain('Invalid link')
  })
})
