// cvkit API & MCP 共享上下文、归属校验、分片批量查询与工具原语（零复制单一事实源、零 any）
import type { Context } from 'hono'
import { drizzle } from 'drizzle-orm/d1'
import { and, asc, eq, inArray } from 'drizzle-orm'
import {
  ensureUserState,
  resolveEffectiveEntitlements,
  resolvePrincipal,
  type AuthEnv,
  type AuthPrincipal,
} from '../_auth'
import { consumeAiCredit, refundAiCredit } from '../_quota'
import { extractByokOverride, resolveLlmConfig, type ByokOverride, type LlmEnv } from '../_llm'
import { sanitizePaperOptions } from '../_paper'
import { TPL_SET } from '../_catalog'
import { verifyTurnstileIfConfigured, type TurnstileEnv } from '../_turnstile'
import * as s from '../schema'
import { extractBearerToken, type MembershipTier } from '../../shared/zalize-auth'
import type { PaperOptions } from '../../web/src/features/resume/renderContract'
import { problem } from './_errors'

export type Bindings = AuthEnv & LlmEnv & TurnstileEnv & {
  RENDERER?: Fetcher
  ASSETS?: { fetch: (r: Request) => Promise<Response> }
  MEDIA?: R2Bucket
}

export type ApiEnv = {
  Bindings: Bindings
  Variables: { userId: string; principal: AuthPrincipal; requestId: string }
}

export type ApiContext = Context<ApiEnv>

export const getDb = (d1: D1Database) => drizzle(d1, { schema: s })
export const dbOf = (c: ApiContext) => getDb(c.env.DB)
export const uid = () => crypto.randomUUID()
export const now = () => Date.now()

export function safeWaitUntil(c: ApiContext, p: Promise<unknown>): void {
  try {
    c.executionCtx?.waitUntil(p)
  } catch {
    void p.catch(() => {})
  }
}

export async function rateLimit(c: ApiContext, bucket: string, limit: number, winSec = 60): Promise<boolean> {
  const userId = c.get('userId')
  const key = `rl:${bucket}:${userId || c.req.header('cf-connecting-ip') || 'anon'}`
  const n = Number((await c.env.UPSTASH_KV.get(key)) || 0) + 1
  await c.env.UPSTASH_KV.put(key, String(n), { expirationTtl: winSec })
  return n <= limit
}

export const rl429 = (c: ApiContext, detail = '操作太频繁，请稍后再试') =>
  problem(c, 429, 'rate_limited', detail)
export const notFound = (c: ApiContext, detail = '请求的资源不存在') =>
  problem(c, 404, 'not_found', detail)
export const forbidden = (c: ApiContext, detail = '当前账号无权执行此操作') =>
  problem(c, 403, 'forbidden', detail)

export async function execBatch(dbConn: D1Database, stmts: D1PreparedStatement[]): Promise<void> {
  if (typeof (dbConn as unknown as { batch?: unknown }).batch === 'function') {
    await dbConn.batch(stmts)
  } else {
    for (const st of stmts) await st.run()
  }
}

// ---- 归属校验（REST 与 MCP 共用） ----
export async function ownResumeBy(d: ReturnType<typeof getDb>, userId: string, rid: string): Promise<boolean> {
  const r = await d
    .select({ id: s.resume.id })
    .from(s.resume)
    .where(and(eq(s.resume.id, rid), eq(s.resume.userId, userId)))
    .limit(1)
  return r.length > 0
}

export async function ownMasterBy(d: ReturnType<typeof getDb>, userId: string, mid: string): Promise<boolean> {
  const r = await d
    .select({ id: s.masterResume.id })
    .from(s.masterResume)
    .where(and(eq(s.masterResume.id, mid), eq(s.masterResume.userId, userId)))
    .limit(1)
  return r.length > 0
}

export async function ownItemBy(d: ReturnType<typeof getDb>, userId: string, iid: string): Promise<boolean> {
  const it = await d.select().from(s.resumeItem).where(eq(s.resumeItem.id, iid)).limit(1)
  if (it.length === 0) return false
  return await ownMasterBy(d, userId, it[0].masterId)
}

export async function ownVariantBy(d: ReturnType<typeof getDb>, userId: string, vid: string): Promise<boolean> {
  const v = await d.select().from(s.itemVariant).where(eq(s.itemVariant.id, vid)).limit(1)
  if (v.length === 0) return false
  return await ownItemBy(d, userId, v[0].itemId)
}

export const ownResume = (c: ApiContext, rid: string) => ownResumeBy(dbOf(c), c.get('userId'), rid)
export const ownMaster = (c: ApiContext, mid: string) => ownMasterBy(dbOf(c), c.get('userId'), mid)
export const ownItem = (c: ApiContext, iid: string) => ownItemBy(dbOf(c), c.get('userId'), iid)
export const ownVariant = (c: ApiContext, vid: string) => ownVariantBy(dbOf(c), c.get('userId'), vid)

