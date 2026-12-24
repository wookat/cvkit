import { describe, expect, it } from 'vitest'
import app from './[[route]]'
import { onRequestGet as getMediaRoute } from '../i/[key]'
import { validateImageBytes, storeMediaBuffer } from '../_media'
import { sanitizePhotoDataUrl } from '../_paper'
import { sanitizeInlineImageSrc } from './_mcpPatch'
import { createAssetLoader, fetchAssetForChromium, isAllowedAssetUrl } from '../../services/renderer/src/assets'

// Minimal valid magic-byte payloads (>= 12 bytes)
const VALID_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52])
const VALID_JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00])
const VALID_WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x14, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20])
const VALID_GIF = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x00, 0x00, 0x3b])
const SVG_BYTES = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')
const HTML_BYTES = new TextEncoder().encode('<!doctype html><html><body>pwn</body></html>')

function makeMemoryR2() {
  const store = new Map<string, { bytes: Uint8Array; contentType?: string; customMetadata?: Record<string, string> }>()
  return {
    _store: store,
    async head(key: string) {
      const hit = store.get(key)
      if (!hit) return null
      return { key, size: hit.bytes.byteLength, httpMetadata: { contentType: hit.contentType } }
    },
    async get(key: string) {
      const hit = store.get(key)
      if (!hit) return null
      return {
        key,
        size: hit.bytes.byteLength,
        httpEtag: `"${key}"`,
        httpMetadata: { contentType: hit.contentType },
        body: new ReadableStream({
          start(ctrl) {
            ctrl.enqueue(hit.bytes)
            ctrl.close()
          },
        }),
        async arrayBuffer() {
          return hit.bytes.slice().buffer
        },
      }
    },
    async put(key: string, value: ArrayBuffer | Uint8Array | string, opts?: { httpMetadata?: { contentType?: string }; customMetadata?: Record<string, string> }) {
      const bytes =
        value instanceof Uint8Array
          ? value
          : typeof value === 'string'
            ? new TextEncoder().encode(value)
            : new Uint8Array(value)
      store.set(key, { bytes, contentType: opts?.httpMetadata?.contentType, customMetadata: opts?.customMetadata })
      return { key, size: bytes.byteLength }
    },
  }
}

function makeKv() {
  const map = new Map<string, string>()
  return {
    get: async (k: string) => map.get(k) ?? null,
    put: async (k: string, v: string) => { map.set(k, v) },
    delete: async (k: string) => { map.delete(k) },
  }
}

function toBase64(bytes: Uint8Array): string {
  let s = ''
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i])
  return btoa(s)
}

