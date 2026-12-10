import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import ScratchCard from '../ScratchCard.vue'
import en from '@/i18n/locales/en.json'

const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })

describe('ScratchCard', () => {
  it('shows locked state when unlocked=false', () => {
    const w = mount(ScratchCard, {
      props: { message: 'Hello!', photo: null, unlocked: false },
      global: { plugins: [i18n] },
    })
    expect(w.text()).toContain('Available when the countdown ends')
  })

  it('shows hint when unlocked=true', () => {
    const w = mount(ScratchCard, {
      props: { message: 'Hello!', photo: null, unlocked: true },
      global: { plugins: [i18n] },
    })
    expect(w.text()).toContain('Shake your phone')
  })

  it('shows reveal button when unlocked=true (desktop fallback)', () => {
    const w = mount(ScratchCard, {
      props: { message: 'Hello!', photo: null, unlocked: true },
      global: { plugins: [i18n] },
    })
    expect(w.find('button[data-testid="btn-reveal"]').exists()).toBe(true)
  })

  it('reveals message after clicking reveal button', async () => {
    const w = mount(ScratchCard, {
      props: { message: 'Hello!', photo: null, unlocked: true },
      global: { plugins: [i18n] },
    })
    await w.find('button[data-testid="btn-reveal"]').trigger('click')
    expect(w.text()).toContain('Hello!')
  })
})
