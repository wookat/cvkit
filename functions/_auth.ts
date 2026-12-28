// Z Account 无状态 Ed25519 JWKS 验签 + 个人长期 MCP Token (cvk_*) + 实时权益解析 + Staff RBAC
import {
  createZalizeVerifier,
  extractBearerToken,
  type MembershipTier,
  type ZalizeRole,
} from '../shared/zalize-auth'

export interface AuthPrincipal {
  userId: string
  email: string
  name: string
  role: ZalizeRole
  permissions: string[]
  tier: MembershipTier
  plan: string | null
  authKind: 'jwt' | 'mcp_token'
  rawToken: string
}

export const ACCESS_COOKIE = 'notecv_at'
export const REFRESH_COOKIE = 'notecv_rt'
export const OAUTH_STATE_COOKIE = 'notecv_oauth_state'

export interface AuthEnv {
  DB: D1Database
  UPSTASH_KV: KVNamespace
  ZACCOUNT?: Fetcher
  ZACCOUNT_ISSUER?: string
  ZACCOUNT_SERVICE_TOKEN?: string
  ZALIZE_APP_KEY?: string
  ZALIZE_APP_SLUG?: string
}

export function readCookie(request: Request, name: string): string | null {
  const raw = request.headers.get('cookie')
  if (!raw) return null
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=')
    if (eq <= 0) continue
    const k = part.slice(0, eq).trim()
    if (k === name) {
      const val = part.slice(eq + 1).trim()
      if (!val) return null
      try {
        return decodeURIComponent(val)
      } catch {
        return val
      }
    }
  }
  return null
}

export interface EffectiveEntitlements {
  tier: MembershipTier
  isPro: boolean
  primaryPlan: string | null
  expiresAt: string | null
  isLifetime: boolean
  betaGiftTier: 'pro' | 'max' | null
  betaGiftExpiresAt: string | null
  entitlementSource: 'zaccount' | 'beta_gift' | 'free'
}

export interface UserStateRow {
  user_id: string
  email: string
  name: string
  ai_credits: number
  cached_tier: string
  cached_tier_expires_at: number | null
  beta_gift_tier?: string | null
  beta_gift_expires_at?: number | null
}

const DEFAULT_ISSUER = 'https://account.zalize.com'
const DEFAULT_APP_SLUG = 'notecv'
const ENT_CACHE_TTL_MS = 15_000

const verifierCache = new WeakMap<object, Map<string, ReturnType<typeof createZalizeVerifier>>>()
let defaultVerifier: ReturnType<typeof createZalizeVerifier> | null = null
const entCache = new Map<string, { value: EffectiveEntitlements; exp: number }>()

function getVerifier(env: AuthEnv) {
  const issuer = (env.ZACCOUNT_ISSUER || DEFAULT_ISSUER).replace(/\/+$/, '')
  if (env.ZACCOUNT) {
    let byIssuer = verifierCache.get(env.ZACCOUNT)
    if (!byIssuer) {
      byIssuer = new Map()
      verifierCache.set(env.ZACCOUNT, byIssuer)
    }
    let v = byIssuer.get(issuer)
    if (!v) {
      v = createZalizeVerifier({ issuer, audience: 'zalize', serviceBinding: env.ZACCOUNT })
      byIssuer.set(issuer, v)
    }
    return v
  }
  if (!defaultVerifier || defaultVerifier.issuer !== issuer) {
    defaultVerifier = createZalizeVerifier({ issuer, audience: 'zalize' })
  }
  return defaultVerifier
}

const toHex = (buf: ArrayBuffer | Uint8Array) =>
  [...(buf instanceof Uint8Array ? buf : new Uint8Array(buf))]
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return toHex(digest)
}

export async function generateMcpToken(): Promise<{ raw: string; prefix: string; hash: string }> {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  const raw = `cvk_${toHex(bytes)}`
  const prefix = raw.slice(0, 12)
  const hash = await sha256Hex(raw)
  return { raw, prefix, hash }
}

function normalizeTier(raw: unknown): MembershipTier {
  if (raw === 'max') return 'max'
  if (raw === 'pro') return 'pro'
  return 'free'
}

function tierRank(t: MembershipTier): number {
  if (t === 'max') return 2
  if (t === 'pro') return 1
  return 0
}

export function invalidateEntitlementCache(userId: string): void {
  entCache.delete(`jwt:${userId}`)
  entCache.delete(`mcp_token:${userId}`)
}

