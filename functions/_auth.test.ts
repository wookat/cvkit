import { describe, expect, it } from 'vitest'
import {
  canReadAdmin,
  canWriteAdmin,
  generateMcpToken,
  resolveEffectiveEntitlements,
  resolvePrincipal,
  sha256Hex,
  type AuthEnv,
  type AuthPrincipal,
} from './_auth'
import { QUOTA_BY_TIER, consumeAiCredit, enforceResumeQuota } from './_quota'
import { toBase64Url } from '../shared/zalize-auth/pkce'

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

function makeMockDb(initial?: {
  mcpTokens?: Array<{ id: string; user_id: string; token_hash: string }>
  userStates?: Array<{ user_id: string; email: string; name: string; ai_credits: number; cached_tier: string; cached_tier_expires_at: number | null }>
  resumeCount?: number
}) {
  const mcpTokens = [...(initial?.mcpTokens ?? [])]
  const userStates = new Map((initial?.userStates ?? []).map(u => [u.user_id, { ...u }]))
  let resumeCount = initial?.resumeCount ?? 0

  const db: any = {
    _userStates: userStates,
    prepare(sql: string) {
      let args: any[] = []
      const stmt: any = {
        bind(...a: any[]) { args = a; return stmt },
        async first() {
          if (sql.includes('FROM mcp_tokens')) {
            return mcpTokens.find(t => t.token_hash === args[0]) ?? null
          }
          if (sql.includes('FROM user_state')) {
            return userStates.get(args[0]) ?? null
          }
          if (sql.includes('COUNT(*) c FROM resume')) {
            return { c: resumeCount }
          }
          return null
        },
        async run() {
          if (sql.startsWith('INSERT OR IGNORE INTO user_state')) {
            const [user_id, email, name, ai_credits] = args
            if (!userStates.has(user_id)) {
              userStates.set(user_id, { user_id, email, name, ai_credits, cached_tier: 'free', cached_tier_expires_at: null })
            }
            return { meta: { changes: 1 } }
          }
          if (sql.includes('SET ai_credits = ai_credits - 1')) {
            const uid = args[1]
            const u = userStates.get(uid)
            if (u && u.ai_credits > 0) {
              u.ai_credits -= 1
              return { meta: { changes: 1 } }
            }
            return { meta: { changes: 0 } }
          }
          if (sql.includes('SET cached_tier = ?')) {
            const [tier, exp, _now, uid] = args
            const u = userStates.get(uid)
            if (u) { u.cached_tier = tier; u.cached_tier_expires_at = exp }
            return { meta: { changes: 1 } }
          }
          return { meta: { changes: 1 } }
        },
      }
      return stmt
    },
  }
  return db
}

