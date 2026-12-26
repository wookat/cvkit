// 创作者自定义模板投稿、审核、社区公开读取与官方模板使用/热度统计路由（100% Zod + CSS 安全清洗 + Z Account Staff RBAC）
import type { Hono } from 'hono'
import { TemplateSubmissionCreateSchema, TemplateSubmissionReviewSchema } from '../../../shared/schemas'
import { DEFAULT_TEMPLATE_ID, normalizeTemplateLang, type TemplateRegion } from '../../../shared/templateCatalogMeta'
import type { CommunityTemplateItem } from '../../../shared/types'
import { sanitizeCustomCss } from '../../../web/src/features/resume/renderContract'
import { canReadAdmin, canWriteAdmin } from '../../_auth'
import { sanitizePaperOptions } from '../../_paper'
import { forbidden, isValidTemplateId, notFound, now, rateLimit, rl429, safeWaitUntil, uid, type ApiEnv } from '../_ctx'
import { problem } from '../_errors'
import { readTemplateStatsMap, recordOfficialTemplateUse } from '../_templateStats'

interface RawRow {
  id: string
  name: string
  description: string
  baseTemplateId: string
  authorId: string
  authorName: string
  category: string
  tagsJson: string
  lang: string
  region?: string
  scenarioGroup?: string
  style?: string
  paperSize: string
  primaryColor: string
  customCss: string
  sampleMd: string
  paperOptsJson: string
  status: string
  reviewNote: string
  usesCount: number
  createdAt: number
  updatedAt: number
}

function toView(r: RawRow): CommunityTemplateItem {
  let tags: string[] = []
  try {
    const parsed = JSON.parse(r.tagsJson || '[]') as unknown
    if (Array.isArray(parsed)) tags = parsed.filter((x): x is string => typeof x === 'string').slice(0, 6)
  } catch {
    tags = []
  }
  const safeBase = isValidTemplateId(r.baseTemplateId) ? r.baseTemplateId : DEFAULT_TEMPLATE_ID
  return {
    id: r.id,
    name: r.name,
    description: r.description || '',
    baseTemplateId: safeBase,
    authorId: r.authorId,
    authorName: r.authorName || '社区创作者',
    category: r.category || '通用',
    tags,
    lang: normalizeTemplateLang(r.lang),
    region: (r.region as TemplateRegion) || 'cn',
    scenarioGroup: r.scenarioGroup || '',
    style: r.style || '',
    paperSize: r.paperSize === 'letter' ? 'letter' : 'a4',
    primaryColor: r.primaryColor || '#0072E5',
    customCss: r.customCss || '',
    sampleMd: r.sampleMd || '',
    paperOptsJson: r.paperOptsJson || '{}',
    status: r.status === 'approved' || r.status === 'rejected' ? r.status : 'pending',
    reviewNote: r.reviewNote || '',
    usesCount: Number(r.usesCount || 0),
    createdAt: Number(r.createdAt || 0),
    updatedAt: Number(r.updatedAt || 0),
  }
}

const SELECT_COLS = `
  id, name, description,
  base_template_id AS baseTemplateId,
  author_id AS authorId,
  author_name AS authorName,
  category,
  tags_json AS tagsJson,
  lang,
  region,
  scenario_group AS scenarioGroup,
  style,
  paper_size AS paperSize,
  primary_color AS primaryColor,
  custom_css AS customCss,
  sample_md AS sampleMd,
  paper_opts_json AS paperOptsJson,
  status,
  review_note AS reviewNote,
  uses_count AS usesCount,
  created_at AS createdAt,
  updated_at AS updatedAt
`

export function registerPublicTemplateRoutes(app: Hono<ApiEnv>) {
  app.get('/template-stats', async c => {
    const stats = await readTemplateStatsMap(c.env.DB)
    c.header('Cache-Control', 'public, max-age=120, stale-while-revalidate=300')
    return c.json(stats)
  })

  app.post('/templates/:id/use', async c => {
    const id = c.req.param('id').replace(/^cv-/, '')
    if (!isValidTemplateId(id)) return notFound(c, '模板不存在')
    if (!(await rateLimit(c, 'tpl_use', 30, 60))) return rl429(c)
    safeWaitUntil(c, recordOfficialTemplateUse(c.env.DB, id))
    return c.json({ ok: true })
  })

  app.get('/community-templates', async c => {
    try {
      const r = await c.env.DB.prepare(
        `SELECT ${SELECT_COLS} FROM community_templates WHERE status = 'approved' ORDER BY uses_count DESC, updated_at DESC LIMIT 120`,
      ).all<RawRow>()
      c.header('Cache-Control', 'public, max-age=60')
      return c.json((r.results ?? []).map(toView))
    } catch {
      return c.json([])
    }
  })

  app.get('/community-templates/:id', async c => {
    const id = c.req.param('id')
    try {
      const row = await c.env.DB.prepare(
        `SELECT ${SELECT_COLS} FROM community_templates WHERE id = ? AND status = 'approved'`,
      )
        .bind(id)
        .first<RawRow>()
      if (!row) return notFound(c, '社区模板不存在或尚未审核上架')
      safeWaitUntil(
        c,
        c.env.DB.prepare('UPDATE community_templates SET uses_count = uses_count + 1 WHERE id = ?')
          .bind(id)
          .run()
          .catch(() => {}),
      )
      return c.json(toView(row))
    } catch {
      return notFound(c, '社区模板不存在')
    }
  })
}

