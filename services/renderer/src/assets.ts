// cvkit-render 静态资产沙箱校验、边端 ASSETS 与 R2 MEDIA 直出适配（零公网回源，规避 WAF 403）

export const SAFE_DATA_ASSET_RE =
  /^data:(image\/(jpeg|jpg|png|webp|gif)|font\/(woff2|woff|ttf|otf));base64,/i

export const MEDIA_PATH_RE = /^\/i\/([0-9a-f]{12,20}\.(?:webp|jpg|png|gif))$/

export interface MediaBucketLike {
  get: (
    key: string,
  ) => Promise<{
    arrayBuffer: () => Promise<ArrayBuffer>
    httpMetadata?: { contentType?: string }
  } | null>
}

const MIME_BY_EXT: Readonly<Record<string, string>> = {
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

export function guessContentType(pathname: string): string {
  const lower = pathname.toLowerCase()
  const dot = lower.lastIndexOf('.')
  if (dot >= 0) {
    const mime = MIME_BY_EXT[lower.slice(dot)]
    if (mime) return mime
  }
  return 'application/octet-stream'
}

export function isAllowedAssetUrl(reqUrl: string, allowedOrigin: string | null): boolean {
  if (reqUrl.startsWith('about:')) {
    return true
  }
  if (reqUrl.startsWith('data:')) {
    return SAFE_DATA_ASSET_RE.test(reqUrl)
  }
  if (!allowedOrigin) return false
  try {
    const u = new URL(reqUrl)
    if (u.origin !== allowedOrigin) return false
    return (
      u.pathname === '/common.css' ||
      u.pathname.startsWith('/css/') ||
      u.pathname.startsWith('/fonts/') ||
      u.pathname.startsWith('/images/') ||
      MEDIA_PATH_RE.test(u.pathname)
    )
  } catch {
    return false
  }
}

export interface ChromiumAssetResponse {
  status: number
  contentType: string
  headers: Record<string, string>
  body: Uint8Array
}

export async function fetchAssetForChromium(
  assets: { fetch: (req: Request) => Promise<Response> } | undefined,
  reqUrl: string,
  allowedOrigin: string | null,
  media?: MediaBucketLike,
): Promise<ChromiumAssetResponse | null> {
  if (!isAllowedAssetUrl(reqUrl, allowedOrigin)) return null
  if (reqUrl.startsWith('about:') || reqUrl.startsWith('data:')) return null
  try {
    const u = new URL(reqUrl)
    const mediaMatch = MEDIA_PATH_RE.exec(u.pathname)
    if (mediaMatch) {
      if (!media) return null
      const obj = await media.get(mediaMatch[1])
      if (!obj) return null
      const body = new Uint8Array(await obj.arrayBuffer())
      return {
        status: 200,
        contentType: obj.httpMetadata?.contentType || guessContentType(u.pathname),
        headers: {
          'access-control-allow-origin': '*',
          'cache-control': 'public, max-age=31536000, immutable',
        },
        body,
      }
    }
    if (!assets) return null
    // 通过 Cloudflare Workers Static Assets 绑定直接边端内网读取，彻底规避公网回源与 WAF 拦截
    const resp = await assets.fetch(new Request(`https://assets.local${u.pathname}`))
    if (!resp.ok) return null
    const body = new Uint8Array(await resp.arrayBuffer())
    return {
      status: resp.status,
      contentType: resp.headers.get('content-type') || guessContentType(u.pathname),
      headers: {
        'access-control-allow-origin': '*',
        'cache-control': 'public, max-age=3600',
      },
      body,
    }
  } catch {
    return null
  }
}

// 限制 Workers 同时并发的 ASSETS / R2 子请求数（<=4，避免超过 Workers 6 并发子请求上限导致字体分片超时）并去重同路径请求
export function createAssetLoader(
  assets: { fetch: (req: Request) => Promise<Response> } | undefined,
  allowedOrigin: string | null,
  maxConcurrency = 4,
  media?: MediaBucketLike,
) {
  let active = 0
  const queue: Array<() => void> = []
  const cache = new Map<string, Promise<ChromiumAssetResponse | null>>()

  const acquire = (): Promise<void> =>
    active < maxConcurrency
      ? ((active += 1), Promise.resolve())
      : new Promise<void>((resolve) => {
          queue.push(() => {
            active += 1
            resolve()
          })
        })

  const release = () => {
    active = Math.max(0, active - 1)
    const next = queue.shift()
    if (next) next()
  }

  return (reqUrl: string): Promise<ChromiumAssetResponse | null> => {
    if ((!assets && !media) || !isAllowedAssetUrl(reqUrl, allowedOrigin)) return Promise.resolve(null)
    if (reqUrl.startsWith('about:') || reqUrl.startsWith('data:')) return Promise.resolve(null)
    let key: string
    try {
      key = new URL(reqUrl).pathname
    } catch {
      return Promise.resolve(null)
    }
    const existing = cache.get(key)
    if (existing) return existing
    const task = (async () => {
      await acquire()
      try {
        return await fetchAssetForChromium(assets, reqUrl, allowedOrigin, media)
      } finally {
        release()
      }
    })()
    cache.set(key, task)
    return task
  }
}