export function isValidTemplateId(id: string): boolean {
  const norm = String(id || '').replace(/^cv-/, '')
  return TPL_SET.has(norm)
}

export function isValidMasterTemplateId(id: string): boolean {
  const norm = String(id || '').replace(/^cv-/, '')
  return norm === 'plain' || TPL_SET.has(norm)
}

export function chunkIds(ids: string[], size = 90): string[][] {
  const out: string[][] = []
  for (let i = 0; i < ids.length; i += size) out.push(ids.slice(i, i + size))
  return out
}

export async function validateOwnedSelections(
  d: ReturnType<typeof getDb>,
  userId: string,
  list: Array<{ itemId: string; variantId?: string | null }>,
): Promise<boolean> {
  if (!list.length) return true
  const ownedMasters = await d
    .select({ id: s.masterResume.id })
    .from(s.masterResume)
    .where(eq(s.masterResume.userId, userId))
  const masterSet = new Set(ownedMasters.map(m => m.id))
  const itemIds = [...new Set(list.map(x => x.itemId))]
  const items: Array<typeof s.resumeItem.$inferSelect> = []
  for (const part of chunkIds(itemIds)) {
    items.push(...(await d.select().from(s.resumeItem).where(inArray(s.resumeItem.id, part))))
  }
  const ownedItemSet = new Set(items.filter(it => masterSet.has(it.masterId)).map(it => it.id))
  if (ownedItemSet.size !== itemIds.length) return false

  const varIds = [...new Set(list.map(x => x.variantId).filter((v): v is string => Boolean(v)))]
  if (varIds.length) {
    const vars: Array<typeof s.itemVariant.$inferSelect> = []
    for (const part of chunkIds(varIds)) {
      vars.push(...(await d.select().from(s.itemVariant).where(inArray(s.itemVariant.id, part))))
    }
    const varToItem = new Map(vars.map(v => [v.id, v.itemId]))
    for (const entry of list) {
      if (entry.variantId && varToItem.get(entry.variantId) !== entry.itemId) return false
    }
  }
  return true
}

export async function loadMasterBundle(d: ReturnType<typeof getDb>, masterId: string) {
  const items = await d
    .select()
    .from(s.resumeItem)
    .where(eq(s.resumeItem.masterId, masterId))
    .orderBy(asc(s.resumeItem.sort))
  const variantsByItem: Record<string, Array<typeof s.itemVariant.$inferSelect>> = {}
  for (const it of items) variantsByItem[it.id] = []
  if (items.length) {
    for (const part of chunkIds(items.map(x => x.id))) {
      const chunkVs = await d.select().from(s.itemVariant).where(inArray(s.itemVariant.itemId, part))
      for (const v of chunkVs) {
        const bucket = variantsByItem[v.itemId]
        if (bucket) bucket.push(v)
      }
    }
  }
  return { items, variantsByItem }
}

export function parsePaperOptsJson(raw?: string | null): PaperOptions {
  if (!raw || typeof raw !== 'string') return {}
  try {
    return sanitizePaperOptions(JSON.parse(raw))
  } catch {
    return {}
  }
}

export async function calcStreak(dbConn: D1Database, userId: string): Promise<{ streak: number; checkedToday: boolean }> {
  const today = new Date().toISOString().slice(0, 10)
  const ck = await dbConn
    .prepare('SELECT day FROM user_checkins WHERE user_id=? ORDER BY day DESC LIMIT 60')
    .bind(userId)
    .all<{ day: string }>()
  const days = new Set((ck.results ?? []).map(x => x.day))
  let streak = 0
  for (let i = 0; ; i++) {
    const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10)
    if (days.has(d)) streak++
    else break
  }
  return { streak, checkedToday: days.has(today) }
}

