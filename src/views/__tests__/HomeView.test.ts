import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import { createRouter, createMemoryHistory } from 'vue-router'
import { nextTick } from 'vue'
import HomeView from '../HomeView.vue'
import en from '@/i18n/locales/en.json'

// Stub CakeScene to avoid WebGL / three.js in tests
const CakeSceneStub = {
  template: '<div data-testid="cake-scene-stub" />',
  setup() { return {} },
  methods: { cut() {}, reset() {}, open() {}, set() {}, show() {}, offer() {}, look() {} },
}

function makeWrapper() {
  setActivePinia(createPinia())
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: HomeView }] })
  return mount(HomeView, {
    global: {
      plugins: [i18n, router, createPinia()],
      stubs: { CakeScene: CakeSceneStub },
    },
  })
}

describe('HomeView', () => {
  let w: ReturnType<typeof makeWrapper>

  beforeEach(() => {
    w = makeWrapper()
  })

  it('renders name input on step 1', () => {
    expect(w.find('input[data-testid="input-name"]').exists()).toBe(true)
  })

  it('renders date input on step 1', () => {
    expect(w.find('input[data-testid="input-date"]').exists()).toBe(true)
  })

  it('btn-next is disabled when name and date are empty', () => {
    expect(w.find('button[data-testid="btn-next"]').attributes('disabled')).toBeDefined()
  })

  it('btn-next is enabled when name and date are filled', async () => {
    await w.find('input[data-testid="input-name"]').setValue('Anna')
    await w.find('input[data-testid="input-date"]').setValue('2006-12-11')
    expect(w.find('button[data-testid="btn-next"]').attributes('disabled')).toBeUndefined()
  })

  it('advances to step 2 (decoration) after clicking next with valid step 1', async () => {
    await w.find('input[data-testid="input-name"]').setValue('Anna')
    await w.find('input[data-testid="input-date"]').setValue('2006-12-11')
    await w.find('button[data-testid="btn-next"]').trigger('click')
    await nextTick()
    // Step 2 shows the CakeScene stub and swatch buttons for sponge/glaze/deco
    expect(w.find('[data-testid="cake-scene-stub"]').exists()).toBe(true)
  })

  it('btn-generate exists on step 4', async () => {
    // Navigate: step 1 -> 2 -> 3 -> 4
    await w.find('input[data-testid="input-name"]').setValue('Anna')
    await w.find('input[data-testid="input-date"]').setValue('2006-12-11')
    await w.find('button[data-testid="btn-next"]').trigger('click')
    await nextTick()
    // Step 2: click the second (primary) button to go to step 3
    const step2Buttons = w.findAll('button')
    const nextOnStep2 = step2Buttons.find(b => b.attributes('data-testid') !== 'btn-next' && b.element.classList.contains('btn-primary'))
    if (nextOnStep2) {
      await nextOnStep2.trigger('click')
      await nextTick()
    }
    // Step 3: click the primary Next button to go to step 4
    const step3Buttons = w.findAll('button')
    const nextOnStep3 = step3Buttons.find(b => b.element.classList.contains('btn-primary'))
    if (nextOnStep3) {
      await nextOnStep3.trigger('click')
      await nextTick()
    }
    expect(w.find('button[data-testid="btn-generate"]').exists()).toBe(true)
  })
})
