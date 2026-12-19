// POST /api/export — 云原生安全渲染适配器（服务端生成 HTML + Service Binding 调用 cvkit-render）
import { z } from 'zod'
import { skinHref } from '../../shared/compose'
import type { PaperOptions } from '../../web/src/features/resume/renderContract'
import { resolveEffectiveEntitlements, resolvePrincipal, type AuthEnv } from '../_auth'
import { renderPaper, sanitizePaperOptions, sanitizePhotoDataUrl, templateSeed } from '../_paper'
import { isPaidTier } from '../_quota'

interface RenderEnv extends AuthEnv {
  RENDERER?: Fetcher
  ASSETS?: { fetch: (r: Request) => Promise<Response> }
}

export interface RenderMetrics {
  pageCount: number
  contentHeightPx: number
  targetPages: number | null
  overflowPx: number
  fits: boolean
  sectionHeights?: Array<{ title: string; heightPx: number }>
}

export interface RenderOutput {
  bytes: Uint8Array
  metrics: RenderMetrics
}

const ExportBodySchema = z.object({
  md: z.string().max(120_000),
  templateId: z.string().min(1).max(64),
  opts: z.unknown().optional(),
  photo: z.string().optional(),
  name: z.string().max(120).optional(),
  type: z.enum(['pdf', 'png']).default('pdf'),
  targetPages: z.number().int().min(1).max(10).nullable().optional(),
})

