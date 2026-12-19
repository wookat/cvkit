import { computeS256Challenge, generatePkcePair, generateRandomString } from './pkce'
import {
  ZalizeAuthError,
  type KeyValueStorage,
  type OAuthTokenResponse,
  type OpenIdConfiguration,
  type RedeemCodeResponse,
  type ResolvedEntitlements,
  type ZalizeUserSummary,
} from './types'

export interface ZalizeAuthClientOptions {
  /** Zalize Account issuer origin. Defaults to `https://account.zalize.com`. */
  issuer?: string
  /**
   * Auth integration mode:
   * - `'cookie'` — cross-subdomain SSO for `*.zalize.com` apps (default when `clientId` is omitted)
   * - `'pkce'` — standard OAuth2 Authorization Code + PKCE S256 for independent domains & third-party apps
   */
  mode?: 'cookie' | 'pkce'
  /** Display name shown on the hosted login banner (Cookie SSO mode). */
  appName?: string
  /** Registered OAuth2 `client_id` (`zcli_...`) for independent-domain PKCE mode. */
  clientId?: string
  /** Registered OAuth2 `redirect_uri` for independent-domain PKCE mode. */
  redirectUri?: string
  /** Optional `client_secret` (only use in confidential server environments, never in browsers). */
  clientSecret?: string
  /** OAuth2 scopes. Defaults to `'openid profile email entitlements'`. */
  scope?: string
  /** Storage for PKCE verifier/state and persisted tokens. Defaults to `sessionStorage` if available. */
  storage?: KeyValueStorage
  /** Key prefix used inside `storage`. Defaults to `'zalize_auth:'`. */
  storagePrefix?: string
  /** Custom fetch implementation. Defaults to `globalThis.fetch`. */
  fetch?: typeof globalThis.fetch
}

interface StoredPkceState {
  verifier: string
  state: string
  nonce: string
  redirectUri: string
  createdAt: number
}

interface StoredSessionTokens {
  accessToken: string
  refreshToken?: string
  expiresAt: number
  user?: ZalizeUserSummary
}

function createMemoryStorage(): KeyValueStorage {
  const map = new Map<string, string>()
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v)
    },
    removeItem: (k) => {
      map.delete(k)
    },
  }
}

function getDefaultStorage(): KeyValueStorage {
  try {
    if (typeof globalThis.sessionStorage !== 'undefined') {
      return globalThis.sessionStorage
    }
  } catch {
    // Restricted storage environment (e.g. sandboxed iframe or SSR)
  }
  return createMemoryStorage()
}

function decodeJwtExpMs(token: string): number {
  try {
    const seg = token.split('.')[1]
    if (!seg) return Date.now() + 14 * 60_000
    const pad = seg.length % 4 === 0 ? '' : '='.repeat(4 - (seg.length % 4))
    const parsed = JSON.parse(atob(seg.replace(/-/g, '+').replace(/_/g, '/') + pad)) as {
      exp?: unknown
    }
    if (typeof parsed.exp === 'number') {
      return parsed.exp * 1000
    }
  } catch {
    // ignore decode issues
  }
  return Date.now() + 14 * 60_000
}

