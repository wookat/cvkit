// Cloudflare Pages 全局中间件：
// 1. 旧域名 codecv.zalize.com 永久 301/308 重定向至规范新域名 https://notecv.com
// 2. 私有工作台路由统一注入 X-Robots-Tag: noindex, nofollow，避免浪费爬虫预算
// 3. 公开 HTML 页面自动附带 Vary: Accept + llms.txt 发现头，并支持 Accept: text/markdown AI 原生内容协商
import { BRAND } from '../shared/brand'
import { htmlToAgentMarkdown, prefersMarkdown } from './_markdown'

const LEGACY_HOSTS = new Set(['codecv.zalize.com', 'www.codecv.zalize.com'])
const CANONICAL_ORIGIN = BRAND.defaultOrigin.replace(/\/+$/, '')

const NOINDEX_PREFIXES = [
  '/editor',
  '/resumes',
  '/progress',
  '/account',
  '/login',
  '/register',
  '/admin',
  '/live',
  '/builder',
]

export function isPrivateNoIndexPath(pathname: string): boolean {
  const clean = pathname.toLowerCase().replace(/\/+$/, '') || '/'
  return NOINDEX_PREFIXES.some(p => clean === p || clean.startsWith(`${p}/`))
}

export function buildLegacyRedirectResponse(request: Request): Response | null {
  let url: URL
  try {
    url = new URL(request.url)
  } catch {
    return null
  }
  const host = url.hostname.toLowerCase()
  if (!LEGACY_HOSTS.has(host)) return null

  const target = `${CANONICAL_ORIGIN}${url.pathname}${url.search}`
  const method = request.method.toUpperCase()
  const status = method === 'GET' || method === 'HEAD' ? 301 : 308

  return new Response(null, {
    status,
    headers: {
      location: target,
      'cache-control': status === 301 ? 'public, max-age=3600' : 'no-store',
      'x-robots-tag': 'noindex',
    },
  })
}

function appendVary(headers: Headers, token: string): void {
  const cur = headers.get('vary') || ''
  const tokens = cur
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
  if (!tokens.some(t => t.toLowerCase() === token.toLowerCase())) {
    tokens.push(token)
    headers.set('vary', tokens.join(', '))
  }
}

const SPA_GEO_PATHS = new Set(['/', '/zh', '/zh-tw', '/ja', '/ko', '/de', '/fr', '/templates', '/master', '/docs', '/community'])

export function shouldInjectGeoMeta(pathname: string): boolean {
  const clean = pathname.toLowerCase().replace(/\/+$/, '') || '/'
  if (SPA_GEO_PATHS.has(clean)) return true
  return clean.startsWith('/docs/') || clean.startsWith('/community/') || isPrivateNoIndexPath(clean)
}

export function readRequestCountry(request: Request): string {
  const hdr = (request.headers.get('cf-ipcountry') || '').trim().toUpperCase()
  const cfProp = ((request as Request & { cf?: { country?: unknown } }).cf?.country ?? '')
  const cc = hdr || (typeof cfProp === 'string' ? cfProp.trim().toUpperCase() : '')
  return /^[A-Z]{2}$/.test(cc) && cc !== 'XX' && cc !== 'T1' ? cc : ''
}

export function injectGeoCountryMeta(html: string, cc: string): string {
  if (!cc || html.includes('name="cvkit-country"')) return html
  return html.replace(/<head\b[^>]*>/i, m => `${m}\n    <meta name="cvkit-country" content="${cc}" />`)
}

export const onRequest: PagesFunction = async context => {
  const redirect = buildLegacyRedirectResponse(context.request)
  if (redirect) return redirect

  const res = await context.next()
  const url = new URL(context.request.url)
  const pathname = url.pathname

  // 跳过 API 与静态资源
  if (pathname.startsWith('/api/') || /\.(?:js|mjs|css|png|jpe?g|webp|svg|ico|woff2?|json|xml|txt|map|webmanifest)$/i.test(pathname)) {
    return res
  }

  const ct = res.headers.get('content-type') || ''
  const isHtml = ct.toLowerCase().includes('text/html') && res.status < 300
  const cfCountry = isHtml && shouldInjectGeoMeta(pathname) ? readRequestCountry(context.request) : ''

  // 私有工作台页面强制 noindex + private 缓存（同时透传区域 meta 供自动语言/纸张识别）
  if (isPrivateNoIndexPath(pathname)) {
    if (isHtml && cfCountry) {
      const body = injectGeoCountryMeta(await res.text(), cfCountry)
      const headers = new Headers(res.headers)
      headers.set('x-robots-tag', 'noindex, nofollow')
      headers.set('cache-control', 'private, no-cache, must-revalidate')
      headers.delete('content-length')
      return new Response(body, { status: res.status, headers })
    }
    const out = new Response(res.body, res)
    out.headers.set('x-robots-tag', 'noindex, nofollow')
    out.headers.set('cache-control', 'private, no-cache, must-revalidate')
    return out
  }

  if (!isHtml) {
    return res
  }

  // AI Agent / 搜索引擎带 Accept: text/markdown 请求公开页时，直接输出同源干净 Markdown
  if (context.request.method.toUpperCase() === 'GET' && prefersMarkdown(context.request)) {
    const html = await res.text()
    const { markdown, canonical, approxTokens } = htmlToAgentMarkdown(html, context.request.url)
    const headers = new Headers()
    headers.set('content-type', 'text/markdown; charset=utf-8')
    headers.set('vary', 'Accept')
    headers.set('link', `<${canonical}>; rel="canonical", <${url.origin}/llms.txt>; rel="describedby"; type="text/plain"`)
    headers.set('x-markdown-tokens', String(approxTokens))
    headers.set('x-content-type-options', 'nosniff')
    const cc = res.headers.get('cache-control')
    if (cc) headers.set('cache-control', cc)
    return new Response(markdown, { status: res.status, headers })
  }

  // 普通浏览器与 HTML 爬虫：补齐 Vary: Accept、llms.txt 发现头；对公开 SPA 壳按国家维度透传边缘国家码并保持 CDN 分国家缓存
  if (cfCountry) {
    const body = injectGeoCountryMeta(await res.text(), cfCountry)
    const headers = new Headers(res.headers)
    appendVary(headers, 'Accept')
    appendVary(headers, 'CF-IPCountry')
    if (!headers.has('link')) {
      headers.set('link', `<${url.origin}/llms.txt>; rel="describedby"; type="text/plain"`)
    }
    headers.set('cache-control', 'public, max-age=300, s-maxage=600')
    headers.delete('content-length')
    return new Response(body, { status: res.status, headers })
  }

  const out = new Response(res.body, res)
  appendVary(out.headers, 'Accept')
  if (!out.headers.has('link')) {
    out.headers.set('link', `<${url.origin}/llms.txt>; rel="describedby"; type="text/plain"`)
  }
  return out
}
