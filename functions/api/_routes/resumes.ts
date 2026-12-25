// 简历 CRUD、30 版云端快照（统一 camelCase）、原子 selections/extras 白名单校验与诚实 404
import { Hono } from 'hono'
import { and, asc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { migrateLegacyCodeCvMd } from '../../../shared/cvmdMigrate'
import {
  ActivityRevertSchema,
  LiveGuidanceCreateSchema,
  LiveGuidanceUpdateSchema,
  ResumeExtrasSchema,
  SelectionSaveListSchema,
} from '../../../shared/schemas'
import type { ResumeVersion } from '../../../shared/types'
import { resolveEffectiveEntitlements } from '../../_auth'
import { sanitizePaperOptions, sanitizePhotoDataUrl } from '../../_paper'
import { enforceResumeQuota } from '../../_quota'
import * as s from '../../schema'
import {
  dbOf,
  execBatch,
  forbidden,
  isValidTemplateId,
  notFound,
  now,
  ownResume,
  uid,
  validateOwnedSelections,
  type ApiEnv,
} from '../_ctx'
import { problem } from '../_errors'
import {
  LIVE_WATCH_TTL_SEC,
  buildResumeLinks,
  captureLiveStepState,
  computeChangedLines,
  createLiveGuidance,
  deleteLiveGuidance,
  getOrCreateLiveWatchToken,
  listLiveGuidance,
  recordResumeActivity,
  revertResumeActivityStep,
  snapshotResumeVersion,
  updateLiveGuidance,
} from '../_live'

const ResumeBody = z.object({
  masterId: z.string().nullable().optional(),
  originKind: z.enum(['standalone', 'master_derived']).optional(),
  templateId: z.string().refine(isValidTemplateId, 'invalid templateId'),
  title: z.string().max(120).optional(),
  targetJd: z.string().max(6_000).optional(),
  contentMd: z.string().max(120_000).optional(),
  targetPages: z.number().int().min(1).max(10).nullable().optional(),
})

interface ResumeListRow {
  id: string
  user_id: string
  master_id: string | null
  origin_kind: string | null
  template_id: string
  title: string | null
  target_jd: string | null
  content_md: string | null
  target_pages: number | null
  created_at: number
  updated_at: number
  shared: number
}

export function registerResumeRoutes(app: Hono<ApiEnv>) {
  app.get('/resumes', async c => {
    const res = await c.env.DB.prepare(
      `SELECT r.id, r.user_id, r.master_id, r.origin_kind, r.template_id, r.title, r.target_jd, r.content_md, r.target_pages, r.created_at, r.updated_at,
        EXISTS(SELECT 1 FROM resume_extra e WHERE e.resume_id = r.id AND e.field_key = 'share_on' AND e.value_md = '1') AS shared
       FROM resume r WHERE r.user_id = ? ORDER BY r.updated_at DESC`,
    )
      .bind(c.get('userId'))
      .all<ResumeListRow>()
    const rows = (res.results ?? []).map(r => ({
      id: r.id,
      userId: r.user_id,
      masterId: r.master_id ?? null,
      originKind: (r.origin_kind === 'master_derived' ? 'master_derived' : 'standalone') as 'standalone' | 'master_derived',
      templateId: r.template_id,
      title: r.title ?? '',
      targetJd: r.target_jd ?? '',
      contentMd: r.content_md ?? '',
      targetPages: r.target_pages ?? null,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      shared: Boolean(r.shared),
    }))
    return c.json(rows)
  })

  app.post('/resumes', async c => {
    const ent = await resolveEffectiveEntitlements(c.env, c.get('principal'))
    const q = await enforceResumeQuota(c.env.DB, c.get('userId'), ent.tier)
    if (!q.ok) {
      return problem(c, 403, 'quota_exceeded', `云端简历份数已达上限（${q.quota}），升级会员可建更多`)
    }
    const b = ResumeBody.parse(await c.req.json())
    const ts = now()
    const masterId = b.masterId || null
    const originKind: 'standalone' | 'master_derived' =
      b.originKind ?? (masterId && (b.targetJd || '').trim() ? 'master_derived' : 'standalone')
    const row = {
      id: uid(),
      userId: c.get('userId'),
      masterId,
      originKind,
      templateId: b.templateId,
      title: b.title ?? '',
      targetJd: b.targetJd ?? '',
      contentMd: b.contentMd ?? '',
      targetPages: b.targetPages ?? null,
      createdAt: ts,
      updatedAt: ts,
    }
    await dbOf(c).insert(s.resume).values(row)
    const actor = c.get('principal').authKind === 'mcp_token' ? 'agent' : 'user'
    await recordResumeActivity(c.env.DB, {
      resumeId: row.id,
      actor,
      action: 'create',
      summary: `创建简历「${row.title || row.templateId}」`,
    })
    return c.json({ ...row, shared: false }, 201)
  })

  app.post('/resumes/:id/live-token', async c => {
    const rid = c.req.param('id')
    if (!(await ownResume(c, rid))) return notFound(c, '简历不存在')
    const token = await getOrCreateLiveWatchToken(c.env.UPSTASH_KV, rid, c.get('userId'))
    const origin = new URL(c.req.url).origin
    const links = buildResumeLinks(origin, rid, token)
    return c.json({
      token,
      expiresInSec: LIVE_WATCH_TTL_SEC,
      editorUrl: links.editorUrl,
      liveWatchUrl: links.liveWatchUrl,
    })
  })

  app.get('/resumes/:id', async c => {
    const [r] = await dbOf(c)
      .select()
      .from(s.resume)
      .where(and(eq(s.resume.id, c.req.param('id')), eq(s.resume.userId, c.get('userId'))))
    if (!r) return notFound(c, '简历不存在')
    const sel = await dbOf(c)
      .select()
      .from(s.resumeSelection)
      .where(eq(s.resumeSelection.resumeId, r.id))
      .orderBy(asc(s.resumeSelection.ord))
    const extra = await dbOf(c).select().from(s.resumeExtra).where(eq(s.resumeExtra.resumeId, r.id))
    const shared = Boolean(extra.find(e => e.fieldKey === 'share_on' && e.valueMd === '1'))
    const optsRaw = extra.find(e => e.fieldKey === 'paper_opts')?.valueMd
    let opts: Record<string, unknown> = {}
    if (optsRaw) {
      try {
        opts = sanitizePaperOptions(JSON.parse(optsRaw)) as Record<string, unknown>
      } catch {
        opts = {}
      }
    }
    const photo = sanitizePhotoDataUrl(extra.find(e => e.fieldKey === 'photo')?.valueMd)
    const contentMd = migrateLegacyCodeCvMd(r.contentMd || '')
    return c.json({ ...r, contentMd, shared, opts, photo, selections: sel, extras: extra })
  })

  app.patch('/resumes/:id', async c => {
    const b = ResumeBody.partial().parse(await c.req.json())
    const rid = c.req.param('id')
    const cur = await dbOf(c)
      .select()
      .from(s.resume)
      .where(and(eq(s.resume.id, rid), eq(s.resume.userId, c.get('userId'))))
      .limit(1)
    if (!cur.length) return notFound(c, '简历不存在')
    const beforeState = await captureLiveStepState(c.env.DB, rid)
    if (b.contentMd !== undefined && cur[0].contentMd && cur[0].contentMd !== b.contentMd) {
      await snapshotResumeVersion(c.env.DB, rid, cur[0].contentMd)
    }
    const ts = now()
    await dbOf(c)
      .update(s.resume)
      .set({ ...b, updatedAt: ts })
      .where(and(eq(s.resume.id, rid), eq(s.resume.userId, c.get('userId'))))
    const actor = c.get('principal').authKind === 'mcp_token' ? 'agent' : 'user'
    const changedLines =
      b.contentMd !== undefined ? computeChangedLines(cur[0].contentMd || '', b.contentMd) : []
    const summaryParts: string[] = []
    if (b.contentMd !== undefined && b.contentMd !== cur[0].contentMd) summaryParts.push('更新正文')
    if (b.templateId !== undefined && b.templateId !== cur[0].templateId) summaryParts.push(`切换模板 ${b.templateId}`)
    if (b.title !== undefined && b.title !== cur[0].title) summaryParts.push(`改名「${b.title}」`)
    if (b.targetPages !== undefined && b.targetPages !== cur[0].targetPages) {
      summaryParts.push(b.targetPages ? `目标 ${b.targetPages} 页` : '页数自适应')
    }
    if (summaryParts.length > 0) {
      const afterState = beforeState
        ? {
            ...beforeState,
            contentMd: b.contentMd !== undefined ? b.contentMd : beforeState.contentMd,
            templateId: b.templateId !== undefined ? b.templateId : beforeState.templateId,
            title: b.title !== undefined ? b.title : beforeState.title,
            targetPages: b.targetPages !== undefined ? b.targetPages : beforeState.targetPages,
          }
        : null
      await recordResumeActivity(c.env.DB, {
        resumeId: rid,
        actor,
        action: b.contentMd !== undefined ? 'update_md' : 'update_meta',
        summary: summaryParts.join(' · '),
        changedLines,
        beforeState,
        afterState,
      })
    }
    return c.json({ ok: true })
  })

  app.get('/resumes/:id/versions', async c => {
    if (!(await ownResume(c, c.req.param('id')))) return notFound(c, '简历不存在')
    const res = await c.env.DB.prepare(
      'SELECT id, substr(content_md,1,80) AS preview, content_md AS contentMd, created_at AS createdAt FROM resume_version WHERE resume_id=? ORDER BY created_at DESC LIMIT 30',
    )
      .bind(c.req.param('id'))
      .all<ResumeVersion>()
    return c.json(
      (res.results ?? []).map(v => ({
        ...v,
        contentMd: v.contentMd ? migrateLegacyCodeCvMd(v.contentMd) : '',
      })),
    )
  })

  app.post('/resumes/:id/versions', async c => {
    const rid = c.req.param('id')
    const [cur] = await dbOf(c)
      .select({ contentMd: s.resume.contentMd })
      .from(s.resume)
      .where(and(eq(s.resume.id, rid), eq(s.resume.userId, c.get('userId'))))
      .limit(1)
    if (!cur) return notFound(c, '简历不存在')
    const body = (await c.req.json().catch(() => ({}))) as { contentMd?: string }
    const snapMd = typeof body.contentMd === 'string' && body.contentMd.trim() ? body.contentMd.slice(0, 120_000) : cur.contentMd || ''
    if (snapMd) {
      await snapshotResumeVersion(c.env.DB, rid, snapMd)
    }
    const res = await c.env.DB.prepare(
      'SELECT id, substr(content_md,1,80) AS preview, content_md AS contentMd, created_at AS createdAt FROM resume_version WHERE resume_id=? ORDER BY created_at DESC LIMIT 30',
    )
      .bind(rid)
      .all<ResumeVersion>()
    return c.json(
      (res.results ?? []).map(v => ({
        ...v,
        contentMd: v.contentMd ? migrateLegacyCodeCvMd(v.contentMd) : '',
      })),
      201,
    )
  })

  app.post('/resumes/:id/versions/:vid/restore', async c => {
    const rid = c.req.param('id')
    const [cur] = await dbOf(c)
      .select({ contentMd: s.resume.contentMd })
      .from(s.resume)
      .where(and(eq(s.resume.id, rid), eq(s.resume.userId, c.get('userId'))))
      .limit(1)
    if (!cur) return notFound(c, '简历不存在')
    const v = await c.env.DB.prepare('SELECT content_md FROM resume_version WHERE id=? AND resume_id=?')
      .bind(c.req.param('vid'), rid)
      .first<{ content_md: string }>()
    if (!v) return notFound(c, '历史版本不存在')
    const beforeState = await captureLiveStepState(c.env.DB, rid)
    const upgradedMd = migrateLegacyCodeCvMd(v.content_md || '')
    if (cur.contentMd && cur.contentMd !== upgradedMd) {
      await snapshotResumeVersion(c.env.DB, rid, cur.contentMd)
    }
    await dbOf(c)
      .update(s.resume)
      .set({ contentMd: upgradedMd, updatedAt: now() })
      .where(and(eq(s.resume.id, rid), eq(s.resume.userId, c.get('userId'))))
    await recordResumeActivity(c.env.DB, {
      resumeId: rid,
      actor: c.get('principal').authKind === 'mcp_token' ? 'agent' : 'user',
      action: 'restore',
      summary: '恢复历史版本快照',
      changedLines: computeChangedLines(cur.contentMd || '', upgradedMd),
      beforeState,
      afterState: beforeState ? { ...beforeState, contentMd: upgradedMd } : null,
    })
    return c.json({ ok: true, contentMd: upgradedMd })
  })

  app.delete('/resumes/:id', async c => {
    const rid = c.req.param('id')
    if (!(await ownResume(c, rid))) return notFound(c, '简历不存在')
    await dbOf(c)
      .delete(s.resume)
      .where(and(eq(s.resume.id, rid), eq(s.resume.userId, c.get('userId'))))
    return c.json({ ok: true })
  })

  app.put('/resumes/:id/selections', async c => {
    const rid = c.req.param('id')
    if (!(await ownResume(c, rid))) return notFound(c, '简历不存在')
    const rawList = SelectionSaveListSchema.parse(await c.req.json())
    const dedupMap = new Map<string, (typeof rawList)[number]>()
    for (const it of rawList) dedupMap.set(it.itemId, it)
    const list = [...dedupMap.values()]
    if (!(await validateOwnedSelections(dbOf(c), c.get('userId'), list))) {
      return forbidden(c, '包含无权引用的母库条目')
    }
    const stmts = [
      c.env.DB.prepare('DELETE FROM resume_selection WHERE resume_id = ?').bind(rid),
      ...list.map(it =>
        c.env.DB.prepare(
          'INSERT INTO resume_selection (resume_id, item_id, variant_id, ord, overrides_json) VALUES (?, ?, ?, ?, ?)',
        ).bind(rid, it.itemId, it.variantId ?? null, it.ord, JSON.stringify(it.overrides ?? {})),
      ),
    ]
    await execBatch(c.env.DB, stmts)
    let linkedMasterId: string | undefined
    if (list.length > 0) {
      const [firstItem] = await dbOf(c)
        .select({ masterId: s.resumeItem.masterId })
        .from(s.resumeItem)
        .where(eq(s.resumeItem.id, list[0].itemId))
        .limit(1)
      linkedMasterId = firstItem?.masterId
    }
    await dbOf(c)
      .update(s.resume)
      .set({
        updatedAt: now(),
        ...(linkedMasterId ? { masterId: linkedMasterId, originKind: 'master_derived' } : {}),
      })
      .where(and(eq(s.resume.id, rid), eq(s.resume.userId, c.get('userId'))))
    await recordResumeActivity(c.env.DB, {
      resumeId: rid,
      actor: c.get('principal').authKind === 'mcp_token' ? 'agent' : 'user',
      action: 'update_selections',
      summary: '更新母库条目选取',
    })
    return c.json({ ok: true })
  })

  app.put('/resumes/:id/extras', async c => {
    const rid = c.req.param('id')
    if (!(await ownResume(c, rid))) return notFound(c, '简历不存在')
    const beforeState = await captureLiveStepState(c.env.DB, rid)
    const map = ResumeExtrasSchema.parse(await c.req.json())
    const entries = Object.entries(map).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    const stmts = [
      c.env.DB.prepare('DELETE FROM resume_extra WHERE resume_id = ?').bind(rid),
      ...entries.map(([k, v]) =>
        c.env.DB.prepare('INSERT INTO resume_extra (resume_id, field_key, value_md) VALUES (?, ?, ?)').bind(rid, k, v),
      ),
    ]
    await execBatch(c.env.DB, stmts)
    let linkedMasterId: string | undefined
    if (list.length > 0) {
      const [firstItem] = await dbOf(c)
        .select({ masterId: s.resumeItem.masterId })
        .from(s.resumeItem)
        .where(eq(s.resumeItem.id, list[0].itemId))
        .limit(1)
      linkedMasterId = firstItem?.masterId
    }
    await dbOf(c)
      .update(s.resume)
      .set({
        updatedAt: now(),
        ...(linkedMasterId ? { masterId: linkedMasterId, originKind: 'master_derived' } : {}),
      })
      .where(and(eq(s.resume.id, rid), eq(s.resume.userId, c.get('userId'))))
    const afterState = await captureLiveStepState(c.env.DB, rid)
    await recordResumeActivity(c.env.DB, {
      resumeId: rid,
      actor: c.get('principal').authKind === 'mcp_token' ? 'agent' : 'user',
      action: 'update_extras',
      summary: '更新排版样式 / 头像 / 分享设置',
      beforeState,
      afterState,
    })
    return c.json({ ok: true })
  })

  // 单步精准撤回（支持 cherry-pick 仅撤回该步或 rollback-to-before 回退至该步之前）
  app.post('/resumes/:id/activities/:aid/revert', async c => {
    const rid = c.req.param('id')
    const aid = Number(c.req.param('aid'))
    if (!Number.isInteger(aid) || aid <= 0) {
      return problem(c, 400, 'validation_error', '无效的步骤编号')
    }
    const body = ActivityRevertSchema.parse(await c.req.json().catch(() => ({})))
    const res = await revertResumeActivityStep(c.env.DB, {
      resumeId: rid,
      userId: c.get('userId'),
      activityId: aid,
      mode: body.mode,
    })
    if (!res.ok) {
      return c.json(res, res.conflict ? 409 : 400)
    }
    return c.json(res)
  })

  // 实时观摩页交互指导（画布框选定位钉 + 问题意见 CRUD）
  app.get('/resumes/:id/guidance', async c => {
    const rid = c.req.param('id')
    if (!(await ownResume(c, rid))) return notFound(c, '简历不存在')
    const onlyOpen = c.req.query('status') === 'open'
    return c.json(await listLiveGuidance(c.env.DB, rid, { onlyOpen }))
  })

  app.post('/resumes/:id/guidance', async c => {
    const rid = c.req.param('id')
    if (!(await ownResume(c, rid))) return notFound(c, '简历不存在')
    const b = LiveGuidanceCreateSchema.parse(await c.req.json())
    const created = await createLiveGuidance(c.env.DB, {
      resumeId: rid,
      userId: c.get('userId'),
      kind: b.kind,
      rect: b.rect ?? null,
      lineStart: b.lineStart ?? null,
      lineEnd: b.lineEnd ?? null,
      sectionTitle: b.sectionTitle,
      excerpt: b.excerpt,
      cssHint: b.cssHint,
      imageDataUrl: b.imageDataUrl,
      comment: b.comment,
    })
    return c.json(created, 201)
  })

  app.patch('/resumes/:id/guidance/:gid', async c => {
    const rid = c.req.param('id')
    const gid = c.req.param('gid')
    if (!(await ownResume(c, rid))) return notFound(c, '简历不存在')
    const b = LiveGuidanceUpdateSchema.parse(await c.req.json())
    const updated = await updateLiveGuidance(c.env.DB, {
      resumeId: rid,
      userId: c.get('userId'),
      guidanceId: gid,
      status: b.status,
      resolutionNote: b.resolutionNote,
      comment: b.comment,
    })
    if (!updated) return notFound(c, '指导批注不存在')
    return c.json(updated)
  })

  app.delete('/resumes/:id/guidance/:gid', async c => {
    const rid = c.req.param('id')
    const gid = c.req.param('gid')
    if (!(await ownResume(c, rid))) return notFound(c, '简历不存在')
    const deleted = await deleteLiveGuidance(c.env.DB, rid, c.get('userId'), gid)
    if (!deleted) return notFound(c, '指导批注不存在')
    return c.json({ ok: true })
  })
}
