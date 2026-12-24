// cvkit API & MCP 共享上下文、归属校验、分片批量查询与工具原语（零复制单一事实源、零 any）
import type { Context } from 'hono'
import { drizzle } from 'drizzle-orm/d1'
import { and, asc, eq, inArray } from 'drizzle-orm'
import {
  ensureUserState,
  resolveEffectiveEntitlements,
  type AuthEnv,
  type AuthPrincipal,
} from '../_auth'
import { consumeAiCredit } from '../_quota'
import { resolveLlmConfig, type LlmEnv } from '../_llm'
import { sanitizePaperOptions } from '../_paper'
import { TPL_SET } from '../_catalog'
import * as s from '../schema'
import type { MembershipTier } from '../../shared/zalize-auth'
import type { PaperOptions } from '../../web/src/features/resume/renderContract'
import { problem } from './_errors'

export type Bindings = AuthEnv & LlmEnv & {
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
): Promise<{ ok: true; tier: MembershipTier } | { ok: false; res: Response }> {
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
  return { ok: true, tier: ent.tier }
}
