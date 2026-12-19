// 公开只读路由（健康检查、静态 WebP 优先缩略图 + Edge Cache、公开分享、广场、社区公开读）
import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { coverHref } from '../../../shared/compose'
import { resolvePrincipal } from '../../_auth'
import { TPL_IDS } from '../../_catalog'
import { sanitizePaperOptions, sanitizePhotoDataUrl, templateSeed } from '../../_paper'
import * as s from '../../schema'
import exportRoute, { measureResume, renderResume } from '../_export'
import mcpRoute from '../_mcp'
import { dbOf, rateLimit, rl429, safeWaitUntil, type ApiEnv } from '../_ctx'

const TPL_SET = new Set<string>(TPL_IDS)

const MeasureBody = z.object({
  md: z.string().max(120_000),
  templateId: z.string().min(1).max(64),
  opts: z.unknown().optional(),
  photo: z.string().optional(),
  targetPages: z.number().int().min(1).max(10).nullable().optional(),
})

export function registerPublicRoutes(app: Hono<ApiEnv>) {
  // GET /health
  app.get('/health', async c => {
    let ok = false
    try { await c.env.DB.prepare('SELECT 1').first(); ok = true } catch {}
    return c.json({ ok, service: 'cvkit', ts: Date.now() }, ok ? 200 : 503)
  })

  // GET /thumb/:tpl — 优先 Edge Cache + 静态 /covers/*.webp 直出（零 Chromium 冷启动），兜底 KV + 动态渲染
  app.get('/thumb/:tpl', async c => {
    const normTpl = c.req.param('tpl').replace(/^cv-/, '')
    if (!TPL_SET.has(normTpl)) return c.json({ error: 'template not found' }, 404)

    const edgeCache: Cache | null = (globalThis as any).caches?.default ?? null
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

    const key = 'thumb:cvkit:' + normTpl
    const hit = await c.env.UPSTASH_KV.get(key, 'arrayBuffer')
    if (hit) {
      const resp = new Response(hit, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } })
      if (edgeCache) safeWaitUntil(c, edgeCache.put(cacheReq, resp.clone()).catch(() => {}))
      return resp
    }
    if (!await rateLimit(c, 'thumb', 10)) return rl429(c)
    const seed = await templateSeed(c.env, c.req.url, normTpl)
    const out = await renderResume(c, { md: seed.content || '## 模板预览', templateId: normTpl, type: 'png', brand: false })
    if (!out) return c.json({ error: 'render 失败', detail: (c as any).__render_err }, 502)
    safeWaitUntil(c, c.env.UPSTASH_KV.put(key, out.bytes, { expirationTtl: 7 * 24 * 3600 }))
    return new Response(out.bytes.buffer as ArrayBuffer, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } })
  })

  // GET /share/:id — 公开只读简历 JSON
  app.get('/share/:id', async c => {
    const [r] = await dbOf(c).select().from(s.resume).where(eq(s.resume.id, c.req.param('id')))
    if (!r) return c.json({ error: 'not found' }, 404)
    const ex = await dbOf(c).select().from(s.resumeExtra).where(eq(s.resumeExtra.resumeId, r.id))
    if (!ex.find(e => e.fieldKey === 'share_on' && e.valueMd === '1')) return c.json({ error: 'not shared' }, 404)
    return c.json({ title: r.title, templateId: r.templateId, contentMd: r.contentMd })
  })

  // GET /gallery — 简历广场（公开短缓存）
  app.get('/gallery', async c => {
    const r = await c.env.DB.prepare(`SELECT r.id, r.title, r.template_id AS templateId, r.updated_at
      FROM resume r JOIN resume_extra e ON e.resume_id=r.id
      WHERE e.field_key='share_on' AND e.value_md='1' ORDER BY r.updated_at DESC LIMIT 60`).all<any>()
    c.header('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=300')
    return c.json(r.results ?? [])
  })

  // 社区公开读
  app.get('/posts', async c => {
    const r = await c.env.DB.prepare("SELECT _id AS id, title, category, tags, summary, author, created_at FROM posts WHERE deleted=0 AND status='published' ORDER BY created_at DESC LIMIT 50").all<any>()
    c.header('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=300')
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
    c.header('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=300')
    return c.json(r.results ?? [])
  })

  // POST /export & POST /measure & ALL /mcp
  app.post('/export', exportRoute())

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

  app.all('/mcp', mcpRoute())
}
