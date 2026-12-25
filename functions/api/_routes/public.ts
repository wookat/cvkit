// 公开只读路由（健康检查、静态 WebP 优先缩略图 + Edge Cache、公开分享、广场、社区公开读，统一 camelCase）
import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { extractText as extractPdfText } from 'unpdf'
import mammoth from 'mammoth'
import { coverHref } from '../../../shared/compose'
import { migrateLegacyCodeCvMd } from '../../../shared/cvmdMigrate'
import { structureRawResumeText } from '../../../shared/resumeParse'
import { MasterImportSchema, MeasureBodySchema } from '../../../shared/schemas'
import type { GalleryResumeSummary, MianjingEntry, PostComment, PostSummary } from '../../../shared/types'
import { resolvePrincipal } from '../../_auth'
import { TPL_SET } from '../../_catalog'
import { getPublicLlmInfo } from '../../_llm'
import { decodeRasterDataUrlDetailed, MAX_MEDIA_BYTES, storeMediaBuffer } from '../../_media'
import { sanitizePaperOptions, sanitizePhotoDataUrl, templateSeed } from '../../_paper'
import * as s from '../../schema'
import exportRoute, { measureResume, renderResume } from '../_export'
import { getResumeLiveState, verifyLiveWatchToken } from '../_live'
import mcpRoute from '../_mcp'
import { dbOf, isValidMasterTemplateId, notFound, rateLimit, rl429, safeWaitUntil, type ApiEnv } from '../_ctx'
import { logJson, problem, zodFieldErrors } from '../_errors'

interface GlobalWithCaches {
  caches?: { default?: Cache }
}

interface PostRow {
  id: string
  title: string
  contentMd: string
  category: string
  tags: string
  author: string
  createdAt: number
}

function makePostExcerpt(summary: string | null | undefined, contentMd: string | null | undefined): string {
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
  return plain.length > 130 ? `${plain.slice(0, 130).trimEnd()}…` : plain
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
    const r = await c.env.DB.prepare(
      `SELECT _id AS id, title, category, tags, summary, substr(content_md, 1, 420) AS excerptSrc, author, created_at AS createdAt
       FROM posts WHERE deleted=0 AND status='published' ORDER BY created_at DESC LIMIT 50`,
    ).all<PostSummary & { excerptSrc?: string }>()
    const list: PostSummary[] = (r.results ?? []).map(({ excerptSrc, ...rest }) => ({
      ...rest,
      summary: makePostExcerpt(rest.summary, excerptSrc),
    }))
    c.header('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=300')
    return c.json(list)
  })

  app.get('/posts/:id', async c => {
    const p = await c.env.DB.prepare(
      `SELECT _id AS id, title, content_md AS contentMd, category, tags, author, created_at AS createdAt
       FROM posts WHERE _id=? AND deleted=0`,
    )
      .bind(c.req.param('id'))
      .first<PostRow>()
    if (!p) return notFound(c, '帖子不存在')
    const cmts = await c.env.DB.prepare(
      'SELECT id, author_name AS authorName, content, created_at AS createdAt FROM post_comments WHERE post_id=? ORDER BY created_at',
    )
      .bind(p.id)
      .all<PostComment>()
    const likes = await c.env.DB.prepare("SELECT COUNT(*) c FROM post_reactions WHERE post_id=? AND kind='like'")
      .bind(p.id)
      .first<{ c?: number }>()
    return c.json({ ...p, comments: cmts.results ?? [], likes: Number(likes?.c ?? 0) })
  })

  app.get('/mianjing', async c => {
    const r = await c.env.DB.prepare(
      `SELECT id, title, company_name AS companyName, grade, batch, round, result, school, major, created_at AS createdAt
       FROM mianjing_entries ORDER BY created_at DESC LIMIT 50`,
    ).all<MianjingEntry>()
    c.header('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=300')
    return c.json(r.results ?? [])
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

  app.all('/mcp', mcpRoute())
}
