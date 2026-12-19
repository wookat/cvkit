// cvkit API — Hono 单体路由收口（/api/*），全面基于 Z Account JWKS + 无旧包袱
import { Hono } from 'hono'
import { drizzle } from 'drizzle-orm/d1'
import { eq, and, asc, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { extractText as extractPdfText } from 'unpdf'
import mammoth from 'mammoth'
import {
  canReadAdmin,
  canWriteAdmin,
  ensureUserState,
  generateMcpToken,
  resolveEffectiveEntitlements,
  resolvePrincipal,
  type AuthEnv,
  type AuthPrincipal,
} from '../_auth'
import { QUOTA_BY_TIER, consumeAiCredit, enforceResumeQuota, isPaidTier, refundAiCredit } from '../_quota'
import { callLlm, extractJsonObject, resolveLlmConfig, type LlmEnv } from '../_llm'
import { sanitizePaperOptions, sanitizePhotoDataUrl, templateSeed } from '../_paper'
import { TPL_IDS } from '../_catalog'
import exportRoute, { measureResume, renderResume } from './_export'
import mcpRoute from './_mcp'
import * as s from '../schema'
import { composeResumeMd } from '../../shared/compose'
import type { MembershipTier } from '../../shared/zalize-auth'

const TPL_SET = new Set<string>(TPL_IDS)

type Bindings = AuthEnv & LlmEnv & {
  RENDERER?: Fetcher
  ASSETS?: { fetch: (r: Request) => Promise<Response> }
}

type Env = {
  Bindings: Bindings
  Variables: { userId: string; principal: AuthPrincipal }
}

const app = new Hono<Env>().basePath('/api')
const db = (c: any) => drizzle(c.env.DB, { schema: s })
const uid = () => crypto.randomUUID()
const now = () => Date.now()

function safeWaitUntil(c: any, p: Promise<unknown>) {
  try {
    c.executionCtx?.waitUntil(p)
  } catch {
    void p.catch(() => {})
  }
}

async function rateLimit(c: any, bucket: string, limit: number, winSec = 60): Promise<boolean> {
  const key = `rl:${bucket}:${c.get('userId') || c.req.header('cf-connecting-ip') || 'anon'}`
  const n = Number((await c.env.UPSTASH_KV.get(key)) || 0) + 1
  await c.env.UPSTASH_KV.put(key, String(n), { expirationTtl: winSec })
  return n <= limit
}
const rl429 = (c: any) => c.json({ error: '操作太频繁，请稍后再试', code: 'rate' }, 429)

// ======================== 公开路由（免登录可读） ========================

// GET /health — 监控探针
app.get('/health', async c => {
  let ok = false
  try { await c.env.DB.prepare('SELECT 1').first(); ok = true } catch {}
  return c.json({ ok, service: 'cvkit', ts: Date.now() }, ok ? 200 : 503)
})

// GET /thumb/:tpl — 模板缩略图 PNG（白名单校验 + 归一化 KV 缓存 7d + 频控）
app.get('/thumb/:tpl', async c => {
  const normTpl = c.req.param('tpl').replace(/^cv-/, '')
  if (!TPL_SET.has(normTpl)) return c.json({ error: 'template not found' }, 404)
  const key = 'thumb:cvkit:' + normTpl
  const hit = await c.env.UPSTASH_KV.get(key, 'arrayBuffer')
  if (hit) return new Response(hit, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } })
  if (!await rateLimit(c, 'thumb', 10)) return rl429(c)
  const seed = await templateSeed(c.env, c.req.url, normTpl)
  const out = await renderResume(c, { md: seed.content || '## 模板预览', templateId: normTpl, type: 'png', brand: false })
  if (!out) return c.json({ error: 'render 失败', detail: (c as any).__render_err }, 502)
  safeWaitUntil(c, c.env.UPSTASH_KV.put(key, out.bytes, { expirationTtl: 7 * 24 * 3600 }))
  return new Response(out.bytes.buffer as ArrayBuffer, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } })
})

// GET /share/:id — 公开只读简历（resume_extra.share_on='1' 才返回）
app.get('/share/:id', async c => {
  const [r] = await db(c).select().from(s.resume).where(eq(s.resume.id, c.req.param('id')))
  if (!r) return c.json({ error: 'not found' }, 404)
  const ex = await db(c).select().from(s.resumeExtra).where(eq(s.resumeExtra.resumeId, r.id))
  if (!ex.find(e => e.fieldKey === 'share_on' && e.valueMd === '1')) return c.json({ error: 'not shared' }, 404)
  return c.json({ title: r.title, templateId: r.templateId, contentMd: r.contentMd })
})

// GET /gallery — 简历广场
app.get('/gallery', async c => {
  const r = await c.env.DB.prepare(`SELECT r.id, r.title, r.template_id AS templateId, r.updated_at
    FROM resume r JOIN resume_extra e ON e.resume_id=r.id
    WHERE e.field_key='share_on' AND e.value_md='1' ORDER BY r.updated_at DESC LIMIT 60`).all<any>()
  return c.json(r.results ?? [])
})

// 社区公开读
app.get('/posts', async c => {
  const r = await c.env.DB.prepare("SELECT _id AS id, title, category, tags, summary, author, created_at FROM posts WHERE deleted=0 AND status='published' ORDER BY created_at DESC LIMIT 50").all<any>()
  return c.json(r.results ?? [])
})

app.get('/posts/:id', async c => {
  const p = await c.env.DB.prepare('SELECT _id AS id, title, content_md, category, tags, author, created_at FROM posts WHERE _id=? AND deleted=0').bind(c.req.param('id')).first<any>()
  if (!p) return c.json({ error: 'not found' }, 404)
  const cmts = await c.env.DB.prepare('SELECT id, author_name AS nickname, content, created_at FROM post_comments WHERE post_id=? ORDER BY created_at').bind(p.id).all<any>()
  const likes = await c.env.DB.prepare("SELECT COUNT(*) c FROM post_reactions WHERE post_id=? AND kind='like'").bind(p.id).first<any>()
  return c.json({ ...p, comments: cmts.results ?? [], likes: likes?.c ?? 0 })
})

app.get('/mianjing', async c => {
  const r = await c.env.DB.prepare('SELECT id, title, company_name, grade, batch, round, result, school, major, created_at FROM mianjing_entries ORDER BY created_at DESC LIMIT 50').all<any>()
  return c.json(r.results ?? [])
})

app.get('/schools', async c => {
  if (!c.env.ASSETS) return c.json([], 200)
  const r = await c.env.ASSETS.fetch(new Request(new URL('/seeds/schools.json', c.req.url)))
  return new Response(r.body, { headers: { 'content-type': 'application/json' } })
})

// ======================== 可选鉴权 / 双模鉴权端点 ========================

// POST /export — 免登录按 IP 限流可用（服务端安全渲染 Markdown）
app.post('/export', exportRoute())

