import { parseHTML } from 'linkedom/worker'
import { createResumePaper, type PaperOptions, type TemplateSeed } from '../web/src/features/resume/renderContract'

const PHOTO_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/
const MAX_PHOTO_CHARS = 512_000
const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const SAFE_FONT_FAMILY_RE = /^['"A-Za-z0-9\s,\-_]+$/

export function sanitizePhotoDataUrl(photo?: string): string {
  if (!photo || typeof photo !== 'string') return ''
  const trimmed = photo.trim()
  if (trimmed.length > MAX_PHOTO_CHARS) return ''
  return PHOTO_DATA_URL_RE.test(trimmed) ? trimmed : ''
}

export function sanitizePaperOptions(raw?: unknown): PaperOptions {
  if (!raw || typeof raw !== 'object') return {}
  const o = raw as Record<string, unknown>
  const out: PaperOptions = {}
  if (typeof o.color === 'string' && HEX_COLOR_RE.test(o.color.trim())) {
    out.color = o.color.trim()
  }
  if (typeof o.fontSize === 'number' && Number.isFinite(o.fontSize) && o.fontSize >= 8 && o.fontSize <= 24) {
    out.fontSize = o.fontSize
  }
  if (typeof o.lineHeight === 'number' && Number.isFinite(o.lineHeight) && o.lineHeight >= 1.0 && o.lineHeight <= 2.5) {
    out.lineHeight = o.lineHeight
  }
  if (
    typeof o.fontFamily === 'string' &&
    o.fontFamily.trim().length > 0 &&
    o.fontFamily.trim().length <= 120 &&
    SAFE_FONT_FAMILY_RE.test(o.fontFamily.trim())
  ) {
    out.fontFamily = o.fontFamily.trim()
  }
  return out
}

export async function templateSeed(
  env: { ASSETS?: { fetch: (r: Request) => Promise<Response> } },
  requestUrl: string,
  templateId: string,
): Promise<TemplateSeed> {
  const id = templateId.replace(/^cv-/, '')
  if (!env.ASSETS) throw new Error('ASSETS binding unavailable')
  const r = await env.ASSETS.fetch(new Request(new URL(`/seeds/tpl/${encodeURIComponent(id)}.json`, requestUrl)))
  if (!r.ok) throw new Error(`Template ${id} unavailable: ${r.status}`)
  return r.json() as Promise<TemplateSeed>
}

export function renderPaper(
  markdown: string,
  seed: TemplateSeed,
  opts: PaperOptions = {},
  photo = '',
): string {
  const { document } = parseHTML('<!doctype html><html><body></body></html>')
  const safeOpts = sanitizePaperOptions(opts)
  const safePhoto = sanitizePhotoDataUrl(photo)
  return createResumePaper(markdown, seed, safeOpts, safePhoto, document as unknown as Document).outerHTML
}
