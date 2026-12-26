import { describe, it, expect } from 'vitest'
import { useTokenCodec } from '../useTokenCodec'

const { encode, decode } = useTokenCodec()

const payload = {
  name: 'Anna',
  birthdate: '2006-12-11',
  message: 'Buon compleanno! 🎂',
}

describe('useTokenCodec', () => {
  it('new tokens start with "2." version prefix', () => {
    expect(encode(payload)).toMatch(/^2\./)
  })

  it('encodes to a URL-safe string with no +/= chars in the data portion', () => {
    const token = encode(payload).slice(2) // strip '2.'
    expect(token).not.toContain('+')
    expect(token).not.toContain('/')
    expect(token).not.toContain('=')
  })

  it('round-trips basic payload', () => {
    expect(decode(encode(payload))).toEqual(payload)
  })

  it('round-trips unicode in message', () => {
    const p = { ...payload, message: '日本語テスト 🎉' }
    expect(decode(encode(p))).toEqual(p)
  })

  it('round-trips all optional fields (from, sponge, glaze, deco, time)', () => {
    const p = {
      ...payload,
      from: 'Ana',
      sponge: 'velvet'   as const,
      glaze:  'pistacho' as const,
      deco:   'flores'   as const,
      time:   '14:30',
    }
    expect(decode(encode(p))).toEqual(p)
  })

  it('omits default sponge/glaze/deco from token and restores undefined on decode', () => {
    // chocolate / crema / fresas are defaults — should be absent from result
    const p = { ...payload, sponge: 'chocolate' as const, glaze: 'crema' as const, deco: 'fresas' as const }
    const result = decode(encode(p))
    expect(result?.sponge).toBeUndefined()
    expect(result?.glaze).toBeUndefined()
    expect(result?.deco).toBeUndefined()
  })

  it('new tokens are shorter than old format for the same payload', () => {
    const newToken = encode({ ...payload, from: 'Luigi', sponge: 'vainilla' as const, glaze: 'naranja' as const })
    // simulate old format: plain base64url of full JSON
    const full = JSON.stringify({ name: payload.name, birthdate: payload.birthdate, message: payload.message, from: 'Luigi', sponge: 'vainilla', glaze: 'naranja' })
    const bytes = new TextEncoder().encode(full)
    let bin = ''; bytes.forEach(b => (bin += String.fromCharCode(b)))
    const oldToken = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
    expect(newToken.length).toBeLessThan(oldToken.length)
  })

  it('returns null for malformed token', () => {
    expect(decode('not-valid-base64!!!!')).toBeNull()
  })

  it('returns null if required fields missing', () => {
    const bad = btoa(JSON.stringify({ name: 'x' }))
    expect(decode(bad)).toBeNull()
  })

  it('returns null for a non-existent date (Feb 30) — v1 format', () => {
    const bad = btoa(JSON.stringify({ name: 'x', birthdate: '2026-02-30', message: 'hi' }))
    expect(decode(bad)).toBeNull()
  })

  it('returns null for a non-existent date (Apr 31) — v1 format', () => {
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

  // ── Backward compatibility: old v1 tokens (plain base64url JSON) ─────
  it('decodes old v1 tokens that have no "2." prefix', () => {
    const old = { name: 'Maria', birthdate: '1990-05-20', message: 'Feliz!' }
    const bytes = new TextEncoder().encode(JSON.stringify(old))
    let bin = ''; bytes.forEach(b => (bin += String.fromCharCode(b)))
    const v1token = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
    expect(decode(v1token)).toEqual(old)
  })

  it('decodes old v1 tokens with sponge/glaze/deco as strings', () => {
    const old = { name: 'Maria', birthdate: '1990-05-20', message: 'Feliz!', sponge: 'velvet', glaze: 'fresa', deco: 'flores' }
    const bytes = new TextEncoder().encode(JSON.stringify(old))
    let bin = ''; bytes.forEach(b => (bin += String.fromCharCode(b)))
    const v1token = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
    const result = decode(v1token)
    expect(result?.sponge).toBe('velvet')
    expect(result?.glaze).toBe('fresa')
    expect(result?.deco).toBe('flores')
  })
})