// POST /measure — 真实 DOM 页数测量（服务端安全渲染 Markdown）
const MeasureBody = z.object({
  md: z.string().max(120_000),
  templateId: z.string().min(1).max(64),
  opts: z.unknown().optional(),
  photo: z.string().optional(),
  targetPages: z.number().int().min(1).max(10).nullable().optional(),
})
app.post('/measure', async c => {
  const principal = await resolvePrincipal(c.req.raw, c.env, { allowMcpToken: false })
  if (principal) {
    c.set('principal', principal)
    c.set('userId', principal.userId)
    if (!await rateLimit(c, 'measure:user', 15)) return rl429(c)
  } else {
    if (!await rateLimit(c, 'measure:guest', 3)) return rl429(c)
  }
  const parsed = MeasureBody.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: '测量参数无效' }, 400)
  const b = parsed.data
  const metrics = await measureResume(c, {
    md: b.md,
    templateId: b.templateId,
    opts: sanitizePaperOptions(b.opts),
    photo: sanitizePhotoDataUrl(b.photo),
    targetPages: b.targetPages ?? null,
  })
  if (!metrics) return c.json({ error: '测量服务暂不可用', detail: (c as any).__render_err }, 502)
  return c.json(metrics)
})

// ALL /mcp — Streamable HTTP MCP Server（支持 Z Account JWT 与个人 cvk_* Token）
app.all('/mcp', mcpRoute())

// ======================== Z Account JWT 鉴权闸 ========================

app.use('*', async (c, next) => {
  const principal = await resolvePrincipal(c.req.raw, c.env, { allowMcpToken: false })
  if (!principal) return c.json({ error: 'unauthorized', code: 'unauthorized' }, 401)
  c.set('principal', principal)
  c.set('userId', principal.userId)
  await next()
})

// ---- 归属校验 ----
async function ownResume(c: any, rid: string) {
  const r = await db(c).select({ id: s.resume.id }).from(s.resume)
    .where(and(eq(s.resume.id, rid), eq(s.resume.userId, c.get('userId')))).limit(1)
  return r.length > 0
}
async function ownMaster(c: any, mid: string) {
  const r = await db(c).select({ id: s.masterResume.id }).from(s.masterResume)
    .where(and(eq(s.masterResume.id, mid), eq(s.masterResume.userId, c.get('userId')))).limit(1)
  return r.length > 0
}
async function ownItem(c: any, iid: string) {
  const it = await db(c).select().from(s.resumeItem).where(eq(s.resumeItem.id, iid)).limit(1)
  return it.length > 0 && ownMaster(c, it[0].masterId)
}
async function ownVariant(c: any, vid: string) {
  const v = await db(c).select().from(s.itemVariant).where(eq(s.itemVariant.id, vid)).limit(1)
  return v.length > 0 && ownItem(c, v[0].itemId)
}
async function validateOwnedSelections(
  d: ReturnType<typeof db>,
  userId: string,
  list: Array<{ itemId: string; variantId?: string | null }>,
): Promise<boolean> {
  if (!list.length) return true
  const ownedMasters = await d.select({ id: s.masterResume.id }).from(s.masterResume).where(eq(s.masterResume.userId, userId))
  const masterSet = new Set(ownedMasters.map(m => m.id))
  const itemIds = [...new Set(list.map(x => x.itemId))]
  const items = await d.select().from(s.resumeItem).where(inArray(s.resumeItem.id, itemIds))
  const ownedItemSet = new Set(items.filter(it => masterSet.has(it.masterId)).map(it => it.id))
  if (ownedItemSet.size !== itemIds.length) return false

  const varIds = [...new Set(list.map(x => x.variantId).filter((v): v is string => Boolean(v)))]
  if (varIds.length) {
    const vars = await d.select().from(s.itemVariant).where(inArray(s.itemVariant.id, varIds))
    const varToItem = new Map(vars.map(v => [v.id, v.itemId]))
    for (const entry of list) {
      if (entry.variantId && varToItem.get(entry.variantId) !== entry.itemId) return false
    }
  }
  return true
}

async function execBatch(dbConn: D1Database, stmts: D1PreparedStatement[]) {
  if (typeof (dbConn as any).batch === 'function') {
    await dbConn.batch(stmts)
  } else {
    for (const st of stmts) await st.run()
  }
}

const forbid = (c: any) => c.json({ error: 'not found' }, 404)

async function calcStreak(dbConn: D1Database, userId: string): Promise<{ streak: number; checkedToday: boolean }> {
  const today = new Date().toISOString().slice(0, 10)
  const ck = await dbConn.prepare('SELECT day FROM user_checkins WHERE user_id=? ORDER BY day DESC LIMIT 60').bind(userId).all<{ day: string }>()
  const days = new Set((ck.results ?? []).map(x => x.day))
  let streak = 0
  for (let i = 0; ; i++) {
    const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10)
    if (days.has(d)) streak++
    else break
  }
  return { streak, checkedToday: days.has(today) }
}

// ---- 当前用户身份、实时会员权益与每日签到 ----
app.get('/me', async c => {
  const p = c.get('principal')
  const bypass = c.req.query('refresh') === '1'
  const [st, ent, cnt, ck] = await Promise.all([
    ensureUserState(c.env.DB, p),
    resolveEffectiveEntitlements(c.env, p, { bypassCache: bypass }),
    c.env.DB.prepare('SELECT COUNT(*) c FROM resume WHERE user_id=?').bind(p.userId).first<{ c?: number }>(),
    calcStreak(c.env.DB, p.userId),
  ])
  return c.json({
    userId: p.userId,
    email: p.email,
    name: p.name,
    tier: ent.tier,
    isPro: ent.isPro,
    plan: ent.primaryPlan,
    expiresAt: ent.expiresAt,
    isLifetime: ent.isLifetime,
    resumeCount: Number(cnt?.c ?? 0),
    cvQuota: QUOTA_BY_TIER[ent.tier].cv,
    aiCredits: Number(st.ai_credits ?? 0),
    checkedToday: ck.checkedToday,
    streak: ck.streak,
    canReadAdmin: canReadAdmin(p),
    canWriteAdmin: canWriteAdmin(p),
  })
})

app.post('/checkin', async c => {
  const p = c.get('principal')
  const [st, ent] = await Promise.all([
    ensureUserState(c.env.DB, p),
    resolveEffectiveEntitlements(c.env, p),
  ])
  const day = new Date().toISOString().slice(0, 10)
  const r = await c.env.DB.prepare('INSERT OR IGNORE INTO user_checkins (user_id, day, created_at) VALUES (?,?,?)')
    .bind(p.userId, day, now()).run()
  const first = (r.meta?.changes ?? 0) > 0
  let aiCredits = Number(st.ai_credits ?? 0)
  if (first && !isPaidTier(ent.tier)) {
    await c.env.DB.prepare('UPDATE user_state SET ai_credits = ai_credits + 3, updated_at = ? WHERE user_id = ?')
      .bind(now(), p.userId).run()
    aiCredits += 3
  }
  const { streak } = await calcStreak(c.env.DB, p.userId)
  return c.json({ ok: true, first, aiCredits, streak })
})

// ---- 个人长期 MCP API Token 管理（cvk_*） ----
app.get('/mcp-tokens', async c => {
  const r = await c.env.DB.prepare(
    'SELECT id, name, token_prefix AS prefix, last_used_at AS lastUsedAt, created_at AS createdAt FROM mcp_tokens WHERE user_id=? ORDER BY created_at DESC LIMIT 20',
  ).bind(c.get('userId')).all<any>()
  return c.json(r.results ?? [])
})

