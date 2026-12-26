import { describe, it, expect } from 'vitest'
import { useTokenCodec } from '../useTokenCodec'

const { encode, decode } = useTokenCodec()

const payload = {
  name: 'Anna',
  birthdate: '2006-12-11',
  message: 'Buon compleanno! 🎂',
}

const longPayload = {
  name: 'Joshuke',
  birthdate: '2002-02-01',
  message: 'Ti auguro una giornata stupenda piena di cose che ti riempiono il cuore di gioia! Per tanti altri anni così ❤️ ❤️ ❤️',
  from: 'Grace',
  sponge: 'vainilla' as const,
  glaze:  'naranja'  as const,
  x: { t: 'f' as const, f: 'Sei una potenza! Il 1° febbraio è l\'unico primo giorno del mese la cui posizione nel calendario è una potenza di 2. È il 32° giorno dell\'anno: (2⁵)' },
}

describe('useTokenCodec', () => {
  it('token starts with "2." or "3." version prefix', () => {
    const token = encode(payload)
    expect(token).toMatch(/^[23]\./)
  })

  it('long payloads use "3." (compressed) prefix', () => {
    expect(encode(longPayload)).toMatch(/^3\./)
  })

  it('compressed token is shorter than uncompressed for long payloads', () => {
    const v3 = encode(longPayload)
    // Simulate v2: full compact object (all fields, same as toCompact would produce)
    const compact = { n: longPayload.name, b: longPayload.birthdate, m: longPayload.message, f: longPayload.from, sp: 2, gl: 1, x: longPayload.x }
    const jsonBytes = new TextEncoder().encode(JSON.stringify(compact))
    let bin = ''; jsonBytes.forEach(b => (bin += String.fromCharCode(b)))
    const v2len = 2 + btoa(bin).replace(/=/g, '').length
    expect(v3.length).toBeLessThan(v2len)
  })

  it('token data portion contains no +/= chars', () => {
    const data = encode(payload).slice(2)
    expect(data).not.toContain('+')
    expect(data).not.toContain('/')
    expect(data).not.toContain('=')
  })

  it('round-trips basic payload', () => {
    expect(decode(encode(payload))).toEqual(payload)
  })

  it('round-trips long payload', () => {
    expect(decode(encode(longPayload))).toEqual(longPayload)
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

  it('default sponge/glaze/deco are omitted and decoded as undefined', () => {
    const p = { ...payload, sponge: 'chocolate' as const, glaze: 'crema' as const, deco: 'fresas' as const }
    const result = decode(encode(p))
    expect(result?.sponge).toBeUndefined()
    expect(result?.glaze).toBeUndefined()
    expect(result?.deco).toBeUndefined()
  })

  it('returns null for malformed token', () => {
    expect(decode('not-valid!!!!')).toBeNull()
  })

  it('returns null if required fields missing', () => {
    const bad = btoa(JSON.stringify({ name: 'x' }))
    expect(decode(bad)).toBeNull()
  })

  it('returns null for Feb 30', () => {
    const bad = btoa(JSON.stringify({ name: 'x', birthdate: '2026-02-30', message: 'hi' }))
    expect(decode(bad)).toBeNull()
  })

  it('returns null for Apr 31', () => {
    const bad = btoa(JSON.stringify({ name: 'x', birthdate: '2026-04-31', message: 'hi' }))
    expect(decode(bad)).toBeNull()
  })

  it('accepts Feb 29 in a leap year', () => {
    const p = { name: 'x', birthdate: '2000-02-29', message: 'hi' }
    expect(decode(encode(p))).toEqual(p)
  })

  it('returns null for Feb 29 in non-leap year', () => {
    const bad = btoa(JSON.stringify({ name: 'x', birthdate: '2026-02-29', message: 'hi' }))
    expect(decode(bad)).toBeNull()
  })

  // ── Backward compatibility ───────────────────────────────────────────
  it('decodes v1 tokens (plain base64url JSON, no prefix)', () => {
    const old = { name: 'Maria', birthdate: '1990-05-20', message: 'Feliz!' }
    const bytes = new TextEncoder().encode(JSON.stringify(old))
    let bin = ''; bytes.forEach(b => (bin += String.fromCharCode(b)))
    const v1 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
    expect(decode(v1)).toEqual(old)
  })

  it('decodes v1 tokens with sponge/glaze/deco as strings', () => {
    const old = { name: 'Maria', birthdate: '1990-05-20', message: 'Feliz!', sponge: 'velvet', glaze: 'fresa', deco: 'flores' }
    const bytes = new TextEncoder().encode(JSON.stringify(old))
    let bin = ''; bytes.forEach(b => (bin += String.fromCharCode(b)))
    const v1 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
    const result = decode(v1)
    expect(result?.sponge).toBe('velvet')
    expect(result?.glaze).toBe('fresa')
    expect(result?.deco).toBe('flores')
  })

  it('decodes v2 tokens (compact JSON, "2." prefix)', () => {
    // simulate a v2 token without compression
    const c = { n: 'Test', b: '1995-03-10', m: 'Ciao!' }
    const bytes = new TextEncoder().encode(JSON.stringify(c))
    let bin = ''; bytes.forEach(b => (bin += String.fromCharCode(b)))
    const v2 = '2.' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
    const result = decode(v2)
    expect(result?.name).toBe('Test')
    expect(result?.birthdate).toBe('1995-03-10')
    expect(result?.message).toBe('Ciao!')
  })
})
