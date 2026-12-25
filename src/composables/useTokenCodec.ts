import type { BirthdayPayload } from '@/types/birthday'

export function useTokenCodec() {
  function encode(payload: BirthdayPayload): string {
    const json = JSON.stringify(payload)
    const bytes = new TextEncoder().encode(json)
    let binary = ''
    bytes.forEach(b => (binary += String.fromCharCode(b)))
    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')
  }

  function isValidBirthdate(str: string): boolean {
    const d = new Date(str)
    if (isNaN(d.getTime())) return false
    const [y, mo, day] = str.split('-').map(Number)
    return d.getUTCFullYear() === y && d.getUTCMonth() + 1 === mo && d.getUTCDate() === day
  }

  function decode(token: string): BirthdayPayload | null {
    try {
      const base64 = token.replace(/-/g, '+').replace(/_/g, '/')
      const binary = atob(base64)
      const bytes = Uint8Array.from(binary, c => c.charCodeAt(0))
      const json = new TextDecoder().decode(bytes)
      const payload = JSON.parse(json)
      if (!payload.name || !payload.birthdate || !payload.message) return null
      if (!isValidBirthdate(payload.birthdate)) return null
      return payload as BirthdayPayload
    } catch {
      return null
    }
  }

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
        canvas.width = Math.round(img.width * scale)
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