app.post('/mcp-tokens', async c => {
  const p = c.get('principal')
  await ensureUserState(c.env.DB, p)
  const body = z.object({ name: z.string().trim().min(1).max(60).default('默认令牌') }).parse(await c.req.json().catch(() => ({})))
  const cnt = await c.env.DB.prepare('SELECT COUNT(*) c FROM mcp_tokens WHERE user_id=?').bind(p.userId).first<{ c?: number }>()
  if (Number(cnt?.c ?? 0) >= 10) return c.json({ error: '最多同时创建 10 个 MCP 令牌，请先吊销不用的令牌' }, 400)
  const tok = await generateMcpToken()
  const id = uid()
  const ts = now()
  await c.env.DB.prepare(
    'INSERT INTO mcp_tokens (id, user_id, name, token_prefix, token_hash, created_at) VALUES (?,?,?,?,?,?)',
  ).bind(id, p.userId, body.name, tok.prefix, tok.hash, ts).run()
  return c.json({ id, name: body.name, token: tok.raw, prefix: tok.prefix, createdAt: ts }, 201)
})

app.delete('/mcp-tokens/:id', async c => {
  await c.env.DB.prepare('DELETE FROM mcp_tokens WHERE id=? AND user_id=?')
    .bind(c.req.param('id'), c.get('userId')).run()
  return c.json({ ok: true })
})

// ======================== 大简历母库 ========================

app.get('/master', async c =>
  c.json(await db(c).select().from(s.masterResume).where(eq(s.masterResume.userId, c.get('userId')))))

app.post('/master', async c => {
  const { name = '我的大简历' } = await c.req.json().catch(() => ({})) as any
  const row = { id: uid(), userId: c.get('userId'), name: String(name || '我的大简历').slice(0, 80), createdAt: now(), updatedAt: now() }
  await db(c).insert(s.masterResume).values(row)
  return c.json(row, 201)
})

app.patch('/master/:id', async c => {
  const { name } = await c.req.json() as any
  await db(c).update(s.masterResume).set({ name: String(name || '我的大简历').slice(0, 80), updatedAt: now() })
    .where(and(eq(s.masterResume.id, c.req.param('id')), eq(s.masterResume.userId, c.get('userId'))))
  return c.json({ ok: true })
})

// 公共 AI 额度与频控前置检查（先校验 LLM 配置，再限流与扣减；失败路径由调用方回补额度）
async function guardAi(
  c: any,
  bucket: string,
  limit: number,
): Promise<{ ok: true; tier: MembershipTier } | { ok: false; res: Response }> {
  if (!resolveLlmConfig(c.env)) {
    return {
      ok: false,
      res: c.json({ error: 'AI 服务尚未配置密钥，请联系管理员设置 LLM_API_KEY', code: 'llm_not_configured' }, 503),
    }
  }
  if (!await rateLimit(c, bucket, limit)) return { ok: false, res: rl429(c) }
  const p = c.get('principal')
  await ensureUserState(c.env.DB, p)
  const ent = await resolveEffectiveEntitlements(c.env, p)
  const credit = await consumeAiCredit(c.env.DB, p.userId, ent.tier)
  if (!credit.ok) {
    return {
      ok: false,
      res: c.json({ error: '免费 AI 次数已用完，每日签到可领 +3 次或升级 Pro 无限使用', code: 'quota' }, 403),
    }
  }
  return { ok: true, tier: ent.tier }
}

// POST /master/import — 边缘 unpdf/mammoth 解析 + LLM 结构化建库（先校验与解析文本，再扣 AI 额度）
app.post('/master/import', async c => {
  const { name, filename, data } = await c.req.json().catch(() => ({})) as any
  if (!data || typeof data !== 'string') return c.json({ error: 'no file' }, 400)
  if (data.length > 10_000_000) return c.json({ error: '文件过大，请控制在 6MB 以内' }, 413)
  const extName = (filename || '').toLowerCase().split('.').pop() || ''
  let text = ''
  let bytes: Uint8Array
  try {
    const bin = atob(data)
    bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  } catch {
    return c.json({ error: '文件内容解码失败（非法 base64）' }, 400)
  }
  if (extName === 'pdf') {
    try {
      const pdfRes = await extractPdfText(bytes, { mergePages: true })
      text = Array.isArray(pdfRes.text) ? pdfRes.text.join('\n') : String(pdfRes.text || '')
    } catch (e: any) {
      return c.json({ error: 'PDF 解析失败：' + String(e?.message || e).slice(0, 120) }, 422)
    }
  } else if (extName === 'docx') {
    try {
      const docxRes = await mammoth.extractRawText({ arrayBuffer: bytes.slice().buffer })
      text = docxRes.value || ''
    } catch (e: any) {
      return c.json({ error: 'DOCX 解析失败：' + String(e?.message || e).slice(0, 120) }, 422)
    }
  } else {
    text = new TextDecoder().decode(bytes)
  }
  if (!text || text.length < 20) return c.json({ error: '提取不到有效简历文本' }, 422)

  const g = await guardAi(c, 'import', 5)
  if (!g.ok) return g.res

  const prompt = `把下面简历文本结构化成 JSON：{"items":[{"section":"education|internship|project|award|skill|selfeval|other","title":"条目标题","variants":[{"label":"默认","contentMd":"markdown 内容，列表用 -、加粗 **"}]}]}。section 只能取上述枚举值；同一条目如果明显可区分不同岗位侧重点可给两个版本。只返回 JSON。简历文本：\n` + text.slice(0, 12000)
  const llm = await callLlm(c.env, {
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.2,
    tag: 'import',
    userId: c.get('userId'),
    waitUntil: p => safeWaitUntil(c, p),
  })
  if (!llm.ok) {
    await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
    return c.json({ error: llm.error, code: llm.code }, llm.status as any)
  }
  const parsed = extractJsonObject<{ items?: any[] }>(llm.text)
  const items = parsed?.items
  if (!Array.isArray(items)) {
    await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
    return c.json({ error: 'AI 未返回有效 JSON 结构' }, 502)
  }

  const mid = uid()
  const ts = now()
  await db(c).insert(s.masterResume).values({ id: mid, userId: c.get('userId'), name: name || filename || '导入简历', createdAt: ts, updatedAt: ts })
  let n = 0
  for (const [i, it] of items.entries()) {
    const iid = uid()
    await db(c).insert(s.resumeItem).values({ id: iid, masterId: mid, section: it.section || 'other', title: it.title || '条目', sort: i, metaJson: '{}', createdAt: ts, updatedAt: ts })
    for (const v of (it.variants?.length ? it.variants : [{ label: '默认', contentMd: '' }])) {
      await db(c).insert(s.itemVariant).values({ id: uid(), itemId: iid, label: v.label || '默认', contentMd: v.contentMd || '', createdAt: ts })
    }
    n++
  }
  return c.json({ id: mid, items: n })
})