async function readActiveBetaGift(
  db: D1Database,
  userId: string,
): Promise<{ tier: 'pro' | 'max' | null; expiresAt: string | null }> {
  try {
    const row = await db
      .prepare('SELECT beta_gift_tier, beta_gift_expires_at FROM user_state WHERE user_id = ? LIMIT 1')
      .bind(userId)
      .first<{ beta_gift_tier?: string | null; beta_gift_expires_at?: number | null }>()
    if (!row?.beta_gift_tier) return { tier: null, expiresAt: null }
    const norm = normalizeTier(row.beta_gift_tier)
    if (norm === 'free') return { tier: null, expiresAt: null }
    const expMs = row.beta_gift_expires_at !== null && row.beta_gift_expires_at !== undefined
      ? Number(row.beta_gift_expires_at)
      : null
    if (expMs !== null && Number.isFinite(expMs) && expMs <= Date.now()) {
      return { tier: null, expiresAt: null }
    }
    return {
      tier: norm,
      expiresAt: expMs !== null && Number.isFinite(expMs) ? new Date(expMs).toISOString() : null,
    }
  } catch {
    return { tier: null, expiresAt: null }
  }
}

export async function ensureUserState(
  db: D1Database,
  p: { userId: string; email?: string; name?: string },
): Promise<UserStateRow> {
  const now = Date.now()
  await db
    .prepare(
      'INSERT OR IGNORE INTO user_state (user_id, email, name, ai_credits, cached_tier, cached_tier_expires_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .bind(p.userId, p.email || '', p.name || '', 10, 'free', null, now, now)
    .run()

  const row = await db
    .prepare('SELECT user_id, email, name, ai_credits, cached_tier, cached_tier_expires_at FROM user_state WHERE user_id = ?')
    .bind(p.userId)
    .first<UserStateRow>()

  if (row) {
    if ((p.email && row.email !== p.email) || (p.name && row.name !== p.name)) {
      await db
        .prepare('UPDATE user_state SET email = ?, name = ?, updated_at = ? WHERE user_id = ?')
        .bind(p.email || row.email, p.name || row.name, now, p.userId)
        .run()
        .catch(() => {})
    }
    return row
  }

  return {
    user_id: p.userId,
    email: p.email || '',
    name: p.name || '',
    ai_credits: 10,
    cached_tier: 'free',
    cached_tier_expires_at: null,
  }
}

export async function resolvePrincipal(
  request: Request,
  env: AuthEnv,
  opts: { allowMcpToken?: boolean; waitUntil?: (p: Promise<unknown>) => void } = {},
): Promise<AuthPrincipal | null> {
  const bearer = extractBearerToken(request)
  const cookieToken = !bearer ? readCookie(request, ACCESS_COOKIE) : null
  const token = bearer || cookieToken
  if (!token) return null

  if (token.startsWith('cvk_')) {
    if (!bearer || !opts.allowMcpToken) return null
    const hash = await sha256Hex(token)
    const row = await env.DB.prepare('SELECT id, user_id FROM mcp_tokens WHERE token_hash = ? LIMIT 1')
      .bind(hash)
      .first<{ id: string; user_id: string }>()
    if (!row) return null

    const touch = env.DB.prepare('UPDATE mcp_tokens SET last_used_at = ? WHERE id = ?')
      .bind(Date.now(), row.id)
      .run()
      .catch(() => {})
    if (opts.waitUntil) opts.waitUntil(touch)
    else void touch

    const st = await env.DB.prepare('SELECT user_id, email, name, cached_tier, cached_tier_expires_at FROM user_state WHERE user_id = ?')
      .bind(row.user_id)
      .first<UserStateRow>()

    const cachedValid =
      st && (!st.cached_tier_expires_at || Number(st.cached_tier_expires_at) > Date.now())
        ? normalizeTier(st.cached_tier)
        : 'free'

    return {
      userId: row.user_id,
      email: st?.email || '',
      name: st?.name || '',
      role: 'user',
      permissions: [],
      tier: cachedValid,
      plan: null,
      authKind: 'mcp_token',
      rawToken: token,
    }
  }

  try {
    const verified = await getVerifier(env).verifyToken(token)
    return {
      userId: verified.id,
      email: verified.email,
      name: verified.name || verified.email.split('@')[0] || '',
      role: verified.role,
      permissions: verified.permissions,
      tier: verified.tier,
      plan: verified.plan,
      authKind: 'jwt',
      rawToken: token,
    }
  } catch {
    return null
  }
}

export async function resolveEffectiveEntitlements(
  env: AuthEnv,
  principal: AuthPrincipal,
  opts: { bypassCache?: boolean } = {},
): Promise<EffectiveEntitlements> {
  const cacheKey = `${principal.authKind}:${principal.userId}`
  if (opts.bypassCache) {
    entCache.delete(`jwt:${principal.userId}`)
    entCache.delete(`mcp_token:${principal.userId}`)
  } else {
    const hit = entCache.get(cacheKey)
    if (hit && hit.exp > Date.now()) return hit.value
  }

  const verifier = getVerifier(env)
  let resolved: {
    tier: MembershipTier
    isPro: boolean
    primaryPlan: string | null
    expiresAt: string | null
    isLifetime: boolean
  } | null = null

  const appSlug = (env.ZALIZE_APP_SLUG || DEFAULT_APP_SLUG).trim() || DEFAULT_APP_SLUG

  if (principal.authKind === 'jwt') {
    try {
      const live = await verifier.fetchEntitlements({ appSlug, bearerToken: principal.rawToken })
      resolved = {
        tier: live.tier,
        isPro: live.isPro,
        primaryPlan: live.primaryPlan,
        expiresAt: live.expiresAt,
        isLifetime: live.isLifetime,
      }
      let cachedExpMs: number | null = null
      if (!live.isLifetime) {
        if (live.expiresAt) {
          const parsedExp = Date.parse(live.expiresAt)
          // Never treat an unparseable expiresAt as lifetime (null) — use conservative short TTL instead
          cachedExpMs = Number.isFinite(parsedExp) ? parsedExp : Date.now() + 60_000
        } else if (live.tier !== 'free') {
          cachedExpMs = Date.now() + 60_000
        }
      }
      await ensureUserState(env.DB, principal).catch(() => {})
      await env.DB.prepare('UPDATE user_state SET cached_tier = ?, cached_tier_expires_at = ?, updated_at = ? WHERE user_id = ?')
        .bind(live.tier, cachedExpMs, Date.now(), principal.userId)
        .run()
        .catch(() => {})
    } catch {
      resolved = {
        tier: principal.tier,
        isPro: principal.tier === 'pro' || principal.tier === 'max',
        primaryPlan: principal.plan,
        expiresAt: null,
        isLifetime: false,
      }
    }
  } else {
    if (env.ZACCOUNT_SERVICE_TOKEN) {
      try {
        const live = await verifier.fetchEntitlements({
          appSlug,
          serviceToken: env.ZACCOUNT_SERVICE_TOKEN,
          userId: principal.userId,
        })
        resolved = {
          tier: live.tier,
          isPro: live.isPro,
          primaryPlan: live.primaryPlan,
          expiresAt: live.expiresAt,
          isLifetime: live.isLifetime,
        }
      } catch {
        // Fall through to cached_tier in user_state
      }
    }
    if (!resolved) {
      const st = await env.DB.prepare('SELECT cached_tier, cached_tier_expires_at FROM user_state WHERE user_id = ?')
        .bind(principal.userId)
        .first<{ cached_tier?: string; cached_tier_expires_at?: number | null }>()
      const valid = Boolean(st && (!st.cached_tier_expires_at || Number(st.cached_tier_expires_at) > Date.now()))
      const tier: MembershipTier = valid && st ? normalizeTier(st.cached_tier) : 'free'
      resolved = {
        tier,
        isPro: tier === 'pro' || tier === 'max',
        primaryPlan: null,
        expiresAt: valid && st?.cached_tier_expires_at ? new Date(st.cached_tier_expires_at).toISOString() : null,
        isLifetime: Boolean(valid && tier !== 'free' && st?.cached_tier_expires_at === null),
      }
    }
  }

  const base = resolved ?? {
    tier: 'free' as MembershipTier,
    isPro: false,
    primaryPlan: null,
    expiresAt: null,
    isLifetime: false,
  }
  const gift = await readActiveBetaGift(env.DB, principal.userId)
  const useGift = Boolean(gift.tier && tierRank(gift.tier) > tierRank(base.tier))
  const finalTier: MembershipTier = useGift && gift.tier ? gift.tier : base.tier
  const finalRes: EffectiveEntitlements = {
    tier: finalTier,
    isPro: finalTier === 'pro' || finalTier === 'max',
    primaryPlan: useGift && gift.tier ? `beta_gift_${gift.tier}` : base.primaryPlan,
    expiresAt: useGift ? gift.expiresAt : base.expiresAt,
    isLifetime: useGift ? false : base.isLifetime,
    betaGiftTier: gift.tier,
    betaGiftExpiresAt: gift.expiresAt,
    entitlementSource: useGift ? 'beta_gift' : base.tier !== 'free' ? 'zaccount' : 'free',
  }
  entCache.set(cacheKey, { value: finalRes, exp: Date.now() + ENT_CACHE_TTL_MS })
  return finalRes
}

export function canReadAdmin(p: AuthPrincipal | null): boolean {
  if (!p || p.authKind !== 'jwt') return false
  if (p.role === 'super_admin' || p.role === 'admin' || p.role === 'operator' || p.role === 'viewer') return true
  return p.permissions.includes('zaccount:console')
}

export function canWriteAdmin(p: AuthPrincipal | null): boolean {
  if (!p || p.authKind !== 'jwt') return false
  if (p.role === 'super_admin' || p.role === 'admin') return true
  return p.permissions.includes('zaccount:users:write')
}
