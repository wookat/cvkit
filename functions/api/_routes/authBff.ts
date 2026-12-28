// NoteCV / 轻记简历 同域无头认证 BFF（/api/auth/* -> Z Account /api/v1/headless/*）
// 走 Cloudflare Service Binding (env.ZACCOUNT) 0ms 内网直连，颁发第一方 HttpOnly Cookie，绝不向浏览器暴露 App Key 或原始令牌
import type { Hono } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import { resolveEmailLocale, type EmailLocale } from '../../../shared/emailTemplates'
import {
  ACCESS_COOKIE,
  OAUTH_STATE_COOKIE,
  REFRESH_COOKIE,
  invalidateEntitlementCache,
  readCookie,
  resolvePrincipal,
} from '../../_auth'
import type { ApiContext, ApiEnv } from '../_ctx'
import { problem, type ErrorCode } from '../_errors'

const DEFAULT_ISSUER = 'https://account.zalize.com'
const ALLOWED_OAUTH_PROVIDERS = new Set(['google', 'github', 'apple', 'discord'])

interface ExtractedTokens {
  accessToken?: string
  refreshToken?: string
  expiresIn?: number
  refreshExpiresIn?: number
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function sanitizeReturnTo(raw: string | null | undefined, fallback = '/templates'): string {
  const s = (raw || '').trim()
  if (!s.startsWith('/') || s.startsWith('//') || s.startsWith('/\\')) return fallback
  try {
    const u = new URL(s, 'https://notecv.com')
    if (u.origin !== 'https://notecv.com') return fallback
    return `${u.pathname}${u.search}${u.hash}`
  } catch {
    return fallback
  }
}

function isSecureRequest(req: Request): boolean {
  try {
    return new URL(req.url).protocol === 'https:'
  } catch {
    return true
  }
}

function formatCookie(
  name: string,
  value: string,
  opts: { maxAge: number; path?: string; secure: boolean },
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${opts.path || '/'}`,
    `Max-Age=${Math.max(0, Math.floor(opts.maxAge))}`,
    'HttpOnly',
    'SameSite=Lax',
  ]
  if (opts.secure) parts.push('Secure')
  return parts.join('; ')
}

function decodeJwtTtlSec(jwt: string): number {
  try {
    const seg = jwt.split('.')[1]
    if (!seg) return 900
    const pad = seg.length % 4 === 0 ? '' : '='.repeat(4 - (seg.length % 4))
    const parsed = JSON.parse(atob(seg.replace(/-/g, '+').replace(/_/g, '/') + pad)) as { exp?: unknown }
    if (typeof parsed.exp === 'number') {
      return Math.max(60, Math.floor(parsed.exp - Date.now() / 1000))
    }
  } catch {
    // ignore
  }
  return 900
}

function extractTokens(payload: unknown): ExtractedTokens {
  if (!isRecord(payload)) return {}
  const nested = isRecord(payload.tokens) ? payload.tokens : isRecord(payload.session) ? payload.session : null
  const pickStr = (keys: string[]): string | undefined => {
    for (const k of keys) {
      if (typeof payload[k] === 'string' && payload[k]) return payload[k] as string
      if (nested && typeof nested[k] === 'string' && nested[k]) return nested[k] as string
    }
    return undefined
  }
  const pickNum = (keys: string[]): number | undefined => {
    for (const k of keys) {
      if (typeof payload[k] === 'number' && Number.isFinite(payload[k])) return payload[k] as number
      if (nested && typeof nested[k] === 'number' && Number.isFinite(nested[k])) return nested[k] as number
    }
    return undefined
  }
  return {
    accessToken: pickStr(['accessToken', 'access_token', 'token']),
    refreshToken: pickStr(['refreshToken', 'refresh_token']),
    expiresIn: pickNum(['expiresIn', 'expires_in']),
    refreshExpiresIn: pickNum(['refreshExpiresIn', 'refresh_expires_in']),
  }
}

function stripSensitiveFields(payload: unknown): Record<string, unknown> {
  if (!isRecord(payload)) return {}
  const out: Record<string, unknown> = {}
  const secretKeys = new Set([
    'accessToken',
    'access_token',
    'refreshToken',
    'refresh_token',
    'token',
    'tokens',
    'session',
    'idToken',
    'id_token',
  ])
  for (const [k, v] of Object.entries(payload)) {
    if (!secretKeys.has(k)) out[k] = v
  }
  return out
}

function appendSessionCookies(headers: Headers, req: Request, tokens: ExtractedTokens): void {
  const secure = isSecureRequest(req)
  if (tokens.accessToken) {
    const ttl = tokens.expiresIn ?? decodeJwtTtlSec(tokens.accessToken)
    headers.append('Set-Cookie', formatCookie(ACCESS_COOKIE, tokens.accessToken, { maxAge: ttl, path: '/', secure }))
  }
  if (tokens.refreshToken) {
    const rtTtl = tokens.refreshExpiresIn ?? 30 * 24 * 3600
    headers.append(
      'Set-Cookie',
      formatCookie(REFRESH_COOKIE, tokens.refreshToken, { maxAge: rtTtl, path: '/api/auth', secure }),
    )
  }
}

function appendClearSessionCookies(headers: Headers, req: Request): void {
  const secure = isSecureRequest(req)
  headers.append('Set-Cookie', formatCookie(ACCESS_COOKIE, '', { maxAge: 0, path: '/', secure }))
  headers.append('Set-Cookie', formatCookie(REFRESH_COOKIE, '', { maxAge: 0, path: '/api/auth', secure }))
}

function checkSameOriginCsrf(c: ApiContext): Response | null {
  const origin = c.req.header('origin')
  if (!origin) return null
  try {
    const reqOrigin = new URL(c.req.url).origin
    if (new URL(origin).origin !== reqOrigin) {
      return problem(c, 403, 'forbidden', '跨站请求被拒绝，请从本站页面发起操作')
    }
  } catch {
    return problem(c, 403, 'forbidden', '无效的请求来源')
  }
  return null
}

function getCfCountry(c: ApiContext): string | null {
  const fromHeader = c.req.header('cf-ipcountry')
  if (fromHeader) return fromHeader
  const cf = (c.req.raw as Request & { cf?: { country?: string } }).cf
  return typeof cf?.country === 'string' ? cf.country : null
}

async function resolveAndPersistEmailLocale(
  c: ApiContext,
  body: Record<string, unknown>,
  opts: { email?: string; userId?: string } = {},
): Promise<EmailLocale> {
  const explicitLocale = typeof body.locale === 'string' ? body.locale : null
  const kvKey = opts.userId
    ? `email_locale:u:${opts.userId}`
    : opts.email
      ? `email_locale:e:${opts.email.trim().toLowerCase()}`
      : null

  let storedLocale: string | null = null
  if (!explicitLocale && kvKey && c.env.UPSTASH_KV) {
    storedLocale = await c.env.UPSTASH_KV.get(kvKey).catch(() => null)
  }

  const resolved = resolveEmailLocale({
    explicitLocale,
    userLocale: storedLocale,
    acceptLanguage: c.req.header('accept-language'),
    cfCountry: getCfCountry(c),
  })

  if (kvKey && c.env.UPSTASH_KV && (explicitLocale || !storedLocale)) {
    await c.env.UPSTASH_KV.put(kvKey, resolved, { expirationTtl: 180 * 24 * 3600 }).catch(() => {})
  }
  return resolved
}

async function callUpstream(
  c: ApiContext,
  path: string,
  init: {
    method?: string
    body?: unknown
    bearerToken?: string
    useAppKey?: boolean
    resolvedLocale?: EmailLocale
  } = {},
): Promise<Response> {
  const useAppKey = init.useAppKey !== false
  const appKey = (c.env.ZALIZE_APP_KEY || '').trim()
  if (useAppKey && !appKey) {
    return problem(c, 503, 'internal_error', '认证服务尚未配置应用密钥（ZALIZE_APP_KEY）')
  }

  const issuer = (c.env.ZACCOUNT_ISSUER || DEFAULT_ISSUER).replace(/\/+$/, '')
  const headers = new Headers({ Accept: 'application/json' })
  if (useAppKey) headers.set('X-Zalize-App-Key', appKey)
  if (init.bearerToken) headers.set('Authorization', `Bearer ${init.bearerToken}`)
  if (init.body !== undefined) headers.set('Content-Type', 'application/json')

  const clientIp = c.req.header('cf-connecting-ip') || c.req.header('x-forwarded-for')
  if (clientIp) headers.set('X-Forwarded-For', clientIp)
  const ua = c.req.header('user-agent')
  if (ua) headers.set('User-Agent', ua)
  const acceptLang = init.resolvedLocale || c.req.header('accept-language')
  if (acceptLang) headers.set('Accept-Language', acceptLang)
  const country = getCfCountry(c)
  if (country) headers.set('X-User-Country', country)

  const reqInit: RequestInit = {
    method: init.method || 'GET',
    headers,
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
  }

  if (c.env.ZACCOUNT) {
    return c.env.ZACCOUNT.fetch(`https://zaccount.internal${path}`, reqInit)
  }
  return fetch(`${issuer}${path}`, reqInit)
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  const txt = await res.text().catch(() => '')
  if (!txt) return {}
  try {
    return JSON.parse(txt)
  } catch {
    return { message: txt.slice(0, 240) }
  }
}