// ---- 条目 & 版本 ----
const ItemBody = z.object({ section: z.string(), title: z.string(), sort: z.number().optional(), meta: z.record(z.string(), z.unknown()).optional() })
app.get('/master/:id/items', async c =>
  await ownMaster(c, c.req.param('id'))
    ? c.json(await db(c).select().from(s.resumeItem).where(eq(s.resumeItem.masterId, c.req.param('id'))).orderBy(asc(s.resumeItem.sort)))
    : forbid(c))

app.post('/master/:id/items', async c => {
  if (!await ownMaster(c, c.req.param('id'))) return forbid(c)
  const b = ItemBody.parse(await c.req.json())
  const row = { id: uid(), masterId: c.req.param('id'), section: b.section, title: b.title, sort: b.sort ?? 0, metaJson: JSON.stringify(b.meta ?? {}), createdAt: now(), updatedAt: now() }
  await db(c).insert(s.resumeItem).values(row)
  return c.json(row, 201)
})

app.patch('/items/:id', async c => {
  if (!await ownItem(c, c.req.param('id'))) return forbid(c)
  const b = ItemBody.partial().parse(await c.req.json())
  const set: any = { updatedAt: now() }
  if (b.section !== undefined) set.section = b.section
  if (b.title !== undefined) set.title = b.title
  if (b.sort !== undefined) set.sort = b.sort
  if (b.meta !== undefined) set.metaJson = JSON.stringify(b.meta)
  await db(c).update(s.resumeItem).set(set).where(eq(s.resumeItem.id, c.req.param('id')))
  return c.json({ ok: true })
})

app.delete('/items/:id', async c => {
  if (!await ownItem(c, c.req.param('id'))) return forbid(c)
  await db(c).delete(s.resumeItem).where(eq(s.resumeItem.id, c.req.param('id')))
  return c.json({ ok: true })
})

const VariantBody = z.object({ label: z.string().default('默认'), contentMd: z.string() })
app.get('/items/:id/variants', async c =>
  await ownItem(c, c.req.param('id'))
    ? c.json(await db(c).select().from(s.itemVariant).where(eq(s.itemVariant.itemId, c.req.param('id'))))
    : forbid(c))

app.post('/items/:id/variants', async c => {
  if (!await ownItem(c, c.req.param('id'))) return forbid(c)
  const b = VariantBody.parse(await c.req.json())
  const row = { id: uid(), itemId: c.req.param('id'), label: b.label, contentMd: b.contentMd, createdAt: now() }
  await db(c).insert(s.itemVariant).values(row)
  return c.json(row, 201)
})

app.patch('/variants/:id', async c => {
  if (!await ownVariant(c, c.req.param('id'))) return forbid(c)
  const b = VariantBody.partial().parse(await c.req.json())
  await db(c).update(s.itemVariant).set(b).where(eq(s.itemVariant.id, c.req.param('id')))
  return c.json({ ok: true })
})

app.delete('/variants/:id', async c => {
  if (!await ownVariant(c, c.req.param('id'))) return forbid(c)
  await db(c).delete(s.itemVariant).where(eq(s.itemVariant.id, c.req.param('id')))
  return c.json({ ok: true })
})

// ======================== 简历 CRUD & 版本 ========================

const ResumeBody = z.object({
  masterId: z.string().nullable().optional(),
  templateId: z.string(),
  title: z.string().optional(),
  targetJd: z.string().optional(),
  contentMd: z.string().optional(),
  targetPages: z.number().int().min(1).max(10).nullable().optional(),
})

app.get('/resumes', async c =>
  c.json(await db(c).select().from(s.resume).where(eq(s.resume.userId, c.get('userId')))))

app.post('/resumes', async c => {
  const ent = await resolveEffectiveEntitlements(c.env, c.get('principal'))
  const q = await enforceResumeQuota(c.env.DB, c.get('userId'), ent.tier)
  if (!q.ok) return c.json({ error: `云端简历份数已达上限（${q.quota}），升级会员可建更多`, code: 'quota' }, 403)
  const b = ResumeBody.parse(await c.req.json())
  const ts = now()
  const row = {
    id: uid(),
    userId: c.get('userId'),
    masterId: b.masterId || null,
    templateId: b.templateId,
    title: b.title ?? '',
    targetJd: b.targetJd ?? '',
    contentMd: b.contentMd ?? '',
    targetPages: b.targetPages ?? null,
    createdAt: ts,
    updatedAt: ts,
  }
  await db(c).insert(s.resume).values(row)
  return c.json(row, 201)
})

app.get('/resumes/:id', async c => {
  const [r] = await db(c).select().from(s.resume)
    .where(and(eq(s.resume.id, c.req.param('id')), eq(s.resume.userId, c.get('userId'))))
  if (!r) return c.json({ error: 'not found' }, 404)
  const sel = await db(c).select().from(s.resumeSelection).where(eq(s.resumeSelection.resumeId, r.id)).orderBy(asc(s.resumeSelection.ord))
  const extra = await db(c).select().from(s.resumeExtra).where(eq(s.resumeExtra.resumeId, r.id))
  return c.json({ ...r, selections: sel, extras: extra })
})

app.patch('/resumes/:id', async c => {
  const b = ResumeBody.partial().parse(await c.req.json())
  const rid = c.req.param('id')
  if (b.contentMd !== undefined) {
    const cur = await db(c).select().from(s.resume).where(and(eq(s.resume.id, rid), eq(s.resume.userId, c.get('userId')))).limit(1)
    if (cur.length && cur[0].contentMd && cur[0].contentMd !== b.contentMd) {
      await c.env.DB.prepare('INSERT INTO resume_version(id,resume_id,content_md,created_at) VALUES(?,?,?,?)')
        .bind(uid(), rid, cur[0].contentMd, now()).run()
      await c.env.DB.prepare(`DELETE FROM resume_version WHERE resume_id=? AND id NOT IN
        (SELECT id FROM resume_version WHERE resume_id=? ORDER BY created_at DESC LIMIT 30)`).bind(rid, rid).run()
    }
  }
  await db(c).update(s.resume).set({ ...b, updatedAt: now() })
    .where(and(eq(s.resume.id, rid), eq(s.resume.userId, c.get('userId'))))
  return c.json({ ok: true })
})

app.get('/resumes/:id/versions', async c =>
  await ownResume(c, c.req.param('id'))
    ? c.json(await c.env.DB.prepare('SELECT id, substr(content_md,1,60) preview, created_at FROM resume_version WHERE resume_id=? ORDER BY created_at DESC').bind(c.req.param('id')).all().then(r => r.results))
    : forbid(c))

app.post('/resumes/:id/versions/:vid/restore', async c => {
  if (!await ownResume(c, c.req.param('id'))) return forbid(c)
  const v = await c.env.DB.prepare('SELECT content_md FROM resume_version WHERE id=? AND resume_id=?').bind(c.req.param('vid'), c.req.param('id')).first<any>()
  if (!v) return c.json({ error: 'not found' }, 404)
  await db(c).update(s.resume).set({ contentMd: v.content_md, updatedAt: now() })
    .where(and(eq(s.resume.id, c.req.param('id')), eq(s.resume.userId, c.get('userId'))))
  return c.json({ ok: true, contentMd: v.content_md })
})

