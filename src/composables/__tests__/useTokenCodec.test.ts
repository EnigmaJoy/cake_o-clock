import { describe, it, expect } from 'vitest'
import { useTokenCodec } from '../useTokenCodec'

const { encode, decode } = useTokenCodec()

const payload = {
  name: 'Anna',
  birthdate: '2006-12-11',
  message: 'Buon compleanno! 🎂',
}

describe('useTokenCodec', () => {
  it('encodes payload to a URL-safe string with no +/= chars', () => {
    const token = encode(payload)
    expect(token).not.toContain('+')
    expect(token).not.toContain('/')
    expect(token).not.toContain('=')
  })

  it('decodes token back to original payload', () => {
    const token = encode(payload)
    const result = decode(token)
    expect(result).toEqual(payload)
  })

  it('handles unicode in message', () => {
    const p = { ...payload, message: '日本語テスト 🎉' }
    expect(decode(encode(p))).toEqual(p)
  })

  it('returns null for malformed token', () => {
    expect(decode('not-valid-base64!!!!')).toBeNull()
  })

  it('returns null if required fields missing', () => {
    const bad = btoa(JSON.stringify({ name: 'x' }))
    expect(decode(bad)).toBeNull()
  })

  it('returns null for a non-existent date (Feb 30)', () => {
    const bad = btoa(JSON.stringify({ name: 'x', birthdate: '2026-02-30', message: 'hi' }))
    expect(decode(bad)).toBeNull()
  })

  it('returns null for a non-existent date (Apr 31)', () => {
    const bad = btoa(JSON.stringify({ name: 'x', birthdate: '2026-04-31', message: 'hi' }))
    expect(decode(bad)).toBeNull()
  })

  it('accepts Feb 29 in a leap year', () => {
    const p = { name: 'x', birthdate: '2000-02-29', message: 'hi' }
    expect(decode(encode(p))).toEqual(p)
  })

  it('returns null for Feb 29 in a non-leap year', () => {
    const bad = btoa(JSON.stringify({ name: 'x', birthdate: '2026-02-29', message: 'hi' }))
    expect(decode(bad)).toBeNull()
  })

  it('round-trips new optional fields (from, sponge, glaze, deco)', () => {
    const p = { ...payload, from: 'Ana', sponge: 'velvet' as const, glaze: 'pistacho' as const, deco: 'flores' as const }
    expect(decode(encode(p))).toEqual(p)
  })

  it('old tokens without new fields still decode (backward compat)', () => {
    // token encoded before sponge/glaze/deco/from were added — no those keys
    const old = { name: 'Maria', birthdate: '1990-05-20', message: 'Feliz!' }
    const token = encode(old)
    const result = decode(token)
    expect(result).toEqual(old)
    expect(result?.sponge).toBeUndefined()
    expect(result?.from).toBeUndefined()
  })
})