export async function guardAi(
  c: ApiContext,
  bucket: string,
  limit: number,
): Promise<{ ok: true; tier: MembershipTier; usingByok?: boolean; byok?: ByokOverride | null } | { ok: false; res: Response }> {
  const byokParsed = extractByokOverride(c.req.raw)
  if (!byokParsed.ok) {
    return { ok: false, res: problem(c, 400, 'validation_error', byokParsed.error) }
  }
  const byok = byokParsed.override
  if (byok) {
    if (!(await rateLimit(c, `${bucket}:byok`, 30, 60))) return { ok: false, res: rl429(c) }
    const p = c.get('principal')
    return { ok: true, tier: (p?.tier as MembershipTier | undefined) ?? 'free', usingByok: true, byok }
  }

  if (!resolveLlmConfig(c.env)) {
    return {
      ok: false,
      res: problem(c, 503, 'llm_not_configured', 'AI 服务尚未配置密钥，请联系管理员设置 LLM_API_KEY'),
    }
  }
  if (!(await rateLimit(c, bucket, limit))) return { ok: false, res: rl429(c) }
  const p = c.get('principal')
  await ensureUserState(c.env.DB, p)
  const ent = await resolveEffectiveEntitlements(c.env, p)
  const credit = await consumeAiCredit(c.env.DB, p.userId, ent.tier)
  if (!credit.ok) {
    return {
      ok: false,
      res: problem(c, 403, 'quota_exceeded', '免费 AI 次数已用完，每日签到可领 +3 次或升级 Pro 无限使用'),
    }
  }
  return { ok: true, tier: ent.tier, usingByok: false, byok: null }
}

export const GUEST_AI_DAILY_LIMIT = 5

export type OptionalAiGuardOk =
  | {
      ok: true
      isGuest: false
      userId: string
      tier: MembershipTier
      creditsRemaining: number | null
      usingByok?: boolean
      byok?: ByokOverride | null
    }
  | {
      ok: true
      isGuest: true
      guestDay: string
      guestIpHash: string
      guestRemaining: number
      usingByok?: boolean
      byok?: ByokOverride | null
    }

async function hashGuestIp(rawIp: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawIp))
  return [...new Uint8Array(digest)]
    .slice(0, 8)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

async function ensureGuestQuotaTable(db: D1Database): Promise<void> {
  await db
    .prepare(
      'CREATE TABLE IF NOT EXISTS guest_ai_quota (day TEXT NOT NULL, ip_hash TEXT NOT NULL, used INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL, PRIMARY KEY (day, ip_hash))',
    )
    .run()
}

/**
 * 免登录可用 + 登录后自动升配额的双模 AI 守卫：
 * - 携带了 Bearer Token 但验签失败（如过期 JWT）：严格返回 401 触发客户端自动刷新，绝不静默降级为访客；
 * - 已登录：沿用个人额度与 Pro 无限次规则；
 * - 未登录访客：仅信任 cf-connecting-ip（SHA-256 截断哈希），并在 D1 原子扣减每日 5 次免费额度，杜绝 KV 并发竞态与伪造头绕过。
 */
