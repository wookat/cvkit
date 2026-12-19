// 简历 CRUD、30 版云端历史快照、原子 selections / extras 读写与分享状态标记
import { Hono } from 'hono'
import { and, asc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { resolveEffectiveEntitlements } from '../../_auth'
import { enforceResumeQuota } from '../../_quota'
import * as s from '../../schema'
import {
  dbOf,
  execBatch,
  forbid,
  isValidTemplateId,
  now,
  ownResume,
  uid,
  validateOwnedSelections,
  type ApiEnv,
} from '../_ctx'

const ResumeBody = z.object({
  masterId: z.string().nullable().optional(),
  templateId: z.string().refine(isValidTemplateId, 'invalid templateId'),
  title: z.string().optional(),
  targetJd: z.string().optional(),
  contentMd: z.string().optional(),
  targetPages: z.number().int().min(1).max(10).nullable().optional(),
})

export function registerResumeRoutes(app: Hono<ApiEnv>) {
  // GET /resumes — 单条 SQL EXISTS 附带 shared 状态（零 N+1、不拉取大 photo 字段、无 D1 100 绑定上限风险）
  app.get('/resumes', async c => {
    const res = await c.env.DB.prepare(
      `SELECT r.id, r.user_id, r.master_id, r.template_id, r.title, r.target_jd, r.content_md, r.target_pages, r.created_at, r.updated_at,
        EXISTS(SELECT 1 FROM resume_extra e WHERE e.resume_id = r.id AND e.field_key = 'share_on' AND e.value_md = '1') AS shared
       FROM resume r WHERE r.user_id = ? ORDER BY r.updated_at DESC`,
    ).bind(c.get('userId')).all<any>()
    const rows = (res.results ?? []).map(r => ({
      id: r.id,
      userId: r.user_id,
      masterId: r.master_id ?? null,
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
    await dbOf(c).insert(s.resume).values(row)
    return c.json({ ...row, shared: false }, 201)
  })

  app.get('/resumes/:id', async c => {
    const [r] = await dbOf(c).select().from(s.resume)
      .where(and(eq(s.resume.id, c.req.param('id')), eq(s.resume.userId, c.get('userId'))))
    if (!r) return c.json({ error: 'not found' }, 404)
    const sel = await dbOf(c).select().from(s.resumeSelection).where(eq(s.resumeSelection.resumeId, r.id)).orderBy(asc(s.resumeSelection.ord))
    const extra = await dbOf(c).select().from(s.resumeExtra).where(eq(s.resumeExtra.resumeId, r.id))
    const shared = Boolean(extra.find(e => e.fieldKey === 'share_on' && e.valueMd === '1'))
    return c.json({ ...r, shared, selections: sel, extras: extra })
  })

  app.patch('/resumes/:id', async c => {
    const b = ResumeBody.partial().parse(await c.req.json())
    const rid = c.req.param('id')
    if (b.contentMd !== undefined) {
      const cur = await dbOf(c).select().from(s.resume).where(and(eq(s.resume.id, rid), eq(s.resume.userId, c.get('userId')))).limit(1)
      if (cur.length && cur[0].contentMd && cur[0].contentMd !== b.contentMd) {
        await c.env.DB.prepare('INSERT INTO resume_version(id,resume_id,content_md,created_at) VALUES(?,?,?,?)')
          .bind(uid(), rid, cur[0].contentMd, now()).run()
        await c.env.DB.prepare(`DELETE FROM resume_version WHERE resume_id=? AND id NOT IN
          (SELECT id FROM resume_version WHERE resume_id=? ORDER BY created_at DESC LIMIT 30)`).bind(rid, rid).run()
      }
    }
    await dbOf(c).update(s.resume).set({ ...b, updatedAt: now() })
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
    await dbOf(c).update(s.resume).set({ contentMd: v.content_md, updatedAt: now() })
      .where(and(eq(s.resume.id, c.req.param('id')), eq(s.resume.userId, c.get('userId'))))
    return c.json({ ok: true, contentMd: v.content_md })
  })

  app.delete('/resumes/:id', async c => {
    await dbOf(c).delete(s.resume).where(and(eq(s.resume.id, c.req.param('id')), eq(s.resume.userId, c.get('userId'))))
    return c.json({ ok: true })
  })

  app.put('/resumes/:id/selections', async c => {
    const rid = c.req.param('id')
    if (!await ownResume(c, rid)) return forbid(c)
    const rawList = z.array(z.object({ itemId: z.string(), variantId: z.string().nullable().optional(), ord: z.number(), overrides: z.record(z.string(), z.unknown()).optional() })).parse(await c.req.json())
    const dedupMap = new Map<string, (typeof rawList)[number]>()
    for (const it of rawList) dedupMap.set(it.itemId, it)
    const list = [...dedupMap.values()]
    if (!await validateOwnedSelections(dbOf(c), c.get('userId'), list)) {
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
}
