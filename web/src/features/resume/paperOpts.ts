// 简历排版样式（paper_opts）安全序列化与反序列化，打通本地 / 云端 / MCP / 公开分享页
import {
  ELEMENT_STYLE_KEYS,
  sanitizeCustomCss,
  type AvatarConfig,
  type AvatarShape,
  type ElementStyleKey,
  type ElementStyleOverride,
  type ImageAlign,
  type ImagePlacement,
  type ImageShadow,
  type InlineImageConfig,
  type PaperOptions,
} from './renderContract'

const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const SAFE_FONT_FAMILY_RE = /^['"A-Za-z0-9\s,\-_]+$/
const AVATAR_SHAPES = new Set<AvatarShape>(['circle', 'square', 'round-square'])
const IMAGE_SHADOWS = new Set<ImageShadow>(['none', 'soft', 'strong'])
const IMAGE_ALIGNS = new Set<ImageAlign>(['left', 'center', 'right'])
const IMAGE_PLACEMENTS = new Set<ImagePlacement>(['inline', 'floating', 'watermark'])
const SAFE_IMAGE_KEY_RE =
  /^(?:\/i\/[0-9a-f]{12,20}\.(?:webp|jpg|png|gif)|\/images\/(?:avatars\/)?[A-Za-z0-9_.-]+\.(?:svg|png|jpe?g|webp|gif)|data:[0-9a-f]{12}|https:\/\/[^\s"'<>]{4,240})#\d{1,3}$/i
const MAX_INLINE_IMAGE_CONFIGS = 24

function sanitizeBorderColor(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const s = raw.trim()
  if (s === 'accent') return 'accent'
  if (HEX_COLOR_RE.test(s)) return s
  return undefined
}

export function sanitizeAvatarConfig(raw: unknown): AvatarConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const a = raw as Record<string, unknown>
  const out: AvatarConfig = {}
  if (a.hidden === true) out.hidden = true
  if (a.floating === true) out.floating = true
  if (typeof a.left === 'number' && Number.isFinite(a.left) && a.left >= 0 && a.left <= 780) {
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
  if (
    typeof a.borderWidth === 'number' &&
    Number.isFinite(a.borderWidth) &&
    a.borderWidth >= 0 &&
    a.borderWidth <= 6
  ) {
    out.borderWidth = Math.round(a.borderWidth)
  }
  const bc = sanitizeBorderColor(a.borderColor)
  if (bc) out.borderColor = bc
  if (typeof a.shadow === 'string' && IMAGE_SHADOWS.has(a.shadow as ImageShadow)) {
    out.shadow = a.shadow as ImageShadow
  }
  return Object.keys(out).length ? out : undefined
}

export function sanitizeInlineImageConfig(raw: unknown): InlineImageConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const rec = raw as Record<string, unknown>
  const out: InlineImageConfig = {}
  if (typeof rec.width === 'number' && Number.isFinite(rec.width) && rec.width >= 40 && rec.width <= 720) {
    out.width = Math.round(rec.width)
  }
  if (typeof rec.align === 'string' && IMAGE_ALIGNS.has(rec.align as ImageAlign)) {
    out.align = rec.align as ImageAlign
  }
  if (typeof rec.placement === 'string' && IMAGE_PLACEMENTS.has(rec.placement as ImagePlacement)) {
    out.placement = rec.placement as ImagePlacement
  }
  if (typeof rec.left === 'number' && Number.isFinite(rec.left) && rec.left >= 0 && rec.left <= 780) {
    out.left = Math.round(rec.left)
  }
  if (typeof rec.top === 'number' && Number.isFinite(rec.top) && rec.top >= 0 && rec.top <= 3300) {
    out.top = Math.round(rec.top)
  }
  if (typeof rec.opacity === 'number' && Number.isFinite(rec.opacity) && rec.opacity >= 0.05 && rec.opacity <= 1) {
    out.opacity = Number(rec.opacity.toFixed(2))
  }
  if (typeof rec.radius === 'number' && Number.isFinite(rec.radius) && rec.radius >= 0 && rec.radius <= 32) {
    out.radius = Math.round(rec.radius)
  }
  if (
    typeof rec.borderWidth === 'number' &&
    Number.isFinite(rec.borderWidth) &&
    rec.borderWidth >= 0 &&
    rec.borderWidth <= 4
  ) {
    out.borderWidth = Math.round(rec.borderWidth)
  }
  const bc = sanitizeBorderColor(rec.borderColor)
  if (bc) out.borderColor = bc
  if (typeof rec.shadow === 'string' && IMAGE_SHADOWS.has(rec.shadow as ImageShadow)) {
    out.shadow = rec.shadow as ImageShadow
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
  if (o.images && typeof o.images === 'object' && !Array.isArray(o.images)) {
    const cleanImgs: Record<string, InlineImageConfig> = {}
    let count = 0
    for (const [key, val] of Object.entries(o.images as Record<string, unknown>)) {
      if (count >= MAX_INLINE_IMAGE_CONFIGS) break
      const k = key.trim()
      if (!k || k.length > 160 || !SAFE_IMAGE_KEY_RE.test(k)) continue
      const cfg = sanitizeInlineImageConfig(val)
      if (cfg) {
        cleanImgs[k] = cfg
        count++
      }
    }
    if (count > 0) out.images = cleanImgs
  }
  if (o.paperSize === 'a4' || o.paperSize === 'letter') {
    out.paperSize = o.paperSize
  }
  if (o.paperView === 'paged' || o.paperView === 'stitched' || o.paperView === 'infinite') {
    out.paperView = o.paperView
  }
  if (o.atsBlind === true) {
    out.atsBlind = true
  }
  if (typeof o.marginY === 'number' && Number.isFinite(o.marginY) && o.marginY >= 12 && o.marginY <= 72) {
    out.marginY = Math.round(o.marginY)
  }
  if (typeof o.marginX === 'number' && Number.isFinite(o.marginX) && o.marginX >= 16 && o.marginX <= 72) {
    out.marginX = Math.round(o.marginX)
  }
  if (
    typeof o.letterSpacing === 'number' &&
    Number.isFinite(o.letterSpacing) &&
    o.letterSpacing >= -1 &&
    o.letterSpacing <= 4
  ) {
    out.letterSpacing = Number(o.letterSpacing.toFixed(2))
  }
  if (
    typeof o.paragraphGap === 'number' &&
    Number.isFinite(o.paragraphGap) &&
    o.paragraphGap >= 0 &&
    o.paragraphGap <= 24
  ) {
    out.paragraphGap = Math.round(o.paragraphGap)
  }
  if (
    typeof o.moduleGap === 'number' &&
    Number.isFinite(o.moduleGap) &&
    o.moduleGap >= 0 &&
    o.moduleGap <= 36
  ) {
    out.moduleGap = Math.round(o.moduleGap)
  }
  if (o.justify === true) {
    out.justify = true
  }
  if (o.elementStyles && typeof o.elementStyles === 'object') {
    const rawMap = o.elementStyles as Record<string, unknown>
    const cleanMap: Partial<Record<ElementStyleKey, ElementStyleOverride>> = {}
    for (const key of ELEMENT_STYLE_KEYS) {
      const entry = rawMap[key]
      if (!entry || typeof entry !== 'object') continue
      const rec = entry as Record<string, unknown>
      const ov: ElementStyleOverride = {}
      if (typeof rec.mt === 'number' && Number.isFinite(rec.mt) && rec.mt >= -12 && rec.mt <= 64) {
        ov.mt = Math.round(rec.mt)
      }
      if (typeof rec.mb === 'number' && Number.isFinite(rec.mb) && rec.mb >= -12 && rec.mb <= 64) {
        ov.mb = Math.round(rec.mb)
      }
      if (typeof rec.fs === 'number' && Number.isFinite(rec.fs) && rec.fs >= 9 && rec.fs <= 36) {
        ov.fs = Number(rec.fs.toFixed(1))
      }
      if (typeof rec.ls === 'number' && Number.isFinite(rec.ls) && rec.ls >= -1 && rec.ls <= 4) {
        ov.ls = Number(rec.ls.toFixed(2))
      }
      if (Object.keys(ov).length > 0) cleanMap[key] = ov
    }
    if (Object.keys(cleanMap).length > 0) out.elementStyles = cleanMap
  }
  const safeCss = sanitizeCustomCss(o.customCss)
  if (safeCss) out.customCss = safeCss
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