app.delete('/resumes/:id', async c => {
  await db(c).delete(s.resume).where(and(eq(s.resume.id, c.req.param('id')), eq(s.resume.userId, c.get('userId'))))
  return c.json({ ok: true })
})

app.put('/resumes/:id/selections', async c => {
  const rid = c.req.param('id')
  if (!await ownResume(c, rid)) return forbid(c)
  const rawList = z.array(z.object({ itemId: z.string(), variantId: z.string().nullable().optional(), ord: z.number(), overrides: z.record(z.string(), z.unknown()).optional() })).parse(await c.req.json())
  const dedupMap = new Map<string, (typeof rawList)[number]>()
  for (const it of rawList) dedupMap.set(it.itemId, it)
  const list = [...dedupMap.values()]
  if (!await validateOwnedSelections(db(c), c.get('userId'), list)) {
    return c.json({ error: 'forbidden' }, 403)
  }
  const stmts = [
    c.env.DB.prepare('DELETE FROM resume_selection WHERE resume_id = ?').bind(rid),
    ...list.map(it =>
      c.env.DB
        .prepare('INSERT INTO resume_selection (resume_id, item_id, variant_id, ord, overrides_json) VALUES (?, ?, ?, ?, ?)')
        .bind(rid, it.itemId, it.variantId ?? null, it.ord, JSON.stringify(it.overrides ?? {})),
    ),
  ]
  await execBatch(c.env.DB, stmts)
  return c.json({ ok: true })
})

app.put('/resumes/:id/extras', async c => {
  const rid = c.req.param('id')
  if (!await ownResume(c, rid)) return forbid(c)
  const map = z.record(z.string(), z.string()).parse(await c.req.json())
  const stmts = [
    c.env.DB.prepare('DELETE FROM resume_extra WHERE resume_id = ?').bind(rid),
    ...Object.entries(map).map(([k, v]) =>
      c.env.DB
        .prepare('INSERT INTO resume_extra (resume_id, field_key, value_md) VALUES (?, ?, ?)')
        .bind(rid, k, v),
    ),
  ]
  await execBatch(c.env.DB, stmts)
  return c.json({ ok: true })
})

// ======================== AI 建库 / JD 定制 / 润色 ========================

const CHAT_SYS = `你是 cvkit 简历建库访谈官。目标：通过对话收集用户的教育背景、实习/工作经历、项目、奖项、技能，建大简历条目库。
规则：
1. 每轮只问一个问题，简短友好；基于已答信息追问关键细节（时间/职责/成果数据/技术栈）；3-6 轮内完成。
2. 信息足够（教育+至少2段经历+技能）时输出：先一行 "DONE"，再输出 JSON：
{"items":[{"section":"education|internship|project|award|skill|selfeval","title":"条目标题","variants":[{"label":"版本名","contentMd":"- 要点（markdown，加粗 ** 强调）"}]}]}
3. 同一经历若可区分侧重（偏前端/偏后端/偏算法/偏管理），给 2 个 variant，label 写明侧重。
4. 信息不足时只输出下一个问题，不要输出 DONE。`

app.post('/master/chat', async c => {
  const { messages } = await c.req.json().catch(() => ({})) as any
  if (!Array.isArray(messages)) return c.json({ error: 'missing messages' }, 400)
  const g = await guardAi(c, 'chat', 15)
  if (!g.ok) return g.res
  const llm = await callLlm(c.env, {
    messages: [
      { role: 'system', content: CHAT_SYS },
      ...messages.slice(-20).map((m: any) => ({ role: (m.role === 'assistant' ? 'assistant' : 'user') as 'assistant' | 'user', content: String(m.content).slice(0, 3000) })),
    ],
    temperature: 0.4,
    tag: 'chat',
    userId: c.get('userId'),
    waitUntil: p => safeWaitUntil(c, p),
  })
  if (!llm.ok) {
    await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
    return c.json({ error: llm.error, code: llm.code }, llm.status as any)
  }
  let items: any[] | null = null
  if (llm.text.includes('DONE')) {
    const parsed = extractJsonObject<{ items?: any[] }>(llm.text)
    if (Array.isArray(parsed?.items)) items = parsed.items
  }
  const reply = llm.text.split('DONE')[0].trim() || (items ? '已整理完成，可一键入库。' : llm.text)
  return c.json({ reply, items })
})

app.post('/jd/select', async c => {
  const { masterId, jd, targetPages } = await c.req.json().catch(() => ({})) as any
  if (!masterId || !jd) return c.json({ error: 'missing masterId/jd' }, 400)
  if (!await ownMaster(c, masterId)) return forbid(c)
  const items = await db(c).select().from(s.resumeItem).where(eq(s.resumeItem.masterId, masterId)).orderBy(asc(s.resumeItem.sort))
  if (!items.length) return c.json({ error: '大简历为空，先建条目' }, 400)
  const g = await guardAi(c, 'jdselect', 10)
  if (!g.ok) return g.res
  const allVs = await db(c).select().from(s.itemVariant).where(inArray(s.itemVariant.itemId, items.map(x => x.id)))
  const vsByItem = new Map<string, any[]>()
  for (const v of allVs) { const a = vsByItem.get(v.itemId) ?? []; a.push(v); vsByItem.set(v.itemId, a) }
  const pool = items.map(it => ({
    itemId: it.id, section: it.section, title: it.title,
    variants: (vsByItem.get(it.id) ?? []).map(v => ({ variantId: v.id, label: v.label, preview: v.contentMd.slice(0, 200) })),
  }))
  const pageHint = typeof targetPages === 'number' && targetPages >= 1
    ? `目标篇幅为 ${targetPages} 页 A4：${targetPages === 1 ? '严格精选 4-6 条最相关经历与精简版本，确保一页装下' : `精选约 ${Math.min(10, targetPages * 5)} 条高相关条目，充分利用 ${targetPages} 页篇幅`}。`
    : '典型 4-8 条。'
  const prompt = `你是求职简历顾问。下面是一个候选人的大简历条目池（每条含多个版本写法）和目标岗位 JD。
请为该岗位挑选最合适的条目与版本。要求：覆盖池中存在的每一种 section（education/internship/project/award/skill/selfeval 有几类就至少各选一条），${pageHint}输出严格 JSON：{"selections":[{"itemId":"...","variantId":"...","reason":"一句话理由"}]}，按简历出现顺序排列，只从给出的 id 中选，最多 10 条。
JD：${String(jd).slice(0, 2000)}
条目池：${JSON.stringify(pool).slice(0, 14000)}`
  const llm = await callLlm(c.env, {
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.2,
    tag: 'jdselect',
    userId: c.get('userId'),
    waitUntil: p => safeWaitUntil(c, p),
  })
  if (!llm.ok) {
    await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
    return c.json({ error: llm.error, code: llm.code }, llm.status as any)
  }
  const parsed = extractJsonObject<{ selections?: any[] }>(llm.text)
  if (!parsed || !Array.isArray(parsed.selections)) {
    await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
    return c.json({ error: 'AI JSON 解析失败' }, 502)
  }
  const vIds = new Map(pool.flatMap(p => p.variants.map((v: any) => [v.variantId, p.itemId])))
  const selections = parsed.selections
    .filter((p: any) => vIds.get(p.variantId) === p.itemId)
    .map((p: any, i: number) => ({ itemId: p.itemId, variantId: p.variantId, ord: i, reason: String(p.reason || '') }))
  return c.json({ selections })
})

