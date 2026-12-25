import { describe, expect, it } from 'vitest'
import { Hono } from 'hono'
import { parseHTML } from 'linkedom/worker'
import { renderPaper, sanitizePaperOptions, sanitizePhotoDataUrl } from '../_paper'
import { createAssetLoader, fetchAssetForChromium, isAllowedAssetUrl } from '../../services/renderer/src/assets'
import exportRoute from './_export'
import { toBase64Url } from '../../shared/zalize-auth/pkce'

async function makeKey(kid: string) {
  const pair = (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair
  const pub = (await crypto.subtle.exportKey('jwk', pair.publicKey)) as JsonWebKey & { kid?: string; alg?: string }
  pub.kid = kid
  pub.alg = 'EdDSA'
  return { privateKey: pair.privateKey, pub }
}

async function signJwt(privateKey: CryptoKey, kid: string, payload: Record<string, unknown>) {
  const enc = new TextEncoder()
  const h = toBase64Url(enc.encode(JSON.stringify({ alg: 'EdDSA', typ: 'JWT', kid })))
  const p = toBase64Url(enc.encode(JSON.stringify(payload)))
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'Ed25519' }, privateKey, enc.encode(`${h}.${p}`)))
  return `${h}.${p}.${toBase64Url(sig)}`
}

function makeKv() {
  const map = new Map<string, string>()
  return {
    get: async (k: string) => map.get(k) ?? null,
    put: async (k: string, v: string) => { map.set(k, v) },
    delete: async (k: string) => { map.delete(k) },
  } as any
}

