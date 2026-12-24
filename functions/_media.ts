// Cloudflare R2 同源图床核心模块：二进制魔数校验（禁 SVG/HTML）、SHA-256 12 位十六进制内容寻址、安全响应头

export const MAX_MEDIA_BYTES = 2 * 1024 * 1024 // 2 MB
export const MEDIA_KEY_RE = /^[0-9a-f]{12,20}\.(?:webp|jpg|png|gif)$/
export const MEDIA_PATH_RE = /^\/i\/([0-9a-f]{12,20}\.(?:webp|jpg|png|gif))$/

export type MediaExt = 'webp' | 'jpg' | 'png' | 'gif'

export interface ValidatedImageMeta {
  ext: MediaExt
  contentType: string
}

const CONTENT_TYPE_BY_EXT: Readonly<Record<MediaExt, string>> = {
  webp: 'image/webp',
  jpg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
}

/** 通过真实文件头魔数校验位图格式（仅允许 WebP / JPEG / PNG / GIF，彻底阻止 SVG/HTML Stored XSS） */
export function validateImageBytes(bytes: Uint8Array): ValidatedImageMeta | null {
  if (!bytes || bytes.byteLength < 12 || bytes.byteLength > MAX_MEDIA_BYTES) return null

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: 'webp', contentType: 'image/webp' }
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: 'png', contentType: 'image/png' }
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', contentType: 'image/jpeg' }
  }

  // GIF87a / GIF89a
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return { ext: 'gif', contentType: 'image/gif' }
  }

  return null
}

const RASTER_DATA_URL_RE = /^data:image\/(?:webp|jpeg|jpg|png|gif);base64,([A-Za-z0-9+/=\s]+)$/i

export type DecodeDataUrlResult =
  | { ok: true; bytes: Uint8Array }
  | { ok: false; reason: 'too_large' | 'invalid' }

export function decodeRasterDataUrlDetailed(dataUrl: string): DecodeDataUrlResult {
  const m = RASTER_DATA_URL_RE.exec(String(dataUrl || '').trim())
  if (!m) return { ok: false, reason: 'invalid' }
  const b64 = m[1].replace(/\s+/g, '')
  if (b64.length > Math.ceil((MAX_MEDIA_BYTES * 4) / 3) + 64) {
    return { ok: false, reason: 'too_large' }
  }
  try {
    const bin = atob(b64)
    if (bin.length > MAX_MEDIA_BYTES) return { ok: false, reason: 'too_large' }
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return { ok: true, bytes }
  } catch {
    return { ok: false, reason: 'invalid' }
  }
}

export function decodeRasterDataUrl(dataUrl: string): Uint8Array | null {
  const res = decodeRasterDataUrlDetailed(dataUrl)
  return res.ok ? res.bytes : null
}

export async function computeMediaKey(bytes: Uint8Array, ext: MediaExt): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes.slice().buffer)
  const hex = Array.from(new Uint8Array(digest).slice(0, 6))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
  return `${hex}.${ext}`
}

export type StoreMediaResult =
  | { ok: true; key: string; path: string; contentType: string; bytes: number }
  | {
      ok: false
      status: 400 | 413 | 415
      code: 'validation_error' | 'payload_too_large' | 'unsupported_media_type'
      detail: string
    }

export async function storeMediaBuffer(
  bucket: R2Bucket,
  bytes: Uint8Array,
  meta: { scope: 'user' | 'guest'; userId?: string },
): Promise<StoreMediaResult> {
  if (!bytes || bytes.byteLength === 0) {
    return { ok: false, status: 400, code: 'validation_error', detail: '上传图片内容为空' }
  }
  if (bytes.byteLength > MAX_MEDIA_BYTES) {
    return { ok: false, status: 413, code: 'payload_too_large', detail: '单张图片体积不能超过 2MB' }
  }
  const info = validateImageBytes(bytes)
  if (!info) {
    return {
      ok: false,
      status: 415,
      code: 'unsupported_media_type',
      detail: '仅支持上传 WebP、JPEG、PNG 或 GIF 格式的位图图片',
    }
  }

  const key = await computeMediaKey(bytes, info.ext)
  const existing = typeof bucket.head === 'function' ? await bucket.head(key).catch(() => null) : null
  if (!existing) {
    await bucket.put(key, bytes, {
      httpMetadata: {
        contentType: info.contentType,
        cacheControl: 'public, max-age=31536000, immutable',
      },
      customMetadata: {
        scope: meta.scope,
        ...(meta.userId ? { userId: meta.userId } : {}),
      },
    })
  }

  return {
    ok: true,
    key,
    path: `/i/${key}`,
    contentType: info.contentType,
    bytes: bytes.byteLength,
  }
}

export function guessMediaContentType(key: string): string {
  const ext = key.slice(key.lastIndexOf('.') + 1).toLowerCase() as MediaExt
  return CONTENT_TYPE_BY_EXT[ext] || 'application/octet-stream'
}

export function buildMediaResponseHeaders(contentType: string, etag?: string): Headers {
  const headers = new Headers({
    'content-type': contentType,
    'cache-control': 'public, max-age=31536000, immutable',
    'x-content-type-options': 'nosniff',
    'content-security-policy': "default-src 'none'; sandbox",
    'cross-origin-resource-policy': 'cross-origin',
  })
  if (etag) headers.set('etag', etag)
  return headers
}