async function genResume(c: any, masterId: string, jd: string, templateId: string, title?: string, targetPages?: number | null) {
  const ent = await resolveEffectiveEntitlements(c.env, c.get('principal'))
  const q = await enforceResumeQuota(c.env.DB, c.get('userId'), ent.tier)
  if (!q.ok) throw Object.assign(new Error('quota'), { quota: true })
  if (!await ownMaster(c, masterId)) throw Object.assign(new Error('forbid'), { forbid: true })
  const items = await db(c).select().from(s.resumeItem).where(eq(s.resumeItem.masterId, masterId)).orderBy(asc(s.resumeItem.sort))
  if (!items.length) throw Object.assign(new Error('empty'), { empty: true })

  const allVs = await db(c).select().from(s.itemVariant).where(inArray(s.itemVariant.itemId, items.map(x => x.id)))
  const vMap = new Map<string, any>()
  const vsByItem = new Map<string, any[]>()
  for (const v of allVs) { const a = vsByItem.get(v.itemId) ?? []; a.push(v); vsByItem.set(v.itemId, a); vMap.set(v.id, v) }
  const pool = items.map(it => ({
    itemId: it.id, section: it.section, title: it.title,
    variants: (vsByItem.get(it.id) ?? []).map(v => ({ variantId: v.id, label: v.label, contentMd: v.contentMd.slice(0, 500) })),
  }))

  const pageConstraint = typeof targetPages === 'number' && targetPages >= 1
    ? targetPages === 1
      ? '目标篇幅严格控制在 1 页 A4：精选 4-6 条最相关经历，每段正文精炼至 2-4 条要点，严禁啰嗦超页。'
      : `目标篇幅为 ${targetPages} 页 A4：精选约 ${Math.min(10, targetPages * 5)} 条高相关经历，合理展开量化细节以充实 ${targetPages} 页版面。`
    : '典型 4-8 条，最多 9 条。'

  const prompt = `你是顶级简历写手。下面候选人的「大简历条目池」（每条含多版本写法）和目标「岗位 JD」。
请完成：1) 选最合适的条目与版本（覆盖池中存在的每一种 section，按简历顺序）；2) ${pageConstraint} 3) 把每段内容按 JD 改写成最终简历文本（突出 JD 关键词、量化成果、删无关）；4) 起简历标题。
输出严格 JSON：{"title":"...","selections":[{"itemId":"...","variantId":"...","section":"...","contentMd":"改写后的 markdown（列表用 -，加粗 **）","reason":"一句"}]}。itemId/variantId 只能取自给定 id；contentMd 是给模板的正文，不要再写 ## 小节标题。
JD：${jd.slice(0, 2000)}
条目池：${JSON.stringify(pool).slice(0, 14000)}`

  const llm = await callLlm(c.env, {
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    tag: 'jdgen',
    userId: c.get('userId'),
    waitUntil: p => safeWaitUntil(c, p),
  })
  if (!llm.ok) throw Object.assign(new Error(llm.error), { llm: true, status: llm.status })

  const j = extractJsonObject<{ title?: string; selections?: any[] }>(llm.text)
  if (!j) throw Object.assign(new Error('AI JSON 解析失败'), { llm: true })

  const byItem = new Map(items.map(x => [x.id, x]))
  const firstVar = new Map<string, any>()
  for (const p of pool) {
    if (p.variants.length) firstVar.set(p.itemId, p.variants[0])
  }
  const picks = (j.selections || []).map((p: any) => {
    if (vMap.get(p.variantId)?.itemId === p.itemId) return p
    if (byItem.has(p.itemId)) {
      const v = firstVar.get(p.itemId)
      return v ? { ...p, variantId: v.variantId } : null
    }
    return null
  }).filter(Boolean)
  if (!picks.length) throw new Error('AI 未产出有效选取')

  const rid = uid()
  const ts = now()
  const resumeTitle = title || j.title || `定制简历-${jd.slice(0, 12)}`
  await db(c).insert(s.resume).values({
    id: rid, userId: c.get('userId'), masterId, templateId, title: resumeTitle,
    targetJd: jd.slice(0, 500), targetPages: targetPages ?? null, contentMd: '', createdAt: ts, updatedAt: ts,
  })
  const composeItems: any[] = []
  for (const [i, p] of picks.entries()) {
    const it = byItem.get(p.itemId)!
    const v = vMap.get(p.variantId)
    await db(c).insert(s.resumeSelection).values({ resumeId: rid, itemId: p.itemId, variantId: p.variantId, ord: i, overridesJson: '{}' })
    composeItems.push({ section: p.section || it.section, title: it.title, contentMd: p.contentMd || v?.contentMd || '', ord: i })
  }
  const contentMd = composeResumeMd({ title: resumeTitle, items: composeItems })
  await db(c).update(s.resume).set({ contentMd }).where(eq(s.resume.id, rid))
  return { id: rid, title: resumeTitle, count: picks.length }
}

app.post('/jd/generate', async c => {
  const { masterId, jd, templateId, title, targetPages } = await c.req.json().catch(() => ({})) as any
  if (!masterId || !jd || !templateId) return c.json({ error: 'missing masterId/jd/templateId' }, 400)
  if (!await ownMaster(c, masterId)) return forbid(c)
  const ent = await resolveEffectiveEntitlements(c.env, c.get('principal'))
  const q = await enforceResumeQuota(c.env.DB, c.get('userId'), ent.tier)
  if (!q.ok) return c.json({ error: '云端简历份数已达上限，升级会员可建更多', code: 'quota' }, 403)
  const checkItems = await db(c).select().from(s.resumeItem).where(eq(s.resumeItem.masterId, masterId)).limit(1)
  if (!checkItems.length) return c.json({ error: '大简历为空，先用 AI 建库或导入简历' }, 400)
  const g = await guardAi(c, 'gen', 5)
  if (!g.ok) return g.res
  const tp = typeof targetPages === 'number' && targetPages >= 1 && targetPages <= 10 ? Math.round(targetPages) : null
  try {
    return c.json(await genResume(c, masterId, String(jd), String(templateId), title, tp), 201)
  } catch (e: any) {
    await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
    if (e?.quota) return c.json({ error: '云端简历份数已达上限，升级会员可建更多', code: 'quota' }, 403)
    if (e?.empty) return c.json({ error: '大简历为空，先用 AI 建库或导入简历' }, 400)
    if (e?.forbid) return forbid(c)
    return c.json({ error: String(e?.message || e) }, (e?.status || 502) as any)
  }
})