describe('functions/_auth & _quota', () => {
  it('generates cvk_ MCP tokens with matching SHA-256 hash', async () => {
    const tok = await generateMcpToken()
    expect(tok.raw.startsWith('cvk_')).toBe(true)
    expect(tok.prefix).toBe(tok.raw.slice(0, 12))
    expect(await sha256Hex(tok.raw)).toBe(tok.hash)
  })

  it('splits Admin RBAC read vs write properly', () => {
    const mk = (role: AuthPrincipal['role'], permissions: string[] = [], authKind: 'jwt' | 'mcp_token' = 'jwt'): AuthPrincipal => ({
      userId: 'u1', email: 'u@example.com', name: 'U', role, permissions, tier: 'free', plan: null, authKind, rawToken: 't',
    })
    expect(canReadAdmin(mk('viewer', ['zaccount:console']))).toBe(true)
    expect(canWriteAdmin(mk('viewer', ['zaccount:console']))).toBe(false)
    expect(canReadAdmin(mk('operator', ['zaccount:console']))).toBe(true)
    expect(canWriteAdmin(mk('operator', ['zaccount:console']))).toBe(false)
    expect(canWriteAdmin(mk('admin', ['zaccount:console', 'zaccount:users:write']))).toBe(true)
    expect(canWriteAdmin(mk('super_admin', []))).toBe(true)
    expect(canReadAdmin(mk('user', []))).toBe(false)
    expect(canReadAdmin(mk('admin', ['zaccount:console'], 'mcp_token'))).toBe(false)
  })

  it('resolves Z Account EdDSA JWT and cvk_ MCP token according to allowMcpToken', async () => {
    const key = await makeKey('k-auth')
    const nowSec = Math.floor(Date.now() / 1000)
    const jwt = await signJwt(key.privateKey, 'k-auth', {
      sub: 'za_u1', email: 'dev@zalize.com', name: 'Dev', email_verified: true,
      role: 'user', permissions: [], tier: 'pro', plan: 'cvkit_pro',
      iss: 'https://account.zalize.com', aud: 'zalize', iat: nowSec - 10, exp: nowSec + 600,
    })
    const tok = await generateMcpToken()
    const db = makeMockDb({
      mcpTokens: [{ id: 'mt1', user_id: 'za_u1', token_hash: tok.hash }],
      userStates: [{ user_id: 'za_u1', email: 'dev@zalize.com', name: 'Dev', ai_credits: 10, cached_tier: 'pro', cached_tier_expires_at: Date.now() + 60000 }],
    })
    const zaccount: any = {
      async fetch(input: RequestInfo | URL) {
        const u = new URL(typeof input === 'string' ? input : input.toString())
        if (u.pathname === '/api/auth/jwks') return new Response(JSON.stringify({ keys: [key.pub] }))
        if (u.pathname === '/api/entitlements') {
          return new Response(JSON.stringify({ userId: 'za_u1', appSlug: 'cvkit', tier: 'pro', isPro: true, primaryPlan: 'cvkit_pro', expiresAt: null, isLifetime: true, features: {}, activeEntitlements: [] }))
        }
        return new Response('not found', { status: 404 })
      },
    }
    const env: AuthEnv = { DB: db, UPSTASH_KV: {} as any, ZACCOUNT: zaccount }

    const pJwt = await resolvePrincipal(new Request('https://codecv.zalize.com/api/me', { headers: { Authorization: `Bearer ${jwt}` } }), env)
    expect(pJwt?.userId).toBe('za_u1')
    expect(pJwt?.authKind).toBe('jwt')

    const deniedMcpOnWeb = await resolvePrincipal(new Request('https://codecv.zalize.com/api/me', { headers: { Authorization: `Bearer ${tok.raw}` } }), env)
    expect(deniedMcpOnWeb).toBeNull()

    const pMcp = await resolvePrincipal(new Request('https://codecv.zalize.com/api/mcp', { headers: { Authorization: `Bearer ${tok.raw}` } }), env, { allowMcpToken: true })
    expect(pMcp?.userId).toBe('za_u1')
    expect(pMcp?.authKind).toBe('mcp_token')

    const entFromCache = await resolveEffectiveEntitlements(env, pMcp!, { bypassCache: true })
    expect(entFromCache.tier).toBe('pro')
    expect(entFromCache.isPro).toBe(true)

    // Expired cached_tier falls back to free
    db._userStates.get('za_u1').cached_tier_expires_at = Date.now() - 1000
    const entExpired = await resolveEffectiveEntitlements(env, pMcp!, { bypassCache: true })
    expect(entExpired.tier).toBe('free')
    expect(entExpired.isPro).toBe(false)
  })

  it('allows unlimited beta cloud resumes across tiers while enforcing atomic free AI credits', async () => {
    expect(QUOTA_BY_TIER.free.cv).toBe(-1)
    expect(QUOTA_BY_TIER.pro.cv).toBe(-1)
    expect(QUOTA_BY_TIER.max.cv).toBe(-1)

    const dbFull = makeMockDb({ resumeCount: 50 })
    expect(await enforceResumeQuota(dbFull, 'u1', 'free')).toEqual({ ok: true })
    expect(await enforceResumeQuota(dbFull, 'u1', 'pro')).toEqual({ ok: true })
    expect(await enforceResumeQuota(dbFull, 'u1', 'max')).toEqual({ ok: true })

    const dbAi = makeMockDb({ userStates: [{ user_id: 'u1', email: 'a@b.com', name: 'A', ai_credits: 1, cached_tier: 'free', cached_tier_expires_at: null }] })
    expect(await consumeAiCredit(dbAi, 'u1', 'free')).toEqual({ ok: true, remaining: 0 })
    expect(await consumeAiCredit(dbAi, 'u1', 'free')).toEqual({ ok: false })
    expect(await consumeAiCredit(dbAi, 'u1', 'pro')).toEqual({ ok: true, remaining: null })
  })
})