describe('R2 Media Hosting (/api/media, /i/:key) & cvkit-render R2 direct read', () => {
  it('validates real raster magic bytes and rejects SVG/HTML/fake/oversize payloads', () => {
    expect(validateImageBytes(VALID_PNG)).toEqual({ ext: 'png', contentType: 'image/png' })
    expect(validateImageBytes(VALID_JPEG)).toEqual({ ext: 'jpg', contentType: 'image/jpeg' })
    expect(validateImageBytes(VALID_WEBP)).toEqual({ ext: 'webp', contentType: 'image/webp' })
    expect(validateImageBytes(VALID_GIF)).toEqual({ ext: 'gif', contentType: 'image/gif' })

    expect(validateImageBytes(SVG_BYTES)).toBeNull()
    expect(validateImageBytes(HTML_BYTES)).toBeNull()
    expect(validateImageBytes(new Uint8Array([0x00, 0x01, 0x02]))).toBeNull()

    const tooLarge = new Uint8Array(2 * 1024 * 1024 + 16)
    tooLarge.set(VALID_PNG, 0)
    expect(validateImageBytes(tooLarge)).toBeNull()
  })

  it('deduplicates identical content by SHA-256 12-char lowercase hex key in R2', async () => {
    const r2 = makeMemoryR2()
    const first = await storeMediaBuffer(r2 as unknown as R2Bucket, VALID_WEBP, { scope: 'guest' })
    const second = await storeMediaBuffer(r2 as unknown as R2Bucket, VALID_WEBP, { scope: 'guest' })
    expect(first.ok).toBe(true)
    expect(second.ok).toBe(true)
    if (!first.ok || !second.ok) return
    expect(first.key).toMatch(/^[0-9a-f]{12}\.webp$/)
    expect(first.path).toBe(`/i/${first.key}`)
    expect(second.key).toBe(first.key)
    expect(r2._store.size).toBe(1)
  })

  it('supports guest multipart & JSON dataUrl uploads with IP rate-limiting (10/min) and rejects XSS payloads', async () => {
    const r2 = makeMemoryR2()
    const kv = makeKv()
    const env = {
      UPSTASH_KV: kv,
      MEDIA: r2,
      DB: { prepare: () => ({ bind: () => ({ first: async () => null, run: async () => ({ meta: { changes: 1 } }) }) }) },
    } as any

    // 1. Multipart WebP upload
    const fd = new FormData()
    fd.append('file', new File([VALID_WEBP], 'avatar.webp', { type: 'image/webp' }))
    const up1 = await app.fetch(
      new Request('https://codecv.zalize.com/api/media', {
        method: 'POST',
        headers: { 'cf-connecting-ip': '203.0.113.10' },
        body: fd,
      }),
      env,
    )
    expect(up1.status).toBe(200)
    const body1 = (await up1.json()) as { id: string; path: string; url: string; bytes: number; contentType: string }
    expect(body1.path).toMatch(/^\/i\/[0-9a-f]{12}\.webp$/)
    expect(body1.url).toBe(`https://codecv.zalize.com${body1.path}`)
    expect(body1.contentType).toBe('image/webp')
    expect(body1.bytes).toBe(VALID_WEBP.byteLength)

    // 2. JSON dataUrl upload (for MCP/Agent)
    const up2 = await app.fetch(
      new Request('https://codecv.zalize.com/api/media', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.10' },
        body: JSON.stringify({ dataUrl: `data:image/png;base64,${toBase64(VALID_PNG)}` }),
      }),
      env,
    )
    expect(up2.status).toBe(200)
    const body2 = (await up2.json()) as { path: string }
    expect(body2.path).toMatch(/^\/i\/[0-9a-f]{12}\.png$/)

    // 3. Reject SVG spoofed as image/png
    const spoofFd = new FormData()
    spoofFd.append('file', new File([SVG_BYTES], 'evil.png', { type: 'image/png' }))
    const spoofRes = await app.fetch(
      new Request('https://codecv.zalize.com/api/media', {
        method: 'POST',
        headers: { 'cf-connecting-ip': '203.0.113.10' },
        body: spoofFd,
      }),
      env,
    )
    expect(spoofRes.status).toBe(415)

    // 4. Hit guest rate limit (10/min -> 11th returns 429)
    for (let i = 0; i < 7; i++) {
      const r = await app.fetch(
        new Request('https://codecv.zalize.com/api/media', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.10' },
          body: JSON.stringify({ dataUrl: `data:image/jpeg;base64,${toBase64(VALID_JPEG)}` }),
        }),
        env,
      )
      expect(r.status).toBe(200)
    }
    const r11 = await app.fetch(
      new Request('https://codecv.zalize.com/api/media', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.10' },
        body: JSON.stringify({ dataUrl: `data:image/jpeg;base64,${toBase64(VALID_JPEG)}` }),
      }),
      env,
    )
    expect(r11.status).toBe(429)
  })

  it('serves GET /i/:key with strict immutable security headers and 404s invalid keys', async () => {
    const r2 = makeMemoryR2()
    const stored = await storeMediaBuffer(r2 as unknown as R2Bucket, VALID_PNG, { scope: 'guest' })
    expect(stored.ok).toBe(true)
    if (!stored.ok) return

    const okRes = await getMediaRoute({
      request: new Request(`https://codecv.zalize.com/i/${stored.key}`),
      env: { MEDIA: r2 } as any,
      params: { key: stored.key },
      waitUntil: () => {},
      passThroughOnException: () => {},
      next: async () => new Response(''),
      data: {},
    })
    expect(okRes.status).toBe(200)
    expect(okRes.headers.get('content-type')).toBe('image/png')
    expect(okRes.headers.get('cache-control')).toContain('immutable')
    expect(okRes.headers.get('x-content-type-options')).toBe('nosniff')
    expect(okRes.headers.get('content-security-policy')).toContain("default-src 'none'")
    expect(okRes.headers.get('cross-origin-resource-policy')).toBe('cross-origin')

    // Conditional If-None-Match returns 304 Not Modified
    const etag = okRes.headers.get('etag')
    expect(etag).toBeTruthy()
    const notModRes = await getMediaRoute({
      request: new Request(`https://codecv.zalize.com/i/${stored.key}`, {
        headers: { 'if-none-match': etag! },
      }),
      env: { MEDIA: r2 } as any,
      params: { key: stored.key },
      waitUntil: () => {},
      passThroughOnException: () => {},
      next: async () => new Response(''),
      data: {},
    })
    expect(notModRes.status).toBe(304)

    const badKeyRes = await getMediaRoute({
      request: new Request('https://codecv.zalize.com/i/../../etc/passwd.png'),
      env: { MEDIA: r2 } as any,
      params: { key: '../secret.svg' },
      waitUntil: () => {},
      passThroughOnException: () => {},
      next: async () => new Response(''),
      data: {},
    })
    expect(badKeyRes.status).toBe(404)
  })

  it('allows /i/<hex12>.<ext> in photo/inline sanitizers and serves directly from R2 in cvkit-render', async () => {
    const key = 'a8f20c94e1b7.webp'
    const path = `/i/${key}`
    expect(sanitizePhotoDataUrl(path)).toBe(path)
    expect(sanitizePhotoDataUrl('/i/not-valid.svg')).toBe('')
    expect(sanitizeInlineImageSrc(path)).toBe(path)

    const origin = 'https://codecv.zalize.com'
    expect(isAllowedAssetUrl(`${origin}${path}`, origin)).toBe(true)
    expect(isAllowedAssetUrl(`${origin}/i/bad.svg`, origin)).toBe(false)
    expect(isAllowedAssetUrl(`https://evil.example${path}`, origin)).toBe(false)

    const r2 = makeMemoryR2()
    await r2.put(key, VALID_WEBP, { httpMetadata: { contentType: 'image/webp' } })
    const direct = await fetchAssetForChromium(undefined, `${origin}${path}`, origin, r2)
    expect(direct).not.toBeNull()
    expect(direct?.status).toBe(200)
    expect(direct?.contentType).toBe('image/webp')
    expect(direct?.body.byteLength).toBe(VALID_WEBP.byteLength)

    const loader = createAssetLoader(undefined, origin, 4, r2)
    const loaded = await loader(`${origin}${path}`)
    expect(loaded?.status).toBe(200)
    expect(loaded?.contentType).toBe('image/webp')
  })
})
