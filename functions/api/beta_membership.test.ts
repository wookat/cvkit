import { describe, expect, it } from 'vitest'
import { toBase64Url } from '../../shared/zalize-auth/pkce'
import { enforceResumeQuota, QUOTA_BY_TIER } from '../_quota'
import app from './[[route]]'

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

function makeBetaEnv(pub: JsonWebKey, tierByUser: Record<string, 'free' | 'pro' | 'max'> = {}) {
  const tables: Record<string, any[]> = {
    user_state: [],
    user_checkins: [],
    mcp_tokens: [],
    resume: [],
    ops_events: [],
  }

  const db: any = {
    _tables: tables,
    prepare(sql: string) {
      let args: any[] = []
      const norm = sql.replace(/\s+/g, ' ').trim()

      const selectRows = (): { cols: string[]; rows: any[] } => {
        if (/SELECT COUNT\(\*\) c FROM (\w+)/i.test(norm)) {
          const tbl = norm.match(/FROM (\w+)/i)![1]
          const list = (tables[tbl] ?? []).filter(r => !/WHERE user_id/i.test(norm) || r.user_id === args[0])
          return { cols: ['c'], rows: [{ c: list.length }] }
        }
        if (/FROM user_state/i.test(norm)) {
          const hit = /WHERE user_id\s*=\s*\?/i.test(norm)
            ? tables.user_state.filter(u => u.user_id === args[0])
            : tables.user_state
          if (/SELECT beta_gift_tier/i.test(norm)) {
            return { cols: ['beta_gift_tier', 'beta_gift_expires_at'], rows: hit }
          }
          return {
            cols: [
              'user_id',
              'email',
              'name',
              'ai_credits',
              'cached_tier',
              'cached_tier_expires_at',
              'beta_gift_tier',
              'beta_gift_expires_at',
              'created_at',
              'updated_at',
            ],
            rows: hit,
          }
        }
        if (/FROM user_checkins/i.test(norm)) {
          return { cols: ['day'], rows: tables.user_checkins.filter(x => x.user_id === args[0]) }
        }
        return { cols: [], rows: [] }
      }

      const stmt: any = {
        bind(...a: any[]) {
          args = a
          return stmt
        },
        async first() {
          return selectRows().rows[0] ?? null
        },
        async all() {
          return { results: selectRows().rows }
        },
        async run() {
          if (/^INSERT OR IGNORE INTO user_state/i.test(norm)) {
            const [user_id, email, name, ai_credits, cached_tier, cached_tier_expires_at, created_at, updated_at] = args
            if (!tables.user_state.some(u => u.user_id === user_id)) {
              tables.user_state.push({
                user_id,
                email,
                name,
                ai_credits,
                cached_tier,
                cached_tier_expires_at,
                beta_gift_tier: null,
                beta_gift_expires_at: null,
                created_at,
                updated_at,
              })
            }
            return { meta: { changes: 1 } }
          }
          if (/^UPDATE user_state SET /i.test(norm)) {
            const setPart = norm.match(/^UPDATE user_state SET (.+?) WHERE/i)?.[1] ?? ''
            let bindIdx = 0
            const patch: Record<string, unknown> = {}
            for (const part of setPart.split(',').map(s => s.trim())) {
              const [col, rhs] = part.split('=').map(s => s.trim())
              if (rhs === '?') patch[col] = args[bindIdx++]
              else if (/^NULL$/i.test(rhs)) patch[col] = null
            }
            const uidTarget = args[bindIdx]
            const row = tables.user_state.find(u => u.user_id === uidTarget)
            if (row) {
              Object.assign(row, patch)
              return { meta: { changes: 1 } }
            }
            return { meta: { changes: 0 } }
          }
          if (/^INSERT INTO ops_events/i.test(norm)) {
            const [kind, detail, username, created_at] = args
            tables.ops_events.push({ kind, detail, username, created_at })
            return { meta: { changes: 1 } }
          }
          return { meta: { changes: 1 } }
        },
      }
      return stmt
    },
  }

  const env: any = {
    DB: db,
    UPSTASH_KV: {
      get: async () => null,
      put: async () => {},
      delete: async () => {},
    },
    ZACCOUNT: {
      fetch: async (input: RequestInfo | URL) => {
        const u = new URL(typeof input === 'string' ? input : input.toString())
        if (u.pathname === '/api/auth/jwks') return new Response(JSON.stringify({ keys: [pub] }))
        if (u.pathname === '/api/entitlements') {
          const auth = ''
          const sub = u.searchParams.get('userId') || Object.keys(tierByUser)[0] || 'u_beta'
          const tier = tierByUser[sub] ?? 'free'
          return new Response(
            JSON.stringify({
              userId: sub,
              appSlug: 'cvkit',
              tier,
              isPro: tier !== 'free',
              primaryPlan: tier === 'free' ? null : `cvkit_${tier}`,
              expiresAt: null,
              isLifetime: false,
              features: {},
              activeEntitlements: [],
              _auth: auth,
            }),
          )
        }
        return new Response('not found', { status: 404 })
      },
    },
  }

  return { env, tables }
}

