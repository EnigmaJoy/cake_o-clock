import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useBirthdayStore } from '../birthdayStore'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('birthdayStore', () => {
  it('starts empty', () => {
    const store = useBirthdayStore()
    expect(store.saved).toHaveLength(0)
  })

  it('adds a birthday', () => {
    const store = useBirthdayStore()
    store.add('Anna — 11/12/2006', 'abc123')
    expect(store.saved).toHaveLength(1)
    expect(store.saved[0]!.label).toBe('Anna — 11/12/2006')
  })

  it('removes a birthday by token', () => {
    const store = useBirthdayStore()
    store.add('Anna', 'tok1')
    store.add('Marco', 'tok2')
    store.remove('tok1')
    expect(store.saved).toHaveLength(1)
    expect(store.saved[0]!.label).toBe('Marco')
  })

  it('persists to localStorage on add', async () => {
    const store = useBirthdayStore()
    store.add('Anna', 'tok1')
    // wait for watcher to flush
    await new Promise(r => setTimeout(r, 0))
    const persisted = JSON.parse(localStorage.getItem('mbc-saved') ?? '[]')
    expect(persisted[0].label).toBe('Anna')
  })
})
