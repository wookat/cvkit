import { parseHTML } from 'linkedom/worker'
import { sanitizeClientPaperOpts } from '../web/src/features/resume/paperOpts'
import { createResumePaper, type PaperOptions, type TemplateSeed } from '../web/src/features/resume/renderContract'
import { MEDIA_PATH_RE } from './_media'

const PHOTO_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/
const LOCAL_IMAGE_PATH_RE = /^\/images\/(?:avatars\/)?[A-Za-z0-9_.-]+\.(?:svg|png|jpe?g|webp|gif)$/i
const MAX_PHOTO_CHARS = 512_000

export function sanitizePhotoDataUrl(photo?: string): string {
  if (!photo || typeof photo !== 'string') return ''
  const trimmed = photo.trim()
  if (!trimmed || trimmed.length > MAX_PHOTO_CHARS || trimmed.includes('..')) return ''
  if (MEDIA_PATH_RE.test(trimmed) || LOCAL_IMAGE_PATH_RE.test(trimmed)) return trimmed
  return PHOTO_DATA_URL_RE.test(trimmed) ? trimmed : ''
}

export const sanitizePhotoSrc = sanitizePhotoDataUrl

export function sanitizePaperOptions(raw?: unknown): PaperOptions {
  return sanitizeClientPaperOpts(raw)
}

export const PLAIN_MASTER_SEED: TemplateSeed = {
  primaryColor: '#18181B',
  font: 'Noto Sans SC',
  defaultPaper: 'a4',
}

export async function templateSeed(
  env: { ASSETS?: { fetch: (r: Request) => Promise<Response> } },
  requestUrl: string,
  templateId: string,
): Promise<TemplateSeed> {
  const id = templateId.replace(/^cv-/, '')
  if (id === 'plain') return PLAIN_MASTER_SEED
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
