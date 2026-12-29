// 社区 v2 路由：脱敏求诊快照、画布 PR 红笔批注（严禁 MCP 刷评）、作者 Accept 采纳结算、站内通知与实盘 Give-to-Get 情报
import { Hono } from 'hono'
import { checkCommunityContentPolicy } from '../../../shared/communityPolicy'
import { SnapshotCreateSchema, SnapshotPinCreateSchema } from '../../../shared/schemas'
import { resolvePrincipal } from '../../_auth'
import { isPaidTier } from '../../_quota'
import {
  adoptSnapshotPin,
  createPublicSnapshot,
  createSnapshotPin,
  getCommunityOutcomes,
  getPublicSnapshotDetail,
  listNotifications,
  listPublicSnapshots,
  markNotificationsRead,
} from '../_clinicService'
import { forbidden, notFound, rateLimit, rl429, safeWaitUntil, type ApiEnv } from '../_ctx'
import { problem } from '../_errors'

export function registerPublicClinicRoutes(app: Hono<ApiEnv>) {
  // 公开诊所快照列表（按语种与赛道分流）
  app.get('/snapshots', async c => {
    const lang = (c.req.query('lang') || '').trim() || undefined
    const track = (c.req.query('track') || '').trim() || undefined
    const limitRaw = Number(c.req.query('limit') || '30')
    const limit = Number.isFinite(limitRaw) ? Math.min(60, Math.max(1, Math.floor(limitRaw))) : 30
    const list = await listPublicSnapshots(c.env.DB, { lang, track, limit })
    c.header('Cache-Control', 'public, max-age=30, s-maxage=30, stale-while-revalidate=120')
    return c.json(list)
  })

  // 单个脱敏快照与全部红笔 PR 批注（unlisted 私人外链 & public 诊所均免登录可读）
  app.get('/snapshots/:id', async c => {
    const id = c.req.param('id')
    const principal = await resolvePrincipal(c.req.raw, c.env, {
      allowMcpToken: true,
      waitUntil: pr => safeWaitUntil(c, pr),
    }).catch(() => null)
    const detail = await getPublicSnapshotDetail(c.env.DB, id, principal?.userId)
    if (!detail) return notFound(c, '求诊快照不存在或已过期')
    c.header('Cache-Control', 'no-store')
    return c.json(detail)
  })

  // 实盘转化率基准（Give-to-Get 鉴权：未解锁仅返回总览，解锁后返回分模板转化雷达）
  app.get('/community/outcomes', async c => {
    const principal = await resolvePrincipal(c.req.raw, c.env, {
      allowMcpToken: true,
      waitUntil: pr => safeWaitUntil(c, pr),
    }).catch(() => null)
    let isPro = false
    if (principal) {
      const u = await c.env.DB.prepare('SELECT cached_tier AS tier, beta_gift_tier AS gift FROM user_state WHERE user_id=?')
        .bind(principal.userId)
        .first<{ tier?: string; gift?: string | null }>()
        .catch(() => null)
      const tier = (u?.gift === 'pro' || u?.gift === 'max' ? u.gift : u?.tier || 'free') as 'free' | 'pro' | 'max'
      isPro = isPaidTier(tier)
    }
    const payload = await getCommunityOutcomes(c.env.DB, principal?.userId, isPro)
    c.header('Cache-Control', 'no-store')
    return c.json(payload)
  })
}

