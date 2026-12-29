import { convertResumeDOM } from '../../../../shared/mth/render'
import { canonicalImageKey, isAvatarImageRef, normalizeCanonicalImageSrc } from './imageMarkdown'

export type AvatarShape = 'circle' | 'square' | 'round-square'
export type PaperSize = 'a4' | 'letter'
export type PaperViewMode = 'paged' | 'stitched' | 'infinite'
export type ImageShadow = 'none' | 'soft' | 'strong'
export type ImageAlign = 'left' | 'center' | 'right'
export type ImagePlacement = 'inline' | 'floating' | 'watermark'
export type RunningHeaderPageNumbers = 'none' | 'x-of-y' | 'plain'

export interface RunningHeaderConfig {
  enabled?: boolean
  left?: string
  right?: string
  hideFirstPage?: boolean
  pageNumbers?: RunningHeaderPageNumbers
}

export function sanitizeRunningHeaderText(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(/[\r\n\t\x00-\x1f\x7f]+/g, ' ').trim().slice(0, 120)
}

export function formatRunningPageNumber(
  mode: RunningHeaderPageNumbers | undefined,
  pageNum: number,
  totalPages: number,
): string {
  if (mode === 'x-of-y') return `${pageNum} / ${totalPages}`
  if (mode === 'plain') return `${pageNum}`
  return ''
}

