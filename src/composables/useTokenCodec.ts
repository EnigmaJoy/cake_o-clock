import type { BirthdayPayload, Sponge, Glaze, Deco } from '@/types/birthday'

// Enum index tables — order is permanent (backward compat)
const SPONGES: Sponge[] = ['chocolate', 'vainilla', 'velvet']
const GLAZES:  Glaze[]  = ['crema', 'naranja', 'pistacho', 'fresa']
const DECOS:   Deco[]   = ['perlas', 'fresas', 'flores']

// Default indices (omitted from compact token to save space)
const SP_DEFAULT = 0 // chocolate
const GL_DEFAULT = 0 // crema
const DC_DEFAULT = 1 // fresas

function toB64(json: string): string {
  const bytes = new TextEncoder().encode(json)
  let binary = ''
  bytes.forEach(b => (binary += String.fromCharCode(b)))
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

function fromB64(token: string): string {
  const base64 = token.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64)
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function isValidBirthdate(str: string): boolean {
  const d = new Date(str)
  if (isNaN(d.getTime())) return false
  const [y, mo, day] = str.split('-').map(Number)
  return d.getUTCFullYear() === y && d.getUTCMonth() + 1 === mo && d.getUTCDate() === day
}

export function useTokenCodec() {
  // ── Encode (compact v2 format) ───────────────────────────────────────
  function encode(payload: BirthdayPayload): string {
    const spIdx = payload.sponge ? SPONGES.indexOf(payload.sponge) : SP_DEFAULT
    const glIdx = payload.glaze  ? GLAZES.indexOf(payload.glaze)   : GL_DEFAULT
    const dIdx  = payload.deco   ? DECOS.indexOf(payload.deco)     : DC_DEFAULT

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const c: Record<string, any> = {
      n: payload.name,
      b: payload.birthdate,
      m: payload.message,
    }
    if (payload.from)              c.f  = payload.from
    if (spIdx !== SP_DEFAULT)      c.sp = spIdx
    if (glIdx !== GL_DEFAULT)      c.gl = glIdx
    if (dIdx  !== DC_DEFAULT)      c.d  = dIdx
    if (payload.time)              c.ti = payload.time
    if (payload.x)                 c.x  = payload.x

    return '2.' + toB64(JSON.stringify(c))
  }

  // ── Decode compact v2 ────────────────────────────────────────────────
  function decodeV2(b64: string): BirthdayPayload | null {
    try {
      const c = JSON.parse(fromB64(b64))
      if (!c.n || !c.b || !c.m) return null
      if (!isValidBirthdate(c.b)) return null

      const payload: BirthdayPayload = {
        name:      c.n,
        birthdate: c.b,
        message:   c.m,
      }
      if (c.f  != null)                    payload.from    = c.f
      if (c.sp != null)                    payload.sponge  = SPONGES[c.sp] ?? SPONGES[SP_DEFAULT]
      if (c.gl != null)                    payload.glaze   = GLAZES[c.gl]  ?? GLAZES[GL_DEFAULT]
      if (c.d  != null)                    payload.deco    = DECOS[c.d]    ?? DECOS[DC_DEFAULT]
      if (c.ti)                            payload.time    = c.ti
      if (c.x)                             payload.x       = c.x

      return payload
    } catch {
      return null
    }
  }

  // ── Decode legacy v1 (plain base64url JSON) ──────────────────────────
  function decodeV1(token: string): BirthdayPayload | null {
    try {
      const payload = JSON.parse(fromB64(token))
      if (!payload.name || !payload.birthdate || !payload.message) return null
      if (!isValidBirthdate(payload.birthdate)) return null
      return payload as BirthdayPayload
    } catch {
      return null
    }
  }

  function decode(token: string): BirthdayPayload | null {
    if (token.startsWith('2.')) return decodeV2(token.slice(2))
    return decodeV1(token)
  }

  // ── Photo compression (kept for backward compat, not used in UI) ─────
  async function compressPhoto(file: File): Promise<string> {
    const MAX_SIDE = 400
    const QUALITY = 0.6
    return new Promise((resolve, reject) => {
      const img = new Image()
      const url = URL.createObjectURL(file)
      img.onload = () => {
        URL.revokeObjectURL(url)
        const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width  = Math.round(img.width  * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/webp', QUALITY))
      }
      img.onerror = reject
      img.src = url
    })
  }

  return { encode, decode, compressPhoto }
}