function buildRenderHtml(
  origin: string,
  paperHtml: string,
  style: string,
  brand: boolean,
): string {
  const safeSkin = /^\/css\/style_[A-Za-z0-9_-]+\.css$/.test(style) ? style : ''
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><base href="${origin}/"><title>resume</title>
<style>*{margin:0;padding:0;box-sizing:border-box}</style>
<link rel="stylesheet" href="/fonts/resume-fonts.css">
<link rel="stylesheet" href="/fonts/iconfont.css">
<link rel="stylesheet" href="/common.css">
${safeSkin ? `<link rel="stylesheet" href="${safeSkin}">` : ''}
<style>@page{size:A4;margin:0}body{margin:0;padding:0;font-size:16px}.markdown-transform-html{width:210mm;min-height:297mm;margin:0 auto;box-shadow:none}</style>
</head><body>
${paperHtml}
${brand ? `<div style="position:fixed;bottom:6mm;right:10mm;font-size:9px;color:#b0b0b0;font-family:'Noto Sans SC',sans-serif;letter-spacing:.5px;z-index:9999;pointer-events:none">由 cvkit 制作 · codecv.zalize.com</div>` : ''}
</body></html>`
}

export async function renderWithMetrics(
  c: any,
  paperHtml: string,
  style: string,
  type: 'pdf' | 'png',
  brand = false,
  targetPages?: number | null,
): Promise<RenderOutput | null> {
  const env = c.env as RenderEnv
  if (!env.RENDERER) {
    ;(c as any).__render_err = 'renderer_binding_missing'
    return null
  }
  try {
    const origin = new URL(c.req.url).origin
    const html = buildRenderHtml(origin, paperHtml, style, brand)
    const r = await env.RENDERER.fetch('https://cvkit-render/render', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ html, type, targetPages: targetPages ?? null, fullPage: true, allowedOrigin: origin }),
    })
    if (!r.ok) {
      ;(c as any).__render_err = `status ${r.status} ${(await r.text()).slice(0, 200)}`
      return null
    }
    const bytes = new Uint8Array(await r.arrayBuffer())
    const targetHeader = r.headers.get('x-target-pages')
    return {
      bytes,
      metrics: {
        pageCount: Number(r.headers.get('x-page-count') || 1),
        contentHeightPx: Number(r.headers.get('x-content-height') || 0),
        targetPages: targetHeader ? Number(targetHeader) : null,
        overflowPx: Number(r.headers.get('x-overflow-px') || 0),
        fits: r.headers.get('x-fits') !== 'false',
      },
    }
  } catch (e: any) {
    ;(c as any).__render_err = String(e?.message || e).slice(0, 240)
    return null
  }
}

export async function renderResume(
  c: any,
  input: {
    md: string
    templateId: string
    opts?: PaperOptions
    photo?: string
    type: 'pdf' | 'png'
    brand: boolean
    targetPages?: number | null
  },
): Promise<RenderOutput | null> {
  const seed = await templateSeed(c.env, c.req.url, input.templateId)
  const paperHtml = renderPaper(input.md || '', seed, sanitizePaperOptions(input.opts), sanitizePhotoDataUrl(input.photo))
  return renderWithMetrics(c, paperHtml, skinHref(input.templateId), input.type, input.brand, input.targetPages)
}

export async function measureResume(
  c: any,
  input: {
    md: string
    templateId: string
    opts?: PaperOptions
    photo?: string
    targetPages?: number | null
  },
): Promise<RenderMetrics | null> {
  const env = c.env as RenderEnv
  if (!env.RENDERER) {
    ;(c as any).__render_err = 'renderer_binding_missing'
    return null
  }
  try {
    const origin = new URL(c.req.url).origin
    const seed = await templateSeed(c.env, c.req.url, input.templateId)
    const paperHtml = renderPaper(input.md || '', seed, sanitizePaperOptions(input.opts), sanitizePhotoDataUrl(input.photo))
    const html = buildRenderHtml(origin, paperHtml, skinHref(input.templateId), false)
    const r = await env.RENDERER.fetch('https://cvkit-render/measure', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ html, targetPages: input.targetPages ?? null, allowedOrigin: origin }),
    })
    if (!r.ok) {
      ;(c as any).__render_err = `status ${r.status} ${(await r.text()).slice(0, 200)}`
      return null
    }
    return (await r.json()) as RenderMetrics
  } catch (e: any) {
    ;(c as any).__render_err = String(e?.message || e).slice(0, 240)
    return null
  }
}

export default function exportRoute() {
  return async (c: any) => {
    let rawBody: unknown
    try {
      rawBody = await c.req.json()
    } catch {
      return c.json({ error: '无效的 JSON 请求体', code: 'bad_json' }, 400)
    }

    const parsed = ExportBodySchema.safeParse(rawBody)
    if (!parsed.success) {
      return c.json({ error: '导出参数无效（仅支持 PDF 或 PNG）', code: 'invalid_params' }, 400)
    }
    const body = parsed.data

    const principal = await resolvePrincipal(c.req.raw, c.env)
    const ip = c.req.header('cf-connecting-ip') || 'anon'
    const limit = principal ? 10 : 3
    const rlKey = principal ? `rl:exp:u:${principal.userId}` : `rl:exp:guest:${ip}`
    const n = Number((await c.env.UPSTASH_KV.get(rlKey)) || 0) + 1
    await c.env.UPSTASH_KV.put(rlKey, String(n), { expirationTtl: 60 })
    if (n > limit) {
      return c.json(
        {
          error: principal ? '操作太频繁，请稍后再试' : '访客导出太频繁（每分钟限 3 次），登录 Zalize 账号可享更高额度',
          code: 'rate',
        },
        429,
      )
    }

    let brand = true
    if (principal) {
      const ent = await resolveEffectiveEntitlements(c.env, principal)
      brand = !isPaidTier(ent.tier)
    }

    let out: RenderOutput | null = null
    try {
      out = await renderResume(c, {
        md: body.md,
        templateId: body.templateId,
        opts: sanitizePaperOptions(body.opts),
        photo: sanitizePhotoDataUrl(body.photo),
        type: body.type,
        brand,
        targetPages: body.targetPages ?? null,
      })
    } catch (e: any) {
      return c.json({ error: String(e?.message || '模板不可用'), code: 'template_error' }, 400)
    }

    if (!out) {
      return c.json({ error: '渲染服务暂不可用', code: 'render_failed', detail: (c as any).__render_err }, 502)
    }

    const rawName = String(body.name || 'resume').replace(/[\r\n"\\]/g, '').trim() || 'resume'
    const asciiFallback = rawName.replace(/[^\x20-\x7e]/g, '_').replace(/^[._]+$/, '') || 'resume'
    const encodedName = encodeURIComponent(rawName)
    return new Response(out.bytes.buffer as ArrayBuffer, {
      headers: {
        'content-type': body.type === 'png' ? 'image/png' : 'application/pdf',
        'content-disposition': `attachment; filename="${asciiFallback}.${body.type}"; filename*=UTF-8''${encodedName}.${body.type}`,
        'x-page-count': String(out.metrics.pageCount),
        'x-content-height': String(out.metrics.contentHeightPx),
        'x-overflow-px': String(out.metrics.overflowPx),
        'x-fits': String(out.metrics.fits),
      },
    })
  }
}
