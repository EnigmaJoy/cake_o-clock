import { describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia } from 'pinia'
import BirthdayView from '../BirthdayView.vue'
import en from '@/i18n/locales/en.json'
import { useTokenCodec } from '@/composables/useTokenCodec'

// Stub CakeScene to avoid WebGL / three.js in tests
const CakeSceneStub = {
  template: '<div data-testid="cake-scene-stub" />',
  setup() { return {} },
  methods: { cut() {}, reset() {}, open() {}, set() {}, show() {}, offer() {}, look() {} },
}

const { encode } = useTokenCodec()
// Use a past birthdate so the birthday has already passed and countdown won't be 'live'
const validToken = encode({ name: 'Anna', birthdate: '2006-12-11', message: 'Happy!' })

function makeWrapper(token: string) {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/b/:token', component: BirthdayView, props: true }],
  })
  return mount(BirthdayView, {
    props: { token },
    global: {
      plugins: [i18n, router, createPinia()],
      stubs: { CakeScene: CakeSceneStub },
    },
  })
}

describe('BirthdayView', () => {
  it('renders name from token', async () => {
    const w = makeWrapper(validToken)
    await flushPromises()
    expect(w.text()).toContain('Anna')
  })

  it('renders countdown timer for a future birthday', async () => {
    // Use a far-future birthdate so countdown is active
    const futureToken = encode({ name: 'Bob', birthdate: '2025-01-01', message: 'Hey!' })
    const w = makeWrapper(futureToken)
    await flushPromises()
    expect(w.find('[data-testid="countdown-timer"]').exists()).toBe(true)
  })

  it('renders birthday facts', async () => {
    // BirthdayFacts shows in the waiting stage — use a future date
    const futureToken = encode({ name: 'Bob', birthdate: '2025-01-01', message: 'Hey!' })
    const w = makeWrapper(futureToken)
    await flushPromises()
    expect(w.find('[data-testid="birthday-facts"]').exists()).toBe(true)
  })

  it('shows error message for invalid token', async () => {
    const w = makeWrapper('invalid-token!!')
    await flushPromises()
    expect(w.text()).toContain('Invalid link')
  })
})
