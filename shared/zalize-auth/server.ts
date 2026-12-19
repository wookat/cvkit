import { fromBase64Url } from './pkce'
import {
  ZalizeAuthError,
  type MembershipTier,
  type ResolvedEntitlements,
  type ServiceFetcher,
  type VerifiedZalizeUser,
  type ZalizeJwtClaims,
  type ZalizeRole,
} from './types'

export interface ZalizeVerifierOptions {
  /** Expected JWT `iss` claim & base URL. Defaults to `https://account.zalize.com`. */
  issuer?: string
  /** Expected JWT `aud` claim. Defaults to `'zalize'`. */
  audience?: string
  /** Optional override for JWKS endpoint URL. Defaults to `${issuer}/api/auth/jwks`. */
  jwksUrl?: string
  /** Allowed clock skew in seconds for `exp` / `nbf` checks. Defaults to `30`. */
  clockSkewSeconds?: number
  /** JWKS in-memory cache TTL in milliseconds. Defaults to 10 minutes. */
  jwksCacheTtlMs?: number
  /** Require `email_verified === true` (default `true`). */
  requireVerifiedEmail?: boolean
  /** Optional Cloudflare Workers Service Binding to `zaccount` for zero-RTT JWKS/entitlement fetches. */
  serviceBinding?: ServiceFetcher
  /** Custom fetch implementation. Defaults to `globalThis.fetch`. */
  fetch?: typeof globalThis.fetch
}

interface JwkEntry extends JsonWebKey {
  kid?: string
  alg?: string
  kty?: string
  crv?: string
}

interface CachedJwks {
  keys: JwkEntry[]
  fetchedAt: number
}

const VALID_ROLES = new Set<ZalizeRole>(['super_admin', 'admin', 'operator', 'viewer', 'user'])

function normalizeRole(raw: unknown): ZalizeRole {
  return typeof raw === 'string' && VALID_ROLES.has(raw as ZalizeRole) ? (raw as ZalizeRole) : 'user'
}

function normalizeTier(raw: unknown): MembershipTier {
  if (raw === 'max') return 'max'
  if (raw === 'pro') return 'pro'
  return 'free'
}

export function extractBearerToken(
  reqOrHeaders: Request | Headers | { authorization?: string; Authorization?: string }
): string | null {
  let raw: string | null = null
  if (reqOrHeaders instanceof Request) {
    raw = reqOrHeaders.headers.get('authorization')
  } else if (reqOrHeaders instanceof Headers) {
    raw = reqOrHeaders.get('authorization')
  } else {
    raw = reqOrHeaders.authorization ?? reqOrHeaders.Authorization ?? null
  }
  if (!raw) return null
  const m = /^Bearer\s+(.+)$/i.exec(raw.trim())
  return m?.[1]?.trim() || null
}

export function hasPermission(user: Pick<VerifiedZalizeUser, 'permissions'>, perm: string): boolean {
  return user.permissions.includes(perm)
}

export function hasAnyPermission(
  user: Pick<VerifiedZalizeUser, 'permissions'>,
  perms: readonly string[]
): boolean {
  return perms.some((p) => user.permissions.includes(p))
}

export function requirePermission(
  user: Pick<VerifiedZalizeUser, 'permissions'>,
  perm: string
): void {
  if (!hasPermission(user, perm)) {
    throw new ZalizeAuthError(`Missing required permission: ${perm}`, 'forbidden', 403)
  }
}

