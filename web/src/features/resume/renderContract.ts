import { convertResumeDOM } from '../../../../shared/mth/render'
import { isAvatarImageRef } from './imageMarkdown'

export type AvatarShape = 'circle' | 'square' | 'round-square'
export type PaperSize = 'a4' | 'letter'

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
}

export type PaperOptions = {
  zoom?: number
  fontSize?: number
  lineHeight?: number
  color?: string
  showPages?: boolean
  fontFamily?: string
  avatar?: AvatarConfig
  paperSize?: PaperSize
  atsBlind?: boolean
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
    if (effectiveRadius !== undefined) {
      img.style.borderRadius = effectiveRadius
    } else if (!seed.avatar) {
      img.style.borderRadius = AVATAR_RADII[DEFAULT_FLOATING_AVATAR.shape]
    }
    if (rawW && Number.isFinite(rawW)) {
      img.style.width = `${rawW}px`
      const resolvedShape =
        activeShape || (seed.avatar ? normalizeAvatarShape(seed.avatar.type) : DEFAULT_FLOATING_AVATAR.shape)
      img.style.height = resolvedShape === 'circle' ? `${rawW}px` : `${Math.round(rawW * 1.25)}px`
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
    } else if (activeShape === 'circle') {
      img.style.height = '98px'
      img.style.objectFit = 'cover'
    }
  }

  return img
}

export const PAPER_RESET = `
:host{display:block;color:#000;font-family:'Noto Sans SC',sans-serif;font-size:16px;line-height:normal}
*{margin:0;padding:0;box-sizing:border-box}
.markdown-transform-html{--A4_width:794px;--A4_height:1123px;--icon_height:1.3rem;--super-link:#4572e3;min-height:var(--paper-height,1123px)}
`

export function paperStyle(seed: TemplateSeed, opts: PaperOptions = {}): Record<string, string> {
  const size = resolvePaperSize(opts, seed)
  const dim = PAPER_DIMENSIONS[size]
  return {
    '--paper-width': `${dim.widthPx}px`,
    '--paper-height': `${dim.heightPx}px`,
    '--A4_width': `${dim.widthPx}px`,
    '--A4_height': `${dim.heightPx}px`,
    'min-height': `${dim.heightPx}px`,
    '--markdown-primary-color': seed.primaryColor || '#000',
    '--markdown-primary-bg-color': opts.color || seed.primaryBgColor || '#333',
    'font-family': opts.fontFamily || `"${seed.font || 'Noto Serif SC'}", 'Noto Sans SC', serif`,
    ...(opts.fontSize ? { 'font-size': `${opts.fontSize}px` } : {}),
    'line-height': opts.lineHeight ? String(opts.lineHeight) : `${seed.lineHeight || 25}px`,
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
  return paper
}
