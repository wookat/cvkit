// cvkit-render — 无状态云原生渲染与排版测量 Worker（仅通过 Service Binding 被 cvkit Pages 调用）
// 安全沙箱：禁用页面 JS 执行，所有同源 CSS/字体/图片通过 Worker 边端 ASSETS 绑定直出，零公网回源。
import puppeteer from '@cloudflare/puppeteer'
import { createAssetLoader, isAllowedAssetUrl } from './assets'

export interface Env {
  BROWSER: Fetcher
  ASSETS?: Fetcher
  MEDIA?: R2Bucket
}

const PAPER_SPEC = {
  a4: { width: 794, height: 1123, format: 'A4' as const },
  letter: { width: 816, height: 1056, format: 'Letter' as const },
}

export interface RunningHeaderConfig {
  enabled?: boolean
  left?: string
  right?: string
  hideFirstPage?: boolean
  pageNumbers?: 'none' | 'x-of-y' | 'plain'
}

interface RenderBody {
  html: string
  type?: 'pdf' | 'png'
  paperSize?: 'a4' | 'letter'
  targetPages?: number | null
  width?: number
  fullPage?: boolean
  allowedOrigin?: string
  runningHeader?: RunningHeaderConfig
}

function escapeHeaderHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/[\r\n\t\x00-\x1f\x7f]+/g, ' ')
    .trim()
    .slice(0, 120)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function buildPuppeteerHeaderFooter(cfg?: RunningHeaderConfig): {
  displayHeaderFooter: boolean
  headerTemplate?: string
  footerTemplate?: string
} {
  if (!cfg?.enabled) return { displayHeaderFooter: false }
  const left = escapeHeaderHtml(cfg.left)
  const right = escapeHeaderHtml(cfg.right)
  const pn = cfg.pageNumbers ?? 'none'
  const headerTemplate =
    left || right
      ? `<div style="width:100%;font-size:9px;color:#64748b;font-family:-apple-system,'Inter','Noto Sans SC',sans-serif;padding:0 36px;display:flex;justify-content:space-between;align-items:center;box-sizing:border-box;"><span>${left}</span><span>${right}</span></div>`
      : '<span></span>'
  const footerInner =
    pn === 'x-of-y'
      ? '<span><span class="pageNumber"></span> / <span class="totalPages"></span></span>'
      : pn === 'plain'
        ? '<span class="pageNumber"></span>'
        : ''
  const footerTemplate = footerInner
    ? `<div style="width:100%;font-size:9px;color:#64748b;font-family:-apple-system,'Inter','Noto Sans SC',sans-serif;padding:0 36px;display:flex;justify-content:flex-end;align-items:center;box-sizing:border-box;">${footerInner}</div>`
    : '<span></span>'
  return {
    displayHeaderFooter: true,
    headerTemplate,
    footerTemplate,
  }
}

function logJson(level: 'info' | 'error', event: string, extra: Record<string, unknown> = {}) {
  const fn = level === 'error' ? console.error : console.log
  fn(JSON.stringify({ service: 'cvkit-render', level, event, ts: Date.now(), ...extra }))
}

function jsonResp(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

function inferAllowedOrigin(body: RenderBody): string | null {
  const raw = body.allowedOrigin || body.html.match(/<base\s+href="(https?:\/\/[^"]+)"/i)?.[1]
  if (!raw) return null
  try {
    return new URL(raw).origin
  } catch {
    return null
  }
}