function upstreamErrorResponse(c: ApiContext, status: number, body: unknown, fallback: string): Response {
  const rec = isRecord(body) ? body : {}
  const msg =
    (typeof rec.message === 'string' && rec.message) ||
    (typeof rec.detail === 'string' && rec.detail) ||
    (typeof rec.error === 'string' && rec.error) ||
    fallback
  const safeStatus = (status >= 400 && status < 600 ? status : 502) as ContentfulStatusCode
  const code: ErrorCode =
    safeStatus === 401
      ? 'unauthorized'
      : safeStatus === 403
        ? 'forbidden'
        : safeStatus === 429
          ? 'rate_limited'
          : safeStatus >= 500
            ? 'internal_error'
            : 'validation_error'
  return problem(c, safeStatus, code, msg)
}

async function refreshWithCookie(
  c: ApiContext,
): Promise<{ ok: true; tokens: ExtractedTokens; data: Record<string, unknown> } | { ok: false }> {
  const rt = readCookie(c.req.raw, REFRESH_COOKIE)
  if (!rt) return { ok: false }
  const res = await callUpstream(c, '/api/v1/headless/token/refresh', {
    method: 'POST',
    body: { refreshToken: rt },
  })
  if (!res.ok) return { ok: false }
  const data = await parseJsonSafe(res)
  const tokens = extractTokens(data)
  if (!tokens.accessToken) return { ok: false }
  return { ok: true, tokens, data: stripSensitiveFields(data) }
}