export function createZalizeVerifier(options: ZalizeVerifierOptions = {}) {
  const issuer = (options.issuer ?? 'https://account.zalize.com').replace(/\/+$/, '')
  const audience = options.audience ?? 'zalize'
  const jwksUrl = options.jwksUrl ?? `${issuer}/api/auth/jwks`
  const clockSkew = options.clockSkewSeconds ?? 30
  const jwksCacheTtlMs = options.jwksCacheTtlMs ?? 10 * 60_000
  const requireVerifiedEmail = options.requireVerifiedEmail ?? true
  const serviceBinding = options.serviceBinding
  const fetchFn = options.fetch ?? globalThis.fetch.bind(globalThis)

  let cache: CachedJwks | null = null
  let lastForcedRefreshAt = 0
  const FORCED_REFRESH_COOLDOWN_MS = 15_000
  const importedKeys = new Map<string, CryptoKey>()

  async function doFetch(url: string, init?: RequestInit): Promise<Response> {
    if (serviceBinding) {
      const target = new URL(url)
      return serviceBinding.fetch(`https://zaccount.internal${target.pathname}${target.search}`, init)
    }
    return fetchFn(url, init)
  }

  async function loadJwks(force = false): Promise<JwkEntry[]> {
    const now = Date.now()
    if (!force && cache && now - cache.fetchedAt < jwksCacheTtlMs) {
      return cache.keys
    }
    const res = await doFetch(jwksUrl, {
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) {
      throw new ZalizeAuthError(`Failed to fetch JWKS (${res.status})`, 'jwks_fetch_failed', 502)
    }
    const body = (await res.json()) as { keys?: unknown }
    const keys = Array.isArray(body?.keys) ? (body.keys as JwkEntry[]) : []
    cache = { keys, fetchedAt: now }
    importedKeys.clear()
    return keys
  }

  async function importEd25519Key(jwk: JwkEntry): Promise<CryptoKey | null> {
    const cacheKey = jwk.kid || JSON.stringify(jwk)
    const existing = importedKeys.get(cacheKey)
    if (existing) return existing
    try {
      const key = await crypto.subtle.importKey('jwk', jwk, { name: 'Ed25519' }, false, ['verify'])
      importedKeys.set(cacheKey, key)
      return key
    } catch {
      return null
    }
  }

  async function verifySignature(
    headerB64: string,
    payloadB64: string,
    sigBytes: Uint8Array,
    kid?: string
  ): Promise<boolean> {
    const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`)

    const tryKeys = async (keys: JwkEntry[]): Promise<boolean> => {
      const candidates = kid ? keys.filter((k) => k.kid === kid) : keys
      for (const jwk of candidates) {
        const key = await importEd25519Key(jwk)
        if (!key) continue
        try {
          const ok = await crypto.subtle.verify(
            { name: 'Ed25519' },
            key,
            sigBytes as BufferSource,
            signingInput as BufferSource
          )
          if (ok) return true
        } catch {
          continue
        }
      }
      return false
    }

    const keys = await loadJwks(false)
    if (await tryKeys(keys)) return true

    // Key rotation safety: refresh JWKS once if the `kid` wasn't in our cache (with cooldown to prevent bogus-kid amplification)
    if (kid && !keys.some((k) => k.kid === kid)) {
      const now = Date.now()
      if (now - lastForcedRefreshAt >= FORCED_REFRESH_COOLDOWN_MS) {
        lastForcedRefreshAt = now
        const fresh = await loadJwks(true)
        if (await tryKeys(fresh)) return true
      }
    }

    return false
  }

  /**
   * Statelessly verify an EdDSA JWT issued by Zalize Account (`account.zalize.com`).
   * Works in Cloudflare Workers, Node 20+, Deno, Bun, and Next.js Edge Runtime with zero dependencies.
   */
  async function verifyToken(token: string): Promise<VerifiedZalizeUser> {
    const clean = token.trim()
    const parts = clean.split('.')
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
      throw new ZalizeAuthError('Malformed JWT.', 'invalid_token', 401)
    }

    const [headerB64, payloadB64, sigB64] = parts
    const hdrBytes = fromBase64Url(headerB64)
    const payBytes = fromBase64Url(payloadB64)
    const sigBytes = fromBase64Url(sigB64)
    if (!hdrBytes || !payBytes || !sigBytes) {
      throw new ZalizeAuthError('Invalid base64url encoding in JWT.', 'invalid_token', 401)
    }

    let header: { alg?: string; kid?: string }
    let claims: ZalizeJwtClaims
    try {
      header = JSON.parse(new TextDecoder().decode(hdrBytes)) as { alg?: string; kid?: string }
      claims = JSON.parse(new TextDecoder().decode(payBytes)) as ZalizeJwtClaims
    } catch {
      throw new ZalizeAuthError('Invalid JSON payload in JWT.', 'invalid_token', 401)
    }

    if (header.alg !== 'EdDSA') {
      throw new ZalizeAuthError(`Unsupported JWT algorithm: ${String(header.alg)}`, 'invalid_alg', 401)
    }

    const nowSec = Math.floor(Date.now() / 1000)
    if (typeof claims.exp !== 'number' || nowSec > claims.exp + clockSkew) {
      throw new ZalizeAuthError('JWT has expired.', 'token_expired', 401)
    }
    if (typeof claims.nbf === 'number' && nowSec + clockSkew < claims.nbf) {
      throw new ZalizeAuthError('JWT is not active yet.', 'token_not_active', 401)
    }
    if (typeof claims.iss !== 'string' || claims.iss.replace(/\/+$/, '') !== issuer) {
      throw new ZalizeAuthError('JWT issuer mismatch.', 'invalid_issuer', 401)
    }
    const audOk = Array.isArray(claims.aud)
      ? claims.aud.includes(audience)
      : claims.aud === audience
    if (!audOk) {
      throw new ZalizeAuthError('JWT audience mismatch.', 'invalid_audience', 401)
    }

    const verifiedSig = await verifySignature(headerB64, payloadB64, sigBytes, header.kid)
    if (!verifiedSig) {
      throw new ZalizeAuthError('JWT signature verification failed.', 'invalid_signature', 401)
    }

    const emailVerified = claims.email_verified === true || claims.emailVerified === true
    if (requireVerifiedEmail && !emailVerified) {
      throw new ZalizeAuthError('Email address is not verified.', 'email_unverified', 403)
    }

    const id =
      (typeof claims.sub === 'string' && claims.sub) ||
      (typeof claims.id === 'string' && claims.id) ||
      ''
    const email = typeof claims.email === 'string' ? claims.email.trim().toLowerCase() : ''
    if (!id || !email) {
      throw new ZalizeAuthError('JWT missing required identity claims.', 'invalid_claims', 401)
    }

    const permissions = Array.isArray(claims.permissions)
      ? claims.permissions.filter((p): p is string => typeof p === 'string')
      : []

    return {
      id,
      email,
      name: typeof claims.name === 'string' ? claims.name : '',
      emailVerified,
      role: normalizeRole(claims.role),
      permissions,
      tier: normalizeTier(claims.tier),
      plan: typeof claims.plan === 'string' ? claims.plan : null,
      claims,
    }
  }

  /**
   * Verify `Authorization: Bearer <jwt>` directly from an incoming Request or Headers object.
   */
  async function verifyRequest(
    reqOrHeaders: Request | Headers | { authorization?: string; Authorization?: string }
  ): Promise<VerifiedZalizeUser> {
    const token = extractBearerToken(reqOrHeaders)
    if (!token) {
      throw new ZalizeAuthError('Missing Bearer authorization header.', 'missing_token', 401)
    }
    return verifyToken(token)
  }

  /**
   * Real-time C-end membership/entitlement lookup for backend services.
   * Provide either:
   * - `bearerToken` (end-user's OAuth/SSO JWT) — looks up the caller's own entitlements, OR
   * - `serviceToken` (`zat_...` with `memberships:read`) + `userId` — server-to-server lookup.
   */
  async function fetchEntitlements(input: {
    appSlug?: string
    bearerToken?: string
    serviceToken?: string
    userId?: string
  }): Promise<ResolvedEntitlements> {
    const url = new URL(`${issuer}/api/entitlements`)
    if (input.appSlug?.trim()) url.searchParams.set('app', input.appSlug.trim())

    const headers: Record<string, string> = { Accept: 'application/json' }
    if (input.serviceToken && input.userId) {
      url.searchParams.set('userId', input.userId.trim())
      headers.Authorization = `Bearer ${input.serviceToken.trim()}`
    } else if (input.bearerToken) {
      headers.Authorization = `Bearer ${input.bearerToken.trim()}`
    } else {
      throw new ZalizeAuthError(
        'Provide either `bearerToken` or `serviceToken` + `userId`.',
        'invalid_arguments',
        400
      )
    }

    const res = await doFetch(url.toString(), { method: 'GET', headers })
    if (!res.ok) {
      throw new ZalizeAuthError(
        `Entitlements request failed (${res.status})`,
        'entitlements_failed',
        res.status
      )
    }
    return (await res.json()) as ResolvedEntitlements
  }

  return {
    issuer,
    audience,
    jwksUrl,
    verifyToken,
    verifyRequest,
    fetchEntitlements,
    extractBearerToken,
    hasPermission,
    hasAnyPermission,
    requirePermission,
  }
}

export { ZalizeAuthError } from './types'
