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
})
