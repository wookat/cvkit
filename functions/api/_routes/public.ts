// 公开只读路由（健康检查、静态 WebP 优先缩略图 + Edge Cache、公开分享、广场、社区公开读，统一 camelCase）
import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { extractText as extractPdfText } from 'unpdf'
import mammoth from 'mammoth'
import { coverHref } from '../../../shared/compose'
import { migrateLegacyCodeCvMd } from '../../../shared/cvmdMigrate'
import { getExperienceGuideBySlug } from '../../../shared/experienceGuides'
import { structureRawResumeText } from '../../../shared/resumeParse'
import { COMMUNITY_POST_TYPES, COMMUNITY_TRACKS, MasterImportSchema, MeasureBodySchema } from '../../../shared/schemas'
import type {
  AttachedSharedResume,
  CommunityPostType,
  CommunityTrack,
  GalleryResumeSummary,
  GuideEngagement,
  MianjingDetail,
  MianjingEntry,
  PostComment,
  PostDetail,
  PostSummary,
} from '../../../shared/types'
import { resolvePrincipal } from '../../_auth'
import { TPL_SET } from '../../_catalog'
import { getPublicLlmInfo } from '../../_llm'
import { decodeRasterDataUrlDetailed, MAX_MEDIA_BYTES, storeMediaBuffer } from '../../_media'
import { sanitizePaperOptions, sanitizePhotoDataUrl, templateSeed } from '../../_paper'
import * as s from '../../schema'
import exportRoute, { measureResume, renderResume } from '../_export'
import { getResumeLiveState, verifyLiveWatchToken } from '../_live'
import mcpRoute from '../_mcp'
import publicMcpRoute from '../_mcpPublic'
import { dbOf, isValidMasterTemplateId, notFound, rateLimit, rl429, safeWaitUntil, type ApiEnv } from '../_ctx'
import { logJson, problem, zodFieldErrors } from '../_errors'

interface GlobalWithCaches {
  caches?: { default?: Cache }
}

interface PostRow {
  id: string
  userId: string
  title: string
  postType: string
  track: string
  contentMd: string
  category: string
  tags: string
  author: string
  resumeId: string | null
  templateId: string | null
  pinned: number
  viewCount: number
  createdAt: number
  updatedAt: number
}

interface MianjingRow {
  id: string
  userId: string
  title: string
  track: string
  roleName: string
  resumeClaim: string
  companyName: string
  grade: string
  batch: string
  round: string
  result: string
  school: string
  major: string
  anonymous: number
  contentMd: string
  createdAt: number
}