export function createZalizeAuthClient(options: ZalizeAuthClientOptions = {}) {
  const issuer = (options.issuer ?? 'https://account.zalize.com').replace(/\/+$/, '')
  const mode: 'cookie' | 'pkce' = options.mode ?? (options.clientId ? 'pkce' : 'cookie')
  const defaultScope = options.scope ?? 'openid profile email entitlements'
  const storage = options.storage ?? getDefaultStorage()
  const prefix = options.storagePrefix ?? 'zalize_auth:'
  const fetchFn = options.fetch ?? globalThis.fetch.bind(globalThis)

  const PKCE_KEY = `${prefix}pkce`
  const SESSION_KEY = `${prefix}session`

  let memToken: { token: string; expiresAt: number } | null = null

  function readSession(): StoredSessionTokens | null {
    try {
      const raw = storage.getItem(SESSION_KEY)
      if (!raw) return null
      return JSON.parse(raw) as StoredSessionTokens
    } catch {
      return null
    }
  }

  function writeSession(next: StoredSessionTokens | null): void {
    if (!next) {
      storage.removeItem(SESSION_KEY)
      memToken = null
      return
    }
    storage.setItem(SESSION_KEY, JSON.stringify(next))
    memToken = { token: next.accessToken, expiresAt: next.expiresAt }
  }

  /**
   * Mode A (`*.zalize.com` Cookie SSO): build the hosted login URL.
   */
  function buildLoginUrl(params: { redirect?: string; app?: string; email?: string } = {}): string {
    const url = new URL(`${issuer}/`)
    const target =
      params.redirect ?? (typeof window !== 'undefined' ? window.location.href : undefined)
    if (target) url.searchParams.set('redirect', target)
    const appLabel = params.app ?? options.appName
    if (appLabel) url.searchParams.set('app', appLabel)
    if (params.email?.trim()) url.searchParams.set('email', params.email.trim())
    return url.toString()
  }

  /**
   * Mode B (Independent-domain OAuth2 + PKCE S256): create authorize URL and persist PKCE verifier/state.
   * When `autoRedirect` is true (default in browsers), navigates to `account.zalize.com/authorize`.
   */
  async function startLogin(
    params: {
      redirect?: string
      redirectUri?: string
      app?: string
      email?: string
      scope?: string
      autoRedirect?: boolean
    } = {}
  ): Promise<string> {
    if (mode === 'cookie') {
      const url = buildLoginUrl({
        redirect: params.redirect,
        app: params.app,
        email: params.email,
      })
      if (params.autoRedirect !== false && typeof window !== 'undefined') {
        window.location.assign(url)
      }
      return url
    }

    const clientId = options.clientId
    const redirectUri = params.redirectUri ?? options.redirectUri
    if (!clientId || !redirectUri) {
      throw new ZalizeAuthError(
        'PKCE mode requires both `clientId` and `redirectUri`.',
        'missing_pkce_config',
        400
      )
    }

    const pkce = await generatePkcePair()
    const state = generateRandomString(24)
    const nonce = generateRandomString(18)

    const saved: StoredPkceState = {
      verifier: pkce.verifier,
      state,
      nonce,
      redirectUri,
      createdAt: Date.now(),
    }
    storage.setItem(PKCE_KEY, JSON.stringify(saved))

    const url = new URL(`${issuer}/authorize`)
    url.searchParams.set('client_id', clientId)
    url.searchParams.set('redirect_uri', redirectUri)
    url.searchParams.set('response_type', 'code')
    url.searchParams.set('scope', params.scope ?? defaultScope)
    url.searchParams.set('code_challenge', pkce.challenge)
    url.searchParams.set('code_challenge_method', pkce.method)
    url.searchParams.set('state', state)
    url.searchParams.set('nonce', nonce)
    if (params.email?.trim()) url.searchParams.set('email', params.email.trim())

    const full = url.toString()
    if (params.autoRedirect !== false && typeof window !== 'undefined') {
      window.location.assign(full)
    }
    return full
  }

  /**
   * Mode B callback handler: validates `state` and exchanges `code` + `code_verifier` for EdDSA JWT + rotating refresh_token.
   */
  async function handleCallback(
    callbackUrlOrSearch?: string
  ): Promise<{
    accessToken: string
    refreshToken?: string
    expiresIn: number
    user?: ZalizeUserSummary
  }> {
    const clientId = options.clientId
    if (!clientId) {
      throw new ZalizeAuthError('`clientId` is required to handle OAuth callback.', 'missing_client_id')
    }

    const raw =
      callbackUrlOrSearch ?? (typeof window !== 'undefined' ? window.location.search : '')
    const search = raw.includes('?') ? raw.slice(raw.indexOf('?')) : raw
    const qs = new URLSearchParams(search)

    const oauthErr = qs.get('error')
    if (oauthErr) {
      throw new ZalizeAuthError(
        qs.get('error_description') || oauthErr,
        oauthErr,
        400
      )
    }

    const code = qs.get('code')?.trim()
    const state = qs.get('state')?.trim()
    if (!code) {
      throw new ZalizeAuthError('Missing authorization `code` parameter.', 'missing_code', 400)
    }

    const savedRaw = storage.getItem(PKCE_KEY)
    storage.removeItem(PKCE_KEY)
    if (!savedRaw) {
      throw new ZalizeAuthError('PKCE verifier state not found or already consumed.', 'missing_pkce_state', 400)
    }
    const saved = JSON.parse(savedRaw) as StoredPkceState
    if (saved.state && state !== saved.state) {
      throw new ZalizeAuthError('OAuth `state` mismatch (possible CSRF).', 'state_mismatch', 400)
    }

    const body: Record<string, string> = {
      grant_type: 'authorization_code',
      client_id: clientId,
      redirect_uri: saved.redirectUri,
      code,
      code_verifier: saved.verifier,
    }
    if (options.clientSecret) body.client_secret = options.clientSecret

    const res = await fetchFn(`${issuer}/api/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = (await res.json().catch(() => ({}))) as Partial<OAuthTokenResponse> & {
      error?: string
      error_description?: string
    }
    if (!res.ok || !data.access_token) {
      throw new ZalizeAuthError(
        data.error_description || data.error || `Token exchange failed (${res.status})`,
        data.error || 'token_exchange_failed',
        res.status
      )
    }

    const expiresIn = typeof data.expires_in === 'number' ? data.expires_in : 900
    writeSession({
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: Date.now() + expiresIn * 1000,
      user: data.user,
    })

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresIn,
      user: data.user,
    }
  }

  /**
   * Mode B token refresh: exchanges the rotating 30-day `refresh_token` for a fresh EdDSA JWT and new refresh token.
   */
  async function refreshAccessToken(explicitRefreshToken?: string): Promise<string | null> {
    const clientId = options.clientId
    const session = readSession()
    const refreshToken = explicitRefreshToken ?? session?.refreshToken
    if (!clientId || !refreshToken) return null

    const body: Record<string, string> = {
      grant_type: 'refresh_token',
      client_id: clientId,
      refresh_token: refreshToken,
    }
    if (options.clientSecret) body.client_secret = options.clientSecret

    const res = await fetchFn(`${issuer}/api/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        writeSession(null)
      }
      return null
    }
    const data = (await res.json()) as OAuthTokenResponse
    const expiresIn = typeof data.expires_in === 'number' ? data.expires_in : 900
    writeSession({
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? refreshToken,
      expiresAt: Date.now() + expiresIn * 1000,
      user: data.user ?? session?.user,
    })
    return data.access_token
  }

  /**
   * Returns a valid EdDSA Bearer JWT in either mode (automatically reusing cached token or refreshing when <30s remain).
   */
  async function getToken(opts: { forceRefresh?: boolean } = {}): Promise<string | null> {
    const now = Date.now()
    if (!opts.forceRefresh && memToken && memToken.expiresAt - 30_000 > now) {
      return memToken.token
    }

    if (mode === 'pkce') {
      const session = readSession()
      if (!opts.forceRefresh && session && session.expiresAt - 30_000 > now) {
        memToken = { token: session.accessToken, expiresAt: session.expiresAt }
        return session.accessToken
      }
      if (session?.refreshToken) {
        return refreshAccessToken(session.refreshToken)
      }
      return null
    }

    // Cookie SSO mode
    const res = await fetchFn(`${issuer}/api/auth/token`, {
      method: 'GET',
      credentials: 'include',
    })
    if (!res.ok) {
      memToken = null
      return null
    }
    const data = (await res.json()) as { token?: unknown }
    if (typeof data.token !== 'string' || !data.token) {
      memToken = null
      return null
    }
    memToken = { token: data.token, expiresAt: decodeJwtExpMs(data.token) }
    return data.token
  }

  /**
   * Real-time C-end membership/entitlement query (`GET /api/entitlements?app=...`).
   */
  async function getEntitlements(appSlug?: string): Promise<ResolvedEntitlements> {
    const url = new URL(`${issuer}/api/entitlements`)
    if (appSlug?.trim()) url.searchParams.set('app', appSlug.trim())

    const headers: Record<string, string> = {}
    let credentials: RequestCredentials | undefined
    if (mode === 'pkce') {
      const token = await getToken()
      if (!token) throw new ZalizeAuthError('Not signed in.', 'unauthorized', 401)
      headers.Authorization = `Bearer ${token}`
    } else {
      credentials = 'include'
    }

    const res = await fetchFn(url.toString(), { method: 'GET', headers, credentials })
    if (!res.ok) {
      throw new ZalizeAuthError(`Entitlements lookup failed (${res.status})`, 'entitlements_failed', res.status)
    }
    return (await res.json()) as ResolvedEntitlements
  }

  /**
   * Redeem a membership code (`ZAL-XXXX-XXXX-XXXX`) for the current user (`POST /api/entitlements/redeem`).
   */
  async function redeemCode(code: string): Promise<RedeemCodeResponse> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    let credentials: RequestCredentials | undefined
    if (mode === 'pkce') {
      const token = await getToken()
      if (!token) throw new ZalizeAuthError('Not signed in.', 'unauthorized', 401)
      headers.Authorization = `Bearer ${token}`
    } else {
      credentials = 'include'
    }

    const res = await fetchFn(`${issuer}/api/entitlements/redeem`, {
      method: 'POST',
      headers,
      credentials,
      body: JSON.stringify({ code }),
    })
    const data = (await res.json().catch(() => ({}))) as Partial<RedeemCodeResponse> & { error?: string }
    if (!res.ok || !data.ok) {
      throw new ZalizeAuthError(
        data.error || `Redeem failed (${res.status})`,
        data.error || 'redeem_failed',
        res.status
      )
    }
    return data as RedeemCodeResponse
  }

  /**
   * Standard OIDC UserInfo endpoint (`GET /api/oauth/userinfo`).
   */
  async function getUserInfo(explicitAccessToken?: string): Promise<Record<string, unknown>> {
    const token = explicitAccessToken ?? (await getToken())
    if (!token) throw new ZalizeAuthError('Not signed in.', 'unauthorized', 401)
    const res = await fetchFn(`${issuer}/api/oauth/userinfo`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) {
      throw new ZalizeAuthError(`UserInfo failed (${res.status})`, 'userinfo_failed', res.status)
    }
    return (await res.json()) as Record<string, unknown>
  }

  /**
   * Fetch OIDC discovery document (`/.well-known/openid-configuration`).
   */
  async function getOpenIdConfig(): Promise<OpenIdConfiguration> {
    const res = await fetchFn(`${issuer}/.well-known/openid-configuration`)
    if (!res.ok) {
      throw new ZalizeAuthError(`Discovery failed (${res.status})`, 'discovery_failed', res.status)
    }
    return (await res.json()) as OpenIdConfiguration
  }

  /**
   * Sign out locally (and end `.zalize.com` session cookie when in cookie mode).
   */
  async function signOut(): Promise<void> {
    writeSession(null)
    storage.removeItem(PKCE_KEY)
    if (mode === 'cookie') {
      await fetchFn(`${issuer}/api/auth/sign-out`, {
        method: 'POST',
        credentials: 'include',
      }).catch(() => undefined)
    }
  }

  return {
    issuer,
    mode,
    buildLoginUrl,
    startLogin,
    handleCallback,
    refreshAccessToken,
    getToken,
    getEntitlements,
    redeemCode,
    getUserInfo,
    getOpenIdConfig,
    signOut,
    // Expose PKCE utilities for advanced custom flows
    generatePkcePair,
    computeS256Challenge,
  }
}
