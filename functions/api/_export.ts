// POST /api/export — 云原生安全渲染适配器（透传 X-Request-Id、复用 rateLimit、RFC 9457、零内部细节泄漏）
import { brandWatermarkText } from '../../shared/brand'
import { skinHref } from '../../shared/compose'
import { ExportBodySchema } from '../../shared/schemas'
import {
  buildPaperExtraCss,
  PAPER_DIMENSIONS,
  resolvePaperSize,
  type PaperOptions,
  type PaperSize,
} from '../../web/src/features/resume/renderContract'
import { resolveEffectiveEntitlements, resolvePrincipal } from '../_auth'
import { renderPaper, sanitizePaperOptions, sanitizePhotoDataUrl, templateSeed } from '../_paper'
import { isPaidTier } from '../_quota'
import { verifyTurnstileIfConfigured } from '../_turnstile'
import { rateLimit, rl429, safeWaitUntil, type ApiContext } from './_ctx'
import { logJson, problem, zodFieldErrors } from './_errors'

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

function buildRenderHtml(
  origin: string,
  paperHtml: string,
  style: string,
  brand: boolean,
  type: 'pdf' | 'png' = 'pdf',
  paperSize: PaperSize = 'a4',
  extraCss = '',
): string {
  const safeSkin = /^\/css\/style_[A-Za-z0-9_-]+\.css$/.test(style) ? style : ''
  const dim = PAPER_DIMENSIONS[paperSize]
  const watermarkStyle =
    type === 'png'
      ? "position:absolute;bottom:8px;right:18px;font-size:9px;color:#b0b0b0;font-family:'Noto Sans SC',sans-serif;letter-spacing:.5px;z-index:9999;pointer-events:none"
      : "position:fixed;bottom:4mm;right:10mm;font-size:9px;color:#b0b0b0;font-family:'Noto Sans SC',sans-serif;letter-spacing:.5px;z-index:9999;pointer-events:none"
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><base href="${origin}/"><title>resume</title>
<style>*{margin:0;padding:0;box-sizing:border-box}</style>
<link rel="stylesheet" href="/fonts/resume-fonts.css">
<link rel="stylesheet" href="/common.css">
${safeSkin ? `<link rel="stylesheet" href="${safeSkin}">` : ''}
<style>@page{size:${dim.cssPage} portrait;margin:34px 0 34px 0}@page :first{margin:0 0 34px 0}html,body{margin:0;padding:0;font-size:16px;background:#fff;position:relative;-webkit-print-color-adjust:exact;print-color-adjust:exact}.markdown-transform-html{--paper-width:${dim.widthPx}px;--paper-height:${dim.heightPx}px;--A4_width:${dim.widthPx}px;--A4_height:${dim.heightPx}px;--icon_height:1.05em;--super-link:#005ec4;width:${dim.widthPx}px;min-height:${dim.heightPx}px;margin:0 auto;box-shadow:none}@media print{.markdown-transform-html{padding-bottom:0 !important;min-height:0 !important}.markdown-transform-html h2,.markdown-transform-html h3,.markdown-transform-html .flex-layout{break-after:avoid;page-break-after:avoid}.markdown-transform-html li,.markdown-transform-html tr{break-inside:avoid;page-break-inside:avoid}}</style>
${extraCss ? `<style>${extraCss}</style>` : ''}
</head><body>
${paperHtml}
${brand ? `<div style="${watermarkStyle}">${brandWatermarkText(origin)}</div>` : ''}
</body></html>`
}

export async function renderWithMetrics(
  c: ApiContext,
  paperHtml: string,
  style: string,
  type: 'pdf' | 'png',
  brand = false,
  targetPages?: number | null,
  paperSize: PaperSize = 'a4',
  extraCss = '',
): Promise<RenderOutput | null> {
  const requestId = c.get('requestId') || c.req.header('x-request-id') || `req_${crypto.randomUUID()}`
  if (!c.env.RENDERER) {
    logJson('error', 'renderer_binding_missing', { requestId })
    return null
  }
  try {
    const origin = new URL(c.req.url).origin
    const html = buildRenderHtml(origin, paperHtml, style, brand, type, paperSize, extraCss)
    const r = await c.env.RENDERER.fetch('https://cvkit-render/render', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-request-id': requestId,
      },
      body: JSON.stringify({
        html,
        type,
        paperSize,
        width: PAPER_DIMENSIONS[paperSize].widthPx,
        targetPages: targetPages ?? null,
        fullPage: true,
        allowedOrigin: origin,
      }),
    })
    if (!r.ok) {
      logJson('error', 'renderer_upstream_error', {
        requestId,
        status: r.status,
        detail: (await r.text()).slice(0, 200),
      })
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
  } catch (e: unknown) {
    logJson('error', 'renderer_fetch_exception', { requestId, err: String(e).slice(0, 240) })
    return null
  }
}

export async function renderResume(
  c: ApiContext,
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
  const safeOpts = sanitizePaperOptions(input.opts)
  const paperSize = resolvePaperSize(safeOpts, seed)
  const paperHtml = renderPaper(
    input.md || '',
    seed,
    safeOpts,
    sanitizePhotoDataUrl(input.photo),
  )
  return renderWithMetrics(
    c,
    paperHtml,
    skinHref(input.templateId),
    input.type,
    input.brand,
    input.targetPages,
    paperSize,
    buildPaperExtraCss(safeOpts),
  )
}

export async function measureResume(
  c: ApiContext,
  input: {
    md: string
    templateId: string
    opts?: PaperOptions
    photo?: string
    targetPages?: number | null
  },
): Promise<RenderMetrics | null> {
  const requestId = c.get('requestId') || c.req.header('x-request-id') || `req_${crypto.randomUUID()}`
  if (!c.env.RENDERER) {
    logJson('error', 'renderer_binding_missing', { requestId })
    return null
  }
  try {
    const origin = new URL(c.req.url).origin
    const seed = await templateSeed(c.env, c.req.url, input.templateId)
    const safeOpts = sanitizePaperOptions(input.opts)
    const paperSize = resolvePaperSize(safeOpts, seed)
    const paperHtml = renderPaper(
      input.md || '',
      seed,
      safeOpts,
      sanitizePhotoDataUrl(input.photo),
    )
    const html = buildRenderHtml(
      origin,
      paperHtml,
      skinHref(input.templateId),
      false,
      'pdf',
      paperSize,
      buildPaperExtraCss(safeOpts),
    )
    const r = await c.env.RENDERER.fetch('https://cvkit-render/measure', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-request-id': requestId,
      },
      body: JSON.stringify({
        html,
        paperSize,
        width: PAPER_DIMENSIONS[paperSize].widthPx,
        targetPages: input.targetPages ?? null,
        allowedOrigin: origin,
      }),
    })
    if (!r.ok) {
      logJson('error', 'measure_upstream_error', {
        requestId,
        status: r.status,
        detail: (await r.text()).slice(0, 200),
      })
      return null
    }
    return (await r.json()) as RenderMetrics
  } catch (e: unknown) {
    logJson('error', 'measure_fetch_exception', { requestId, err: String(e).slice(0, 240) })
    return null
  }
}

export default function exportRoute() {
  return async (c: ApiContext) => {
    let rawBody: unknown
    try {
      rawBody = await c.req.json()
    } catch {
      return problem(c, 400, 'validation_error', '无效的 JSON 请求体')
    }

    const parsed = ExportBodySchema.safeParse(rawBody)
    if (!parsed.success) {
      return problem(c, 400, 'validation_error', '导出参数无效（仅支持 PDF 或 PNG）', {
        errors: zodFieldErrors(parsed.error),
      })
    }
    const body = parsed.data

    const principal = await resolvePrincipal(c.req.raw, c.env, {
      allowMcpToken: true,
      waitUntil: p => safeWaitUntil(c, p),
    })
    if (principal) {
      c.set('principal', principal)
      c.set('userId', principal.userId)
      if (!(await rateLimit(c, 'exp:u', 10))) return rl429(c)
    } else {
      const tsCheck = await verifyTurnstileIfConfigured(c.env, c.req.raw)
      if (!tsCheck.ok) {
        return problem(c, 403, 'forbidden', '请完成人机安全验证后再继续云端导出')
      }
      if (!(await rateLimit(c, 'exp:guest', 3))) {
        return rl429(c, '访客导出太频繁（每分钟限 3 次），登录账号可享更高额度')
      }
      if (!(await rateLimit(c, 'exp:guest:day', 30, 86_400))) {
        return rl429(c, '今日免登录云端导出次数已达上限（30 次/天），请登录账号或使用浏览器打印保存 PDF')
      }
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
    } catch {
      return problem(c, 400, 'validation_error', '模板不可用或不存在')
    }

    if (!out) {
      return problem(c, 502, 'render_failed', '渲染服务暂不可用，请稍后重试')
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