export function registerAuthedClinicRoutes(app: Hono<ApiEnv>) {
  // 基于已有简历或当前编辑器草稿创建独立仿真脱敏快照（绝不修改原简历）
  app.post('/resumes/:id/snapshot', async c => {
    if (!(await rateLimit(c, 'clinic:snapshot', 20, 600))) return rl429(c)
    const rid = c.req.param('id')
    const b = SnapshotCreateSchema.parse(await c.req.json().catch(() => ({})))
    try {
      const created = await createPublicSnapshot(c.env.DB, {
        userId: c.get('userId'),
        resumeId: rid === 'draft' ? null : rid,
        templateId: b.templateId,
        title: b.title,
        lang: b.lang,
        track: b.track,
        contentMd: b.contentMd,
        paperOpts: b.paperOpts,
        anonymize: b.anonymize,
        generalizeCompanies: b.generalizeCompanies,
        hideAvatar: b.hideAvatar,
        visibility: b.visibility,
        expiresInDays: b.expiresInDays,
        atsSummary: b.atsSummary,
        critiqueMeta: b.critiqueMeta,
      })
      return c.json(created, 201)
    } catch (err) {
      const e = err as { status?: number; code?: string; message?: string }
      if (e.status === 404) return notFound(c, e.message || '简历不存在')
      if (e.status === 400) return problem(c, 400, 'validation_error', e.message || '参数无效')
      throw err
    }
  })

  // 同行在脱敏快照画布上插红笔 PR 图钉（严禁 cvk_* MCP 令牌批量写入防 AI Slop 刷评）
  app.post('/snapshots/:id/pins', async c => {
    const principal = c.get('principal')
    if (principal.authKind === 'mcp_token') {
      return forbidden(c, '为防止自动化水评（AI Slop），画布红笔批注仅支持在网页端提交，不支持通过 API/MCP 令牌写入')
    }
    if (!(await rateLimit(c, 'clinic:pin', 20, 300))) return rl429(c)
    const b = SnapshotPinCreateSchema.parse(await c.req.json())
    const policy = checkCommunityContentPolicy(`${b.comment}\n${b.suggestedMd}`)
    if (!policy.ok) return problem(c, 400, 'validation_error', policy.reason || '批注内容包含违规信息')

    try {
      const pin = await createSnapshotPin(c.env.DB, {
        snapshotId: c.req.param('id'),
        postId: b.postId ?? null,
        authorId: principal.userId,
        authorName: principal.name || principal.email.split('@')[0] || '轻记同行',
        tag: b.tag,
        lineStart: b.lineStart ?? null,
        lineEnd: b.lineEnd ?? null,
        sectionTitle: b.sectionTitle,
        excerpt: b.excerpt,
        rect: b.rect ?? null,
        comment: b.comment,
        suggestedMd: b.suggestedMd,
      })
      return c.json(pin, 201)
    } catch (err) {
      const e = err as { status?: number; message?: string }
      if (e.status === 404) return notFound(c, e.message || '求诊快照不存在')
      throw err
    }
  })

  // 简历作者点击 Accept 采纳某枚红笔 PR 图钉：同步至 resume_live_guidance 供网页/MCP 自动改稿 + 结算防 Slop 激励
  app.post('/snapshots/:id/pins/:pinId/adopt', async c => {
    try {
      const result = await adoptSnapshotPin(c.env.DB, {
        snapshotId: c.req.param('id'),
        pinId: c.req.param('pinId'),
        ownerUserId: c.get('userId'),
      })
      return c.json(result)
    } catch (err) {
      const e = err as { status?: number; message?: string }
      if (e.status === 404) return notFound(c, e.message || '目标不存在')
      if (e.status === 403) return forbidden(c, e.message || '无权采纳此批注')
      throw err
    }
  })

  // 站内通知中心
  app.get('/notifications', async c => {
    const limitRaw = Number(c.req.query('limit') || '30')
    const limit = Number.isFinite(limitRaw) ? Math.min(50, Math.max(1, Math.floor(limitRaw))) : 30
    return c.json(await listNotifications(c.env.DB, c.get('userId'), limit))
  })

  app.post('/notifications/read', async c => {
    const body = (await c.req.json().catch(() => ({}))) as { ids?: unknown }
    const ids = Array.isArray(body.ids) ? body.ids.filter((x): x is string => typeof x === 'string') : undefined
    await markNotificationsRead(c.env.DB, c.get('userId'), ids)
    return c.json({ ok: true })
  })
}