function escapeCssContentString(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

export function buildRunningHeaderPageCss(
  cfg: RunningHeaderConfig | undefined,
  cssPage: string,
): string {
  if (!cfg?.enabled) {
    return `@page{size:${cssPage} portrait;margin:34px 0 34px 0}@page :first{margin:0 0 34px 0}`
  }
  const left = sanitizeRunningHeaderText(cfg.left)
  const right = sanitizeRunningHeaderText(cfg.right)
  const pn = cfg.pageNumbers ?? 'none'
  const marginBoxes: string[] = []
  if (left) {
    marginBoxes.push(
      `@top-left{content:"${escapeCssContentString(left)}";font-size:9px;color:#64748b;padding-left:36px;vertical-align:bottom;padding-bottom:8px}`,
    )
  }
  if (right) {
    marginBoxes.push(
      `@top-right{content:"${escapeCssContentString(right)}";font-size:9px;color:#64748b;padding-right:36px;vertical-align:bottom;padding-bottom:8px}`,
    )
  }
  if (pn === 'x-of-y') {
    marginBoxes.push(
      `@bottom-right{content:counter(page) " / " counter(pages);font-size:9px;color:#64748b;padding-right:36px;vertical-align:top;padding-top:8px}`,
    )
  } else if (pn === 'plain') {
    marginBoxes.push(
      `@bottom-right{content:counter(page);font-size:9px;color:#64748b;padding-right:36px;vertical-align:top;padding-top:8px}`,
    )
  }
  const firstPageRule =
    cfg.hideFirstPage !== false
      ? '@page :first{margin:0 0 34px 0;@top-left{content:none}@top-right{content:none}@bottom-right{content:none}}'
      : '@page :first{margin:34px 0 34px 0}'
  return `@page{size:${cssPage} portrait;margin:34px 0 34px 0;${marginBoxes.join('')}}${firstPageRule}`
}

export function resolvePaperViewMode(opts?: Pick<PaperOptions, 'paperView' | 'showPages'>): PaperViewMode {
  if (opts?.paperView === 'paged' || opts?.paperView === 'stitched' || opts?.paperView === 'infinite') {
    return opts.paperView
  }
  if (opts?.showPages === false) return 'infinite'
  return 'paged'
}

/** 简历纸张内头像与正文图片的可选阴影预设（仅作用于简历纸张内 <img> 内联样式，绝不触碰工作台 UI） */
export const IMAGE_SHADOW_CSS: Readonly<Record<ImageShadow, string>> = {
  none: 'none',
  soft: '0 4px 14px rgba(15, 23, 42, 0.14)',
  strong: '0 10px 26px rgba(15, 23, 42, 0.24)',
}

export const DEFAULT_INLINE_IMAGE_WIDTH = 160
export const DEFAULT_WATERMARK_OPACITY = 0.14

export const PAPER_DIMENSIONS: Readonly<
  Record<
    PaperSize,
    {
      widthPx: number
      heightPx: number
      cssPage: string
      pdfFormat: 'A4' | 'Letter'
      label: string
      dimLabel: string
    }
  >
> = {
  a4: {
    widthPx: 794,
    heightPx: 1123,
    cssPage: 'A4',
    pdfFormat: 'A4',
    label: 'A4',
    dimLabel: '210 × 297 mm',
  },
  letter: {
    widthPx: 816,
    heightPx: 1056,
    cssPage: 'Letter',
    pdfFormat: 'Letter',
    label: 'US Letter',
    dimLabel: '8.5 × 11 in',
  },
}

export interface AvatarConfig {
  hidden?: boolean
  floating?: boolean
  left?: number
  top?: number
  width?: number
  shape?: AvatarShape
  borderWidth?: number
  borderColor?: string
  shadow?: ImageShadow
}

export interface InlineImageConfig {
  width?: number
  align?: ImageAlign
  placement?: ImagePlacement
  left?: number
  top?: number
  opacity?: number
  radius?: number
  borderWidth?: number
  borderColor?: string
  shadow?: ImageShadow
}

export const ELEMENT_STYLE_KEYS = [
  'h1',
  'h2',
  'module',
  'flex',
  'flexItem',
  'p',
  'li',
  'ul',
  'strong',
  'a',
] as const

export type ElementStyleKey = (typeof ELEMENT_STYLE_KEYS)[number]

export interface ElementStyleOverride {
  mt?: number
  mb?: number
  fs?: number
  ls?: number
}

export interface ElementStyleSpec {
  key: ElementStyleKey
  selector: string
  zh: string
  en: string
  tagHint: string
}

export const ELEMENT_STYLE_SPECS: readonly ElementStyleSpec[] = [
  { key: 'h1', selector: 'h1', zh: '姓名主标题', en: 'Name Heading', tagHint: 'H1' },
  { key: 'h2', selector: 'h2', zh: '章节大标题', en: 'Section Title', tagHint: 'H2' },
  { key: 'module', selector: '.resume-module', zh: '模块外间距', en: 'Section Block', tagHint: '模块' },
  { key: 'flex', selector: '.flex-layout', zh: '经历标题行', en: 'Multi-Col Row', tagHint: '多栏' },
  { key: 'flexItem', selector: '.flex-layout-item', zh: '多栏单列', en: 'Column Cell', tagHint: '单列' },
  { key: 'p', selector: 'p', zh: '正文段落', en: 'Paragraph', tagHint: '段落' },
  { key: 'li', selector: 'li', zh: '列表要点', en: 'Bullet Item', tagHint: '要点' },
  { key: 'ul', selector: 'ul', zh: '列表整体', en: 'Bullet List', tagHint: '列表' },
  { key: 'strong', selector: 'strong', zh: '加粗关键词', en: 'Bold Text', tagHint: '加粗' },
  { key: 'a', selector: 'a', zh: '超链接文字', en: 'Hyperlink', tagHint: '链接' },
]

export interface InspectedElementInfo {
  present: boolean
  mt: number
  mb: number
  fs: number
  ls: number
}

export const CURATED_RESUME_FONTS: ReadonlyArray<{
  value: string
  zh: string
  en: string
  group: 'zh' | 'ja' | 'ko' | 'latin'
}> = [
  { value: "'Noto Sans SC', sans-serif", zh: '思源黑体（现代无衬线）', en: 'Noto Sans SC (Chinese Sans)', group: 'zh' },
  { value: "'Noto Serif SC', serif", zh: '思源宋体（人文衬线）', en: 'Noto Serif SC (Chinese Serif)', group: 'zh' },
  { value: "'PingFang SC', 'Noto Sans SC', sans-serif", zh: '苹方黑体（清爽商务）', en: 'PingFang SC (Clean Sans)', group: 'zh' },
  { value: "'Microsoft YaHei', 'Noto Sans SC', sans-serif", zh: '微软雅黑（通用办公）', en: 'Microsoft YaHei (Office)', group: 'zh' },
  { value: "'KaiTi', 'STKaiti', 'Noto Serif SC', serif", zh: '楷体（学术温润）', en: 'KaiTi (Academic Script)', group: 'zh' },
  { value: "'FangSong', 'STFangsong', 'Noto Serif SC', serif", zh: '仿宋（公文体制）', en: 'FangSong (Formal Print)', group: 'zh' },
  {
    value: "'Noto Sans JP', 'Hiragino Kaku Gothic ProN', 'Yu Gothic', 'Meiryo', sans-serif",
    zh: 'Noto Sans JP（日语ゴシック）',
    en: 'Noto Sans JP (日本語ゴシック)',
    group: 'ja',
  },
  {
    value: "'Noto Serif JP', 'Hiragino Mincho ProN', 'Yu Mincho', serif",
    zh: 'Noto Serif JP（日语明朝）',
    en: 'Noto Serif JP (日本語明朝)',
    group: 'ja',
  },
  {
    value: "'Pretendard', 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif",
    zh: 'Pretendard / Noto Sans KR（韩语黑体）',
    en: 'Pretendard / Noto Sans KR (한국어 고딕)',
    group: 'ko',
  },
  {
    value: "'Noto Serif KR', 'Batang', serif",
    zh: 'Noto Serif KR（韩语明朝）',
    en: 'Noto Serif KR (한국어 명조)',
    group: 'ko',
  },
  { value: "'Inter', -apple-system, 'Noto Sans SC', sans-serif", zh: 'Inter（硅谷科技英文）', en: 'Inter (Modern Tech Sans)', group: 'latin' },
  { value: "Arial, 'Helvetica Neue', 'Noto Sans SC', sans-serif", zh: 'Helvetica / Arial（外企通用）', en: 'Helvetica / Arial (ATS Sans)', group: 'latin' },
  { value: "Georgia, 'Times New Roman', 'Noto Serif SC', serif", zh: 'Georgia / Times（金融咨询衬线）', en: 'Georgia / Times (Finance Serif)', group: 'latin' },
  { value: "'Nunito', 'Noto Sans SC', sans-serif", zh: 'Nunito 圆体（设计轻量）', en: 'Nunito (Rounded Sans)', group: 'latin' },
]

export function getOrderedResumeFonts(locale: string) {
  const preferred: 'zh' | 'ja' | 'ko' | 'latin' =
    locale === 'ja' ? 'ja' : locale === 'ko' ? 'ko' : locale === 'zh' || locale === 'zh-TW' ? 'zh' : 'latin'
  return [
    ...CURATED_RESUME_FONTS.filter(f => f.group === preferred),
    ...CURATED_RESUME_FONTS.filter(f => f.group !== preferred),
  ]
}

export type PaperOptions = {
  zoom?: number
  fontSize?: number
  lineHeight?: number
  color?: string
  showPages?: boolean
  paperView?: PaperViewMode
  fontFamily?: string
  avatar?: AvatarConfig
  images?: Record<string, InlineImageConfig>
  paperSize?: PaperSize
  atsBlind?: boolean
  marginY?: number
  marginX?: number
  letterSpacing?: number
  paragraphGap?: number
  moduleGap?: number
  justify?: boolean
  elementStyles?: Partial<Record<ElementStyleKey, ElementStyleOverride>>
  customCss?: string
  runningHeader?: RunningHeaderConfig
}

export const MAX_CUSTOM_CSS_CHARS = 3000

const FORBIDDEN_CSS_VALUE_RE =
  /(?:(?:url|image-set|-webkit-image-set|image|cross-fade|src|expression)\s*\(|(?:javascript|vbscript|https?|data|file|ftp)\s*:|\/\/|-moz-binding|behavior\s*:|@import|@charset|@namespace|@font-face|\/\*|\*\/|\\|<|>)/i
const SAFE_CSS_PROP_RE = /^(?:--[a-z0-9_-]+|[a-z-]+)$/i

function hasBalancedQuotesAndParens(s: string): boolean {
  let quote: '"' | "'" | null = null
  let parenDepth = 0
  let bracketDepth = 0
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (quote) {
      if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
    } else if (ch === '(') {
      parenDepth++
    } else if (ch === ')') {
      parenDepth--
      if (parenDepth < 0) return false
    } else if (ch === '[') {
      bracketDepth++
    } else if (ch === ']') {
      bracketDepth--
      if (bracketDepth < 0) return false
    }
  }
  return quote === null && parenDepth === 0 && bracketDepth === 0
}

/** 清洗自定义 CSS：循环剥离注释与残留 /* *\/、反斜杠转义、HTML 标签、@import/url()/image-set()/脚本表达式，防止 XSS 与 SSRF */
export function sanitizeCustomCss(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  let s = raw.replace(/<\/?style[^>]*>/gi, '')
  let prev = ''
  while (s !== prev) {
    prev = s
    s = s.replace(/\/\*[\s\S]*?\*\//g, '')
  }
  const stripped = s
    .replace(/\/\*|\*\//g, '')
    .replace(/\\/g, '')
    .replace(/[<>]/g, '')
    .trim()
  if (!stripped) return undefined
  // Strip top-level @import / @charset / @namespace / @font-face statements safely
  const noAtImports = stripped
    .replace(/@(?:import|charset|namespace)\b[^;]*;?/gi, '')
    .replace(/@font-face\s*\{[^}]*\}/gi, '')
    .trim()
  if (!noAtImports) return undefined
  return noAtImports.slice(0, MAX_CUSTOM_CSS_CHARS)
}

function sanitizeDeclarations(body: string): string {
  const safeParts: string[] = []
  for (const rawDecl of body.split(';')) {
    const decl = rawDecl.trim()
    if (!decl) continue
    const colon = decl.indexOf(':')
    if (colon <= 0) continue
    const prop = decl.slice(0, colon).trim()
    const val = decl.slice(colon + 1).trim()
    if (!prop || !val) continue
    if (!SAFE_CSS_PROP_RE.test(prop)) continue
    if (/^position$/i.test(prop) && /\bfixed\b/i.test(val)) continue
    if (FORBIDDEN_CSS_VALUE_RE.test(val) || /[{}]/.test(val)) continue
    if (!hasBalancedQuotesAndParens(val)) continue
    safeParts.push(`${prop}:${val}`)
  }
  return safeParts.join(';')
}

function scopeSelectorList(rawSel: string): string {
  const parts = rawSel
    .split(',')
    .map(s => s.trim())
    .filter(
      s =>
        s.length > 0 &&
        !/[{}<>@;\\]/.test(s) &&
        !s.includes('/*') &&
        !s.includes('*/') &&
        hasBalancedQuotesAndParens(s),
    )
  const scoped: string[] = []
  for (const sel of parts) {
    if (/^(?:html|body|:root|:host)$/i.test(sel)) {
      scoped.push('.markdown-transform-html.jufe')
    } else if (/^\.markdown-transform-html(?:\.jufe)?(?=$|[\s.:#[>+~])/.test(sel)) {
      scoped.push(sel.replace(/^\.markdown-transform-html(?:\.jufe)?/, '.markdown-transform-html.jufe'))
    } else {
      scoped.push(`.markdown-transform-html.jufe ${sel}`)
    }
  }
  return scoped.join(',')
}

/** 将清洗后的自定义 CSS 严格限定到 .markdown-transform-html.jufe 作用域内，绝不污染外层工作台 */
export function scopeCustomCss(rawCss: string): string {
  const clean = sanitizeCustomCss(rawCss)
  if (!clean) return ''
  const out: string[] = []
  let i = 0
  const len = clean.length

  while (i < len) {
    while (i < len && /\s/.test(clean[i])) i++
    if (i >= len) break

    if (clean[i] === '@') {
      // Only allow safe @media print { ... } blocks
      const openIdx = clean.indexOf('{', i)
      if (openIdx < 0) break
      const header = clean.slice(i, openIdx).trim()
      let depth = 1
      let j = openIdx + 1
      while (j < len && depth > 0) {
        if (clean[j] === '{') depth++
        else if (clean[j] === '}') depth--
        j++
      }
      const inner = clean.slice(openIdx + 1, j - 1)
      if (/^@media\s+print$/i.test(header)) {
        const innerScoped = scopeCustomCss(inner)
        if (innerScoped) out.push(`@media print{${innerScoped}}`)
      }
      i = j
      continue
    }

    const openIdx = clean.indexOf('{', i)
    if (openIdx < 0) break
    const closeIdx = clean.indexOf('}', openIdx + 1)
    if (closeIdx < 0) break

    const rawSel = clean.slice(i, openIdx).trim()
    const rawBody = clean.slice(openIdx + 1, closeIdx)
    const scopedSel = scopeSelectorList(rawSel)
    const safeDecls = sanitizeDeclarations(rawBody)
    if (scopedSel && safeDecls) {
      out.push(`${scopedSel}{${safeDecls}}`)
    }
    i = closeIdx + 1
  }

  return out.join('\n')
}

/** 生成附加排版 CSS（字间距 + 段/模块间距 + 两端对齐 + 逐元素间距/字号/字距微调 + 作用域自定义 CSS），预览 / 打印 / 云端 PDF / 公开页四端同构 */
export function buildPaperExtraCss(opts?: PaperOptions): string {
  if (!opts) return ''
  const rules: string[] = []

  if (
    typeof opts.letterSpacing === 'number' &&
    Number.isFinite(opts.letterSpacing) &&
    opts.letterSpacing >= -1 &&
    opts.letterSpacing <= 4
  ) {
    rules.push(`.markdown-transform-html.jufe{letter-spacing:${Number(opts.letterSpacing.toFixed(2))}px}`)
  }

  if (
    typeof opts.paragraphGap === 'number' &&
    Number.isFinite(opts.paragraphGap) &&
    opts.paragraphGap >= 0 &&
    opts.paragraphGap <= 24
  ) {
    const gap = Math.round(opts.paragraphGap)
    rules.push(
      `.markdown-transform-html.jufe > p,.markdown-transform-html.jufe .resume-module > p,.markdown-transform-html.jufe li{margin-top:${gap}px;margin-bottom:${gap}px}`,
    )
  }

  if (
    typeof opts.moduleGap === 'number' &&
    Number.isFinite(opts.moduleGap) &&
    opts.moduleGap >= 0 &&
    opts.moduleGap <= 36
  ) {
    const gap = Math.round(opts.moduleGap)
    rules.push(
      `.markdown-transform-html.jufe .resume-module{margin-top:${gap}px;margin-bottom:${gap}px}`,
      '.markdown-transform-html.jufe .resume-module > h2{margin-top:0}',
    )
  }

  if (opts.justify === true) {
    rules.push('.markdown-transform-html.jufe p,.markdown-transform-html.jufe li{text-align:justify;text-justify:inter-ideograph}')
  }

  if (opts.elementStyles) {
    for (const spec of ELEMENT_STYLE_SPECS) {
      const ov = opts.elementStyles[spec.key]
      if (!ov) continue
      const decls: string[] = []
      if (typeof ov.mt === 'number' && Number.isFinite(ov.mt) && ov.mt >= -12 && ov.mt <= 64) {
        decls.push(`margin-top:${Math.round(ov.mt)}px`)
      }
      if (typeof ov.mb === 'number' && Number.isFinite(ov.mb) && ov.mb >= -12 && ov.mb <= 64) {
        decls.push(`margin-bottom:${Math.round(ov.mb)}px`)
      }
      if (typeof ov.fs === 'number' && Number.isFinite(ov.fs) && ov.fs >= 9 && ov.fs <= 36) {
        decls.push(`font-size:${Number(ov.fs.toFixed(1))}px`)
      }
      if (typeof ov.ls === 'number' && Number.isFinite(ov.ls) && ov.ls >= -1 && ov.ls <= 4) {
        decls.push(`letter-spacing:${Number(ov.ls.toFixed(2))}px`)
      }
      if (decls.length > 0) {
        rules.push(`.markdown-transform-html.jufe ${spec.selector}{${decls.join(';')}}`)
      }
    }
  }

  if (opts.images && Object.values(opts.images).some(cfg => cfg?.placement === 'watermark')) {
    rules.push(
      '.markdown-transform-html.jufe[data-has-watermark="1"] > :not([data-cv-layer="watermark"]):not([data-cv-avatar="1"]):not([data-cv-layer="floating"]){position:relative;z-index:1}',
    )
  }

  if (opts.customCss) {
    const scoped = scopeCustomCss(opts.customCss)
    if (scoped) rules.push(scoped)
  }

  return rules.join('\n')
}

export type TemplateSeed = {
  slug?: string
  content?: string
  primaryColor?: string
  primaryBgColor?: string
  font?: string
  lineHeight?: number
  defaultPaper?: PaperSize
  avatar?: {
    top: number | string
    left: number | string
    type?: string
    url?: string
    width?: number | string
  } | null
}

export function resolvePaperSize(opts?: PaperOptions, seed?: TemplateSeed): PaperSize {
  if (opts?.paperSize === 'letter' || opts?.paperSize === 'a4') return opts.paperSize
  if (seed?.defaultPaper === 'letter') return 'letter'
  return 'a4'
}

export const AVATAR_RADII: Readonly<Record<string, string>> = {
  circle: '50%',
  square: '0',
  'round-square': '10px',
  radius: '10px',
  banner: '999px',
}

export const DEFAULT_FLOATING_AVATAR = {
  left: 656,
  top: 28,
  width: 92,
  shape: 'round-square' as AvatarShape,
}

export function normalizeAvatarShape(raw?: string): AvatarShape {
  if (raw === 'circle') return 'circle'
  if (raw === 'round-square' || raw === 'radius') return 'round-square'
  return 'square'
}

export function normalizeAvatarUrl(raw?: string): string {
  const s = (raw || '').trim()
  if (!s) return ''
  return s === 'avatar.jpg' ? '/images/avatar-placeholder.svg' : s
}

export function findInlineAvatarImg(paper: ParentNode): HTMLImageElement | null {
  const imgs = Array.from(paper.querySelectorAll('img'))
  for (const img of imgs) {
    const alt = img.getAttribute('alt') || ''
    const src = img.getAttribute('src') || ''
    if (isAvatarImageRef(alt, src)) {
      return img as HTMLImageElement
    }
  }
  return null
}

function cleanupEmptyAvatarWrappers(parent: HTMLElement | null) {
  let cur = parent
  while (cur) {
    const isRemovable =
      cur.tagName === 'P' || cur.classList.contains('flex-layout-item') || cur.classList.contains('flex-item')
    if (!isRemovable) break
    if (cur.textContent?.trim() || cur.querySelector('img, svg, i, a, table, hr')) break
    const next = cur.parentElement
    cur.remove()
    cur = next
  }
}

export function applyAvatarToPaper(
  paper: HTMLElement,
  seed: TemplateSeed = {},
  opts: PaperOptions = {},
  photo = '',
  owner: Document = document,
): HTMLImageElement | null {
  const cfg = opts.avatar
  const inlineAvatar = findInlineAvatarImg(paper)
  const cleanPhoto = normalizeAvatarUrl(photo)
  const seedUrl = normalizeAvatarUrl(seed.avatar?.url)

  if (cfg?.hidden || opts.atsBlind) {
    if (inlineAvatar) {
      const parent = inlineAvatar.parentElement
      inlineAvatar.remove()
      cleanupEmptyAvatarWrappers(parent)
    }
    return null
  }

  let img: HTMLImageElement | null = null
  let isFloating = false

  if (inlineAvatar) {
    img = inlineAvatar
    if (cleanPhoto) {
      img.setAttribute('src', cleanPhoto)
    } else if (img.getAttribute('src') === 'avatar.jpg') {
      img.setAttribute('src', '/images/avatar-placeholder.svg')
    }

    if (cfg?.floating) {
      const parent = img.parentElement
      paper.appendChild(img)
      cleanupEmptyAvatarWrappers(parent)
      isFloating = true
    }
  } else if (seed.avatar && (cleanPhoto || seedUrl)) {
    img = owner.createElement('img')
    img.setAttribute('alt', '个人头像')
    img.setAttribute('src', cleanPhoto || seedUrl)
    paper.appendChild(img)
    isFloating = true
  } else if (cleanPhoto) {
    img = owner.createElement('img')
    img.setAttribute('alt', '个人头像')
    img.setAttribute('src', cleanPhoto)
    paper.appendChild(img)
    isFloating = true
  }

  if (!img) return null

  img.setAttribute('data-cv-avatar', '1')

  const seedRadius = seed.avatar ? AVATAR_RADII[seed.avatar.type || 'square'] || '0' : undefined
  const activeShape = cfg?.shape
  const effectiveRadius = activeShape ? AVATAR_RADII[activeShape] : seedRadius

  if (isFloating) {
    const baseTop = seed.avatar ? Number(seed.avatar.top) || 0 : DEFAULT_FLOATING_AVATAR.top
    const baseLeft = seed.avatar ? Number(seed.avatar.left) || 0 : DEFAULT_FLOATING_AVATAR.left
    const top = typeof cfg?.top === 'number' ? Math.round(cfg.top) : baseTop
    const left = typeof cfg?.left === 'number' ? Math.round(cfg.left) : baseLeft
    const rawW =
      typeof cfg?.width === 'number'
        ? Math.round(cfg.width)
        : seed.avatar?.width !== undefined
          ? Number(seed.avatar.width)
          : undefined

    img.style.position = 'absolute'
    img.style.top = `${top}px`
    img.style.left = `${left}px`
    img.style.zIndex = '3'
    img.style.margin = '0'
    img.style.objectFit = 'cover'
    img.style.objectPosition = 'center 20%'
    if (effectiveRadius !== undefined) {
      img.style.borderRadius = effectiveRadius
    } else if (!seed.avatar) {
      img.style.borderRadius = AVATAR_RADII[DEFAULT_FLOATING_AVATAR.shape]
    }
    const resolvedShape =
      activeShape || (seed.avatar ? normalizeAvatarShape(seed.avatar.type) : DEFAULT_FLOATING_AVATAR.shape)
    if (rawW && Number.isFinite(rawW)) {
      img.style.width = `${rawW}px`
      img.style.height = resolvedShape === 'circle' ? `${rawW}px` : `${Math.round(rawW * 1.25)}px`
    } else if (resolvedShape === 'circle') {
      const w = seed.avatar ? 98 : DEFAULT_FLOATING_AVATAR.width
      img.style.width = `${w}px`
      img.style.height = `${w}px`
    } else if (!seed.avatar) {
      const w = DEFAULT_FLOATING_AVATAR.width
      img.style.width = `${w}px`
      img.style.height = `${Math.round(w * 1.25)}px`
    }
  } else {
    if (activeShape) {
      img.style.borderRadius = AVATAR_RADII[activeShape]
    }
    if (typeof cfg?.width === 'number') {
      const w = Math.round(cfg.width)
      img.style.width = `${w}px`
      img.style.height = activeShape === 'circle' ? `${w}px` : `${Math.round(w * 1.25)}px`
      img.style.objectFit = 'cover'
    img.style.objectPosition = 'center 20%'
    } else if (activeShape === 'circle') {
      img.style.height = '98px'
      img.style.objectFit = 'cover'
    img.style.objectPosition = 'center 20%'
    }
  }

  if (typeof cfg?.borderWidth === 'number' && cfg.borderWidth > 0) {
    const bw = Math.round(cfg.borderWidth)
    const bc = resolveImageBorderColor(cfg.borderColor)
    img.style.border = `${bw}px solid ${bc}`
  }
  if (cfg?.shadow && cfg.shadow !== 'none') {
    img.style.boxShadow = IMAGE_SHADOW_CSS[cfg.shadow]
  }

  return img
}

export function resolveImageBorderColor(raw?: string): string {
  const s = String(raw || '').trim()
  if (!s || s === 'accent') return 'var(--markdown-primary-bg-color)'
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s)) return s
  return 'var(--markdown-primary-bg-color)'
}

/** 四端同构正文图片与底层水印排版引擎（预览 / 打印 / 云端 PDF·PNG / 公开页 100% 同步；不误伤模板自带 /images/*.svg 校徽） */
export function applyInlineImagesToPaper(
  paper: HTMLElement,
  _seed: TemplateSeed = {},
  opts: PaperOptions = {},
): HTMLImageElement[] {
  const imgs = Array.from(paper.querySelectorAll('img')).filter(el => {
    if (el.getAttribute('data-cv-avatar') === '1') return false
    const alt = el.getAttribute('alt') || ''
    const src = el.getAttribute('src') || ''
    return !isAvatarImageRef(alt, src)
  }) as HTMLImageElement[]

  const counts = new Map<string, number>()
  let hasWatermark = false

  for (const img of imgs) {
    const rawSrc = (img.getAttribute('src') || '').trim()
    const canon = normalizeCanonicalImageSrc(rawSrc)
    const occ = counts.get(canon) ?? 0
    counts.set(canon, occ + 1)
    const key = canonicalImageKey(rawSrc, occ)

    img.setAttribute('data-cv-img-key', key)
    img.setAttribute('data-cv-img-occ', String(occ))

    const cfg = opts.images?.[key]
    const isManagedAsset =
      rawSrc.startsWith('/i/') || rawSrc.startsWith('data:') || /^https?:\/\//i.test(rawSrc)
    const placement: ImagePlacement = cfg?.placement ?? 'inline'
    img.setAttribute('data-cv-layer', placement)

    if (!cfg && !isManagedAsset) {
      // 保留模板内置装饰/校徽（如 29.json 的 /images/school-badge-placeholder.svg）原有皮肤样式
      continue
    }

    const widthPx = typeof cfg?.width === 'number' ? Math.round(cfg.width) : DEFAULT_INLINE_IMAGE_WIDTH
    img.style.width = `${widthPx}px`
    img.style.height = 'auto'
    img.style.maxWidth = '100%'
    if (typeof cfg?.width !== 'number' && placement === 'inline') {
      // 未手工指定宽度的正文上传图自动约束最大高度，防止竖长截图或大比例 SVG 撑爆整页
      img.style.maxHeight = '200px'
      img.style.objectFit = 'contain'
    } else {
      img.style.maxHeight = ''
    }

    if (typeof cfg?.radius === 'number' && cfg.radius > 0) {
      img.style.borderRadius = `${Math.round(cfg.radius)}px`
    }
    if (typeof cfg?.borderWidth === 'number' && cfg.borderWidth > 0) {
      img.style.border = `${Math.round(cfg.borderWidth)}px solid ${resolveImageBorderColor(cfg.borderColor)}`
    }
    if (cfg?.shadow && cfg.shadow !== 'none') {
      img.style.boxShadow = IMAGE_SHADOW_CSS[cfg.shadow]
    }

    if (placement === 'watermark') {
      hasWatermark = true
      const parent = img.parentElement
      if (parent && parent !== paper) {
        paper.appendChild(img)
        cleanupEmptyAvatarWrappers(parent)
      }
      const left = typeof cfg?.left === 'number' ? Math.round(cfg.left) : 220
      const top = typeof cfg?.top === 'number' ? Math.round(cfg.top) : 320
      const opacity = typeof cfg?.opacity === 'number' ? cfg.opacity : DEFAULT_WATERMARK_OPACITY
      img.style.position = 'absolute'
      img.style.left = `${left}px`
      img.style.top = `${top}px`
      img.style.zIndex = '0'
      img.style.margin = '0'
      img.style.opacity = String(opacity)
      img.style.pointerEvents = 'none'
      img.style.userSelect = 'none'
    } else if (placement === 'floating') {
      const parent = img.parentElement
      if (parent && parent !== paper) {
        paper.appendChild(img)
        cleanupEmptyAvatarWrappers(parent)
      }
      const left = typeof cfg?.left === 'number' ? Math.round(cfg.left) : 520
      const top = typeof cfg?.top === 'number' ? Math.round(cfg.top) : 120
      img.style.position = 'absolute'
      img.style.left = `${left}px`
      img.style.top = `${top}px`
      img.style.zIndex = '4'
      img.style.margin = '0'
      if (typeof cfg?.opacity === 'number') {
        img.style.opacity = String(cfg.opacity)
      }
    } else {
      const align: ImageAlign = cfg?.align ?? 'center'
      img.style.display = 'block'
      img.style.marginTop = '8px'
      img.style.marginBottom = '8px'
      img.style.marginLeft = align === 'left' ? '0px' : 'auto'
      img.style.marginRight = align === 'right' ? '0px' : 'auto'
      if (typeof cfg?.opacity === 'number') {
        img.style.opacity = String(cfg.opacity)
      }
    }
  }

  if (hasWatermark) {
    paper.setAttribute('data-has-watermark', '1')
  } else {
    paper.removeAttribute('data-has-watermark')
  }

  return imgs
}

export const PAPER_RESET = `
:host{display:block;color:#000;font-family:'Noto Sans SC',sans-serif;font-size:16px;line-height:normal}
*{margin:0;padding:0;box-sizing:border-box}
.markdown-transform-html{--A4_width:794px;--A4_height:1123px;--icon_height:1.3rem;--super-link:#4572e3;min-height:var(--paper-height,1123px)}
`

export function paperStyle(seed: TemplateSeed, opts: PaperOptions = {}): Record<string, string> {
  const size = resolvePaperSize(opts, seed)
  const dim = PAPER_DIMENSIONS[size]
  const view = resolvePaperViewMode(opts)
  return {
    '--paper-width': `${dim.widthPx}px`,
    '--paper-height': `${dim.heightPx}px`,
    '--A4_width': `${dim.widthPx}px`,
    '--A4_height': `${dim.heightPx}px`,
    'min-height': view === 'infinite' ? '520px' : `${dim.heightPx}px`,
    '--markdown-primary-color': seed.primaryColor || '#000',
    '--markdown-primary-bg-color': opts.color || seed.primaryBgColor || '#333',
    'font-family': opts.fontFamily || `"${seed.font || 'Noto Serif SC'}", 'Noto Sans SC', serif`,
    ...(opts.fontSize ? { 'font-size': `${opts.fontSize}px` } : {}),
    'line-height': opts.lineHeight ? String(opts.lineHeight) : `${seed.lineHeight || 25}px`,
    ...(typeof opts.marginY === 'number' && Number.isFinite(opts.marginY)
      ? { 'padding-top': `${Math.round(opts.marginY)}px`, 'padding-bottom': `${Math.round(opts.marginY)}px` }
      : {}),
    ...(typeof opts.marginX === 'number' && Number.isFinite(opts.marginX)
      ? { 'padding-left': `${Math.round(opts.marginX)}px`, 'padding-right': `${Math.round(opts.marginX)}px` }
      : {}),
  }
}

export function applyPaperStyle(paper: HTMLElement, seed: TemplateSeed, opts: PaperOptions = {}) {
  paper.removeAttribute('style')
  paper.setAttribute('data-paper', resolvePaperSize(opts, seed))
  for (const [name, value] of Object.entries(paperStyle(seed, opts))) paper.style.setProperty(name, value)
}

export const FONT_STYLESHEETS = ['/fonts/resume-fonts.css']

export function createResumePaper(
  markdown: string,
  seed: TemplateSeed = {},
  opts: PaperOptions = {},
  photo = '',
  owner: Document = document,
): HTMLDivElement {
  const paper = owner.createElement('div')
  paper.className = 'markdown-transform-html jufe'
  paper.innerHTML = convertResumeDOM(markdown, owner).innerHTML
  applyPaperStyle(paper, seed, opts)
  applyAvatarToPaper(paper, seed, opts, photo, owner)
  applyInlineImagesToPaper(paper, seed, opts)
  return paper
}
