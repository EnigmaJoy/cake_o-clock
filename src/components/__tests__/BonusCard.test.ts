import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import BonusCard from '../BonusCard.vue'
import en from '@/i18n/locales/en.json'

const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })

describe('BonusCard', () => {
  it('renders nothing when extra is undefined', () => {
    const w = mount(BonusCard, {
      props: { extra: undefined, unlocked: false },
      global: { plugins: [i18n] },
    })
    expect(w.find('.bonus-card').exists()).toBe(false)
  })

  it('shows locked placeholder when extra defined but unlocked=false', () => {
    const w = mount(BonusCard, {
      props: {
        extra: { t: 'g', g: 'Stardew Valley', s: 'Steam', u: 'https://store.steampowered.com' },
        unlocked: false,
      },
      global: { plugins: [i18n] },
    })
    expect(w.find('.bonus-card--locked').exists()).toBe(true)
    expect(w.text()).toContain('Something special is waiting')
  })

  it('shows game card when unlocked and type is game', () => {
    const w = mount(BonusCard, {
      props: {
        extra: { t: 'g', g: 'Stardew Valley', s: 'Steam', u: 'https://store.steampowered.com' },
        unlocked: true,
      },
      global: { plugins: [i18n] },
    })
    expect(w.find('.bonus-card--game').exists()).toBe(true)
    expect(w.text()).toContain('A little extra')
    expect(w.text()).toContain('Stardew Valley')
    expect(w.text()).toContain('A gift on Steam')
    expect(w.find('a').attributes('href')).toBe('https://store.steampowered.com')
    expect(w.find('a').attributes('rel')).toBe('noopener noreferrer')
  })

  it('shows fun fact card when unlocked and type is fact', () => {
    const w = mount(BonusCard, {
      props: {
        extra: { t: 'f', f: 'You share a birthday with Alan Turing.' },
        unlocked: true,
      },
      global: { plugins: [i18n] },
    })
    expect(w.find('.bonus-card--fact').exists()).toBe(true)
    expect(w.text()).toContain('Fun fact, from the sender')
    expect(w.text()).toContain('Did you know?')
    expect(w.text()).toContain('You share a birthday with Alan Turing.')
  })
})