async function readJsonBody(c: ApiContext): Promise<Record<string, unknown>> {
  const raw = await c.req.json().catch(() => null)
  return isRecord(raw) ? raw : {}
}

export function registerAuthBffRoutes(app: Hono<ApiEnv>) {
  // 1. 拉取当前站点白标配置（支持的登录方式、社交登录按钮与人机验证策略）
  app.get('/auth/config', async c => {
    if (!c.env.ZALIZE_APP_KEY?.trim()) {
      return c.json(
        {
          configured: false,
          methods: ['password', 'otp'],
          socialProviders: [],
          security: {
            turnstileSiteKey: '',
            turnstileConfigured: false,
            turnstileMode: 'adaptive',
            otpCooldownSec: 60,
          },
        },
        200,
        { 'Cache-Control': 'no-store' },
      )
    }
    const res = await callUpstream(c, '/api/v1/headless/config')
    const data = await parseJsonSafe(res)
    if (!res.ok) return upstreamErrorResponse(c, res.status, data, '无法获取登录配置')
    return c.json({ configured: true, ...(isRecord(data) ? data : {}) }, 200, {
      'Cache-Control': 'no-store',
    })
  })

  // 2. 邮箱 + 密码注册（按 4 级语言判定透传 7 语种并触发白标验证码邮件）
  app.post('/auth/register', async c => {
    const csrf = checkSameOriginCsrf(c)
    if (csrf) return csrf
    const body = await readJsonBody(c)
    const emailStr = typeof body.email === 'string' ? body.email : undefined
    const resolvedLocale = await resolveAndPersistEmailLocale(c, body, { email: emailStr })
    const res = await callUpstream(c, '/api/v1/headless/register', {
      method: 'POST',
      body: { ...body, locale: resolvedLocale },
      resolvedLocale,
    })
    const data = await parseJsonSafe(res)
    if (!res.ok) return upstreamErrorResponse(c, res.status, data, '注册失败，请检查输入')
    const tokens = extractTokens(data)
    const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    if (tokens.accessToken || tokens.refreshToken) {
      appendSessionCookies(headers, c.req.raw, tokens)
    }
    return new Response(
      JSON.stringify({
        ok: true,
        authenticated: Boolean(tokens.accessToken),
        ...stripSensitiveFields(data),
      }),
      { status: res.status, headers },
    )
  })

  // 3. 验证注册邮箱验证码 -> 写入第一方 HttpOnly Cookie 并登录
  app.post('/auth/register/verify', async c => {
    const csrf = checkSameOriginCsrf(c)
    if (csrf) return csrf
    const body = await readJsonBody(c)
    const res = await callUpstream(c, '/api/v1/headless/register/verify', { method: 'POST', body })
    const data = await parseJsonSafe(res)
    if (!res.ok) return upstreamErrorResponse(c, res.status, data, '验证码无效或已过期')
    const tokens = extractTokens(data)
    const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    appendSessionCookies(headers, c.req.raw, tokens)
    return new Response(
      JSON.stringify({ authenticated: true, ...stripSensitiveFields(data) }),
      { status: 200, headers },
    )
  })

  // 4. 邮箱 + 密码登录 -> 写入第一方 HttpOnly Cookie
  app.post('/auth/login/password', async c => {
    const csrf = checkSameOriginCsrf(c)
    if (csrf) return csrf
    const body = await readJsonBody(c)
    const res = await callUpstream(c, '/api/v1/headless/login/password', { method: 'POST', body })
    const data = await parseJsonSafe(res)
    if (!res.ok) return upstreamErrorResponse(c, res.status, data, '邮箱或密码不正确')
    const tokens = extractTokens(data)
    const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    appendSessionCookies(headers, c.req.raw, tokens)
    return new Response(
      JSON.stringify({ authenticated: true, ...stripSensitiveFields(data) }),
      { status: 200, headers },
    )
  })

  // 5. 发送邮箱验证码（登录 / 重置密码，按 4 级语言判定透传 7 语种）
  app.post('/auth/otp/send', async c => {
    const csrf = checkSameOriginCsrf(c)
    if (csrf) return csrf
    const body = await readJsonBody(c)
    const emailStr = typeof body.email === 'string' ? body.email : undefined
    const resolvedLocale = await resolveAndPersistEmailLocale(c, body, { email: emailStr })
    const res = await callUpstream(c, '/api/v1/headless/otp/send', {
      method: 'POST',
      body: { ...body, locale: resolvedLocale },
      resolvedLocale,
    })
    const data = await parseJsonSafe(res)
    if (!res.ok) return upstreamErrorResponse(c, res.status, data, '验证码发送失败，请稍后重试')
    return c.json({ ok: true, locale: resolvedLocale, ...(isRecord(data) ? data : {}) }, 200, {
      'Cache-Control': 'no-store',
    })
  })

  // 6. 邮箱验证码登录（新用户自动建号）-> 写入第一方 HttpOnly Cookie
  app.post('/auth/login/otp', async c => {
    const csrf = checkSameOriginCsrf(c)
    if (csrf) return csrf
    const body = await readJsonBody(c)
    const res = await callUpstream(c, '/api/v1/headless/login/otp', { method: 'POST', body })
    const data = await parseJsonSafe(res)
    if (!res.ok) return upstreamErrorResponse(c, res.status, data, '验证码无效或已过期')
    const tokens = extractTokens(data)
    const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    appendSessionCookies(headers, c.req.raw, tokens)
    return new Response(
      JSON.stringify({ authenticated: true, ...stripSensitiveFields(data) }),
      { status: 200, headers },
    )
  })

  // 7. 邮箱验证码重置密码
  app.post('/auth/password/reset', async c => {
    const csrf = checkSameOriginCsrf(c)
    if (csrf) return csrf
    const body = await readJsonBody(c)
    const emailStr = typeof body.email === 'string' ? body.email : undefined
    const resolvedLocale = await resolveAndPersistEmailLocale(c, body, { email: emailStr })
    const res = await callUpstream(c, '/api/v1/headless/password/reset', {
      method: 'POST',
      body: { ...body, locale: resolvedLocale },
      resolvedLocale,
    })
    const data = await parseJsonSafe(res)
    if (!res.ok) return upstreamErrorResponse(c, res.status, data, '重置密码失败')
    return c.json({ ok: true, ...stripSensitiveFields(data) }, 200, { 'Cache-Control': 'no-store' })
  })

  // 8. 登录态修改密码（自动读取第一方 Cookie，过期自动续签，并透传用户 7 语种偏好）
  app.post('/auth/password/change', async c => {
    const csrf = checkSameOriginCsrf(c)
    if (csrf) return csrf
    const body = await readJsonBody(c)
    const resolvedLocale = await resolveAndPersistEmailLocale(c, body)
    const forwardBody = { ...body, locale: resolvedLocale }
    const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    let accessToken = readCookie(c.req.raw, ACCESS_COOKIE)
    if (!accessToken) {
      const refreshed = await refreshWithCookie(c)
      if (!refreshed.ok || !refreshed.tokens.accessToken) {
        return problem(c, 401, 'unauthorized', '请先登录后再修改密码')
      }
      accessToken = refreshed.tokens.accessToken
      appendSessionCookies(headers, c.req.raw, refreshed.tokens)
    }

    let res = await callUpstream(c, '/api/v1/headless/password/change', {
      method: 'POST',
      body: forwardBody,
      bearerToken: accessToken,
      resolvedLocale,
    })
    if (res.status === 401) {
      const refreshed = await refreshWithCookie(c)
      if (refreshed.ok && refreshed.tokens.accessToken) {
        appendSessionCookies(headers, c.req.raw, refreshed.tokens)
        res = await callUpstream(c, '/api/v1/headless/password/change', {
          method: 'POST',
          body: forwardBody,
          bearerToken: refreshed.tokens.accessToken,
          resolvedLocale,
        })
      }
    }
    const data = await parseJsonSafe(res)
    if (!res.ok) return upstreamErrorResponse(c, res.status, data, '修改密码失败')
    return new Response(JSON.stringify({ ok: true, ...stripSensitiveFields(data) }), { status: 200, headers })
  })

  // 9. 静默刷新 Access JWT（供前端 401 拦截器无感续签）
  app.post('/auth/refresh', async c => {
    const csrf = checkSameOriginCsrf(c)
    if (csrf) return csrf
    const refreshed = await refreshWithCookie(c)
    const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    if (!refreshed.ok) {
      appendClearSessionCookies(headers, c.req.raw)
      return new Response(JSON.stringify({ authenticated: false }), { status: 401, headers })
    }
    appendSessionCookies(headers, c.req.raw, refreshed.tokens)
    return new Response(JSON.stringify({ authenticated: true, ...refreshed.data }), { status: 200, headers })
  })

  // 10. 查询当前第一方登录态（Access 过期时自动用 Refresh 无感续签，未登录平稳返回 200 authenticated:false）
  app.get('/auth/me', async c => {
    const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    if (!c.env.ZALIZE_APP_KEY?.trim()) {
      return new Response(JSON.stringify({ authenticated: false, user: null }), { status: 200, headers })
    }

    let accessToken = readCookie(c.req.raw, ACCESS_COOKIE)
    const hasRefresh = Boolean(readCookie(c.req.raw, REFRESH_COOKIE))
    if (!accessToken && !hasRefresh) {
      return new Response(JSON.stringify({ authenticated: false, user: null }), { status: 200, headers })
    }

    if (!accessToken && hasRefresh) {
      const refreshed = await refreshWithCookie(c)
      if (!refreshed.ok || !refreshed.tokens.accessToken) {
        appendClearSessionCookies(headers, c.req.raw)
        return new Response(JSON.stringify({ authenticated: false, user: null }), { status: 200, headers })
      }
      accessToken = refreshed.tokens.accessToken
      appendSessionCookies(headers, c.req.raw, refreshed.tokens)
    }

    let res = await callUpstream(c, '/api/v1/headless/me', { bearerToken: accessToken || undefined })
    if (res.status === 401 && hasRefresh) {
      const refreshed = await refreshWithCookie(c)
      if (refreshed.ok && refreshed.tokens.accessToken) {
        appendSessionCookies(headers, c.req.raw, refreshed.tokens)
        res = await callUpstream(c, '/api/v1/headless/me', { bearerToken: refreshed.tokens.accessToken })
      } else {
        appendClearSessionCookies(headers, c.req.raw)
        return new Response(JSON.stringify({ authenticated: false, user: null }), { status: 200, headers })
      }
    }

    if (!res.ok) {
      if (res.status === 401) appendClearSessionCookies(headers, c.req.raw)
      return new Response(JSON.stringify({ authenticated: false, user: null }), { status: 200, headers })
    }

    const data = await parseJsonSafe(res)
    return new Response(
      JSON.stringify({ authenticated: true, ...stripSensitiveFields(data) }),
      { status: 200, headers },
    )
  })

  // 11. 退出登录：吊销 Refresh Token 并清除第一方 Cookie
  app.post('/auth/logout', async c => {
    const csrf = checkSameOriginCsrf(c)
    if (csrf) return csrf
    const rt = readCookie(c.req.raw, REFRESH_COOKIE)
    if (rt && c.env.ZALIZE_APP_KEY?.trim()) {
      await callUpstream(c, '/api/v1/headless/logout', { method: 'POST', body: { refreshToken: rt } }).catch(() => {})
    }
    const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    appendClearSessionCookies(headers, c.req.raw)
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers })
  })

  // 12. 同域会员兑换码核销（代替浏览器直连 account.zalize.com，全白标零外链）
  app.post('/auth/redeem', async c => {
    const csrf = checkSameOriginCsrf(c)
    if (csrf) return csrf
    const body = await readJsonBody(c)
    const code = typeof body.code === 'string' ? body.code.trim() : ''
    if (!code) return problem(c, 400, 'validation_error', '请输入兑换码')

    const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    let accessToken = readCookie(c.req.raw, ACCESS_COOKIE)
    if (!accessToken) {
      const refreshed = await refreshWithCookie(c)
      if (!refreshed.ok || !refreshed.tokens.accessToken) {
        return problem(c, 401, 'unauthorized', '请先登录后再使用兑换码')
      }
      accessToken = refreshed.tokens.accessToken
      appendSessionCookies(headers, c.req.raw, refreshed.tokens)
    }

    let res = await callUpstream(c, '/api/entitlements/redeem', {
      method: 'POST',
      body: { code },
      bearerToken: accessToken,
      useAppKey: false,
    })
    if (res.status === 401) {
      const refreshed = await refreshWithCookie(c)
      if (refreshed.ok && refreshed.tokens.accessToken) {
        accessToken = refreshed.tokens.accessToken
        appendSessionCookies(headers, c.req.raw, refreshed.tokens)
        res = await callUpstream(c, '/api/entitlements/redeem', {
          method: 'POST',
          body: { code },
          bearerToken: accessToken,
          useAppKey: false,
        })
      }
    }

    const data = await parseJsonSafe(res)
    if (!res.ok) return upstreamErrorResponse(c, res.status, data, '兑换码无效或已使用')

    const principal = await resolvePrincipal(
      new Request(c.req.url, { headers: { Authorization: `Bearer ${accessToken}` } }),
      c.env,
    ).catch(() => null)
    if (principal) invalidateEntitlementCache(principal.userId)

    return new Response(JSON.stringify(isRecord(data) ? data : { ok: true }), { status: 200, headers })
  })

  // 13. 社交 OAuth 启动（后台配置 Google / GitHub / Apple / Discord 后零改代码自动生效）
  app.get('/auth/oauth/:provider', async c => {
    const provider = (c.req.param('provider') || '').toLowerCase()
    if (!ALLOWED_OAUTH_PROVIDERS.has(provider)) {
      return problem(c, 400, 'validation_error', '不支持的第三方登录方式')
    }
    const reqUrl = new URL(c.req.url)
    const returnTo = sanitizeReturnTo(c.req.query('returnTo'), '/templates')
    const redirectUri = `${reqUrl.origin}/api/auth/callback/${provider}`

    const res = await callUpstream(c, `/api/v1/headless/oauth/${provider}/start`, {
      method: 'POST',
      body: { redirectUri, returnTo },
    })
    const data = await parseJsonSafe(res)
    const rec = isRecord(data) ? data : {}
    const authUrl =
      (typeof rec.authorizeUrl === 'string' && rec.authorizeUrl) ||
      (typeof rec.url === 'string' && rec.url) ||
      (typeof rec.redirectUrl === 'string' && rec.redirectUrl) ||
      ''
    if (!res.ok || !authUrl) {
      const errMsg = encodeURIComponent(
        (typeof rec.message === 'string' && rec.message) || `${provider} sign-in unavailable`,
      )
      return c.redirect(`/login?error=${errMsg}`, 302)
    }

    const statePayload = JSON.stringify({
      provider,
      state: typeof rec.state === 'string' ? rec.state : '',
      returnTo,
    })
    const headers = new Headers({
      Location: authUrl,
      'Cache-Control': 'no-store',
    })
    headers.append(
      'Set-Cookie',
      formatCookie(OAUTH_STATE_COOKIE, statePayload, {
        maxAge: 600,
        path: '/api/auth',
        secure: isSecureRequest(c.req.raw),
      }),
    )
    return new Response(null, { status: 302, headers })
  })

  // 14. 社交 OAuth 同域回调（回调直接落在 https://notecv.com/api/auth/callback/:provider）
  app.get('/auth/callback/:provider', async c => {
    const provider = (c.req.param('provider') || '').toLowerCase()
    if (!ALLOWED_OAUTH_PROVIDERS.has(provider)) {
      return c.redirect('/login?error=invalid_provider', 302)
    }
    const reqUrl = new URL(c.req.url)
    const errParam = c.req.query('error')
    if (errParam) {
      return c.redirect(`/login?error=${encodeURIComponent(errParam)}`, 302)
    }
    const code = c.req.query('code') || ''
    const state = c.req.query('state') || ''
    const savedRaw = readCookie(c.req.raw, OAUTH_STATE_COOKIE)
    let saved: { provider?: string; state?: string; returnTo?: string } = {}
    if (savedRaw) {
      try {
        saved = JSON.parse(savedRaw) as { provider?: string; state?: string; returnTo?: string }
      } catch {
        saved = {}
      }
    }
    const returnTo = sanitizeReturnTo(saved.returnTo, '/templates')
    const headers = new Headers({ 'Cache-Control': 'no-store' })
    headers.append(
      'Set-Cookie',
      formatCookie(OAUTH_STATE_COOKIE, '', {
        maxAge: 0,
        path: '/api/auth',
        secure: isSecureRequest(c.req.raw),
      }),
    )

    if (!code || (saved.provider && saved.provider !== provider) || (saved.state && saved.state !== state)) {
      headers.set('Location', '/login?error=oauth_state_invalid')
      return new Response(null, { status: 302, headers })
    }

    const res = await callUpstream(c, `/api/v1/headless/oauth/${provider}/callback`, {
      method: 'POST',
      body: {
        code,
        state,
        redirectUri: `${reqUrl.origin}/api/auth/callback/${provider}`,
      },
    })
    const data = await parseJsonSafe(res)
    const tokens = extractTokens(data)
    if (!res.ok || !tokens.accessToken) {
      const msg = isRecord(data) && typeof data.message === 'string' ? data.message : 'oauth_failed'
      headers.set('Location', `/login?error=${encodeURIComponent(msg)}`)
      return new Response(null, { status: 302, headers })
    }

    appendSessionCookies(headers, c.req.raw, tokens)
    headers.set('Location', returnTo)
    return new Response(null, { status: 302, headers })
  })
}
