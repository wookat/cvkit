// POST /api/export — 云原生渲染服务适配器（经 Cloudflare Service Binding 调用 cvkit-render Worker）
// 架构见 docs/RENDER_REDESIGN.md：零 VPS、零 Tunnel，同时返回真实排版页数指标。

interface RenderEnv {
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

async function buildSelfContainedHtml(
  c: any,
  contentHtml: string,
  style: string,
  brand: boolean,
  fullPaper: boolean,
): Promise<string> {
  const env = c.env as RenderEnv
  const origin = new URL(c.req.url).origin
  const fetchAsset = async (u: string) => {
    const path = new URL(u).pathname
    if (env.ASSETS) {
      const r = await env.ASSETS.fetch(new Request(origin + path)).catch(() => null as any)
      if (r && r.ok) return r
    }
    return fetch(u)
  }
  const [skinCss, fontCss, iconCss] = await Promise.all([
    inlineCssRecursive(style || '', origin, fetchAsset),
    inlineCssRecursive('/fonts/export-fonts.css', origin, fetchAsset),
    inlineCssRecursive('/fonts/iconfont.css', origin, fetchAsset),
  ])
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>resume</title>
<style>*{margin:0;padding:0;box-sizing:border-box}</style>
<style>${fontCss}${iconCss}${skinCss}</style>
<style>@page{size:A4;margin:0}body{margin:0;padding:0;font-size:16px}.markdown-transform-html{width:210mm;min-height:297mm;margin:0 auto;box-shadow:none}</style>
</head><body>
${fullPaper ? contentHtml : `<div class="markdown-transform-html jufe">${contentHtml || ''}</div>`}
${brand ? `<div style="position:fixed;bottom:6mm;right:10mm;font-size:9px;color:#b0b0b0;font-family:'Noto Sans SC',sans-serif;letter-spacing:.5px">由 cvkit 制作 · codecv.zalize.com</div>` : ''}
</body></html>`
}

export async function renderWithMetrics(
  c: any,
  contentHtml: string,
  style: string,
  type: 'pdf' | 'png',
  brand = false,
  fullPaper = false,
  targetPages?: number | null,
): Promise<RenderOutput | null> {
  const env = c.env as RenderEnv
  if (!env.RENDERER) {
    ;(c as any).__render_err = 'renderer_binding_missing'
    return null
  }
  try {
    const html = await buildSelfContainedHtml(c, contentHtml, style, brand, fullPaper)
    const r = await env.RENDERER.fetch('https://cvkit-render/render', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ html, type, targetPages: targetPages ?? null, fullPage: true }),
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

export async function measurePaper(
  c: any,
  contentHtml: string,
  style: string,
  targetPages?: number | null,
  fullPaper = true,
): Promise<RenderMetrics | null> {
  const env = c.env as RenderEnv
  if (!env.RENDERER) {
    ;(c as any).__render_err = 'renderer_binding_missing'
    return null
  }
  try {
    const html = await buildSelfContainedHtml(c, contentHtml, style, false, fullPaper)
    const r = await env.RENDERER.fetch('https://cvkit-render/measure', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ html, targetPages: targetPages ?? null }),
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

export async function renderSelfContained(
  c: any,
  contentHtml: string,
  style: string,
  type: 'pdf' | 'png' | 'docx',
  brand = false,
  fullPaper = false,
  targetPages?: number | null,
): Promise<Uint8Array | null> {
  if (type === 'docx') {
    ;(c as any).__render_err = 'docx_not_implemented'
    return null
  }
  const out = await renderWithMetrics(c, contentHtml, style, type, brand, fullPaper, targetPages)
  return out ? out.bytes : null
}

export default function exportRoute() {
  return async (c: any) => {
    const { content, style, name, type, fullPaper, targetPages } = await c.req.json()
    const k = `rl:exp:${c.get('userId') || c.req.header('cf-connecting-ip') || 'anon'}`
    const n = Number((await c.env.UPSTASH_KV.get(k)) || 0) + 1
    await c.env.UPSTASH_KV.put(k, String(n), { expirationTtl: 60 })
    if (n > 10) return c.json({ error: '操作太频繁，请稍后再试', code: 'rate' }, 429)

    if (type === 'docx') {
      return c.json({ error: '服务端 DOCX 转换暂未启用，请先导出 PDF 或 PNG', code: 'docx_unsupported' }, 501)
    }

    let brand = true
    try {
      const u: any = await c.env.DB.prepare('SELECT vip_expire FROM users WHERE username=?').bind(c.get('userId')).first()
      if (u && Number(u.vip_expire || 0) > Date.now()) brand = false
    } catch {}

    const kind = type === 'png' ? 'png' : 'pdf'
    const out = await renderWithMetrics(c, content || '', style || '', kind, brand, fullPaper === true, targetPages)
    if (!out) {
      return c.json({ error: '渲染服务暂不可用', code: 'render_failed', detail: (c as any).__render_err }, 502)
    }

    return new Response(out.bytes.buffer as ArrayBuffer, {
      headers: {
        'content-type': kind === 'png' ? 'image/png' : 'application/pdf',
        'content-disposition': `attachment; filename="${encodeURIComponent(name || 'resume')}.${kind}"`,
        'x-page-count': String(out.metrics.pageCount),
        'x-content-height': String(out.metrics.contentHeightPx),
        'x-overflow-px': String(out.metrics.overflowPx),
        'x-fits': String(out.metrics.fits),
      },
    })
  }
}

type FetcherFn = (u: string) => Promise<Response | null>

async function inlineCssRecursive(href: string, origin: string, fetcher: FetcherFn, depth = 0): Promise<string> {
  if (depth > 4 || !href) return ''
  const abs = href.startsWith('http') ? href : origin + (href.startsWith('/') ? href : '/' + href)
  const res = await fetcher(abs)
  if (!res || !res.ok) return ''
  const base = abs.slice(0, abs.lastIndexOf('/') + 1)
  let css = await res.text()

  const imports = [...css.matchAll(/@import\s+(?:url\()?['"]?([^'")]+)['"]?\)?\s*;/g)]
  for (const m of imports) {
    const sub = await inlineCssRecursive(new URL(m[1], base).href, origin, fetcher, depth + 1)
    css = css.replace(m[0], sub)
  }

  const urls = [...css.matchAll(/url\((?!['"]?data:)['"]?([^'")]+)['"]?\)/g)]
  for (const m of urls) {
    const u = new URL(m[1], base).href
    try {
      const r2 = await fetcher(u)
      if (!r2 || !r2.ok) continue
      const buf = await r2.arrayBuffer()
      if (buf.byteLength > 2e6) continue
      const mime = u.match(/\.woff2(\?|$)/i) ? 'font/woff2'
        : u.match(/\.woff(\?|$)/i) ? 'font/woff'
        : u.match(/\.(ttf|otf)(\?|$)/i) ? 'font/truetype'
        : u.match(/\.svg(\?|$)/i) ? 'image/svg+xml'
        : u.match(/\.png(\?|$)/i) ? 'image/png'
        : u.match(/\.jpe?g(\?|$)/i) ? 'image/jpeg'
        : 'application/octet-stream'
      css = css.replace(m[0], `url(data:${mime};base64,${b64(buf)})`)
    } catch {}
  }
  return css
}

function b64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