export function registerAuthedTemplateRoutes(app: Hono<ApiEnv>) {
  app.get('/my-template-submissions', async c => {
    const r = await c.env.DB.prepare(
      `SELECT ${SELECT_COLS} FROM community_templates WHERE author_id = ? ORDER BY created_at DESC LIMIT 50`,
    )
      .bind(c.get('userId'))
      .all<RawRow>()
    return c.json((r.results ?? []).map(toView))
  })

  app.post('/template-submissions', async c => {
    if (!(await rateLimit(c, 'tpl_sub', 5))) return rl429(c, '模板投稿过于频繁，请稍后再试')
    const body = TemplateSubmissionCreateSchema.parse(await c.req.json())
    const safeBase = isValidTemplateId(body.baseTemplateId) ? body.baseTemplateId : DEFAULT_TEMPLATE_ID
    const safeCss = sanitizeCustomCss(body.customCss) ?? ''
    let parsedOpts: Record<string, unknown> = {}
    try {
      const rawOpts = JSON.parse(body.paperOptsJson || '{}') as unknown
      if (rawOpts && typeof rawOpts === 'object') {
        parsedOpts = sanitizePaperOptions({ ...(rawOpts as Record<string, unknown>), customCss: safeCss }) as Record<
          string,
          unknown
        >
      }
    } catch {
      parsedOpts = safeCss ? { customCss: safeCss } : {}
    }
    const cleanColor = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(body.primaryColor) ? body.primaryColor : '#0072E5'
    const principal = c.get('principal')
    const authorName = (principal.name || principal.email?.split('@')[0] || '社区创作者').slice(0, 40)
    const id = `ctpl_${uid().slice(0, 12)}`
    const ts = now()

    await c.env.DB.prepare(
      `INSERT INTO community_templates (
        id, name, description, base_template_id, author_id, author_name, category, tags_json,
        lang, region, scenario_group, style, paper_size, primary_color, custom_css, sample_md, paper_opts_json, status, review_note, uses_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', '', 0, ?, ?)`,
    )
      .bind(
        id,
        body.name,
        body.description,
        safeBase,
        c.get('userId'),
        authorName,
        body.category,
        JSON.stringify(body.tags),
        body.lang,
        body.region,
        body.scenarioGroup,
        body.style,
        body.paperSize,
        cleanColor,
        safeCss,
        body.sampleMd,
        JSON.stringify(parsedOpts),
        ts,
        ts,
      )
      .run()

    const created = await c.env.DB.prepare(`SELECT ${SELECT_COLS} FROM community_templates WHERE id = ?`)
      .bind(id)
      .first<RawRow>()
    return c.json(created ? toView(created) : { id, status: 'pending' }, 201)
  })

  app.delete('/template-submissions/:id', async c => {
    const id = c.req.param('id')
    const existing = await c.env.DB.prepare('SELECT author_id AS authorId, status FROM community_templates WHERE id = ?')
      .bind(id)
      .first<{ authorId: string; status: string }>()
    if (!existing || existing.authorId !== c.get('userId')) return notFound(c, '投稿记录不存在')
    if (existing.status === 'approved') {
      return problem(c, 400, 'validation_error', '已上架模板暂不可直接删除，如需下架请联系管理员')
    }
    await c.env.DB.prepare('DELETE FROM community_templates WHERE id = ? AND author_id = ?')
      .bind(id, c.get('userId'))
      .run()
    return c.json({ ok: true })
  })

  // Admin 模板审核接口（Z Account Staff RBAC）
  app.get('/admin/template-submissions', async c => {
    if (!canReadAdmin(c.get('principal'))) return forbidden(c, '无后台访问权限')
    const r = await c.env.DB.prepare(
      `SELECT ${SELECT_COLS} FROM community_templates ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, updated_at DESC LIMIT 100`,
    ).all<RawRow>()
    return c.json((r.results ?? []).map(toView))
  })

  app.patch('/admin/template-submissions/:id', async c => {
    if (!canWriteAdmin(c.get('principal'))) return forbidden(c, '需 admin/super_admin 写权限')
    const id = c.req.param('id')
    const body = TemplateSubmissionReviewSchema.parse(await c.req.json())
    const existing = await c.env.DB.prepare('SELECT id FROM community_templates WHERE id = ?')
      .bind(id)
      .first<{ id: string }>()
    if (!existing) return notFound(c, '投稿记录不存在')
    await c.env.DB.prepare(
      'UPDATE community_templates SET status = ?, review_note = ?, updated_at = ? WHERE id = ?',
    )
      .bind(body.status, body.reviewNote, now(), id)
      .run()
    return c.json({ ok: true, id, status: body.status })
  })
}