describe('Beta Unlimited Cloud Storage & Free Pro/Max Membership Gift', () => {
  it('enforces unlimited cloud resume storage (cv = -1) across free, pro, and max tiers', async () => {
    expect(QUOTA_BY_TIER.free.cv).toBe(-1)
    expect(QUOTA_BY_TIER.pro.cv).toBe(-1)
    expect(QUOTA_BY_TIER.max.cv).toBe(-1)

    const fakeDb = {
      prepare: () => ({ bind: () => ({ first: async () => ({ c: 999 }) }) }),
    } as unknown as D1Database
    expect(await enforceResumeQuota(fakeDb, 'u_any', 'free')).toEqual({ ok: true })
    expect(await enforceResumeQuota(fakeDb, 'u_any', 'pro')).toEqual({ ok: true })
    expect(await enforceResumeQuota(fakeDb, 'u_any', 'max')).toEqual({ ok: true })
  })

  it('lets logged-in users claim free beta Pro/Max membership via POST /api/beta-gift and lets admins gift via PATCH /api/admin/users/:id', async () => {
    const key = await makeKey('k-beta-gift')
    const nowSec = Math.floor(Date.now() / 1000)
    const userJwt = await signJwt(key.privateKey, 'k-beta-gift', {
      sub: 'u_beta',
      email: 'beta@zalize.com',
      name: 'BetaUser',
      email_verified: true,
      role: 'user',
      permissions: [],
      tier: 'free',
      iss: 'https://account.zalize.com',
      aud: 'zalize',
      iat: nowSec - 5,
      exp: nowSec + 600,
    })
    const adminJwt = await signJwt(key.privateKey, 'k-beta-gift', {
      sub: 'u_admin_beta',
      email: 'admin@zalize.com',
      name: 'Admin',
      email_verified: true,
      role: 'admin',
      permissions: ['zaccount:console', 'zaccount:users:write'],
      tier: 'pro',
      iss: 'https://account.zalize.com',
      aud: 'zalize',
      iat: nowSec - 5,
      exp: nowSec + 600,
    })

    const { env, tables } = makeBetaEnv(key.pub, { u_beta: 'free' })

    // 1. Initial /api/me shows unlimited cvQuota (-1) and betaMode=true
    const me1 = (await (
      await app.fetch(new Request('https://codecv.zalize.com/api/me', { headers: { Authorization: `Bearer ${userJwt}` } }), env)
    ).json()) as any
    expect(me1.tier).toBe('free')
    expect(me1.cvQuota).toBe(-1)
    expect(me1.betaMode).toBe(true)
    expect(me1.betaGiftTier).toBeNull()

    // 2. Claim free beta Pro membership -> immediately elevates to pro
    const claimPro = await app.fetch(
      new Request('https://codecv.zalize.com/api/beta-gift', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${userJwt}` },
        body: JSON.stringify({ tier: 'pro' }),
      }),
      env,
    )
    expect(claimPro.status).toBe(200)
    const proBody = (await claimPro.json()) as any
    expect(proBody.tier).toBe('pro')
    expect(proBody.isPro).toBe(true)

    // 3. Upgrade claim to free beta Max membership -> elevates to max + logs ops_event
    const claimMax = await app.fetch(
      new Request('https://codecv.zalize.com/api/beta-gift', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${userJwt}` },
        body: JSON.stringify({ tier: 'max' }),
      }),
      env,
    )
    expect(claimMax.status).toBe(200)
    const maxBody = (await claimMax.json()) as any
    expect(maxBody.tier).toBe('max')
    expect(maxBody.betaGiftTier).toBe('max')
    expect(tables.ops_events.some(e => e.kind === 'beta_gift_claim' && e.detail === 'max')).toBe(true)

    const meAfterMax = (await (
      await app.fetch(new Request('https://codecv.zalize.com/api/me', { headers: { Authorization: `Bearer ${userJwt}` } }), env)
    ).json()) as any
    expect(meAfterMax.tier).toBe('max')
    expect(meAfterMax.isPro).toBe(true)
    expect(meAfterMax.entitlementSource).toBe('beta_gift')

    // 4. Admin can clear or adjust betaGiftTier via PATCH /api/admin/users/:id
    const adminClear = await app.fetch(
      new Request('https://codecv.zalize.com/api/admin/users/u_beta', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${adminJwt}` },
        body: JSON.stringify({ betaGiftTier: 'free' }),
      }),
      env,
    )
    expect(adminClear.status).toBe(200)

    const meCleared = (await (
      await app.fetch(new Request('https://codecv.zalize.com/api/me', { headers: { Authorization: `Bearer ${userJwt}` } }), env)
    ).json()) as any
    expect(meCleared.tier).toBe('free')
    expect(meCleared.betaGiftTier).toBeNull()
  })
})
