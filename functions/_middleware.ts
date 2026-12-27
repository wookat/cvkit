// Cloudflare Pages 全局中间件：将旧域名 codecv.zalize.com 永久 301/308 重定向至规范新域名 https://notecv.com
import { BRAND } from '../shared/brand'

const LEGACY_HOSTS = new Set(['codecv.zalize.com', 'www.codecv.zalize.com'])
const CANONICAL_ORIGIN = BRAND.defaultOrigin.replace(/\/+$/, '')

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
  // GET / HEAD 使用标准 301 永久跳转集中搜索引擎权重；POST/PUT/PATCH/DELETE 使用 308 保留方法与请求体（兼容老 MCP 客户端）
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

export const onRequest: PagesFunction = async context => {
  const redirect = buildLegacyRedirectResponse(context.request)
  if (redirect) return redirect
  return context.next()
}
