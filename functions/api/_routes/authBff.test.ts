import { describe, expect, it } from 'vitest'
import app from '../[[route]]'
import { toBase64Url } from '../../../shared/zalize-auth/pkce'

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

function makeMockEnv(opts: {
  pub: JsonWebKey
  validJwt: string
  refreshedJwt: string
}) {
  const calls: Array<{ method: string; path: string; appKey: string | null; auth: string | null; body: unknown }> = []
  const zaccount: Fetcher = {
    async fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
      const req = input instanceof Request ? input : new Request(String(input), init)
      const u = new URL(req.url)
      const bodyText = init?.body ? String(init.body) : ''
      const body = bodyText ? JSON.parse(bodyText) : null
      calls.push({
        method: req.method,
        path: u.pathname,
        appKey: req.headers.get('X-Zalize-App-Key'),
        auth: req.headers.get('Authorization'),
        body,
      })

      if (u.pathname === '/api/auth/jwks') {
        return new Response(JSON.stringify({ keys: [opts.pub] }), {
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (u.pathname === '/api/entitlements') {
        return new Response(
          JSON.stringify({ tier: 'pro', isPro: true, primaryPlan: 'zalize_pro_monthly', expiresAt: null, isLifetime: false }),
          { headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (u.pathname === '/api/v1/headless/config') {
        return new Response(
          JSON.stringify({
            app: { appSlug: 'notecv', name: '轻记简历', nameEn: 'NoteCV', origin: 'https://notecv.com', defaultLocale: 'en' },
            methods: ['password', 'otp'],
            socialProviders: ['google'],
            security: { turnstileSiteKey: '', turnstileConfigured: false, turnstileMode: 'adaptive', otpCooldownSec: 60 },
          }),
          { headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (u.pathname === '/api/v1/headless/login/password') {
        return new Response(
          JSON.stringify({
            accessToken: opts.validJwt,
            refreshToken: 'rt_initial_123',
            expiresIn: 900,
            user: { id: 'u_notecv_1', email: 'alex@notecv.com', name: 'Alex' },
          }),
          { headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (u.pathname === '/api/v1/headless/me') {
        if (req.headers.get('Authorization') === `Bearer ${opts.validJwt}` || req.headers.get('Authorization') === `Bearer ${opts.refreshedJwt}`) {
          return new Response(
            JSON.stringify({ user: { id: 'u_notecv_1', email: 'alex@notecv.com', name: 'Alex' }, entitlements: { tier: 'pro' } }),
            { headers: { 'Content-Type': 'application/json' } },
          )
        }
        return new Response(JSON.stringify({ code: 'UNAUTHORIZED', message: 'Expired' }), { status: 401 })
      }
      if (u.pathname === '/api/v1/headless/token/refresh') {
        if (body?.refreshToken === 'rt_initial_123') {
          return new Response(
            JSON.stringify({
              accessToken: opts.refreshedJwt,
              refreshToken: 'rt_rotated_456',
              expiresIn: 900,
              user: { id: 'u_notecv_1', email: 'alex@notecv.com', name: 'Alex' },
            }),
            { headers: { 'Content-Type': 'application/json' } },
          )
        }
        return new Response(JSON.stringify({ code: 'INVALID_REFRESH', message: 'Invalid' }), { status: 401 })
      }
      if (u.pathname === '/api/v1/headless/logout') {
        return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } })
      }
      if (u.pathname === '/api/v1/headless/oauth/google/start') {
        return new Response(
          JSON.stringify({ authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth?state=st_abc', state: 'st_abc' }),
          { headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (u.pathname === '/api/v1/headless/otp/send' || u.pathname === '/api/v1/headless/register') {
        return new Response(JSON.stringify({ ok: true, sent: true }), {
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (u.pathname === '/api/v1/headless/oauth/google/callback') {
        return new Response(
          JSON.stringify({ accessToken: opts.validJwt, refreshToken: 'rt_oauth_789', expiresIn: 900 }),
          { headers: { 'Content-Type': 'application/json' } },
        )
      }
      return new Response(JSON.stringify({ error: 'not_found' }), { status: 404 })
    },
  } as unknown as Fetcher

  const db: any = {
    prepare() {
      return {
        bind() {
          return this
        },
        async first() {
          return { user_id: 'u_notecv_1', email: 'alex@notecv.com', name: 'Alex', ai_credits: 10, cached_tier: 'pro', cached_tier_expires_at: null, c: 0 }
        },
        async all() {
          return { results: [] }
        },
        async run() {
          return { meta: { changes: 1 } }
        },
      }
    },
  }

  return {
    calls,
    env: {
      DB: db,
      UPSTASH_KV: { get: async () => null, put: async () => {} } as unknown as KVNamespace,
      ZACCOUNT: zaccount,
      ZALIZE_APP_KEY: 'zapp_test_secret_key',
      ZALIZE_APP_SLUG: 'notecv',
    },
  }
}

describe('White-Label Headless Auth BFF (/api/auth/*)', () => {
  it('sets HttpOnly first-party cookies on password login, strips raw tokens, and authenticates /api/me via cookie', async () => {
    const key = await makeKey('k-bff')
    const nowSec = Math.floor(Date.now() / 1000)
    const validJwt = await signJwt(key.privateKey, 'k-bff', {
      sub: 'u_notecv_1',
      email: 'alex@notecv.com',
      name: 'Alex',
      email_verified: true,
      role: 'user',
      permissions: [],
      tier: 'pro',
      iss: 'https://account.zalize.com',
      aud: 'zalize',
      iat: nowSec - 10,
      exp: nowSec + 900,
    })
    const refreshedJwt = await signJwt(key.privateKey, 'k-bff', {
      sub: 'u_notecv_1',
      email: 'alex@notecv.com',
      name: 'Alex',
      email_verified: true,
      role: 'user',
      permissions: [],
      tier: 'pro',
      iss: 'https://account.zalize.com',
      aud: 'zalize',
      iat: nowSec,
      exp: nowSec + 1800,
    })
    const { env, calls } = makeMockEnv({ pub: key.pub, validJwt, refreshedJwt })

    // 1. GET /api/auth/config forwards X-Zalize-App-Key over Service Binding
    const cfgRes = await app.fetch(new Request('https://notecv.com/api/auth/config'), env)
    expect(cfgRes.status).toBe(200)
    const cfgJson = (await cfgRes.json()) as { configured: boolean; methods: string[]; socialProviders: string[] }
    expect(cfgJson.configured).toBe(true)
    expect(cfgJson.methods).toEqual(['password', 'otp'])
    expect(calls[0].appKey).toBe('zapp_test_secret_key')

    // 2. POST /api/auth/login/password sets HttpOnly cookies and strips raw tokens from JSON
    const loginRes = await app.fetch(
      new Request('https://notecv.com/api/auth/login/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://notecv.com' },
        body: JSON.stringify({ email: 'alex@notecv.com', password: 'secret' }),
      }),
      env,
    )
    expect(loginRes.status).toBe(200)
    const loginJson = (await loginRes.json()) as Record<string, unknown>
    expect(loginJson.authenticated).toBe(true)
    expect(loginJson.accessToken).toBeUndefined()
    expect(loginJson.refreshToken).toBeUndefined()

    const cookies = loginRes.headers.getSetCookie()
    expect(cookies.some(c => c.startsWith('notecv_at=') && c.includes('HttpOnly') && c.includes('Secure') && c.includes('SameSite=Lax'))).toBe(true)
    expect(cookies.some(c => c.startsWith('notecv_rt=rt_initial_123') && c.includes('Path=/api/auth') && c.includes('HttpOnly'))).toBe(true)

    // 3. First-party notecv_at cookie authenticates existing /api/me route cleanly without Bearer header
    const meRes = await app.fetch(
      new Request('https://notecv.com/api/me', {
        headers: { Cookie: `notecv_at=${encodeURIComponent(validJwt)}` },
      }),
      env,
    )
    expect(meRes.status).toBe(200)
    const meJson = (await meRes.json()) as { userId: string; email: string }
    expect(meJson.userId).toBe('u_notecv_1')
    expect(meJson.email).toBe('alex@notecv.com')

    // 4. GET /api/auth/me auto-refreshes expired/missing access token using notecv_rt cookie
    const autoRefRes = await app.fetch(
      new Request('https://notecv.com/api/auth/me', {
        headers: { Cookie: 'notecv_rt=rt_initial_123' },
      }),
      env,
    )
    expect(autoRefRes.status).toBe(200)
    const autoRefJson = (await autoRefRes.json()) as { authenticated: boolean; accessToken?: string }
    expect(autoRefJson.authenticated).toBe(true)
    expect(autoRefJson.accessToken).toBeUndefined()
    expect(autoRefRes.headers.getSetCookie().some(c => c.startsWith('notecv_rt=rt_rotated_456'))).toBe(true)

    // 5. Rejects cross-origin CSRF mutation requests
    const csrfRes = await app.fetch(
      new Request('https://notecv.com/api/auth/logout', {
        method: 'POST',
        headers: { Origin: 'https://evil.example' },
      }),
      env,
    )
    expect(csrfRes.status).toBe(403)

    // 6. Social OAuth start prevents open-redirect and sets HttpOnly state cookie; callback sets session cookies
    const oauthStart = await app.fetch(
      new Request('https://notecv.com/api/auth/oauth/google?returnTo=https://evil.example/steal'),
      env,
    )
    expect(oauthStart.status).toBe(302)
    expect(oauthStart.headers.get('location')).toContain('accounts.google.com')
    const stateCookie = oauthStart.headers.getSetCookie().find(c => c.startsWith('notecv_oauth_state='))
    expect(stateCookie).toBeTruthy()
    const statePair = stateCookie!.split(';')[0]

    const oauthCb = await app.fetch(
      new Request('https://notecv.com/api/auth/callback/google?code=g_code&state=st_abc', {
        headers: { Cookie: statePair },
      }),
      env,
    )
    expect(oauthCb.status).toBe(302)
    // Open redirect sanitized back to safe /templates
    expect(oauthCb.headers.get('location')).toBe('/templates')
    expect(oauthCb.headers.getSetCookie().some(c => c.startsWith('notecv_at='))).toBe(true)

    // 7. 4-tier email locale forwarding on /api/auth/otp/send and /api/auth/register
    const otpJaRes = await app.fetch(
      new Request('https://notecv.com/api/auth/otp/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://notecv.com',
          'Accept-Language': 'en-US,en;q=0.9',
          'CF-IPCountry': 'US',
        },
        body: JSON.stringify({ email: 'kenta@example.jp', purpose: 'login', locale: 'ja' }),
      }),
      env,
    )
    expect(otpJaRes.status).toBe(200)
    const jaCall = calls.find(x => x.path === '/api/v1/headless/otp/send')
    expect((jaCall?.body as { locale?: string })?.locale).toBe('ja')

    const regFallbackRes = await app.fetch(
      new Request('https://notecv.com/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://notecv.com',
          'CF-IPCountry': 'DE',
        },
        body: JSON.stringify({ email: 'lukas@example.de', password: 'NoteCV#2026!' }),
      }),
      env,
    )
    expect(regFallbackRes.status).toBe(200)
    const deCall = calls.find(x => x.path === '/api/v1/headless/register')
    expect((deCall?.body as { locale?: string })?.locale).toBe('de')
  })
})