async function measureDom(page: any, pageHeightPx: number, targetPages?: number | null) {
  const metrics = await page.evaluate(() => {
    const paper = (document.querySelector('.markdown-transform-html') || document.body) as HTMLElement
    const rect = paper.getBoundingClientRect()
    const scrollH = Math.ceil(Math.max(paper.scrollHeight, rect.height, document.body.scrollHeight))
    const sectionHeights = Array.from(paper.querySelectorAll('.resume-module')).map((el) => {
      const h2 = el.querySelector('h2')
      return {
        title: (h2?.textContent || '').trim().slice(0, 40),
        heightPx: Math.ceil(el.getBoundingClientRect().height),
      }
    })
    return { contentHeightPx: scrollH, sectionHeights }
  })

  const pageCount = Math.max(1, Math.ceil((metrics.contentHeightPx - 4) / pageHeightPx))
  const target = typeof targetPages === 'number' && targetPages >= 1 ? Math.round(targetPages) : null
  const overflowPx = target ? metrics.contentHeightPx - target * pageHeightPx : 0

  return {
    pageCount,
    contentHeightPx: metrics.contentHeightPx,
    targetPages: target,
    overflowPx,
    fits: target ? metrics.contentHeightPx <= target * pageHeightPx + 4 : true,
    sectionHeights: metrics.sectionHeights,
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url)

    if (url.pathname === '/health') {
      return jsonResp({ ok: true, service: 'cvkit-render', ts: Date.now() })
    }

    if (req.method !== 'POST' || (url.pathname !== '/render' && url.pathname !== '/measure')) {
      return jsonResp({ error: 'not found' }, 404)
    }

    let body: RenderBody
    try {
      body = (await req.json()) as RenderBody
    } catch {
      return jsonResp({ error: 'invalid json' }, 400)
    }

    if (!body?.html || typeof body.html !== 'string') {
      return jsonResp({ error: 'missing html' }, 400)
    }

    const paper = body.paperSize === 'letter' ? PAPER_SPEC.letter : PAPER_SPEC.a4
    const width = Math.min(1600, Math.max(320, Number(body.width) || paper.width))
    const allowedOrigin = inferAllowedOrigin(body)
    const requestId = req.headers.get('x-request-id') || undefined
    const t0 = Date.now()
    let browser: any = null

    try {
      browser = await puppeteer.launch(env.BROWSER)
      const page = await browser.newPage()
      await page.setJavaScriptEnabled(false)
      await page.setRequestInterception(true)
      const loadAsset = createAssetLoader(env.ASSETS, allowedOrigin, 4, env.MEDIA)
      let assetHits = 0
      let assetMisses = 0
      page.on('request', async (intercepted: any) => {
        try {
          const reqUrl = String(intercepted.url() || '')
          if (!isAllowedAssetUrl(reqUrl, allowedOrigin)) {
            await intercepted.abort('blockedbyclient')
            return
          }
          if (reqUrl.startsWith('about:') || reqUrl.startsWith('data:')) {
            await intercepted.continue()
            return
          }
          if (env.ASSETS || env.MEDIA) {
            const asset = await loadAsset(reqUrl)
            if (asset) {
              assetHits += 1
              await intercepted.respond(asset)
              return
            }
            assetMisses += 1
            await intercepted.abort('failed')
            return
          }
          await intercepted.continue()
        } catch {
          try {
            await intercepted.abort('failed')
          } catch {}
        }
      })

      await page.setViewport({ width, height: paper.height, deviceScaleFactor: 2 })
      // 使用确定性 load + 原生 document.fonts.ready（禁用页面 JS 时严禁在 page.evaluate 内依赖 setTimeout / requestAnimationFrame）
      await page.setContent(body.html, { waitUntil: 'load', timeout: 15000 })
      await Promise.race([
        page.evaluate(() => document.fonts?.ready),
        new Promise<void>((res) => setTimeout(res, 8000)),
      ])

      const metrics = await measureDom(page, paper.height, body.targetPages)

      if (url.pathname === '/measure') {
        logJson('info', 'measure_ok', { requestId, durationMs: Date.now() - t0, pageCount: metrics.pageCount, overflowPx: metrics.overflowPx })
        return jsonResp(metrics)
      }

      const type = body.type === 'png' ? 'png' : 'pdf'
      let outBytes: Uint8Array
      let contentType: string

      if (type === 'png') {
        const clipHeight = body.fullPage === false ? paper.height : Math.max(paper.height, metrics.contentHeightPx)
        const shot = await page.screenshot({
          type: 'png',
          clip: { x: 0, y: 0, width, height: Math.min(clipHeight, paper.height * 6) },
        })
        outBytes = shot instanceof Uint8Array ? shot : new Uint8Array(shot as ArrayBuffer)
        contentType = 'image/png'
      } else {
        const useRunningHeader =
          Boolean(body.runningHeader?.enabled) &&
          (metrics.pageCount >= 2 || body.runningHeader?.hideFirstPage === false)
        const hf = useRunningHeader
          ? buildPuppeteerHeaderFooter(body.runningHeader)
          : { displayHeaderFooter: false }
        const pdf = await page.pdf({
          format: paper.format,
          printBackground: true,
          margin: hf.displayHeaderFooter
            ? { top: '34px', right: '0px', bottom: '34px', left: '0px' }
            : { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
          preferCSSPageSize: true,
          ...(hf.displayHeaderFooter
            ? {
                displayHeaderFooter: true,
                headerTemplate: hf.headerTemplate,
                footerTemplate: hf.footerTemplate,
              }
            : {}),
        })
        outBytes = pdf instanceof Uint8Array ? pdf : new Uint8Array(pdf as ArrayBuffer)
        contentType = 'application/pdf'
      }

      logJson('info', 'render_ok', {
        requestId,
        type,
        bytes: outBytes.byteLength,
        durationMs: Date.now() - t0,
        pageCount: metrics.pageCount,
        overflowPx: metrics.overflowPx,
        assetHits,
        assetMisses,
      })

      return new Response(outBytes.slice().buffer, {
        status: 200,
        headers: {
          'content-type': contentType,
          'x-page-count': String(metrics.pageCount),
          'x-content-height': String(metrics.contentHeightPx),
          'x-overflow-px': String(metrics.overflowPx),
          'x-fits': String(metrics.fits),
          'x-target-pages': metrics.targetPages ? String(metrics.targetPages) : '',
        },
      })
    } catch (err: any) {
      logJson('error', 'render_error', { requestId, path: url.pathname, err: String(err?.message || err).slice(0, 300) })
      return jsonResp({ error: 'render failed', detail: String(err?.message || err).slice(0, 200) }, 502)
    } finally {
      if (browser) {
        try { await browser.close() } catch {}
      }
    }
  },
}
