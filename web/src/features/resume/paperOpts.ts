// 简历排版样式（paper_opts）安全序列化与反序列化，打通本地 / 云端 / MCP / 公开分享页
import type { AvatarConfig, AvatarShape, PaperOptions } from './renderContract'

const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const SAFE_FONT_FAMILY_RE = /^['"A-Za-z0-9\s,\-_]+$/
const AVATAR_SHAPES = new Set<AvatarShape>(['circle', 'square', 'round-square'])

export function sanitizeAvatarConfig(raw: unknown): AvatarConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const a = raw as Record<string, unknown>
  const out: AvatarConfig = {}
  if (a.hidden === true) out.hidden = true
  if (a.floating === true) out.floating = true
  if (typeof a.left === 'number' && Number.isFinite(a.left) && a.left >= 0 && a.left <= 750) {
    out.left = Math.round(a.left)
  }
  if (typeof a.top === 'number' && Number.isFinite(a.top) && a.top >= 0 && a.top <= 1080) {
    out.top = Math.round(a.top)
  }
  if (typeof a.width === 'number' && Number.isFinite(a.width) && a.width >= 48 && a.width <= 220) {
    out.width = Math.round(a.width)
  }
  if (typeof a.shape === 'string' && AVATAR_SHAPES.has(a.shape as AvatarShape)) {
    out.shape = a.shape as AvatarShape
  }
  return Object.keys(out).length ? out : undefined
}

export function sanitizeClientPaperOpts(raw: unknown): PaperOptions {
  if (!raw || typeof raw !== 'object') return {}
  const o = raw as Record<string, unknown>
  const out: PaperOptions = {}
  if (typeof o.color === 'string' && HEX_COLOR_RE.test(o.color.trim())) {
    out.color = o.color.trim()
  }
  if (typeof o.fontSize === 'number' && Number.isFinite(o.fontSize) && o.fontSize >= 8 && o.fontSize <= 24) {
    out.fontSize = o.fontSize
  }
  if (
    typeof o.lineHeight === 'number' &&
    Number.isFinite(o.lineHeight) &&
    o.lineHeight >= 1.0 &&
    o.lineHeight <= 2.5
  ) {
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
  const avatar = sanitizeAvatarConfig(o.avatar)
  if (avatar) out.avatar = avatar
  if (o.paperSize === 'a4' || o.paperSize === 'letter') {
    out.paperSize = o.paperSize
  }
  if (o.atsBlind === true) {
    out.atsBlind = true
  }
  return out
}

export function parseStoredPaperOpts(raw?: string | null): PaperOptions {
  if (!raw || typeof raw !== 'string') return {}
  try {
    return sanitizeClientPaperOpts(JSON.parse(raw))
  } catch {
    return {}
  }
}

export function serializePaperOpts(opts: PaperOptions): string {
  return JSON.stringify(sanitizeClientPaperOpts(opts))
}