function makePostExcerpt(summary: string | null | undefined, contentMd: string | null | undefined, maxLen = 130): string {
  const clean = (summary || '').trim()
  if (clean) return clean
  const plain = String(contentMd || '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[`*_~>#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!plain) return ''
  return plain.length > maxLen ? `${plain.slice(0, maxLen).trimEnd()}…` : plain
}

function normalizePostType(v: string | null | undefined): CommunityPostType {
  return (COMMUNITY_POST_TYPES as readonly string[]).includes(String(v)) ? (v as CommunityPostType) : 'experience'
}

function normalizeTrack(v: string | null | undefined): CommunityTrack {
  return (COMMUNITY_TRACKS as readonly string[]).includes(String(v)) ? (v as CommunityTrack) : ''
}

export function registerPublicRoutes(app: Hono<ApiEnv>) {
  app.get('/health', async c => {
    let ok = false
    try {
      await c.env.DB.prepare('SELECT 1').first()
      ok = true
    } catch {}
    return c.json({ ok, service: 'cvkit', ai: getPublicLlmInfo(c.env), ts: Date.now() }, ok ? 200 : 503)
  })

  // GET /thumb/:tpl — Edge Cache + 静态 /covers/*.webp 优先，兜底 KV + 渲染
  app.get('/thumb/:tpl', async c => {
    const normTpl = c.req.param('tpl').replace(/^cv-/, '')
    if (!TPL_SET.has(normTpl)) return notFound(c, '模板不存在')

    const edgeCache = (globalThis as unknown as GlobalWithCaches).caches?.default ?? null
    const cacheReq = new Request(new URL(`/api/thumb/${normTpl}`, c.req.url).toString())
    if (edgeCache) {
      const edgeHit = await edgeCache.match(cacheReq).catch(() => undefined)
      if (edgeHit) return edgeHit
    }

    if (c.env.ASSETS) {
      const staticRes = await c.env.ASSETS.fetch(new Request(new URL(coverHref(normTpl), c.req.url))).catch(() => null)
      if (staticRes && staticRes.ok && (staticRes.headers.get('content-type') || '').startsWith('image/')) {
        const resp = new Response(staticRes.body, {
          headers: {
            'content-type': staticRes.headers.get('content-type') || 'image/webp',
            'cache-control': 'public, max-age=604800, s-maxage=2592000',
          },
        })
        if (edgeCache) safeWaitUntil(c, edgeCache.put(cacheReq, resp.clone()).catch(() => {}))
        return resp
      }
    }

    const key = `thumb:cvkit:${normTpl}`
    const hit = await c.env.UPSTASH_KV.get(key, 'arrayBuffer')
    if (hit) {
      const resp = new Response(hit, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } })
      if (edgeCache) safeWaitUntil(c, edgeCache.put(cacheReq, resp.clone()).catch(() => {}))
      return resp
    }
    if (!(await rateLimit(c, 'thumb', 10))) return rl429(c)
    const seed = await templateSeed(c.env, c.req.url, normTpl)
    const out = await renderResume(c, { md: seed.content || '## 模板预览', templateId: normTpl, type: 'png', brand: false })
    if (!out) return problem(c, 502, 'render_failed', '模板缩略图渲染失败，请稍后重试')
    const resp = new Response(out.bytes.buffer as ArrayBuffer, {
      headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' },
    })
    safeWaitUntil(c, c.env.UPSTASH_KV.put(key, out.bytes, { expirationTtl: 7 * 24 * 3600 }))
    if (edgeCache) safeWaitUntil(c, edgeCache.put(cacheReq, resp.clone()).catch(() => {}))
    return resp
  })

  app.get('/share/:id', async c => {
    const [r] = await dbOf(c).select().from(s.resume).where(eq(s.resume.id, c.req.param('id')))
    if (!r) return notFound(c, '简历不存在')
    const ex = await dbOf(c).select().from(s.resumeExtra).where(eq(s.resumeExtra.resumeId, r.id))
    if (!ex.find(e => e.fieldKey === 'share_on' && e.valueMd === '1')) return notFound(c, '该简历未公开分享')
    return c.json({ title: r.title, templateId: r.templateId, contentMd: migrateLegacyCodeCvMd(r.contentMd || '') })
  })

  app.get('/gallery', async c => {
    const r = await c.env.DB.prepare(
      `SELECT r.id, r.title, r.template_id AS templateId, r.updated_at AS updatedAt
       FROM resume r JOIN resume_extra e ON e.resume_id=r.id
       WHERE e.field_key='share_on' AND e.value_md='1' ORDER BY r.updated_at DESC LIMIT 60`,
    ).all<GalleryResumeSummary>()
    c.header('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=300')
    return c.json(r.results ?? [])
  })

  app.get('/posts', async c => {
    const typeQ = (c.req.query('type') || '').trim()
    const trackQ = (c.req.query('track') || '').trim()
    const langQ = (c.req.query('lang') || '').trim()
    const q = (c.req.query('q') || '').trim().slice(0, 80)
    const limitRaw = Number(c.req.query('limit') || '50')
    const limit = Number.isFinite(limitRaw) ? Math.min(100, Math.max(1, Math.floor(limitRaw))) : 50

    const where = ["p.deleted=0", "p.status='published'"]
    const binds: Array<string | number> = []
    if (typeQ && (COMMUNITY_POST_TYPES as readonly string[]).includes(typeQ)) {
      where.push('p.post_type=?')
      binds.push(typeQ)
    }
    if (trackQ && (COMMUNITY_TRACKS as readonly string[]).includes(trackQ)) {
      where.push('p.track=?')
      binds.push(trackQ)
    }
    if (langQ && ['zh', 'en', 'ja', 'ko', 'de', 'fr'].includes(langQ)) {
      where.push('p.lang=?')
      binds.push(langQ)
    }
    if (q) {
      where.push('(p.title LIKE ? OR p.summary LIKE ? OR p.tags LIKE ?)')
      const like = `%${q}%`
      binds.push(like, like, like)
    }
    binds.push(limit)

    const r = await c.env.DB.prepare(
      `SELECT p._id AS id, p.user_id AS userId, p.title, p.post_type AS postType, p.track, p.lang, p.category, p.tags,
              p.summary, substr(p.content_md, 1, 420) AS excerptSrc, p.author,
              CASE WHEN p.resume_id IS NOT NULL AND EXISTS (
                SELECT 1 FROM resume_extra re WHERE re.resume_id=p.resume_id AND re.field_key='share_on' AND re.value_md='1'
              ) THEN p.resume_id ELSE NULL END AS resumeId,
              p.snapshot_id AS snapshotId, p.critique_meta_json AS critiqueMetaJson,
              p.template_id AS templateId, p.pinned, p.view_count AS viewCount, p.created_at AS createdAt,
              (SELECT COUNT(*) FROM post_reactions r WHERE r.post_id=p._id AND r.kind='like') AS likes,
              (SELECT COUNT(*) FROM post_comments cm WHERE cm.post_id=p._id) AS commentCount
       FROM posts p
       WHERE ${where.join(' AND ')}
       ORDER BY p.pinned DESC, p.created_at DESC
       LIMIT ?`,
    )
      .bind(...binds)
      .all<
        Omit<PostSummary, 'pinned' | 'postType' | 'track' | 'critiqueMeta'> & {
          postType?: string
          track?: string
          lang?: string
          snapshotId?: string | null
          critiqueMetaJson?: string
          pinned?: number
          excerptSrc?: string
        }
      >()
    const list: PostSummary[] = (r.results ?? []).map(({ excerptSrc, critiqueMetaJson, ...rest }) => {
      let critiqueMeta = null
      if (critiqueMetaJson) {
        try {
          const parsed = JSON.parse(critiqueMetaJson)
          if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) critiqueMeta = parsed
        } catch {}
      }
      return {
        ...rest,
        userId: rest.userId || '',
        postType: normalizePostType(rest.postType),
        track: normalizeTrack(rest.track),
        lang: rest.lang || 'zh',
        resumeId: rest.resumeId || null,
        snapshotId: rest.snapshotId || null,
        critiqueMeta,
        templateId: rest.templateId || null,
        pinned: Boolean(rest.pinned),
        viewCount: Number(rest.viewCount ?? 0),
        likes: Number(rest.likes ?? 0),
        commentCount: Number(rest.commentCount ?? 0),
        summary: makePostExcerpt(rest.summary, excerptSrc),
      }
    })
    c.header('Cache-Control', q ? 'no-store' : 'public, max-age=30, s-maxage=30, stale-while-revalidate=120')
    return c.json(list)
  })

  app.get('/posts/:id', async c => {
    const id = c.req.param('id')
    const p = await c.env.DB.prepare(
      `SELECT _id AS id, user_id AS userId, title, post_type AS postType, track, lang, content_md AS contentMd,
              category, tags, author, resume_id AS resumeId, snapshot_id AS snapshotId, critique_meta_json AS critiqueMetaJson,
              template_id AS templateId, pinned, view_count AS viewCount, created_at AS createdAt, updated_at AS updatedAt
       FROM posts WHERE _id=? AND deleted=0 AND status='published'`,
    )
      .bind(id)
      .first<PostRow & { lang?: string; snapshotId?: string | null; critiqueMetaJson?: string }>()
    if (!p) return notFound(c, '帖子不存在')

    safeWaitUntil(
      c,
      c.env.DB.prepare('UPDATE posts SET view_count = view_count + 1 WHERE _id=?')
        .bind(p.id)
        .run()
        .catch(() => {}),
    )

    const [cmts, likesRow, principal, attachedResume] = await Promise.all([
      c.env.DB.prepare(
        'SELECT id, user_id AS userId, author_name AS authorName, content, created_at AS createdAt FROM post_comments WHERE post_id=? ORDER BY created_at ASC',
      )
        .bind(p.id)
        .all<PostComment>(),
      c.env.DB.prepare("SELECT COUNT(*) c FROM post_reactions WHERE post_id=? AND kind='like'")
        .bind(p.id)
        .first<{ c?: number }>(),
      resolvePrincipal(c.req.raw, c.env, {
        allowMcpToken: true,
        waitUntil: pr => safeWaitUntil(c, pr),
      }).catch(() => null),
      p.resumeId
        ? c.env.DB.prepare(
            `SELECT r.id, r.title, r.template_id AS templateId, r.updated_at AS updatedAt
             FROM resume r JOIN resume_extra e ON e.resume_id=r.id
             WHERE r.id=? AND e.field_key='share_on' AND e.value_md='1'`,
          )
            .bind(p.resumeId)
            .first<AttachedSharedResume>()
        : Promise.resolve(null),
    ])

    let likedByMe = false
    if (principal) {
      const hit = await c.env.DB.prepare(
        "SELECT user_id FROM post_reactions WHERE user_id=? AND post_id=? AND kind='like'",
      )
        .bind(principal.userId, p.id)
        .first<{ user_id: string }>()
      likedByMe = Boolean(hit)
    }

    let critiqueMeta = null
    if (p.critiqueMetaJson) {
      try {
        const parsed = JSON.parse(p.critiqueMetaJson)
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) critiqueMeta = parsed
      } catch {}
    }

    const detail: PostDetail = {
      id: p.id,
      userId: p.userId || '',
      title: p.title,
      postType: normalizePostType(p.postType),
      track: normalizeTrack(p.track),
      lang: p.lang || 'zh',
      contentMd: p.contentMd || '',
      category: p.category || '',
      tags: p.tags || '',
      author: p.author || '轻记用户',
      resumeId: attachedResume ? p.resumeId : null,
      snapshotId: p.snapshotId || null,
      critiqueMeta,
      templateId: p.templateId && TPL_SET.has(p.templateId) ? p.templateId : null,
      pinned: Boolean(p.pinned),
      viewCount: Number(p.viewCount ?? 0) + 1,
      createdAt: Number(p.createdAt ?? 0),
      updatedAt: Number(p.updatedAt ?? p.createdAt ?? 0),
      likes: Number(likesRow?.c ?? 0),
      likedByMe,
      attachedResume: attachedResume ?? null,
      comments: cmts.results ?? [],
    }
    c.header('Cache-Control', 'no-store')
    return c.json(detail)
  })

  app.get('/guides/:slug/engagement', async c => {
    const slug = c.req.param('slug')
    const guide = getExperienceGuideBySlug(slug)
    if (!guide) return notFound(c, '经验专题不存在')
    const targetId = `guide:${guide.slug}`
    const [cmts, likesRow, principal] = await Promise.all([
      c.env.DB.prepare(
        'SELECT id, user_id AS userId, author_name AS authorName, content, created_at AS createdAt FROM post_comments WHERE post_id=? ORDER BY created_at ASC',
      )
        .bind(targetId)
        .all<PostComment>(),
      c.env.DB.prepare("SELECT COUNT(*) c FROM post_reactions WHERE post_id=? AND kind='like'")
        .bind(targetId)
        .first<{ c?: number }>(),
      resolvePrincipal(c.req.raw, c.env, {
        allowMcpToken: true,
        waitUntil: pr => safeWaitUntil(c, pr),
      }).catch(() => null),
    ])
    let likedByMe = false
    if (principal) {
      const hit = await c.env.DB.prepare(
        "SELECT user_id FROM post_reactions WHERE user_id=? AND post_id=? AND kind='like'",
      )
        .bind(principal.userId, targetId)
        .first<{ user_id: string }>()
      likedByMe = Boolean(hit)
    }
    const payload: GuideEngagement = {
      slug: guide.slug,
      likes: Number(likesRow?.c ?? 0),
      likedByMe,
      comments: cmts.results ?? [],
    }
    c.header('Cache-Control', 'no-store')
    return c.json(payload)
  })

  app.get('/mianjing', async c => {
    const trackQ = (c.req.query('track') || '').trim()
    const langQ = (c.req.query('lang') || '').trim()
    const q = (c.req.query('q') || '').trim().slice(0, 80)
    const limitRaw = Number(c.req.query('limit') || '60')
    const limit = Number.isFinite(limitRaw) ? Math.min(100, Math.max(1, Math.floor(limitRaw))) : 60

    const where = ["m.deleted=0", "m.status='published'"]
    const binds: Array<string | number> = []
    if (trackQ && (COMMUNITY_TRACKS as readonly string[]).includes(trackQ)) {
      where.push('m.track=?')
      binds.push(trackQ)
    }
    if (langQ && ['zh', 'en', 'ja', 'ko', 'de', 'fr'].includes(langQ)) {
      where.push('m.lang=?')
      binds.push(langQ)
    }
    if (q) {
      where.push('(m.title LIKE ? OR m.company_name LIKE ? OR m.role_name LIKE ?)')
      const like = `%${q}%`
      binds.push(like, like, like)
    }
    binds.push(limit)

    const r = await c.env.DB.prepare(
      `SELECT m.id, CASE WHEN m.anonymous=1 THEN NULL ELSE m.user_id END AS userId, m.title, m.track, m.lang,
              m.role_name AS roleName, m.resume_claim AS resumeClaim,
              m.company_name AS companyName, m.grade, m.batch, m.round, m.result, m.school, m.major,
              m.progress_id AS progressId, m.resume_id AS resumeId,
              substr(m.content_md, 1, 420) AS excerptSrc, m.created_at AS createdAt,
              (SELECT COUNT(*) FROM post_reactions r WHERE r.post_id=('mj:' || m.id) AND r.kind='like') AS likes,
              (SELECT COUNT(*) FROM post_comments cm WHERE cm.post_id=('mj:' || m.id)) AS commentCount
       FROM mianjing_entries m
       WHERE ${where.join(' AND ')}
       ORDER BY m.created_at DESC
       LIMIT ?`,
    )
      .bind(...binds)
      .all<Omit<MianjingEntry, 'track' | 'summary'> & { track?: string; lang?: string; excerptSrc?: string; userId?: string | null }>()
    const list: MianjingEntry[] = (r.results ?? []).map(({ excerptSrc, userId, ...rest }) => ({
      ...rest,
      ...(userId ? { userId } : {}),
      track: normalizeTrack(rest.track || 'tech'),
      lang: rest.lang || 'zh',
      roleName: rest.roleName || '',
      resumeClaim: rest.resumeClaim || '',
      summary: makePostExcerpt('', excerptSrc, 160),
      likes: Number(rest.likes ?? 0),
      commentCount: Number(rest.commentCount ?? 0),
    }))
    c.header('Cache-Control', q ? 'no-store' : 'public, max-age=30, s-maxage=30, stale-while-revalidate=120')
    return c.json(list)
  })

  app.get('/mianjing/:id', async c => {
    const id = c.req.param('id')
    const m = await c.env.DB.prepare(
      `SELECT id, user_id AS userId, title, track, role_name AS roleName, resume_claim AS resumeClaim,
              company_name AS companyName, grade, batch, round, result, school, major,
              anonymous, content_md AS contentMd, created_at AS createdAt
       FROM mianjing_entries WHERE id=? AND deleted=0 AND status='published'`,
    )
      .bind(id)
      .first<MianjingRow>()
    if (!m) return notFound(c, '面经不存在')

    const targetId = `mj:${m.id}`
    const [cmts, likesRow, principal] = await Promise.all([
      c.env.DB.prepare(
        'SELECT id, user_id AS userId, author_name AS authorName, content, created_at AS createdAt FROM post_comments WHERE post_id=? ORDER BY created_at ASC',
      )
        .bind(targetId)
        .all<PostComment>(),
      c.env.DB.prepare("SELECT COUNT(*) c FROM post_reactions WHERE post_id=? AND kind='like'")
        .bind(targetId)
        .first<{ c?: number }>(),
      resolvePrincipal(c.req.raw, c.env, {
        allowMcpToken: true,
        waitUntil: pr => safeWaitUntil(c, pr),
      }).catch(() => null),
    ])
    let likedByMe = false
    if (principal) {
      const hit = await c.env.DB.prepare(
        "SELECT user_id FROM post_reactions WHERE user_id=? AND post_id=? AND kind='like'",
      )
        .bind(principal.userId, targetId)
        .first<{ user_id: string }>()
      likedByMe = Boolean(hit)
    }
    const detail: MianjingDetail = {
      id: m.id,
      userId: m.anonymous ? undefined : m.userId,
      isMine: Boolean(principal && principal.userId === m.userId),
      title: m.title,
      track: normalizeTrack(m.track || 'tech'),
      roleName: m.roleName || '',
      resumeClaim: m.resumeClaim || '',
      companyName: m.companyName || '',
      grade: m.grade || '',
      batch: m.batch || '',
      round: m.round || '',
      result: m.result || '',
      school: m.school || '',
      major: m.major || '',
      anonymous: Boolean(m.anonymous),
      contentMd: m.contentMd || '',
      summary: makePostExcerpt('', m.contentMd, 160),
      likes: Number(likesRow?.c ?? 0),
      likedByMe,
      commentCount: (cmts.results ?? []).length,
      comments: cmts.results ?? [],
      createdAt: Number(m.createdAt ?? 0),
    }
    c.header('Cache-Control', 'no-store')
    return c.json(detail)
  })

  // 实时观摩流（支持免登录 24h 签名 watchToken ?t=lwt_... 或已登录简历所有者 JWT/cvk_*；所有者登录态自动开启导演台控制权 canControl）
  app.get('/live/:id', async c => {
    c.header('Cache-Control', 'no-store')
    const id = c.req.param('id')
    const watchToken = c.req.query('t')
    const sinceRaw = c.req.query('since')
    const uRaw = c.req.query('u')
    const sinceRev = sinceRaw !== undefined && /^\d+$/.test(sinceRaw) ? Number(sinceRaw) : undefined
    const sinceUpdatedAt = uRaw !== undefined && /^\d+$/.test(uRaw) ? Number(uRaw) : undefined

    const [tokenValid, principal] = await Promise.all([
      watchToken ? verifyLiveWatchToken(c.env.UPSTASH_KV, watchToken, id) : Promise.resolve(false),
      resolvePrincipal(c.req.raw, c.env, {
        allowMcpToken: true,
        waitUntil: p => safeWaitUntil(c, p),
      }).catch(() => null),
    ])

    if (!tokenValid && !principal) {
      return problem(c, 401, 'unauthorized', '实时观摩链接无效或已过期，请让 Agent 重新生成或登录账号查看')
    }

    const state = await getResumeLiveState(c.env, id, { sinceRev, sinceUpdatedAt })
    if (!state) return notFound(c, '简历不存在或已被删除')
    const isOwner = Boolean(principal && principal.userId === state.userId)
    if (!tokenValid && !isOwner) {
      return notFound(c, '简历不存在')
    }
    return c.json({
      ...state.payload,
      canControl: isOwner,
    })
  })

  // POST /import-draft — 免登录 5 秒旧简历解析导入（IP 限流 + 6MB 限制 + 确定性结构化，零 AI 额度消耗）
  app.post('/import-draft', async c => {
    if (!(await rateLimit(c, 'import_draft', 15, 300))) return rl429(c)
    const parsed = MasterImportSchema.safeParse(await c.req.json().catch(() => null))
    if (!parsed.success) {
      return problem(c, 400, 'validation_error', '导入文件参数无效', { errors: zodFieldErrors(parsed.error) })
    }
    const { filename, data } = parsed.data
    let bytes: Uint8Array
    try {
      const bin = atob(data)
      if (bin.length > 6 * 1024 * 1024) {
        return problem(c, 413, 'validation_error', '文件体积不能超过 6MB')
      }
      bytes = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    } catch {
      return problem(c, 400, 'validation_error', '文件内容解码失败（非法 base64）')
    }

    const extName = filename.toLowerCase().split('.').pop() || ''
    if (!['pdf', 'docx', 'md', 'markdown', 'txt'].includes(extName)) {
      return problem(c, 400, 'validation_error', '仅支持导入 .pdf、.docx、.md 或 .txt 格式的简历文件')
    }
    let text = ''
    if (extName === 'pdf') {
      try {
        const pdfRes = await extractPdfText(bytes, { mergePages: true })
        text = Array.isArray(pdfRes.text) ? pdfRes.text.join('\n') : String(pdfRes.text || '')
      } catch (e: unknown) {
        logJson('warn', 'public_pdf_parse_failed', { requestId: c.get('requestId'), err: String(e).slice(0, 140) })
        return problem(c, 422, 'validation_error', 'PDF 文件解析失败，请确认文件未加密或改用 .docx / .md 导入')
      }
    } else if (extName === 'docx') {
      try {
        const docxRes = await mammoth.extractRawText({ arrayBuffer: bytes.slice().buffer })
        text = docxRes.value || ''
      } catch (e: unknown) {
        logJson('warn', 'public_docx_parse_failed', { requestId: c.get('requestId'), err: String(e).slice(0, 140) })
        return problem(c, 422, 'validation_error', 'DOCX 文件解析失败，请检查文件是否损坏')
      }
    } else {
      text = new TextDecoder().decode(bytes)
    }

    if (!text.trim() || text.trim().length < 15) {
      return problem(c, 422, 'validation_error', '未提取到有效简历文本，请检查文件是否为扫描图片 PDF')
    }

    return c.json(structureRawResumeText(text.slice(0, 100_000), filename))
  })

  // POST /media — R2 同源图床上传（免登录按 IP 10次/分可用，登录用户 30次/分；支持 multipart 与 JSON dataUrl）
  app.post('/media', async c => {
    const principal = await resolvePrincipal(c.req.raw, c.env, {
      allowMcpToken: true,
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (principal) {
      c.set('principal', principal)
      c.set('userId', principal.userId)
      if (!(await rateLimit(c, 'media:user', 30, 60))) return rl429(c)
    } else {
      if (!(await rateLimit(c, 'media:guest', 10, 60))) return rl429(c)
      if (!(await rateLimit(c, 'media:guest:day', 40, 86_400))) {
        return rl429(c, '今日免登录图片上传次数已达上限（40 次/天），登录账号可享更高额度')
      }
    }

    if (!c.env.MEDIA) {
      return problem(c, 503, 'media_unavailable', '图床服务暂不可用，请稍后再试')
    }

    const contentLen = Number(c.req.header('content-length') || '0')
    const ct = (c.req.header('content-type') || '').toLowerCase()
    if (Number.isFinite(contentLen) && contentLen > (ct.includes('application/json') ? 3 * 1024 * 1024 : 2.5 * 1024 * 1024)) {
      return problem(c, 413, 'payload_too_large', '单张图片体积不能超过 2MB')
    }

    let bytes: Uint8Array | null = null

    if (ct.includes('multipart/form-data')) {
      const form = await c.req.formData().catch(() => null)
      const file = form?.get('file')
      if (!file || typeof file === 'string') {
        return problem(c, 400, 'validation_error', '请通过 multipart 表单的 file 字段上传图片')
      }
      if (file.size > MAX_MEDIA_BYTES) {
        return problem(c, 413, 'payload_too_large', '单张图片体积不能超过 2MB')
      }
      bytes = new Uint8Array(await file.arrayBuffer())
    } else if (ct.includes('application/json')) {
      const body = (await c.req.json().catch(() => null)) as { dataUrl?: unknown } | null
      if (!body || typeof body.dataUrl !== 'string') {
        return problem(c, 400, 'validation_error', '缺少有效的 dataUrl 图片数据')
      }
      const decoded = decodeRasterDataUrlDetailed(body.dataUrl)
      if (!decoded.ok) {
        if (decoded.reason === 'too_large') {
          return problem(c, 413, 'payload_too_large', '单张图片体积不能超过 2MB')
        }
        return problem(c, 415, 'unsupported_media_type', '仅支持上传 WebP、JPEG、PNG 或 GIF 格式的位图图片（≤2MB）')
      }
      bytes = decoded.bytes
    } else {
      return problem(c, 400, 'validation_error', '请使用 multipart/form-data 或 JSON { dataUrl } 上传图片')
    }

    const stored = await storeMediaBuffer(c.env.MEDIA, bytes, {
      scope: principal ? 'user' : 'guest',
      userId: principal?.userId,
    })
    if (!stored.ok) {
      return problem(c, stored.status, stored.code, stored.detail)
    }

    const origin = new URL(c.req.url).origin
    return c.json({
      id: stored.key,
      path: stored.path,
      url: `${origin}${stored.path}`,
      bytes: stored.bytes,
      contentType: stored.contentType,
    })
  })

  app.post('/export', exportRoute())

  // POST /metrics/event — 零 Cookie 匿名产品漏斗计数（严格白名单事件名，不记录 IP/邮箱/简历正文）
  const FUNNEL_EVENT_SET = new Set([
    'landing_cta',
    'template_pick',
    'master_open',
    'export_pdf',
    'export_png',
    'export_docx',
    'export_md',
    'ai_assist',
  ])
  app.post('/metrics/event', async c => {
    const raw = (await c.req.json().catch(() => null)) as { event?: unknown; locale?: unknown } | null
    const ev = typeof raw?.event === 'string' ? raw.event : ''
    if (!FUNNEL_EVENT_SET.has(ev)) {
      return c.json({ ok: false }, 400)
    }
    const ALLOWED_LOCS = new Set(['zh', 'zh-TW', 'en', 'ja', 'ko', 'de', 'fr'])
    const loc = typeof raw?.locale === 'string' && ALLOWED_LOCS.has(raw.locale) ? raw.locale : 'zh'
    if (c.env.UPSTASH_KV && (await rateLimit(c, 'metrics:ev', 30, 60))) {
      const day = new Date().toISOString().slice(0, 10)
      const key = `funnel:${day}:${ev}:${loc}`
      safeWaitUntil(
        c,
        (async () => {
          const cur = Number((await c.env.UPSTASH_KV.get(key)) || 0)
          await c.env.UPSTASH_KV.put(key, String(cur + 1), { expirationTtl: 86_400 * 35 })
        })(),
      )
    }
    return c.json({ ok: true })
  })

  app.post('/measure', async c => {
    const principal = await resolvePrincipal(c.req.raw, c.env, {
      allowMcpToken: true,
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (principal) {
      c.set('principal', principal)
      c.set('userId', principal.userId)
      if (!(await rateLimit(c, 'measure:user', 15))) return rl429(c)
    } else {
      if (!(await rateLimit(c, 'measure:guest', 3))) return rl429(c)
    }
    const parsed = MeasureBodySchema.safeParse(await c.req.json().catch(() => null))
    if (!parsed.success) {
      return problem(c, 400, 'validation_error', '测量参数无效', { errors: zodFieldErrors(parsed.error) })
    }
    const b = parsed.data
    if (!isValidMasterTemplateId(b.templateId)) {
      return problem(c, 400, 'validation_error', '模板不可用或不存在')
    }
    const metrics = await measureResume(c, {
      md: b.md,
      templateId: b.templateId,
      opts: sanitizePaperOptions(b.opts),
      photo: sanitizePhotoDataUrl(b.photo),
      targetPages: b.targetPages ?? null,
    })
    if (!metrics) return problem(c, 502, 'render_failed', '测量服务暂不可用，请稍后重试')
    return c.json(metrics)
  })

  app.all('/mcp/public', publicMcpRoute())
  app.all('/mcp', mcpRoute())
}
