// cvkit-render 静态资产沙箱校验与边端 ASSETS 直出适配（避免无头 Chromium 经公网回源触发 WAF 403）

export const SAFE_DATA_ASSET_RE =
  /^data:(image\/(jpeg|jpg|png|webp|gif)|font\/(woff2|woff|ttf|otf));base64,/i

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
      u.pathname === '/iconfont.colors.css' ||
      u.pathname.startsWith('/css/') ||
      u.pathname.startsWith('/fonts/') ||
      u.pathname.startsWith('/images/')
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
): Promise<ChromiumAssetResponse | null> {
  if (!assets || !isAllowedAssetUrl(reqUrl, allowedOrigin)) return null
  if (reqUrl.startsWith('about:') || reqUrl.startsWith('data:')) return null
  try {
    const u = new URL(reqUrl)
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

// 限制 Workers 同时并发的 ASSETS 子请求数（<=4，避免超过 Workers 6 并发子请求上限导致字体分片超时）并去重同路径请求
export function createAssetLoader(
  assets: { fetch: (req: Request) => Promise<Response> } | undefined,
  allowedOrigin: string | null,
  maxConcurrency = 4,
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
    if (!assets || !isAllowedAssetUrl(reqUrl, allowedOrigin)) return Promise.resolve(null)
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
        return await fetchAssetForChromium(assets, reqUrl, allowedOrigin)
      } finally {
        release()
      }
    })()
    cache.set(key, task)
    return task
  }
}