app.post('/jd/batch', async c => {
  const { masterId, templateId, jds, targetPages } = await c.req.json().catch(() => ({})) as any
  if (!masterId || !templateId || !Array.isArray(jds) || !jds.length) return c.json({ error: 'missing params' }, 400)
  if (!await ownMaster(c, masterId)) return forbid(c)
  const ent = await resolveEffectiveEntitlements(c.env, c.get('principal'))
  const q = await enforceResumeQuota(c.env.DB, c.get('userId'), ent.tier)
  if (!q.ok) return c.json({ error: '云端简历份数已达上限，升级会员可建更多', code: 'quota' }, 403)
  const checkItems = await db(c).select().from(s.resumeItem).where(eq(s.resumeItem.masterId, masterId)).limit(1)
  if (!checkItems.length) return c.json({ error: '大简历为空，先用 AI 建库或导入简历' }, 400)
  const list = jds.slice(0, 5).map(x => String(x).trim()).filter(Boolean)
  if (!list.length) return c.json({ error: 'missing params' }, 400)
  const g = await guardAi(c, 'gen', 5)
  if (!g.ok) return g.res
  const tp = typeof targetPages === 'number' && targetPages >= 1 && targetPages <= 10 ? Math.round(targetPages) : null
  const results: any[] = []
  for (const jd of list) {
    try { results.push({ jd: jd.slice(0, 40), ok: true, ...(await genResume(c, masterId, jd, templateId, undefined, tp)) }) }
    catch (e: any) { results.push({ jd: jd.slice(0, 40), ok: false, error: e?.quota ? '份数达上限' : String(e?.message || e).slice(0, 80) }) }
  }
  if (results.length && results.every(r => !r.ok)) {
    await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
  }
  return c.json({ results })
})

app.post('/jd/gap', async c => {
  const { masterId, jd } = await c.req.json().catch(() => ({})) as any
  if (!masterId || !jd) return c.json({ error: 'missing masterId/jd' }, 400)
  if (!await ownMaster(c, masterId)) return forbid(c)
  const g = await guardAi(c, 'jdgap', 10)
  if (!g.ok) return g.res
  const items = await db(c).select().from(s.resumeItem).where(eq(s.resumeItem.masterId, masterId)).orderBy(asc(s.resumeItem.sort))
  const allVs = items.length ? await db(c).select().from(s.itemVariant).where(inArray(s.itemVariant.itemId, items.map(x => x.id))) : []
  const vsByItem = new Map<string, any[]>()
  for (const v of allVs) { const a = vsByItem.get(v.itemId) ?? []; a.push(v); vsByItem.set(v.itemId, a) }
  const pool = items.map(it => ({ section: it.section, title: it.title, previews: (vsByItem.get(it.id) ?? []).map(v => v.contentMd.slice(0, 120)) }))
  const prompt = `你是求职顾问。对照候选人「大简历素材库」和目标「岗位 JD」，输出差距分析报告，markdown 格式：
## 匹配现状
- 已覆盖的 JD 要点（最多5条，各一行）
## 关键缺口
- JD 要求但素材库没有的（每条注明：缺口 + 建议补法）
## 改写建议
- 现有素材如何向该 JD 靠拢表达（最多3条）
大简历素材库：${JSON.stringify(pool).slice(0, 10000) || '（空）'}
岗位 JD：${String(jd).slice(0, 2000)}`
  const llm = await callLlm(c.env, {
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    tag: 'jdgap',
    userId: c.get('userId'),
    waitUntil: p => safeWaitUntil(c, p),
  })
  if (!llm.ok) {
    await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
    return c.json({ error: llm.error, code: llm.code }, llm.status as any)
  }
  return c.json({ report: llm.text })
})

app.post('/ai', async c => {
  const { action, text, jd } = await c.req.json().catch(() => ({})) as any
  const safeText = String(text ?? '').slice(0, 20_000)
  const safeJd = String(jd ?? '').slice(0, 3_000)
  const prompts: Record<string, string> = {
    perf: `润色下面这段简历内容，使其更专业、有结果导向（保留 markdown 格式，只返回润色后文本）：\n${safeText}`,
    gen: `根据下面信息写一段简历 markdown（小节 ##、要点 -、加粗 **）：\n${safeText}${safeJd ? `\n目标岗位：${safeJd}` : ''}`,
    proof: `校对下面简历文本的错别字与语病，返回修正后的文本（保留 markdown 格式）：\n${safeText}`,
    score: `你是简历评估专家。给下面这份简历打分并输出：
总分：X/100
分项：内容完整度 X/30、岗位匹配 X/25、表达质量 X/25、格式规范 X/20
Top3 问题（各一行，指出具体位置）：
简历文本：
${safeText}`,
    translate: `把下面简历内容翻译成${safeJd || '英文'}（保留 markdown 格式）：\n${safeText}`,
    fill: `你是中文简历专家。检查下面这份简历缺了哪些中文简历常见必备小节（自我评价、荣誉奖项、技能特长、求职意向等），只为缺失的小节生成 markdown 内容（## 小节标题 + - 要点），已有的小节不要重复生成。如果都不缺，返回"无需补充"。简历文本：\n${safeText}`,
    edit: `你是简历改写助手。按「修改指令」直接改写下面这份完整简历，返回改写后的完整 markdown（保留 ## 小节/- 列表/**加粗** 与 ::: 布局指令行原样不动）：
修改指令：${safeJd || '整体优化'}
简历文本：
${safeText}`,
    fix: `你是简历修改专家。下面「评分意见」和「简历文本」，请按意见逐项修复，返回修复后的完整简历 markdown（保留格式）：
评分意见：${safeJd || '整体提升'}
简历文本：\n${safeText}`,
  }
  const prompt = prompts[action]
  if (!prompt) return c.json({ error: 'unknown action' }, 400)
  const g = await guardAi(c, 'ai', 20)
  if (!g.ok) return g.res
  const llm = await callLlm(c.env, {
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    tag: `ai:${action}`,
    userId: c.get('userId'),
    waitUntil: p => safeWaitUntil(c, p),
  })
  if (!llm.ok) {
    await refundAiCredit(c.env.DB, c.get('userId'), g.tier)
    return c.json({ error: llm.error, code: llm.code }, llm.status as any)
  }
  return c.json({ text: llm.text })
})

// ======================== 收藏 / 投递 / 社区 ========================

app.get('/favorites', async c => {
  const r = await c.env.DB.prepare('SELECT tpl_id FROM user_favorites WHERE user_id=?').bind(c.get('userId')).all<{ tpl_id: string }>()
  return c.json((r.results ?? []).map(x => x.tpl_id))
})

app.put('/favorites', async c => {
  const { tplId, on } = await c.req.json() as any
  if (!tplId) return c.json({ error: 'missing tplId' }, 400)
  if (on) {
    await c.env.DB.prepare('INSERT OR IGNORE INTO user_favorites (user_id, tpl_id, created_at) VALUES (?,?,?)')
      .bind(c.get('userId'), String(tplId), now()).run()
  } else {
    await c.env.DB.prepare('DELETE FROM user_favorites WHERE user_id=? AND tpl_id=?')
      .bind(c.get('userId'), String(tplId)).run()
  }
  return c.json({ ok: true })
})