describe('functions/api/_export security & server-side rendering', () => {
  it('sanitizes photo data URLs and paper options strictly', () => {
    expect(sanitizePhotoDataUrl('data:image/jpeg;base64,AAAA')).toBe('data:image/jpeg;base64,AAAA')
    expect(sanitizePhotoDataUrl('https://evil.example/ssrf.png')).toBe('')
    expect(sanitizePhotoDataUrl('javascript:alert(1)')).toBe('')
    expect(sanitizePhotoDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe('')
    expect(sanitizePhotoDataUrl('data:image/png;base64,' + 'A'.repeat(600_000))).toBe('')

    expect(sanitizePaperOptions({
      color: '#2f6bfe',
      fontSize: 13.5,
      lineHeight: 1.5,
      fontFamily: "'Noto Sans SC', sans-serif",
      avatar: { floating: true, left: 620, top: 24, width: 96, shape: 'circle' },
    })).toEqual({
      color: '#2f6bfe',
      fontSize: 13.5,
      lineHeight: 1.5,
      fontFamily: "'Noto Sans SC', sans-serif",
      avatar: { floating: true, left: 620, top: 24, width: 96, shape: 'circle' },
    })

    const evil = sanitizePaperOptions({
      color: 'red; } body { display: none',
      fontSize: 999,
      lineHeight: 0.1,
      fontFamily: 'Arial; background:url(https://evil.com)',
      avatar: { left: -10, top: 5000, width: 10, shape: 'url(evil)' },
    })
    expect(evil.color).toBeUndefined()
    expect(evil.fontSize).toBeUndefined()
    expect(evil.lineHeight).toBeUndefined()
    expect(evil.fontFamily).toBeUndefined()
    expect(evil.avatar).toBeUndefined()
  })

  it('escapes raw HTML/script tags and blocks attribute injection, javascript: links, and SVG/style data-URI bypasses in markdown', () => {
    const md = [
      '<script>alert(1)</script>',
      '![x onerror=alert(1)](x)',
      '![q" onerror="alert(2)](https://example.com/a.png)',
      '[click](javascript:alert(1))',
      '[click2](&#106;avascript:alert(1))',
      '![svg](data:image/svg+xml;base64,PHN2Zz4=)',
      '![wm](data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7 style=position:fixed;z-index:10000)',
      '!bg[React](#2f6bfe) !c[TS](#111111)',
      '## 教育背景',
      '- [GitHub](https://github.com/wookat)',
    ].join('\n')
    const html = renderPaper(md, {})
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
    expect(html).not.toContain('data:image/svg+xml')
    expect(html).not.toContain('z-index:10000')
    expect(html).toContain('href="https://github.com/wookat"')
    expect(html).toContain('class="font-bg"')
    expect(html).toContain('class="markdown-transform-html jufe"')
    expect(html).toContain('class="resume-module"')

    // Parse rendered HTML DOM and verify zero injected event handlers / javascript: hrefs
    const { document } = parseHTML(`<!doctype html><html><body>${html}</body></html>`)
    for (const el of Array.from(document.querySelectorAll('*'))) {
      expect(el.hasAttribute('onerror')).toBe(false)
      expect(el.hasAttribute('onclick')).toBe(false)
      const href = el.getAttribute('href') || ''
      expect(href.trim().toLowerCase().startsWith('javascript:')).toBe(false)
      const style = el.getAttribute('style') || ''
      expect(style).not.toContain('z-index:10000')
    }
  })

  it('allows rate-limited guest exports with forced watermark, and watermark-free Pro exports', async () => {
    const key = await makeKey('k-exp')
    const nowSec = Math.floor(Date.now() / 1000)
    const proJwt = await signJwt(key.privateKey, 'k-exp', {
      sub: 'u_pro', email: 'pro@zalize.com', name: 'Pro', email_verified: true,
      role: 'user', permissions: [], tier: 'pro', plan: 'cvkit_pro',
      iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec - 10, exp: nowSec + 600,
    })

    const capturedHtml: string[] = []
    const kv = makeKv()
    const env: any = {
      UPSTASH_KV: kv,
      DB: {
        prepare: () => ({
          bind: () => ({ first: async () => null, run: async () => ({ meta: { changes: 1 } }) }),
        }),
      },
      ASSETS: {
        fetch: async () => new Response(JSON.stringify({ slug: 'cv-22', primaryColor: '#000', primaryBgColor: '#333', font: 'Noto Sans SC', lineHeight: 25 }), { status: 200 }),
      },
      ZACCOUNT: {
        fetch: async (input: RequestInfo | URL) => {
          const u = new URL(typeof input === 'string' ? input : input.toString())
          if (u.pathname === '/api/auth/jwks') return new Response(JSON.stringify({ keys: [key.pub] }))
          if (u.pathname === '/api/entitlements') {
            return new Response(JSON.stringify({ userId: 'u_pro', appSlug: 'cvkit', tier: 'pro', isPro: true, primaryPlan: 'cvkit_pro', expiresAt: null, isLifetime: true, features: {}, activeEntitlements: [] }))
          }
          return new Response('404', { status: 404 })
        },
      },
      RENDERER: {
        fetch: async (_url: string, init: RequestInit) => {
          const body = JSON.parse(String(init.body))
          capturedHtml.push(body.html)
          return new Response(new Uint8Array([37, 80, 68, 70]), {
            status: 200,
            headers: { 'x-page-count': '1', 'x-content-height': '900', 'x-overflow-px': '0', 'x-fits': 'true' },
          })
        },
      },
    }

    const app = new Hono()
    app.post('/api/export', exportRoute())

    // Reject unsupported docx
    const badType = await app.fetch(new Request('https://codecv.zalize.com/api/export', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ md: '## Test', templateId: '22', type: 'docx' }),
    }), env)
    expect(badType.status).toBe(400)

    // Guest allowed 3 times/min with watermark
    for (let i = 0; i < 3; i++) {
      const r = await app.fetch(new Request('https://codecv.zalize.com/api/export', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '1.2.3.4' },
        body: JSON.stringify({ md: '## 简历\n<script>x()</script>', templateId: '22', type: 'pdf' }),
      }), env)
      expect(r.status).toBe(200)
    }
    expect(capturedHtml[0]).toContain('codecv.zalize.com')
    expect(capturedHtml[0]).not.toContain('<script>')

    // 4th guest request hits 429
    const r4 = await app.fetch(new Request('https://codecv.zalize.com/api/export', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '1.2.3.4' },
      body: JSON.stringify({ md: '## 简历', templateId: '22', type: 'pdf' }),
    }), env)
    expect(r4.status).toBe(429)

    // Signed-in Pro user has no watermark and RFC 5987 UTF-8 filename header
    const rPro = await app.fetch(new Request('https://codecv.zalize.com/api/export', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${proJwt}` },
      body: JSON.stringify({ md: '## Pro 简历', templateId: '22', type: 'pdf', name: '前端简历' }),
    }), env)
    expect(rPro.status).toBe(200)
    expect(rPro.headers.get('content-disposition')).toContain(`filename*=UTF-8''${encodeURIComponent('前端简历')}.pdf`)
    expect(capturedHtml[capturedHtml.length - 1]).not.toContain('由 cvkit 制作')
    expect(capturedHtml[capturedHtml.length - 1]).toContain('print-color-adjust:exact')
    expect(capturedHtml[capturedHtml.length - 1]).toContain('@page{size:A4 portrait;margin:34px 0 34px 0}@page :first{margin:0 0 34px 0}')
  })

  it('renderer asset sandbox allows /common.css (rejecting deleted /iconfont.colors.css) and serves assets directly from env.ASSETS with CORS header', async () => {
    const origin = 'https://codecv.zalize.com'
    expect(isAllowedAssetUrl(`${origin}/common.css`, origin)).toBe(true)
    expect(isAllowedAssetUrl(`${origin}/iconfont.colors.css`, origin)).toBe(false)
    expect(isAllowedAssetUrl(`${origin}/css/style_22.css`, origin)).toBe(true)
    expect(isAllowedAssetUrl(`${origin}/fonts/slices/x.woff2`, origin)).toBe(true)
    expect(isAllowedAssetUrl(`${origin}/images/avatar-placeholder.svg`, origin)).toBe(true)
    expect(isAllowedAssetUrl('https://evil.example/common.css', origin)).toBe(false)
    expect(isAllowedAssetUrl(`${origin}/api/me`, origin)).toBe(false)

    const fakeAssets = {
      fetch: async (req: Request) => {
        const u = new URL(req.url)
        if (u.pathname === '/common.css') {
          return new Response('.markdown-transform-html{padding:30px}', {
            status: 200,
            headers: { 'content-type': 'text/css; charset=utf-8' },
          })
        }
        return new Response('not found', { status: 404 })
      },
    }

    const hit = await fetchAssetForChromium(fakeAssets, `${origin}/common.css?v=1`, origin)
    expect(hit).not.toBeNull()
    expect(hit?.status).toBe(200)
    expect(hit?.contentType).toContain('text/css')
    expect(hit?.headers['access-control-allow-origin']).toBe('*')
    expect(new TextDecoder().decode(hit!.body)).toContain('padding:30px')

    const miss = await fetchAssetForChromium(fakeAssets, `${origin}/css/missing.css`, origin)
    expect(miss).toBeNull()

    // createAssetLoader caps concurrent ASSETS fetches to <= 4 and deduplicates identical pathnames
    let inFlight = 0
    let maxInFlight = 0
    let totalCalls = 0
    const slowAssets = {
      fetch: async (req: Request) => {
        inFlight++
        totalCalls++
        if (inFlight > maxInFlight) maxInFlight = inFlight
        await new Promise(res => setTimeout(res, 15))
        inFlight--
        return new Response(`body-${new URL(req.url).pathname}`, {
          status: 200,
          headers: { 'content-type': 'font/woff2' },
        })
      },
    }
    const loader = createAssetLoader(slowAssets, origin, 4)
    const urls = [
      ...Array.from({ length: 10 }, (_, i) => `${origin}/fonts/slices/s${i}.woff2`),
      `${origin}/fonts/slices/s0.woff2?dup=1`,
    ]
    const results = await Promise.all(urls.map(u => loader(u)))
    expect(results.every(r => r?.status === 200)).toBe(true)
    expect(maxInFlight).toBeLessThanOrEqual(4)
    expect(totalCalls).toBe(10)
  })
})
