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

  // 私有工作台页面强制 noindex
  if (isPrivateNoIndexPath(pathname)) {
    const out = new Response(res.body, res)
    out.headers.set('x-robots-tag', 'noindex, nofollow')
    return out
  }

  const ct = res.headers.get('content-type') || ''
  if (!ct.toLowerCase().includes('text/html') || res.status >= 300) {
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

  // 普通浏览器与 HTML 爬虫：补齐 Vary: Accept 与 llms.txt 发现头
  const out = new Response(res.body, res)
  appendVary(out.headers, 'Accept')
  if (!out.headers.has('link')) {
    out.headers.set('link', `<${url.origin}/llms.txt>; rel="describedby"; type="text/plain"`)
  }
  return out
}