export async function guardAiOptional(
  c: ApiContext,
  bucket: string,
  userLimit = 20,
  guestDailyLimit = GUEST_AI_DAILY_LIMIT,
): Promise<OptionalAiGuardOk | { ok: false; res: Response }> {
  const byokParsed = extractByokOverride(c.req.raw)
  if (!byokParsed.ok) {
    return { ok: false, res: problem(c, 400, 'validation_error', byokParsed.error) }
  }
  const byok = byokParsed.override

  if (!byok && !resolveLlmConfig(c.env)) {
    return {
      ok: false,
      res: problem(c, 503, 'llm_not_configured', 'AI 服务尚未配置密钥，请联系管理员设置 LLM_API_KEY'),
    }
  }
  const existing = c.get('principal')
  const suppliedToken = existing ? null : extractBearerToken(c.req.raw)
  const principal =
    existing ??
    (suppliedToken
      ? await resolvePrincipal(c.req.raw, c.env, {
          allowMcpToken: true,
          waitUntil: p => safeWaitUntil(c, p),
        })
      : null)

  if (suppliedToken && !principal) {
    return {
      ok: false,
      res: problem(c, 401, 'unauthorized', '登录会话已过期或令牌无效，请刷新页面或重新登录'),
    }
  }

  if (byok) {
    if (principal) {
      c.set('principal', principal)
      c.set('userId', principal.userId)
    }
    if (!(await rateLimit(c, `${bucket}:byok`, 30, 60))) return { ok: false, res: rl429(c) }
    if (principal) {
      return {
        ok: true,
        isGuest: false,
        userId: principal.userId,
        tier: (principal.tier as MembershipTier | undefined) ?? 'free',
        creditsRemaining: null,
        usingByok: true,
        byok,
      }
    }
    return {
      ok: true,
      isGuest: true,
      guestDay: new Date().toISOString().slice(0, 10),
      guestIpHash: 'byok',
      guestRemaining: guestDailyLimit,
      usingByok: true,
      byok,
    }
  }

  if (principal) {
    c.set('principal', principal)
    c.set('userId', principal.userId)
    if (!(await rateLimit(c, bucket, userLimit))) return { ok: false, res: rl429(c) }
    await ensureUserState(c.env.DB, principal)
    const ent = await resolveEffectiveEntitlements(c.env, principal)
    const credit = await consumeAiCredit(c.env.DB, principal.userId, ent.tier)
    if (!credit.ok) {
      return {
        ok: false,
        res: problem(c, 403, 'quota_exceeded', '免费 AI 次数已用完，每日签到可领 +3 次或升级 Pro 无限使用'),
      }
    }
    return {
      ok: true,
      isGuest: false,
      userId: principal.userId,
      tier: ent.tier,
      creditsRemaining: credit.remaining,
    }
  }

  // 访客分支：仅信任 Cloudflare 边缘注入的 cf-connecting-ip，绝不信任客户端可伪造的 x-forwarded-for
  const tsCheck = await verifyTurnstileIfConfigured(c.env, c.req.raw)
  if (!tsCheck.ok) {
    return {
      ok: false,
      res: problem(c, 403, 'forbidden', '请完成人机安全验证后再继续免登录 AI 体验'),
    }
  }
  if (!(await rateLimit(c, `${bucket}:guest_burst`, 6, 60))) return { ok: false, res: rl429(c) }
  const ip = (c.req.header('cf-connecting-ip') || 'anon').trim().slice(0, 64)
  const ipHash = await hashGuestIp(ip)
  const day = new Date().toISOString().slice(0, 10)
  const ts = now()

  // 优先 D1 条件原子更新，彻底消除 KV 并发竞态绕过
  if (c.env.DB) {
    try {
      await ensureGuestQuotaTable(c.env.DB)
      await c.env.DB.prepare('INSERT OR IGNORE INTO guest_ai_quota (day, ip_hash, used, updated_at) VALUES (?,?,0,?)')
        .bind(day, ipHash, ts)
        .run()
      const upd = await c.env.DB.prepare(
        'UPDATE guest_ai_quota SET used = used + 1, updated_at = ? WHERE day = ? AND ip_hash = ? AND used < ?',
      )
        .bind(ts, day, ipHash, guestDailyLimit)
        .run()
      if ((upd.meta?.changes ?? 0) === 0) {
        return {
          ok: false,
          res: problem(
            c,
            403,
            'guest_quota_exceeded',
            `今日 ${guestDailyLimit} 次免登录 AI 体验已用完，登录账号立领 10 次免费额度（每日签到再送 +3 次）`,
          ),
        }
      }
      const row = await c.env.DB.prepare('SELECT used FROM guest_ai_quota WHERE day = ? AND ip_hash = ?')
        .bind(day, ipHash)
        .first<{ used?: number }>()
      const nextUsed = Number(row?.used ?? guestDailyLimit)
      return {
        ok: true,
        isGuest: true,
        guestDay: day,
        guestIpHash: ipHash,
        guestRemaining: Math.max(0, guestDailyLimit - nextUsed),
      }
    } catch {
      // D1 异常时降级至 KV，避免阻塞主路径
    }
  }

  const kvKey = `ai:guest:${day}:${ipHash}`
  const used = Number((await c.env.UPSTASH_KV.get(kvKey)) || 0)
  if (used >= guestDailyLimit) {
    return {
      ok: false,
      res: problem(
        c,
        403,
        'guest_quota_exceeded',
        `今日 ${guestDailyLimit} 次免登录 AI 体验已用完，登录账号立领 10 次免费额度（每日签到再送 +3 次）`,
      ),
    }
  }
  const nextUsed = used + 1
  await c.env.UPSTASH_KV.put(kvKey, String(nextUsed), { expirationTtl: 86_400 })
  return {
    ok: true,
    isGuest: true,
    guestDay: day,
    guestIpHash: ipHash,
    guestRemaining: Math.max(0, guestDailyLimit - nextUsed),
  }
}

export async function refundAiOptional(c: ApiContext, guard: OptionalAiGuardOk): Promise<void> {
  if (guard.usingByok) return
  if (!guard.isGuest) {
    await refundAiCredit(c.env.DB, guard.userId, guard.tier)
    return
  }
  if (c.env.DB) {
    try {
      await c.env.DB.prepare(
        'UPDATE guest_ai_quota SET used = CASE WHEN used > 0 THEN used - 1 ELSE 0 END, updated_at = ? WHERE day = ? AND ip_hash = ? AND used > 0',
      )
        .bind(now(), guard.guestDay, guard.guestIpHash)
        .run()
      return
    } catch {
      // fallback to KV
    }
  }
  try {
    const kvKey = `ai:guest:${guard.guestDay}:${guard.guestIpHash}`
    const cur = Number((await c.env.UPSTASH_KV.get(kvKey)) || 0)
    if (cur > 0) {
      await c.env.UPSTASH_KV.put(kvKey, String(cur - 1), { expirationTtl: 86_400 })
    }
  } catch {
    // ignore
  }
}
