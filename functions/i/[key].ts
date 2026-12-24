// GET / HEAD /i/:key — Cloudflare R2 同源图片短链直出（Edge Cache + 强安全头 + 永久不可变缓存）
import { buildMediaResponseHeaders, guessMediaContentType, MEDIA_KEY_RE } from '../_media'

interface MediaEnv {
  MEDIA?: R2Bucket
}

interface GlobalWithCaches {
  caches?: { default?: Cache }
}

function notFoundResp() {
  return new Response('Not found', {
    status: 404,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}

function etagMatches(ifNoneMatch: string | null, etag: string | null | undefined): boolean {
  if (!ifNoneMatch || !etag) return false
  const clean = (s: string) => s.trim().replace(/^W\//i, '').replace(/^"|"$/g, '')
  const target = clean(etag)
  return ifNoneMatch
    .split(',')
    .map(part => part.trim())
    .some(part => part === '*' || clean(part) === target)
}

function notModifiedResp(headers: Headers): Response {
  const h = new Headers()
  for (const k of ['etag', 'cache-control', 'x-content-type-options', 'content-security-policy', 'cross-origin-resource-policy']) {
    const v = headers.get(k)
    if (v) h.set(k, v)
  }
  return new Response(null, { status: 304, headers: h })
}

export const onRequestGet: PagesFunction<MediaEnv, 'key'> = async ctx => {
  const rawKey = Array.isArray(ctx.params.key) ? ctx.params.key[0] : String(ctx.params.key || '')
  if (!MEDIA_KEY_RE.test(rawKey)) return notFoundResp()
  const ifNoneMatch = ctx.request.headers.get('if-none-match')

  const edgeCache = (globalThis as unknown as GlobalWithCaches).caches?.default ?? null
  const cacheReq = new Request(new URL(`/i/${rawKey}`, ctx.request.url).toString())
  if (edgeCache) {
    const cached = await edgeCache.match(cacheReq).catch(() => undefined)
    if (cached) {
      if (etagMatches(ifNoneMatch, cached.headers.get('etag'))) {
        return notModifiedResp(cached.headers)
      }
      return cached
    }
  }

  if (!ctx.env.MEDIA) return notFoundResp()
  const obj = await ctx.env.MEDIA.get(rawKey)
  if (!obj) return notFoundResp()

  const contentType = obj.httpMetadata?.contentType || guessMediaContentType(rawKey)
  const headers = buildMediaResponseHeaders(contentType, obj.httpEtag)
  if (etagMatches(ifNoneMatch, headers.get('etag'))) {
    return notModifiedResp(headers)
  }
  const resp = new Response(obj.body, { status: 200, headers })
  if (edgeCache) {
    try {
      ctx.waitUntil(edgeCache.put(cacheReq, resp.clone()).catch(() => {}))
    } catch {}
  }
  return resp
}

export const onRequestHead: PagesFunction<MediaEnv, 'key'> = async ctx => {
  const rawKey = Array.isArray(ctx.params.key) ? ctx.params.key[0] : String(ctx.params.key || '')
  if (!MEDIA_KEY_RE.test(rawKey) || !ctx.env.MEDIA) return notFoundResp()
  const obj = await ctx.env.MEDIA.head(rawKey)
  if (!obj) return notFoundResp()
  const contentType = obj.httpMetadata?.contentType || guessMediaContentType(rawKey)
  const headers = buildMediaResponseHeaders(contentType, obj.httpEtag)
  headers.set('content-length', String(obj.size))
  return new Response(null, { status: 200, headers })
}
