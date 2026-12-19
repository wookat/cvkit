export function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]!)
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function fromBase64Url(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) return null
  const mod = input.length % 4
  if (mod === 1) return null
  const pad = mod === 0 ? '' : '='.repeat(4 - mod)
  try {
    const bin = atob(input.replace(/-/g, '+').replace(/_/g, '/') + pad)
    const out = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i)
    }
    return out
  } catch {
    return null
  }
}

export function generateRandomString(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength)
  crypto.getRandomValues(bytes)
  return toBase64Url(bytes)
}

export async function computeS256Challenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier)
  const digest = await crypto.subtle.digest('SHA-256', data as BufferSource)
  return toBase64Url(new Uint8Array(digest))
}

export interface PkcePair {
  verifier: string
  challenge: string
  method: 'S256'
}

export async function generatePkcePair(): Promise<PkcePair> {
  // 48 random bytes -> 64 base64url chars (within RFC 7636 43..128 bounds)
  const verifier = generateRandomString(48)
  const challenge = await computeS256Challenge(verifier)
  return { verifier, challenge, method: 'S256' }
}