app.get('/progress', async c => {
  const r = await c.env.DB.prepare(
    'SELECT id, name, post, work_location AS workLocation, status, channel, link, mark, resume_id AS resumeId, updated_at AS update_time FROM job_progress WHERE user_id=? ORDER BY updated_at DESC',
  ).bind(c.get('userId')).all<any>()
  return c.json(r.results ?? [])
})

app.post('/progress', async c => {
  const b = await c.req.json() as any
  const id = uid()
  const ts = now()
  await c.env.DB.prepare(
    'INSERT INTO job_progress (id, user_id, name, post, work_location, status, channel, link, mark, resume_id, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
  ).bind(id, c.get('userId'), b.name || '', b.post || '', b.workLocation || '', b.status || '已投递', b.channel || '', b.link || '', b.mark || '', b.resumeId || null, ts, ts).run()
  await c.env.DB.prepare('INSERT INTO job_progress_events (progress_id, status, time) VALUES (?,?,?)')
    .bind(id, b.status || '已投递', ts).run()
  return c.json({ id }, 201)
})

app.patch('/progress/:id', async c => {
  const b = await c.req.json() as any
  const pid = c.req.param('id')
  const fields: string[] = []
  const vals: any[] = []
  for (const [k, col] of Object.entries({ name: 'name', post: 'post', workLocation: 'work_location', status: 'status', channel: 'channel', link: 'link', mark: 'mark', resumeId: 'resume_id' })) {
    if (b[k] !== undefined) { fields.push(`${col}=?`); vals.push(b[k]) }
  }
  const ts = now()
  fields.push('updated_at=?')
  vals.push(ts, pid, c.get('userId'))
  const upd = await c.env.DB.prepare(`UPDATE job_progress SET ${fields.join(',')} WHERE id=? AND user_id=?`).bind(...vals).run()
  if ((upd.meta?.changes ?? 0) === 0) return c.json({ error: 'not found' }, 404)
  if (b.status) {
    await c.env.DB.prepare('INSERT INTO job_progress_events (progress_id, status, time) VALUES (?,?,?)').bind(pid, b.status, ts).run()
  }
  return c.json({ ok: true })
})

app.delete('/progress/:id', async c => {
  await c.env.DB.prepare('DELETE FROM job_progress WHERE id=? AND user_id=?').bind(c.req.param('id'), c.get('userId')).run()
  return c.json({ ok: true })
})

app.post('/posts/:id/comments', async c => {
  const { content } = await c.req.json() as any
  if (!content?.trim()) return c.json({ error: 'empty' }, 400)
  const p = c.get('principal')
  await c.env.DB.prepare('INSERT INTO post_comments (id, post_id, user_id, author_name, content, created_at) VALUES (?,?,?,?,?,?)')
    .bind(uid(), c.req.param('id'), p.userId, p.name || p.email.split('@')[0], content.trim().slice(0, 1000), now()).run()
  return c.json({ ok: true }, 201)
})

app.post('/posts/:id/like', async c => {
  const pid = c.req.param('id')
  const uidVal = c.get('userId')
  const ex = await c.env.DB.prepare("SELECT user_id FROM post_reactions WHERE user_id=? AND post_id=? AND kind='like'").bind(uidVal, pid).first()
  if (ex) {
    await c.env.DB.prepare("DELETE FROM post_reactions WHERE user_id=? AND post_id=? AND kind='like'").bind(uidVal, pid).run()
    return c.json({ liked: false })
  }
  await c.env.DB.prepare("INSERT OR IGNORE INTO post_reactions (user_id, post_id, kind, created_at) VALUES (?,?,'like',?)").bind(uidVal, pid, now()).run()
  return c.json({ liked: true })
})

app.post('/mianjing', async c => {
  const b = await c.req.json() as any
  if (!String(b.title || '').trim()) return c.json({ error: '请填写标题' }, 400)
  await c.env.DB.prepare(`INSERT INTO mianjing_entries (id, user_id, title, company_name, grade, batch, round, result, school, major, anonymous, content_md, created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(uid(), c.get('userId'), b.title || '', b.company_name || '', b.grade || '', b.batch || '', b.round || '', b.result || '', b.school || '', b.major || '', b.anonymous ? 1 : 0, b.content_md || b.content || '', now()).run()
  return c.json({ ok: true }, 201)
})

// ======================== Admin 后台（Z Account Staff RBAC 读写分离） ========================

app.get('/admin/stats', async c => {
  if (!canReadAdmin(c.get('principal'))) return c.json({ error: 'forbidden' }, 403)
  const q = (sql: string) => c.env.DB.prepare(sql).first<{ c?: number }>().then(r => Number(r?.c ?? 0)).catch(() => 0)
  const [users, resumes, masters, progress, mcpTokens, posts, mianjing] = await Promise.all([
    q('SELECT COUNT(*) c FROM user_state'),
    q('SELECT COUNT(*) c FROM resume'),
    q('SELECT COUNT(*) c FROM master_resume'),
    q('SELECT COUNT(*) c FROM job_progress'),
    q('SELECT COUNT(*) c FROM mcp_tokens'),
    q('SELECT COUNT(*) c FROM posts WHERE deleted=0'),
    q('SELECT COUNT(*) c FROM mianjing_entries'),
  ])
  return c.json({ users, resumes, masters, progress, mcpTokens, posts, mianjing })
})

app.get('/admin/users', async c => {
  if (!canReadAdmin(c.get('principal'))) return c.json({ error: 'forbidden' }, 403)
  const r = await c.env.DB.prepare(
    'SELECT user_id AS userId, email, name, ai_credits AS aiCredits, cached_tier AS cachedTier, created_at AS createdAt, updated_at AS updatedAt FROM user_state ORDER BY updated_at DESC LIMIT 200',
  ).all<any>()
  return c.json(r.results ?? [])
})

app.patch('/admin/users/:id', async c => {
  if (!canWriteAdmin(c.get('principal'))) return c.json({ error: 'forbidden' }, 403)
  const body = z.object({ aiCredits: z.number().int().min(0).max(100_000) }).parse(await c.req.json())
  await c.env.DB.prepare('UPDATE user_state SET ai_credits = ?, updated_at = ? WHERE user_id = ?')
    .bind(body.aiCredits, now(), c.req.param('id')).run()
  return c.json({ ok: true })
})

app.get('/admin/events', async c => {
  if (!canReadAdmin(c.get('principal'))) return c.json({ error: 'forbidden' }, 403)
  const r = await c.env.DB.prepare('SELECT kind, detail, username, created_at FROM ops_events ORDER BY created_at DESC LIMIT 50').all<any>()
  return c.json(r.results ?? [])
})

app.onError((err, c) => {
  if (err instanceof z.ZodError || err?.name === 'ZodError') {
    return c.json({ error: '请求参数格式无效', code: 'bad_request' }, 400)
  }
  const timeout = err?.name === 'TimeoutError' || /abort|timeout/i.test(String(err?.message))
  return c.json({ error: timeout ? 'AI 服务超时，请稍后重试' : '服务内部错误', code: timeout ? 'timeout' : 'internal' }, timeout ? 504 : 500)
})

export default app

// Pages Functions 入口
export const onRequest: PagesFunction = ctx => app.fetch(ctx.request, ctx.env as any, ctx as unknown as ExecutionContext)
