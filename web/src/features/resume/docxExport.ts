// 零依赖纯 TypeScript 高保真原生可编辑 OOXML (.docx) 导出引擎
// 支持画布样式 DNA 抽取（主题色/顶部色带/H2 左侧色条与浅底/页边距/字体行距）、头像与正文插图 PNG 真实嵌入、多栏表格、高亮/彩色标签、超链接与图标
import { ICON_NAME_SET } from '../../../../shared/mth/icons'
import {
  isCvmdClose,
  isCvmdColSep,
  isCvmdColsOpen,
  isCvmdHeaderOpen,
  isCvmdMainOpen,
  parseCvmdColSepSpec,
  parseCvmdColsSpecs,
  parseSingleLineCols,
} from '../../../../shared/mth/utils/index'
import { canonicalImageKey, isAvatarImageRef, normalizeCanonicalImageSrc } from './imageMarkdown'
import {
  normalizeAvatarShape,
  normalizeAvatarUrl,
  resolveImageBorderColor,
  resolvePaperSize,
  type AvatarShape,
  type PaperOptions,
  type PaperSize,
  type TemplateSeed,
} from './renderContract'

export interface DocxEmbeddedImage {
  /** word/media/ 中的文件名，如 image1.png */
  fileName: string
  ext: 'png' | 'jpeg'
  bytes: Uint8Array
  widthPx: number
  heightPx: number
  alt: string
  /** 仅正文图片使用：在文档中对齐方式 */
  align?: 'left' | 'center' | 'right'
}

export interface DocxH2Style {
  leftBar?: boolean
  leftBarPx?: number
  leftBarColorHex?: string
  bottomBorder?: boolean
  bottomBorderColorHex?: string
  tintBgHex?: string | null
  solidBgHex?: string | null
  textColorHex?: string
  sizeHalfPts?: number
  paddingLeftPx?: number
  marginTopPx?: number
  marginBottomPx?: number
  bold?: boolean
}

export interface DocxVisualProfile {
  accentHex?: string
  bodyTextHex?: string
  bodyHalfPts?: number
  topBar?: { heightPx: number; colorHex: string } | null
  headerAlign?: 'left' | 'center'
  headerLeftBar?: { widthPx: number; colorHex: string } | null
  headerBannerBgHex?: string | null
  headerBannerFgHex?: string | null
  headerContactColorHex?: string
  headerContactHalfPts?: number
  h1SizeHalfPts?: number
  h2Style?: DocxH2Style
  codePillBgHex?: string
  codePillFgHex?: string
  codePillHalfPts?: number
  fontAscii?: string
  fontEastAsia?: string
  marginXDxa?: number
  marginYDxa?: number
  marginTopDxa?: number
  marginBottomDxa?: number
  marginLeftDxa?: number
  marginRightDxa?: number
  lineSpacingTwips?: number
  lineSpacingRule?: 'atLeast' | 'auto'
  paragraphGapDxa?: number
  bulletGapDxa?: number
  flexGapBeforeDxa?: number
  moduleGapDxa?: number
  justify?: boolean
}

export interface DocxExportOptions {
  title?: string
  color?: string
  fontSize?: number
  paperSize?: PaperSize
  opts?: PaperOptions
  seed?: TemplateSeed
  visual?: DocxVisualProfile
  avatarImage?: DocxEmbeddedImage | null
  inlineImages?: Record<string, DocxEmbeddedImage>
}

const EMU_PER_PX = 9525

const ICON_UNICODE_MAP: Readonly<Record<string, string>> = {
  email: '✉',
  mail: '✉',
  phone: '☎',
  mobile: '☎',
  location: '📍',
  city: '📍',
  globe: '🌐',
  web: '🌐',
  blog: '🌐',
  link: '🔗',
  home: '⌂',
  github: '⌘',
  gitee: '⌘',
  code: '⌘',
  technology: '⌘',
  vuejs: '⌘',
  linkedin: 'in',
  user: '👤',
  profile: '👤',
  man: '👤',
  woman: '👤',
  wechat: '💬',
  comment: '💬',
  business: '💼',
  work: '💼',
  practice: '💼',
  job: '💼',
  project: '◆',
  layers: '◆',
  application: '◆',
  trophy: '★',
  award: '★',
  star: '★',
  fillstar: '★',
  like_fill: '★',
  school: '🎓',
  scholar: '🎓',
  orcid: '🎓',
  book: '📖',
  book1: '📖',
  yuque: '📖',
  juejin: '📖',
  calendar: '📅',
  spark: '✦',
}

const CRC32_TABLE = (() => {
  const tbl = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    tbl[i] = c >>> 0
  }
  return tbl
})()

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

interface ZipEntry {
  name: string
  data: Uint8Array
}

function buildStoredZip(entries: ZipEntry[]): Uint8Array {
  const enc = new TextEncoder()
  const localParts: Uint8Array[] = []
  const centralParts: Uint8Array[] = []
  let offset = 0

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name)
    const data = entry.data
    const crc = crc32(data)
    const size = data.length

    const lfh = new Uint8Array(30 + nameBytes.length)
    const lv = new DataView(lfh.buffer)
    lv.setUint32(0, 0x04034b50, true)
    lv.setUint16(4, 20, true)
    lv.setUint16(6, 0x0800, true)
    lv.setUint16(8, 0, true)
    lv.setUint16(10, 0, true)
    lv.setUint16(12, 0x5421, true)
    lv.setUint32(14, crc, true)
    lv.setUint32(18, size, true)
    lv.setUint32(22, size, true)
    lv.setUint16(26, nameBytes.length, true)
    lv.setUint16(28, 0, true)
    lfh.set(nameBytes, 30)

    localParts.push(lfh, data)

    const cdh = new Uint8Array(46 + nameBytes.length)
    const cv = new DataView(cdh.buffer)
    cv.setUint32(0, 0x02014b50, true)
    cv.setUint16(4, 20, true)
    cv.setUint16(6, 20, true)
    cv.setUint16(8, 0x0800, true)
    cv.setUint16(10, 0, true)
    cv.setUint16(12, 0, true)
    cv.setUint16(14, 0x5421, true)
    cv.setUint32(16, crc, true)
    cv.setUint32(20, size, true)
    cv.setUint32(24, size, true)
    cv.setUint16(28, nameBytes.length, true)
    cv.setUint16(30, 0, true)
    cv.setUint16(32, 0, true)
    cv.setUint16(34, 0, true)
    cv.setUint16(36, 0, true)
    cv.setUint32(38, 0, true)
    cv.setUint32(42, offset, true)
    cdh.set(nameBytes, 46)
    centralParts.push(cdh)

    offset += lfh.length + data.length
  }

  const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0)
  const eocd = new Uint8Array(22)
  const ev = new DataView(eocd.buffer)
  ev.setUint32(0, 0x06054b50, true)
  ev.setUint16(4, 0, true)
  ev.setUint16(6, 0, true)
  ev.setUint16(8, entries.length, true)
  ev.setUint16(10, entries.length, true)
  ev.setUint32(12, centralSize, true)
  ev.setUint32(16, offset, true)
  ev.setUint16(20, 0, true)

  const totalLen = offset + centralSize + eocd.length
  const out = new Uint8Array(totalLen)
  let pos = 0
  for (const part of localParts) {
    out.set(part, pos)
    pos += part.length
  }
  for (const part of centralParts) {
    out.set(part, pos)
    pos += part.length
  }
  out.set(eocd, pos)
  return out
}

function escapeXml(raw: string): string {
  let clean = ''
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i)
    if (
      code === 0x09 ||
      code === 0x0a ||
      code === 0x0d ||
      (code >= 0x20 && code <= 0xd7ff) ||
      (code >= 0xe000 && code <= 0xfffd)
    ) {
      clean += raw[i]
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < raw.length) {
      const low = raw.charCodeAt(i + 1)
      if (low >= 0xdc00 && low <= 0xdfff) {
        clean += raw[i] + raw[i + 1]
        i++
      }
    }
  }
  return clean
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function parseCssColorToHex(raw?: string | null): string | null {
  const s = String(raw || '').trim()
  if (!s || s === 'transparent' || s === 'none') return null
  const hexMatch = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (hexMatch) {
    const h = hexMatch[1]
    return (h.length === 3 ? `${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}` : h).toUpperCase()
  }
  const rgbMatch = s.match(
    /^rgba?\(\s*(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/i,
  )
  if (rgbMatch) {
    const rawAlpha = rgbMatch[4]
    const alpha =
      rawAlpha === undefined
        ? 1
        : rawAlpha.endsWith('%')
          ? Number.parseFloat(rawAlpha) / 100
          : Number(rawAlpha)
    if (!Number.isFinite(alpha) || alpha <= 0.015) return null
    const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
    const r = Number(rgbMatch[1])
    const g = Number(rgbMatch[2])
    const b = Number(rgbMatch[3])
    const blend = (ch: number) => ch * alpha + 255 * (1 - alpha)
    return `${toHex(blend(r))}${toHex(blend(g))}${toHex(blend(b))}`.toUpperCase()
  }
  // 现代浏览器 color-mix(in srgb, ...) 经 getComputedStyle 解析后返回 color(srgb r g b / a)
  const srgbMatch = s.match(
    /^color\(\s*srgb\s+([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)(?:\s*\/\s*([0-9.]+%?))?\s*\)$/i,
  )
  if (srgbMatch) {
    const rawAlpha = srgbMatch[4]
    const alpha =
      rawAlpha === undefined
        ? 1
        : rawAlpha.endsWith('%')
          ? Number.parseFloat(rawAlpha) / 100
          : Number(rawAlpha)
    if (!Number.isFinite(alpha) || alpha <= 0.015) return null
    const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
    const r = Number(srgbMatch[1]) * 255
    const g = Number(srgbMatch[2]) * 255
    const b = Number(srgbMatch[3]) * 255
    const blend = (ch: number) => ch * alpha + 255 * (1 - alpha)
    return `${toHex(blend(r))}${toHex(blend(g))}${toHex(blend(b))}`.toUpperCase()
  }
  return null
}

function normalizeHexColor(hex?: string | null, fallback = '0072E5'): string {
  return parseCssColorToHex(hex) ?? fallback
}

function mixHexWithWhite(hex: string, whiteRatio = 0.92): string {
  const clean = normalizeHexColor(hex, '0072E5')
  const r = Number.parseInt(clean.slice(0, 2), 16)
  const g = Number.parseInt(clean.slice(2, 4), 16)
  const b = Number.parseInt(clean.slice(4, 6), 16)
  const mix = (c: number) => Math.round(c * (1 - whiteRatio) + 255 * whiteRatio).toString(16).padStart(2, '0')
  return `${mix(r)}${mix(g)}${mix(b)}`.toUpperCase()
}

function isDarkHex(hex: string): boolean {
  const clean = normalizeHexColor(hex, 'FFFFFF')
  const r = Number.parseInt(clean.slice(0, 2), 16)
  const g = Number.parseInt(clean.slice(2, 4), 16)
  const b = Number.parseInt(clean.slice(4, 6), 16)
  return 0.299 * r + 0.587 * g + 0.114 * b < 148
}

function hasCjkText(text: string): boolean {
  return /[\u3400-\u9fff\uf900-\ufaff]/.test(text)
}

/** 仅依据首选主字体判断衬线/无衬线，杜绝因栈尾 `sans-serif` 或兜底 `, serif` 误判为宋体 */
export function mapFontFamily(rawFont?: string, preferCjkUnified = true): { ascii: string; eastAsia: string } {
  const tokens = String(rawFont || '')
    .split(',')
    .map(t => t.trim().replace(/^['"]|['"]$/g, '').toLowerCase())
    .filter(Boolean)
  const primary = tokens[0] || ''

  if (/mono|jetbrains|fira|consolas|menlo|courier/.test(primary)) {
    return { ascii: 'Consolas', eastAsia: 'Microsoft YaHei' }
  }
  if (/kaiti|stkaiti|\bkai\b/.test(primary)) {
    return { ascii: 'Calibri', eastAsia: 'KaiTi' }
  }
  if (/fangsong|stfangsong/.test(primary)) {
    return { ascii: 'Georgia', eastAsia: 'FangSong' }
  }
  // 显式无衬线主字体优先判定，避免后续栈中残留 serif 触发误判
  const primaryIsSans =
    /sans|hei|pingfang|yahei|inter|arial|helvetica|nunito|roboto|segoe|sf pro|system-ui|source han sans|noto sans/.test(
      primary,
    )
  if (!primaryIsSans && primary) {
    const primaryNoSans = primary.replace(/sans-serif/g, '')
    if (/serif|song|simsun|georgia|times|ming|stsong|nsimsun|garamond|cambria/.test(primaryNoSans)) {
      return { ascii: 'Georgia', eastAsia: 'SimSun' }
    }
  }
  // 中文无衬线统一使用 Microsoft YaHei，确保汉字、数字与加粗字重在 Word 与 WPS 中基线与粗细一致
  return preferCjkUnified
    ? { ascii: 'Microsoft YaHei', eastAsia: 'Microsoft YaHei' }
    : { ascii: 'Calibri', eastAsia: 'Microsoft YaHei' }
}

interface DocxBuildCtx {
  accentHex: string
  bodyTextHex: string
  codePillBgHex: string
  codePillFgHex: string
  codePillHalfPts: number
  bodyHalfPts: number
  h1SizeHalfPts: number
  h2Style: Required<DocxH2Style>
  headerAlign: 'left' | 'center'
  headerLeftBar: { widthPx: number; colorHex: string } | null
  headerBannerBgHex: string | null
  headerBannerFgHex: string | null
  headerContactColorHex: string
  headerContactHalfPts: number
  paragraphGapDxa: number
  bulletGapDxa: number
  flexGapBeforeDxa: number
  moduleGapDxa: number
  justify: boolean
  usableWidthDxa: number
  rels: Array<{ id: string; type: string; target: string; external?: boolean }>
  mediaFiles: Array<{ fileName: string; ext: 'png' | 'jpeg'; bytes: Uint8Array }>
  nextRelNum: number
  nextDocPrId: number
  inlineImages: Record<string, DocxEmbeddedImage>
  inlineImgOccCounts: Map<string, number>
}

function registerHyperlink(ctx: DocxBuildCtx, href: string): string | null {
  const clean = href.trim()
  if (!/^(?:https?:\/\/|mailto:)/i.test(clean)) return null
  const id = `rId${ctx.nextRelNum++}`
  ctx.rels.push({
    id,
    type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink',
    target: clean,
    external: true,
  })
  return id
}

function registerImage(ctx: DocxBuildCtx, img: DocxEmbeddedImage): string {
  const id = `rId${ctx.nextRelNum++}`
  ctx.mediaFiles.push({ fileName: img.fileName, ext: img.ext, bytes: img.bytes })
  ctx.rels.push({
    id,
    type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image',
    target: `media/${img.fileName}`,
  })
  return id
}

function buildDrawingRunXml(ctx: DocxBuildCtx, img: DocxEmbeddedImage): string {
  const rId = registerImage(ctx, img)
  const docPrId = ctx.nextDocPrId++
  const cx = Math.max(95250, Math.round(img.widthPx * EMU_PER_PX))
  const cy = Math.max(95250, Math.round(img.heightPx * EMU_PER_PX))
  const name = escapeXml((img.alt || img.fileName).slice(0, 60))
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${docPrId}" name="${name}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${docPrId}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`
}

interface RunStyleSpec {
  bold?: boolean
  italic?: boolean
  codePill?: boolean
  color?: string
  bgHex?: string
  szHalfPts?: number
  underline?: boolean
}

function formatRPr(spec: RunStyleSpec): string {
  // Strict ECMA-376 <w:rPr> element order: rFonts -> b -> bCs -> i -> color -> sz -> szCs -> u -> shd
  let inner = ''
  if (spec.bold) inner += '<w:b/><w:bCs/>'
  if (spec.italic) inner += '<w:i/>'
  if (spec.color) inner += `<w:color w:val="${spec.color}"/>`
  if (spec.szHalfPts) inner += `<w:sz w:val="${spec.szHalfPts}"/><w:szCs w:val="${spec.szHalfPts}"/>`
  if (spec.underline) inner += '<w:u w:val="single"/>'
  if (spec.bgHex) inner += `<w:shd w:val="clear" w:fill="${spec.bgHex}"/>`
  return inner ? `<w:rPr>${inner}</w:rPr>` : ''
}

function preprocessInlineRaw(s: string): string {
  return s
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '')
    .replace(/\\\|\|/g, '||')
    .replace(/<\/?(?:span|div|strong|em|b|i|a|br)(?:\s[^>]*)?\/?>/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function buildInlineRunsXml(rawText: string, ctx: DocxBuildCtx, baseStyle: RunStyleSpec = {}): string {
  const text = preprocessInlineRaw(rawText)
  if (!text) return ''

  // 按顺序匹配：链接、高亮 ==...==(#hex)、自定义色 [text]{#hex}、!bg/!c 徽章、粗体、行内胶囊 `code`、斜体、图标 :name: / icon:name
  const tokenRe =
    /(\[([^\]\n]+)\]\(([^)\s]+)\)|==((?:(?!==)[^\n])+?)==(?:\((#[0-9a-fA-F]{3,6})\))?|\[([^\[\]\n]+)\]\{(#[0-9a-fA-F]{3,6})\}|!(bg|c)\[([^\]]+)\]\((#[0-9a-fA-F]{3,6})\)|\*\*([^*]+)\*\*|`([^`]+)`|\*([^*]+)\*|\bicon:([a-z0-9_-]+)\b|(^|[\s（([|｜·、，。；：]):([a-zA-Z0-9_]+):(?![A-Za-z0-9_/:-]))/gi

  let lastIdx = 0
  let xml = ''

  const emitRun = (val: string, overrides: RunStyleSpec = {}) => {
    if (!val) return
    const merged: RunStyleSpec = { ...baseStyle, ...overrides }
    const rPr = formatRPr(merged)
    xml += `<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(val)}</w:t></w:r>`
  }

  for (const m of text.matchAll(tokenRe)) {
    const idx = m.index ?? 0
    if (idx > lastIdx) emitRun(text.slice(lastIdx, idx))

    if (m[2] !== undefined && m[3] !== undefined) {
      // [label](url)
      const label = m[2]
      const href = m[3]
      const rId = registerHyperlink(ctx, href)
      const linkColor = baseStyle.color === 'FFFFFF' ? 'FFFFFF' : ctx.accentHex
      const innerRun = `<w:r>${formatRPr({ ...baseStyle, color: linkColor, underline: true })}<w:t xml:space="preserve">${escapeXml(label)}</w:t></w:r>`
      xml += rId ? `<w:hyperlink r:id="${rId}">${innerRun}</w:hyperlink>` : innerRun
    } else if (m[4] !== undefined) {
      // ==highlight==(#hex)
      const hlBg = m[5] ? normalizeHexColor(m[5], 'FEF08A') : 'FEF08A'
      emitRun(` ${m[4]} `, { bgHex: hlBg, color: isDarkHex(hlBg) ? 'FFFFFF' : ctx.bodyTextHex })
    } else if (m[6] !== undefined && m[7] !== undefined) {
      // [text]{#hex}
      emitRun(m[6], { color: normalizeHexColor(m[7], ctx.accentHex), bold: true })
    } else if (m[8] !== undefined && m[9] !== undefined && m[10] !== undefined) {
      // !bg[text](#hex) / !c[text](#hex)
      const hex = normalizeHexColor(m[10], ctx.accentHex)
      if (m[8].toLowerCase() === 'bg') {
        emitRun(` ${m[9]} `, { bgHex: hex, color: isDarkHex(hex) ? 'FFFFFF' : ctx.bodyTextHex, bold: true })
      } else {
        emitRun(m[9], { color: hex, bold: true })
      }
    } else if (m[11] !== undefined) {
      // **bold**
      emitRun(m[11], { bold: true })
    } else if (m[12] !== undefined) {
      // `code` -> 画布同款紧凑浅底徽章胶囊
      emitRun(`\u2009${m[12]}\u2009`, {
        codePill: true,
        color: baseStyle.color === 'FFFFFF' ? 'FFFFFF' : ctx.codePillFgHex,
        bgHex: baseStyle.color === 'FFFFFF' ? undefined : ctx.codePillBgHex,
        szHalfPts: ctx.codePillHalfPts,
      })
    } else if (m[13] !== undefined) {
      // *italic*
      emitRun(m[13], { italic: true })
    } else if (m[14] !== undefined) {
      // legacy icon:name
      const glyph = ICON_UNICODE_MAP[m[14].toLowerCase()]
      if (glyph) {
        emitRun(`${glyph} `, { color: baseStyle.color === 'FFFFFF' ? 'FFFFFF' : ctx.accentHex })
      }
    } else if (m[16] !== undefined) {
      // CVMD 1.0 :name:
      const lead = m[15] ?? ''
      const iconName = m[16].toLowerCase()
      if (ICON_NAME_SET.has(iconName)) {
        if (lead) emitRun(lead)
        const glyph = ICON_UNICODE_MAP[iconName]
        if (glyph) {
          emitRun(`${glyph} `, { color: baseStyle.color === 'FFFFFF' ? 'FFFFFF' : ctx.accentHex })
        }
      } else {
        emitRun(m[0])
      }
    } else {
      emitRun(m[0])
    }

    lastIdx = idx + m[0].length
  }

  if (lastIdx < text.length) emitRun(text.slice(lastIdx))
  return xml
}

function pXml(runsXml: string, pPr = ''): string {
  return `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${runsXml}</w:p>`
}

interface ColSpec {
  widthPct: number
  align: 'left' | 'center' | 'right' | 'justify'
  lines: string[]
}

function parseColDirectiveArgs(
  rest: string,
  defaultAlign: 'left' | 'center' | 'right' | 'justify',
): {
  widthPct: number | null
  align: 'left' | 'center' | 'right' | 'justify'
} {
  const parts = rest.trim().split(/\s+/).filter(Boolean)
  let widthPct: number | null = null
  let align: 'left' | 'center' | 'right' | 'justify' = defaultAlign
  for (const p of parts) {
    if (/^\d{1,3}%?$/.test(p)) {
      const n = Number(p.replace('%', ''))
      if (n >= 5 && n <= 95) widthPct = n
    } else if (p === 'left' || p === 'center' || p === 'right' || p === 'justify') {
      align = p
    }
  }
  return { widthPct, align }
}

function buildBorderlessColTableXml(
  cols: ColSpec[],
  ctx: DocxBuildCtx,
  cellBaseStyle: RunStyleSpec = {},
  spaceBefore?: number,
  spaceAfter = 18,
): string {
  if (!cols.length) return ''
  const before = spaceBefore ?? ctx.flexGapBeforeDxa
  const totalSpecified = cols.reduce((acc, c) => acc + c.widthPct, 0)
  const colWidths = cols.map(col =>
    Math.max(800, Math.round((ctx.usableWidthDxa * col.widthPct) / Math.max(1, totalSpecified))),
  )
  const gridXml = `<w:tblGrid>${colWidths.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`
  const cellsXml = cols
    .map((col, idx) => {
      const cellW = colWidths[idx]
      const jc =
        col.align === 'right'
          ? 'right'
          : col.align === 'center'
            ? 'center'
            : col.align === 'justify'
              ? 'both'
              : 'left'
      const body = col.lines
        .filter(l => l.trim().length > 0)
        .map(l => {
          const t = l.trim()
          if (t.startsWith('# ')) {
            return pXml(
              buildInlineRunsXml(t.slice(2), ctx, { ...cellBaseStyle, bold: true, szHalfPts: ctx.h1SizeHalfPts }),
              `<w:spacing w:before="0" w:after="35"/><w:jc w:val="${jc}"/>`,
            )
          }
          if (t.startsWith('### ')) {
            return pXml(
              buildInlineRunsXml(t.slice(4), ctx, { ...cellBaseStyle, bold: true, szHalfPts: ctx.bodyHalfPts + 2 }),
              `<w:spacing w:before="20" w:after="16"/><w:jc w:val="${jc}"/>`,
            )
          }
          return pXml(
            buildInlineRunsXml(t, ctx, cellBaseStyle),
            `<w:spacing w:before="${before}" w:after="${spaceAfter}"/><w:jc w:val="${jc}"/>`,
          )
        })
        .join('')
      return `<w:tc><w:tcPr><w:tcW w:w="${cellW}" w:type="dxa"/><w:tcBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/></w:tcBorders><w:vAlign w:val="center"/></w:tcPr>${body || '<w:p/>'}</w:tc>`
    })
    .join('')

  return `<w:tbl><w:tblPr><w:tblW w:w="${ctx.usableWidthDxa}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders><w:tblCellMar><w:top w:w="6" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="6" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tblCellMar></w:tblPr>${gridXml}<w:tr>${cellsXml}</w:tr></w:tbl>`
}

function buildGfmTableXml(rows: string[][], ctx: DocxBuildCtx): string {
  if (!rows.length) return ''
  const colCount = Math.max(...rows.map(r => r.length), 1)
  const colW = Math.max(900, Math.floor(ctx.usableWidthDxa / colCount))
  const gridXml = `<w:tblGrid>${Array.from({ length: colCount }, () => `<w:gridCol w:w="${colW}"/>`).join('')}</w:tblGrid>`
  const headBg = mixHexWithWhite(ctx.accentHex, 0.92)
  const rowsXml = rows
    .map((row, rIdx) => {
      const isHeader = rIdx === 0
      const cells = Array.from({ length: colCount }, (_, cIdx) => {
        const text = row[cIdx] ?? ''
        const shd = isHeader ? `<w:shd w:val="clear" w:fill="${headBg}"/>` : ''
        const runs = buildInlineRunsXml(text, ctx, isHeader ? { bold: true, color: ctx.accentHex } : {})
        return `<w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/>${shd}</w:tcPr>${pXml(runs, '<w:spacing w:before="40" w:after="40"/><w:jc w:val="center"/>')}</w:tc>`
      }).join('')
      return `<w:tr>${cells}</w:tr>`
    })
    .join('')

  return `<w:tbl><w:tblPr><w:tblW w:w="${ctx.usableWidthDxa}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="E4E4E7"/><w:left w:val="single" w:sz="4" w:color="E4E4E7"/><w:bottom w:val="single" w:sz="4" w:color="E4E4E7"/><w:right w:val="single" w:sz="4" w:color="E4E4E7"/><w:insideH w:val="single" w:sz="4" w:color="E4E4E7"/><w:insideV w:val="single" w:sz="4" w:color="E4E4E7"/></w:tblBorders><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr>${gridXml}${rowsXml}</w:tbl>`
}

function buildTopAccentBarXml(bar: { heightPx: number; colorHex: string }, usableWidthDxa: number): string {
  const hDxa = Math.max(90, Math.min(360, Math.round(bar.heightPx * 13)))
  return `<w:tbl><w:tblPr><w:tblW w:w="${usableWidthDxa}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${usableWidthDxa}"/></w:tblGrid><w:tr><w:trPr><w:trHeight w:val="${hDxa}" w:hRule="exact"/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${usableWidthDxa}" w:type="dxa"/><w:shd w:val="clear" w:fill="${bar.colorHex}"/></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p></w:tc></w:tr></w:tbl>`
}

function buildExactSpacerParaXml(heightTwips: number, keepNext = false): string {
  const h = Math.max(24, Math.min(360, Math.round(heightTwips)))
  return `<w:p><w:pPr>${keepNext ? '<w:keepNext/>' : ''}<w:spacing w:before="0" w:after="0" w:line="${h}" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr></w:pPr></w:p>`
}

function buildH2ParagraphXml(headingText: string, ctx: DocxBuildCtx, hasPrevBlock = true): string {
  const h2 = ctx.h2Style
  const runs = buildInlineRunsXml(headingText, ctx, {
    bold: h2.bold,
    color: h2.textColorHex,
    szHalfPts: h2.sizeHalfPts,
  })
  const fillHex = h2.solidBgHex || h2.tintBgHex
  const beforeTwips = Math.max(90, Math.min(260, Math.round((h2.marginTopPx ?? 14) * 11)))
  const afterTwips = Math.max(40, Math.min(140, Math.round((h2.marginBottomPx ?? 6) * 9)))

  // 含左竖条或底纹/实色横幅的 H2 使用「紧凑单格表 + 精确上下间距段落」渲染：
  // 彻底杜绝 WPS/Word 将 <w:pBdr><w:left> 拉伸覆盖段前/段后空白，保证左竖条高度严格贴合文字本身
  if (h2.leftBar || fillHex) {
    const barSz = Math.max(12, Math.min(28, Math.round((h2.leftBarPx || 3) * 6)))
    const leftBorder = h2.leftBar
      ? `<w:left w:val="single" w:sz="${barSz}" w:space="0" w:color="${h2.leftBarColorHex}"/>`
      : '<w:left w:val="none"/>'
    const bottomBorder = h2.bottomBorder
      ? `<w:bottom w:val="single" w:sz="6" w:space="0" w:color="${h2.bottomBorderColorHex}"/>`
      : '<w:bottom w:val="none"/>'
    const padLeftDxa = h2.leftBar
      ? Math.max(85, Math.min(180, Math.round((h2.paddingLeftPx || 10) * 12)))
      : 100
    const padTopDxa = fillHex ? 28 : 8
    const padBottomDxa = fillHex ? 28 : 8
    const exactTextLine = Math.max(200, Math.round(h2.sizeHalfPts * 10 + 36))
    const shdXml = fillHex ? `<w:shd w:val="clear" w:fill="${fillHex}"/>` : ''
    const topSpacer = hasPrevBlock ? buildExactSpacerParaXml(beforeTwips, true) : ''
    const tblXml = `<w:tbl><w:tblPr><w:tblW w:w="${ctx.usableWidthDxa}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders><w:tblCellMar><w:top w:w="${padTopDxa}" w:type="dxa"/><w:left w:w="${padLeftDxa}" w:type="dxa"/><w:bottom w:w="${padBottomDxa}" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${ctx.usableWidthDxa}"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="${ctx.usableWidthDxa}" w:type="dxa"/><w:tcBorders><w:top w:val="none"/>${leftBorder}${bottomBorder}<w:right w:val="none"/></w:tcBorders>${shdXml}<w:vAlign w:val="center"/></w:tcPr>${pXml(runs, `<w:keepNext/><w:spacing w:before="0" w:after="0" w:line="${exactTextLine}" w:lineRule="exact"/>`)}</w:tc></w:tr></w:tbl>`
    // 后置极薄间距段落同时防止 Word/WPS 将 H2 表格与紧随其后的多栏经历表合并
    const bottomSpacer = buildExactSpacerParaXml(afterTwips, true)
    return `${topSpacer}${tblXml}${bottomSpacer}`
  }

  const pBdr = h2.bottomBorder
    ? `<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="${h2.bottomBorderColorHex}"/></w:pBdr>`
    : ''
  // Strict ECMA-376 <w:pPr> order: keepNext -> pBdr -> spacing
  return pXml(runs, `<w:keepNext/>${pBdr}<w:spacing w:before="${beforeTwips}" w:after="${afterTwips}"/>`)
}

function buildHeaderBlockXml(
  headerLines: string[],
  ctx: DocxBuildCtx,
  avatarImage?: DocxEmbeddedImage | null,
): string {
  const cleanLines = headerLines
    .map(l => l.trim())
    .filter(l => {
      if (!l) return false
      if (isCvmdHeaderOpen(l) || isCvmdClose(l) || isCvmdColsOpen(l) || isCvmdColSep(l)) return false
      if (/^:::\s*(?:headStart|headEnd|start|end)\b/i.test(l) || l === ':::') return false
      // 剔除页眉内嵌头像标记，改由真实 DrawingML 头像单元格统一排版
      const imgOnly = l.match(/^!\[([^\]]*)\]\(([^)]+)\)$/)
      if (imgOnly && isAvatarImageRef(imgOnly[1], imgOnly[2])) return false
      return true
    })

  if (!cleanLines.length && !avatarImage) return ''

  const hasBanner = Boolean(ctx.headerBannerBgHex)
  const textBaseStyle: RunStyleSpec = hasBanner
    ? { color: ctx.headerBannerFgHex || 'FFFFFF', szHalfPts: ctx.headerContactHalfPts }
    : { color: ctx.headerContactColorHex, szHalfPts: ctx.headerContactHalfPts }
  const jc = ctx.headerAlign === 'center' ? 'center' : 'left'

  const textParagraphs = cleanLines
    .map((line, idx) => {
      if (line.startsWith('# ')) {
        const runs = buildInlineRunsXml(line.slice(2), ctx, {
          bold: true,
          color: hasBanner ? (ctx.headerBannerFgHex || 'FFFFFF') : ctx.bodyTextHex,
          szHalfPts: ctx.h1SizeHalfPts,
        })
        const h1Line = Math.max(300, Math.round(ctx.h1SizeHalfPts * 11.2))
        return pXml(runs, `<w:spacing w:before="0" w:after="45" w:line="${h1Line}" w:lineRule="atLeast"/><w:jc w:val="${jc}"/>`)
      }
      if (line.startsWith('## ') || line.startsWith('### ')) {
        const stripped = line.replace(/^#{2,3}\s+/, '')
        const runs = buildInlineRunsXml(stripped, ctx, {
          ...textBaseStyle,
          bold: true,
          szHalfPts: ctx.bodyHalfPts + 2,
        })
        return pXml(runs, `<w:spacing w:before="15" w:after="25"/><w:jc w:val="${jc}"/>`)
      }
      const single = parseSingleLineCols(line)
      if (single) {
        const joined = single.cols.map(c => c.trim()).filter(Boolean).join('  ｜  ')
        const runs = buildInlineRunsXml(joined, ctx, textBaseStyle)
        return pXml(runs, `<w:spacing w:before="${idx === 0 ? 15 : 10}" w:after="20"/><w:jc w:val="${jc}"/>`)
      }
      const runs = buildInlineRunsXml(line, ctx, textBaseStyle)
      return pXml(runs, `<w:spacing w:before="10" w:after="20"/><w:jc w:val="${jc}"/>`)
    })
    .join('')

  const shdXml = ctx.headerBannerBgHex ? `<w:shd w:val="clear" w:fill="${ctx.headerBannerBgHex}"/>` : ''
  const leftBarBdr =
    !hasBanner && ctx.headerLeftBar && ctx.headerAlign === 'left'
      ? `<w:tcBorders><w:top w:val="none"/><w:left w:val="single" w:sz="${Math.max(16, Math.min(32, Math.round(ctx.headerLeftBar.widthPx * 6)))}" w:space="0" w:color="${ctx.headerLeftBar.colorHex}"/><w:bottom w:val="none"/><w:right w:val="none"/></w:tcBorders>`
      : ''
  const leftPad = leftBarBdr ? 150 : hasBanner ? 180 : 0
  const cellMar = hasBanner
    ? `<w:tblCellMar><w:top w:w="120" w:type="dxa"/><w:left w:w="${leftPad}" w:type="dxa"/><w:bottom w:w="120" w:type="dxa"/><w:right w:w="180" w:type="dxa"/></w:tblCellMar>`
    : `<w:tblCellMar><w:top w:w="15" w:type="dxa"/><w:left w:w="${leftPad}" w:type="dxa"/><w:bottom w:w="25" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar>`

  if (!avatarImage) {
    if (!hasBanner && !leftBarBdr) return textParagraphs
    return `<w:tbl><w:tblPr><w:tblW w:w="${ctx.usableWidthDxa}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders>${cellMar}</w:tblPr><w:tblGrid><w:gridCol w:w="${ctx.usableWidthDxa}"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="${ctx.usableWidthDxa}" w:type="dxa"/>${leftBarBdr}${shdXml}</w:tcPr>${textParagraphs || '<w:p/>'}</w:tc></w:tr></w:tbl>`
  }

  const avatarColW = Math.max(1300, Math.min(2500, Math.round(avatarImage.widthPx * 15) + 140))
  const avatarRun = buildDrawingRunXml(ctx, avatarImage)
  const avatarPara = pXml(avatarRun, '<w:spacing w:before="0" w:after="0"/><w:jc w:val="right"/>')

  if (ctx.headerAlign === 'center') {
    const sideW = Math.min(avatarColW, Math.floor(ctx.usableWidthDxa * 0.22))
    const midW = Math.max(3200, ctx.usableWidthDxa - sideW * 2)
    return `<w:tbl><w:tblPr><w:tblW w:w="${ctx.usableWidthDxa}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders>${cellMar}</w:tblPr><w:tblGrid><w:gridCol w:w="${sideW}"/><w:gridCol w:w="${midW}"/><w:gridCol w:w="${sideW}"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="${sideW}" w:type="dxa"/>${shdXml}</w:tcPr><w:p/></w:tc><w:tc><w:tcPr><w:tcW w:w="${midW}" w:type="dxa"/>${shdXml}<w:vAlign w:val="center"/></w:tcPr>${textParagraphs || '<w:p/>'}</w:tc><w:tc><w:tcPr><w:tcW w:w="${sideW}" w:type="dxa"/>${shdXml}<w:vAlign w:val="center"/></w:tcPr>${avatarPara}</w:tc></w:tr></w:tbl>`
  }

  const leftW = Math.max(4000, ctx.usableWidthDxa - avatarColW)
  return `<w:tbl><w:tblPr><w:tblW w:w="${ctx.usableWidthDxa}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders>${cellMar}</w:tblPr><w:tblGrid><w:gridCol w:w="${leftW}"/><w:gridCol w:w="${avatarColW}"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="${leftW}" w:type="dxa"/>${leftBarBdr}${shdXml}<w:vAlign w:val="center"/></w:tcPr>${textParagraphs || '<w:p/>'}</w:tc><w:tc><w:tcPr><w:tcW w:w="${avatarColW}" w:type="dxa"/>${shdXml}<w:vAlign w:val="center"/></w:tcPr>${avatarPara}</w:tc></w:tr></w:tbl>`
}

function buildDocumentBodyXml(
  md: string,
  ctx: DocxBuildCtx,
  topBar?: { heightPx: number; colorHex: string } | null,
  avatarImage?: DocxEmbeddedImage | null,
): string {
  const lines = String(md || '').replace(/\r\n?/g, '\n').split('\n')
  const blocks: string[] = []
  let i = 0

  if (topBar && topBar.heightPx >= 3) {
    blocks.push(buildTopAccentBarXml(topBar, ctx.usableWidthDxa))
  }

  // 1. 提取开头页眉区域（显式 ::: header / ::: headStart 块，或首个 ## 之前的 # 标题 + 联系方式行）
  while (i < lines.length && !lines[i].trim()) i++
  if (i < lines.length) {
    const firstTrim = lines[i].trim()
    if (isCvmdHeaderOpen(firstTrim) || /^:::\s*headStart\b/i.test(firstTrim)) {
      const headerLines: string[] = []
      const isLegacyHead = /^:::\s*headStart\b/i.test(firstTrim)
      let depth = 1
      i++
      while (i < lines.length && depth > 0) {
        const cur = lines[i].trim()
        if (isLegacyHead) {
          if (/^:::\s*headEnd\b/i.test(cur)) {
            i++
            break
          }
          headerLines.push(lines[i])
          i++
          continue
        }
        if (isCvmdHeaderOpen(cur) || isCvmdColsOpen(cur) || isCvmdMainOpen(cur)) {
          depth++
          headerLines.push(lines[i])
          i++
          continue
        }
        if (isCvmdClose(cur)) {
          depth--
          i++
          if (depth === 0) break
          continue
        }
        headerLines.push(lines[i])
        i++
      }
      const hdrXml = buildHeaderBlockXml(headerLines, ctx, avatarImage)
      if (hdrXml) blocks.push(hdrXml)
    } else if (firstTrim.startsWith('# ')) {
      const headerLines: string[] = [lines[i]]
      i++
      while (i < lines.length) {
        const t = lines[i].trim()
        if (t.startsWith('## ') || isCvmdMainOpen(t) || isCvmdColsOpen(t) || /^:::\s*(?:start|mainStart)\b/i.test(t)) {
          break
        }
        if (t) headerLines.push(lines[i])
        i++
        if (headerLines.length >= 6) break
      }
      const hdrXml = buildHeaderBlockXml(headerLines, ctx, avatarImage)
      if (hdrXml) blocks.push(hdrXml)
    } else if (avatarImage) {
      const hdrXml = buildHeaderBlockXml([], ctx, avatarImage)
      if (hdrXml) blocks.push(hdrXml)
    }
  }

  // 2. 解析主体模块
  while (i < lines.length) {
    const raw = lines[i]
    const trimmed = raw.trim()

    if (!trimmed) {
      i++
      continue
    }

    if (
      isCvmdHeaderOpen(trimmed) ||
      isCvmdMainOpen(trimmed) ||
      isCvmdClose(trimmed) ||
      /^:::\s*(?:headStart|headEnd|mainStart|mainEnd)\b/i.test(trimmed)
    ) {
      i++
      continue
    }

    // 独立图片行 ![alt](src)：非头像正文图片直接嵌入为真实 DrawingML 图片
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/)
    if (imgMatch) {
      const alt = imgMatch[1] || ''
      const rawSrc = imgMatch[2].trim()
      if (!isAvatarImageRef(alt, rawSrc)) {
        const canon = normalizeCanonicalImageSrc(rawSrc)
        const occ = ctx.inlineImgOccCounts.get(canon) ?? 0
        ctx.inlineImgOccCounts.set(canon, occ + 1)
        const key = canonicalImageKey(rawSrc, occ)
        const embedded = ctx.inlineImages[key]
        if (embedded) {
          const jc = embedded.align === 'left' ? 'left' : embedded.align === 'right' ? 'right' : 'center'
          blocks.push(
            pXml(buildDrawingRunXml(ctx, embedded), `<w:spacing w:before="80" w:after="80"/><w:jc w:val="${jc}"/>`),
          )
        }
      }
      i++
      continue
    }

    // CVMD 1.0 block multi-column: ::: cols [specs] ... ||| ... :::
    if (isCvmdColsOpen(trimmed)) {
      const headerSpecs = parseCvmdColsSpecs(trimmed)
      const rawCols: Array<{ widthPct: number | null; align: 'left' | 'center' | 'right' | 'justify'; lines: string[] }> = [
        { widthPct: headerSpecs[0]?.width ?? null, align: headerSpecs[0]?.align ?? 'left', lines: [] },
      ]
      let depth = 1
      i++
      while (i < lines.length && depth > 0) {
        const cur = lines[i].trim()
        if (isCvmdHeaderOpen(cur) || isCvmdMainOpen(cur) || isCvmdColsOpen(cur)) {
          depth++
          i++
          continue
        }
        if (isCvmdClose(cur)) {
          depth--
          i++
          if (depth === 0) break
          continue
        }
        if (depth === 1 && isCvmdColSep(cur)) {
          const ov = parseCvmdColSepSpec(cur)
          const idx = rawCols.length
          rawCols.push({
            widthPct: ov?.width ?? headerSpecs[idx]?.width ?? null,
            align: ov?.align ?? headerSpecs[idx]?.align ?? (idx === 1 ? 'right' : 'left'),
            lines: [],
          })
          i++
          continue
        }
        if (cur) rawCols[rawCols.length - 1].lines.push(cur)
        i++
      }
      const specifiedSum = rawCols.reduce((acc, c) => acc + (c.widthPct ?? 0), 0)
      const unspecCount = rawCols.filter(c => c.widthPct === null).length
      const eachAuto = unspecCount > 0 ? Math.max(10, Math.round((100 - specifiedSum) / unspecCount)) : 0
      const resolvedCols: ColSpec[] = rawCols.map((c, idx) => ({
        widthPct: c.widthPct ?? eachAuto,
        align:
          idx === rawCols.length - 1 && rawCols.length > 1 && c.align === 'left' && !headerSpecs.length
            ? 'right'
            : c.align,
        lines: c.lines,
      }))
      blocks.push(buildBorderlessColTableXml(resolvedCols, ctx))
      continue
    }

    // Legacy multi-column block: ::: start ... ::: ... ::: end
    const startMatch = trimmed.match(/^:::\s*start(?:\s+(.*))?$/i)
    if (startMatch) {
      const firstArgs = parseColDirectiveArgs(startMatch[1] || '', 'left')
      const rawCols: Array<{ widthPct: number | null; align: 'left' | 'center' | 'right' | 'justify'; lines: string[] }> = [
        { widthPct: firstArgs.widthPct, align: firstArgs.align, lines: [] },
      ]
      i++
      while (i < lines.length) {
        const cur = lines[i].trim()
        if (/^:::\s*end\b/i.test(cur)) {
          i++
          break
        }
        const sepMatch = cur.match(/^:::(?:\s+(.*))?$/)
        if (sepMatch) {
          const args = parseColDirectiveArgs(sepMatch[1] || '', rawCols.length === 1 ? 'right' : 'left')
          rawCols.push({ widthPct: args.widthPct, align: args.align, lines: [] })
          i++
          continue
        }
        if (cur) rawCols[rawCols.length - 1].lines.push(cur)
        i++
      }
      const specifiedSum = rawCols.reduce((acc, c) => acc + (c.widthPct ?? 0), 0)
      const unspecCount = rawCols.filter(c => c.widthPct === null).length
      const eachAuto = unspecCount > 0 ? Math.max(10, Math.round((100 - specifiedSum) / unspecCount)) : 0
      const resolvedCols: ColSpec[] = rawCols.map((c, idx) => ({
        widthPct: c.widthPct ?? eachAuto,
        align:
          idx === rawCols.length - 1 && rawCols.length > 1 && c.align === 'left' && !startMatch[1]
            ? 'right'
            : c.align,
        lines: c.lines,
      }))
      blocks.push(buildBorderlessColTableXml(resolvedCols, ctx))
      continue
    }

    // GFM Table block
    if (
      trimmed.startsWith('|') &&
      trimmed.endsWith('|') &&
      i + 1 < lines.length &&
      /^\|[\s:-]+(?:\|[\s:-]+)+\|?$/.test(lines[i + 1].trim())
    ) {
      const parseRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map(c => c.trim())
      const rows: string[][] = [parseRow(trimmed)]
      i += 2
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().includes('|')) {
        rows.push(parseRow(lines[i]))
        i++
      }
      blocks.push(buildGfmTableXml(rows, ctx))
      continue
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(trimmed)) {
      blocks.push(
        pXml(
          '',
          `<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="${ctx.accentHex}"/></w:pBdr><w:spacing w:before="50" w:after="50"/>`,
        ),
      )
      i++
      continue
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2))
        i++
      }
      const runs = buildInlineRunsXml(quoteLines.join(' '), ctx)
      const qBg = mixHexWithWhite(ctx.accentHex, 0.93)
      blocks.push(
        pXml(
          runs,
          `<w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="${ctx.accentHex}"/></w:pBdr><w:shd w:val="clear" w:fill="${qBg}"/><w:spacing w:before="60" w:after="60"/><w:ind w:left="140"/>`,
        ),
      )
      continue
    }

    // H1 (body)
    if (trimmed.startsWith('# ')) {
      const runs = buildInlineRunsXml(trimmed.slice(2), ctx, {
        bold: true,
        color: ctx.bodyTextHex,
        szHalfPts: ctx.h1SizeHalfPts,
      })
      blocks.push(pXml(runs, `<w:spacing w:before="40" w:after="80"/><w:jc w:val="${ctx.headerAlign}"/>`))
      i++
      continue
    }

    // H2 (matches skin: tight table left bar + soft tint OR bottom border OR solid banner)
    if (trimmed.startsWith('## ')) {
      blocks.push(buildH2ParagraphXml(trimmed.slice(3), ctx, blocks.length > 0))
      i++
      continue
    }

    // H3
    if (trimmed.startsWith('### ')) {
      const runs = buildInlineRunsXml(trimmed.slice(4), ctx, {
        bold: true,
        color: ctx.bodyTextHex,
        szHalfPts: ctx.bodyHalfPts + 2,
      })
      blocks.push(pXml(runs, '<w:keepNext/><w:spacing w:before="80" w:after="25"/>'))
      i++
      continue
    }

    // Bullet / ordered list item
    const bulletMatch = trimmed.match(/^(?:[-*+•]|(\d+[.)]))\s+(.*)$/)
    if (bulletMatch) {
      const prefix = bulletMatch[1] ? `${bulletMatch[1]} ` : '• '
      const prefixRun = `<w:r><w:rPr><w:b/><w:color w:val="${ctx.accentHex}"/></w:rPr><w:t xml:space="preserve">${escapeXml(prefix)}</w:t></w:r>`
      const runs = buildInlineRunsXml(bulletMatch[2], ctx)
      const jcXml = ctx.justify ? '<w:jc w:val="both"/>' : ''
      blocks.push(
        pXml(
          `${prefixRun}${runs}`,
          `<w:spacing w:before="10" w:after="${ctx.bulletGapDxa}"/><w:ind w:left="210" w:hanging="130"/>${jcXml}`,
        ),
      )
      i++
      continue
    }

    // CVMD 1.0 single-line multi-column: A || B || C or {68L 32R} A || B
    const singleCols = parseSingleLineCols(trimmed)
    if (singleCols) {
      const count = singleCols.cols.length
      const specifiedSum = (singleCols.widths ?? []).reduce<number>((acc, w) => acc + (w ?? 0), 0)
      const unspecCount = singleCols.cols.filter((_, idx) => !singleCols.widths?.[idx]).length
      const eachAuto = unspecCount > 0 ? Math.max(10, Math.round((100 - specifiedSum) / unspecCount)) : 0
      const resolvedCols: ColSpec[] = singleCols.cols.map((col, idx) => ({
        widthPct: singleCols.widths?.[idx] ?? eachAuto,
        align:
          singleCols.aligns?.[idx] ??
          (idx === count - 1 && count > 1 ? 'right' : idx === 0 ? 'left' : 'center'),
        lines: [col],
      }))
      blocks.push(buildBorderlessColTableXml(resolvedCols, ctx))
      i++
      continue
    }

    // Regular paragraph
    const runs = buildInlineRunsXml(trimmed, ctx)
    if (runs) {
      const jcXml = ctx.justify ? '<w:jc w:val="both"/>' : ''
      blocks.push(
        pXml(runs, `<w:spacing w:before="15" w:after="${ctx.paragraphGapDxa}"/>${jcXml}`),
      )
    }
    i++
  }

  // ECMA-376 requires a paragraph element immediately before <w:sectPr> when body ends with a table
  if (!blocks.length || blocks[blocks.length - 1].endsWith('</w:tbl>')) {
    blocks.push('<w:p/>')
  }
  return blocks.join('')
}

/** 同步纯函数：生成符合 ECMA-376 规范的原生可编辑 OOXML .docx 字节流（兼容无 DOM 单测与高保真样式配置） */
export function buildResumeDocxBytes(md: string, opts: DocxExportOptions = {}): Uint8Array {
  const enc = new TextEncoder()
  const paperOpts = opts.opts ?? {}
  const seed = opts.seed ?? {}
  const vis = opts.visual ?? {}

  const resolvedPaper = opts.paperSize ?? resolvePaperSize(paperOpts, seed)
  const isLetter = resolvedPaper === 'letter'
  const pageW = isLetter ? 12240 : 11906
  const pageH = isLetter ? 15840 : 16838

  const fallbackMarginX =
    vis.marginXDxa ??
    (typeof paperOpts.marginX === 'number'
      ? Math.max(320, Math.min(1260, Math.round(paperOpts.marginX * 13.5)))
      : 600)
  const fallbackMarginY =
    vis.marginYDxa ??
    (typeof paperOpts.marginY === 'number'
      ? Math.max(280, Math.min(1200, Math.round(paperOpts.marginY * 13.5)))
      : 480)
  const marginLeft = vis.marginLeftDxa ?? fallbackMarginX
  const marginRight = vis.marginRightDxa ?? fallbackMarginX
  const marginTop = vis.marginTopDxa ?? fallbackMarginY
  const marginBottom = vis.marginBottomDxa ?? fallbackMarginY
  const usableWidthDxa = pageW - marginLeft - marginRight

  const accentHex = normalizeHexColor(
    vis.accentHex || paperOpts.color || opts.color || seed.primaryBgColor || seed.primaryColor,
    '0072E5',
  )
  const bodyTextHex = normalizeHexColor(
    vis.bodyTextHex || (seed.primaryColor && isDarkHex(seed.primaryColor) ? seed.primaryColor : '18181B'),
    '18181B',
  )

  const rawFontPx = paperOpts.fontSize ?? opts.fontSize ?? 13.5
  const fallbackHalfPts = Math.max(17, Math.min(28, Math.round(rawFontPx * 0.72 * 2)))
  const bodyHalfPts = vis.bodyHalfPts ?? fallbackHalfPts
  const isCjk = hasCjkText(md)
  const fonts =
    vis.fontAscii && vis.fontEastAsia
      ? { ascii: vis.fontAscii, eastAsia: vis.fontEastAsia }
      : mapFontFamily(paperOpts.fontFamily || seed.font, isCjk)

  // 使用精确 pt 级行高（atLeast），彻底消除 Word/WPS 中文字体默认 1.32× 行距叠乘导致的松散问题
  const lineSpacingRule: 'atLeast' | 'auto' = vis.lineSpacingRule ?? 'atLeast'
  const lineSpacingTwips =
    vis.lineSpacingTwips ??
    (typeof paperOpts.lineHeight === 'number'
      ? Math.max(230, Math.min(400, Math.round(rawFontPx * paperOpts.lineHeight * 13.8)))
      : seed.lineHeight
        ? Math.max(230, Math.min(380, Math.round(seed.lineHeight * 13.2)))
        : Math.max(240, Math.round(bodyHalfPts * 14.5)))

  const h2Style: Required<DocxH2Style> = {
    leftBar: vis.h2Style?.leftBar ?? false,
    leftBarPx: vis.h2Style?.leftBarPx ?? 3,
    leftBarColorHex: normalizeHexColor(vis.h2Style?.leftBarColorHex, accentHex),
    bottomBorder: vis.h2Style?.bottomBorder ?? !(vis.h2Style?.leftBar || vis.h2Style?.solidBgHex),
    bottomBorderColorHex: normalizeHexColor(vis.h2Style?.bottomBorderColorHex, accentHex),
    tintBgHex: vis.h2Style?.tintBgHex ?? null,
    solidBgHex: vis.h2Style?.solidBgHex ?? null,
    textColorHex: normalizeHexColor(
      vis.h2Style?.textColorHex ?? (vis.h2Style?.solidBgHex && isDarkHex(vis.h2Style.solidBgHex) ? 'FFFFFF' : accentHex),
      accentHex,
    ),
    sizeHalfPts: vis.h2Style?.sizeHalfPts ?? Math.max(21, bodyHalfPts + 2),
    paddingLeftPx: vis.h2Style?.paddingLeftPx ?? 10,
    marginTopPx: vis.h2Style?.marginTopPx ?? (typeof paperOpts.moduleGap === 'number' ? paperOpts.moduleGap : 14),
    marginBottomPx: vis.h2Style?.marginBottomPx ?? 6,
    bold: vis.h2Style?.bold ?? true,
  }

  const ctx: DocxBuildCtx = {
    accentHex,
    bodyTextHex,
    codePillBgHex: normalizeHexColor(vis.codePillBgHex, mixHexWithWhite(accentHex, 0.93)),
    codePillFgHex: normalizeHexColor(vis.codePillFgHex, accentHex),
    codePillHalfPts: vis.codePillHalfPts ?? Math.max(15, bodyHalfPts - 3),
    bodyHalfPts,
    h1SizeHalfPts: vis.h1SizeHalfPts ?? Math.max(32, bodyHalfPts + 14),
    h2Style,
    headerAlign: vis.headerAlign ?? 'left',
    headerLeftBar: vis.headerLeftBar ?? null,
    headerBannerBgHex: vis.headerBannerBgHex ?? null,
    headerBannerFgHex: vis.headerBannerFgHex ?? null,
    headerContactColorHex: normalizeHexColor(vis.headerContactColorHex, bodyTextHex),
    headerContactHalfPts: vis.headerContactHalfPts ?? Math.max(17, bodyHalfPts - 1),
    paragraphGapDxa:
      vis.paragraphGapDxa ??
      (typeof paperOpts.paragraphGap === 'number' ? Math.round(paperOpts.paragraphGap * 11) : 32),
    bulletGapDxa:
      vis.bulletGapDxa ??
      (typeof paperOpts.paragraphGap === 'number' ? Math.max(18, Math.round(paperOpts.paragraphGap * 9)) : 28),
    flexGapBeforeDxa: vis.flexGapBeforeDxa ?? 40,
    moduleGapDxa:
      vis.moduleGapDxa ??
      (typeof paperOpts.moduleGap === 'number' ? Math.round(paperOpts.moduleGap * 12) : 140),
    justify: vis.justify ?? Boolean(paperOpts.justify),
    usableWidthDxa,
    rels: [
      {
        id: 'rId1',
        type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles',
        target: 'styles.xml',
      },
    ],
    mediaFiles: [],
    nextRelNum: 2,
    nextDocPrId: 1,
    inlineImages: opts.inlineImages ?? {},
    inlineImgOccCounts: new Map(),
  }

  const bodyXml = buildDocumentBodyXml(md, ctx, vis.topBar ?? null, opts.avatarImage ?? null)

  const hasPng = ctx.mediaFiles.some(m => m.ext === 'png')
  const hasJpeg = ctx.mediaFiles.some(m => m.ext === 'jpeg')

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>${
    hasPng ? '\n  <Default Extension="png" ContentType="image/png"/>' : ''
  }${hasJpeg ? '\n  <Default Extension="jpeg" ContentType="image/jpeg"/>' : ''}
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`

  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${ctx.rels
  .map(
    r =>
      `  <Relationship Id="${r.id}" Type="${r.type}" Target="${escapeXml(r.target)}"${
        r.external ? ' TargetMode="External"' : ''
      }/>`,
  )
  .join('\n')}
</Relationships>`

  const rFontsXml = `<w:rFonts w:ascii="${escapeXml(fonts.ascii)}" w:hAnsi="${escapeXml(fonts.ascii)}" w:eastAsia="${escapeXml(fonts.eastAsia)}" w:cs="${escapeXml(fonts.ascii)}"/>`
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        ${rFontsXml}
        <w:color w:val="${bodyTextHex}"/>
        <w:sz w:val="${bodyHalfPts}"/>
        <w:szCs w:val="${bodyHalfPts}"/>
        <w:lang w:val="en-US" w:eastAsia="zh-CN"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:before="0" w:after="0" w:line="${lineSpacingTwips}" w:lineRule="${lineSpacingRule}"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:rPr>
      ${rFontsXml}
      <w:color w:val="${bodyTextHex}"/>
      <w:sz w:val="${bodyHalfPts}"/>
      <w:szCs w:val="${bodyHalfPts}"/>
    </w:rPr>
  </w:style>
</w:styles>`

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
  <w:body>
    ${bodyXml}
    <w:sectPr>
      <w:pgSz w:w="${pageW}" w:h="${pageH}"/>
      <w:pgMar w:top="${marginTop}" w:right="${marginRight}" w:bottom="${marginBottom}" w:left="${marginLeft}" w:header="360" w:footer="360" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`

  const entries: ZipEntry[] = [
    { name: '[Content_Types].xml', data: enc.encode(contentTypesXml) },
    { name: '_rels/.rels', data: enc.encode(rootRelsXml) },
    { name: 'word/_rels/document.xml.rels', data: enc.encode(docRelsXml) },
    { name: 'word/styles.xml', data: enc.encode(stylesXml) },
    { name: 'word/document.xml', data: enc.encode(documentXml) },
    ...ctx.mediaFiles.map(m => ({ name: `word/media/${m.fileName}`, data: m.bytes })),
  ]

  return buildStoredZip(entries)
}

/** 从浏览器实时渲染的 Shadow DOM 简历画布中提取精确的视觉 DNA（主题色/顶部色带/H2 样式/页边距/字号行距/字体/胶囊配色） */
export function extractVisualProfileFromPaper(
  paperEl: HTMLElement | null,
  seed: TemplateSeed = {},
  opts: PaperOptions = {},
  md = '',
): DocxVisualProfile {
  const fallbackAccent = normalizeHexColor(opts.color || seed.primaryBgColor || seed.primaryColor, '0072E5')
  if (!paperEl || typeof window === 'undefined') {
    return { accentHex: fallbackAccent }
  }

  try {
    const paperCs = window.getComputedStyle(paperEl)
    const cssAccentVar = paperCs.getPropertyValue('--markdown-primary-bg-color').trim()
    const accentHex = normalizeHexColor(opts.color || cssAccentVar || seed.primaryBgColor || seed.primaryColor, '0072E5')
    const bodyTextHex = normalizeHexColor(paperCs.color, '18181B')

    // 1. 顶部装饰色带（::before 或 border-top）
    let topBar: { heightPx: number; colorHex: string } | null = null
    const beforeCs = window.getComputedStyle(paperEl, '::before')
    const beforeH = Number.parseFloat(beforeCs.height) || 0
    const beforeBg = parseCssColorToHex(beforeCs.backgroundColor)
    if (beforeH >= 4 && beforeH <= 60 && beforeBg && beforeBg !== 'FFFFFF') {
      topBar = { heightPx: Math.round(beforeH), colorHex: beforeBg }
    } else {
      const borderTopW = Number.parseFloat(paperCs.borderTopWidth) || 0
      const borderTopC = parseCssColorToHex(paperCs.borderTopColor)
      if (borderTopW >= 4 && borderTopC && borderTopC !== 'FFFFFF') {
        topBar = { heightPx: Math.round(borderTopW), colorHex: borderTopC }
      }
    }

    // 2. 四边页边距（严格按画布 padding 换算并留微调余量，避免 Word 字体略宽造成单字折行）
    const padLeft = opts.marginX ?? (Number.parseFloat(paperCs.paddingLeft) || 40)
    const padRight = opts.marginX ?? (Number.parseFloat(paperCs.paddingRight) || 40)
    const padTopRaw = opts.marginY ?? (Number.parseFloat(paperCs.paddingTop) || 32)
    const padBottom = opts.marginY ?? (Number.parseFloat(paperCs.paddingBottom) || 32)
    const padTop = Math.max(18, padTopRaw - (topBar ? Math.round(topBar.heightPx * 0.45) : 0))
    const marginLeftDxa = Math.max(320, Math.min(1180, Math.round(padLeft * 13.2)))
    const marginRightDxa = Math.max(320, Math.min(1180, Math.round(padRight * 13.2)))
    const marginTopDxa = Math.max(260, Math.min(1100, Math.round(padTop * 12.8)))
    const marginBottomDxa = Math.max(260, Math.min(1100, Math.round(padBottom * 12.8)))

    // 3. 正文真实字号、精确行高与列表/多栏间距
    const bodySample = (paperEl.querySelector('li, .resume-module p, p') as HTMLElement | null) || paperEl
    const bodyCs = window.getComputedStyle(bodySample)
    const bodyFsPx = Number.parseFloat(bodyCs.fontSize) || opts.fontSize || 13.5
    const bodyHalfPts = Math.max(17, Math.min(26, Math.round(bodyFsPx * 0.72 * 2)))
    const parsedLh = Number.parseFloat(bodyCs.lineHeight)
    const bodyLhPx = Number.isFinite(parsedLh) && parsedLh > bodyFsPx * 0.9 ? parsedLh : bodyFsPx * 1.5
    const lineSpacingTwips = Math.max(220, Math.min(390, Math.round(bodyLhPx * 13.6)))

    const liEl = paperEl.querySelector('li') as HTMLElement | null
    let bulletGapDxa = 26
    if (liEl) {
      const liCs = window.getComputedStyle(liEl)
      const liGapPx = (Number.parseFloat(liCs.marginTop) || 0) + (Number.parseFloat(liCs.marginBottom) || 0)
      bulletGapDxa = Math.max(16, Math.min(85, Math.round(liGapPx * 8.5)))
    }

    const flexEl = paperEl.querySelector('.flex-layout') as HTMLElement | null
    let flexGapBeforeDxa = 38
    if (flexEl) {
      const flCs = window.getComputedStyle(flexEl)
      const flTopPx = (Number.parseFloat(flCs.paddingTop) || 0) + (Number.parseFloat(flCs.marginTop) || 0)
      flexGapBeforeDxa = Math.max(24, Math.min(100, Math.round(flTopPx * 9)))
    }

    // 4. 页眉对齐、左装饰竖线、深色页眉横幅与联系方式配色
    const h1El = paperEl.querySelector('h1') as HTMLElement | null
    const h1Cs = h1El ? window.getComputedStyle(h1El) : null
    const headerAlign: 'left' | 'center' = h1Cs?.textAlign === 'center' ? 'center' : 'left'
    const h1SizeHalfPts = h1Cs
      ? Math.max(28, Math.min(46, Math.round((Number.parseFloat(h1Cs.fontSize) || 22) * 0.72 * 2)))
      : 36

    const headEl = paperEl.querySelector('.head-layout') as HTMLElement | null
    const headCs = headEl ? window.getComputedStyle(headEl) : null
    const headBg = headCs ? parseCssColorToHex(headCs.backgroundColor) : null
    const headerBannerBgHex = headBg && headBg !== 'FFFFFF' ? headBg : null
    const headerBannerFgHex = headerBannerBgHex ? (isDarkHex(headerBannerBgHex) ? 'FFFFFF' : bodyTextHex) : null

    let headerLeftBar: { widthPx: number; colorHex: string } | null = null
    if (headCs && !headerBannerBgHex) {
      const hBlW = Number.parseFloat(headCs.borderLeftWidth) || 0
      const hBlC = parseCssColorToHex(headCs.borderLeftColor)
      if (hBlW >= 2 && hBlC && hBlC !== 'FFFFFF') {
        headerLeftBar = { widthPx: Math.round(hBlW), colorHex: hBlC }
      }
    }

    const contactEl = (paperEl.querySelector('.head-layout p, h1 ~ p') as HTMLElement | null) || null
    const contactCs = contactEl ? window.getComputedStyle(contactEl) : null
    const headerContactColorHex = normalizeHexColor(contactCs?.color, bodyTextHex)
    const headerContactHalfPts = contactCs
      ? Math.max(16, Math.min(bodyHalfPts, Math.round((Number.parseFloat(contactCs.fontSize) || bodyFsPx) * 0.72 * 2)))
      : Math.max(17, bodyHalfPts - 1)

    // 5. H2 章节标题视觉 DNA（真实左竖条粗细/颜色/缩进、下划线、浅底色带、实心深底、字重与段间距）
    const h2El = paperEl.querySelector('h2') as HTMLElement | null
    const h2Style: DocxH2Style = {
      leftBar: false,
      bottomBorder: true,
      tintBgHex: null,
      solidBgHex: null,
      textColorHex: accentHex,
      bold: true,
    }
    if (h2El) {
      const h2Cs = window.getComputedStyle(h2El)
      const h2AfterCs = window.getComputedStyle(h2El, '::after')
      const blW = Number.parseFloat(h2Cs.borderLeftWidth) || 0
      const bbW = Number.parseFloat(h2Cs.borderBottomWidth) || 0
      const blC = parseCssColorToHex(h2Cs.borderLeftColor)
      const bbC = parseCssColorToHex(h2Cs.borderBottomColor)
      const h2Bg = parseCssColorToHex(h2Cs.backgroundColor)
      const h2AfterBg = parseCssColorToHex(h2AfterCs.backgroundColor)
      const h2AfterOp = Number.parseFloat(h2AfterCs.opacity)
      const h2TextHex = parseCssColorToHex(h2Cs.color)
      const h2Fw = Number.parseInt(h2Cs.fontWeight, 10)

      h2Style.leftBar = blW >= 2
      h2Style.leftBarPx = Math.max(2, Math.min(6, Math.round(blW || 3)))
      h2Style.leftBarColorHex = blC || accentHex
      h2Style.bottomBorder = bbW >= 1 || (!h2Style.leftBar && !h2Bg)
      h2Style.bottomBorderColorHex = bbC || accentHex
      h2Style.paddingLeftPx = Math.max(6, Math.min(18, Math.round(Number.parseFloat(h2Cs.paddingLeft) || 10)))
      h2Style.marginTopPx = Math.max(8, Math.min(26, Math.round(opts.moduleGap ?? (Number.parseFloat(h2Cs.marginTop) || 14))))
      h2Style.marginBottomPx = Math.max(3, Math.min(14, Math.round(Number.parseFloat(h2Cs.marginBottom) || 6)))
      h2Style.bold = Number.isFinite(h2Fw) ? h2Fw >= 500 : true

      if (h2Bg && h2Bg !== 'FFFFFF') {
        if (isDarkHex(h2Bg)) {
          h2Style.solidBgHex = h2Bg
          h2Style.bottomBorder = false
        } else {
          h2Style.tintBgHex = h2Bg
        }
      } else if (h2AfterBg && h2AfterBg !== 'FFFFFF') {
        const effWhite = Number.isFinite(h2AfterOp) && h2AfterOp < 0.5 ? Math.max(0.88, 1 - h2AfterOp * 1.4) : 0.93
        h2Style.tintBgHex = mixHexWithWhite(h2AfterBg, effWhite)
      }
      if (h2TextHex) h2Style.textColorHex = h2TextHex
      const h2Fs = Number.parseFloat(h2Cs.fontSize)
      if (Number.isFinite(h2Fs) && h2Fs > 10) {
        h2Style.sizeHalfPts = Math.max(20, Math.min(32, Math.round(h2Fs * 0.72 * 2)))
      }
    }

    // 6. 行内标签胶囊（`code`）配色与字号
    const codeEl = paperEl.querySelector('code.single-code, code') as HTMLElement | null
    let codePillBgHex = mixHexWithWhite(accentHex, 0.93)
    let codePillFgHex = accentHex
    let codePillHalfPts = Math.max(15, bodyHalfPts - 3)
    if (codeEl) {
      const cCs = window.getComputedStyle(codeEl)
      const cBg = parseCssColorToHex(cCs.backgroundColor)
      const cFg = parseCssColorToHex(cCs.color)
      const cFs = Number.parseFloat(cCs.fontSize)
      if (cBg && cBg !== 'FFFFFF') codePillBgHex = cBg
      if (cFg) codePillFgHex = cFg
      if (Number.isFinite(cFs) && cFs >= 9) {
        codePillHalfPts = Math.max(15, Math.min(bodyHalfPts - 1, Math.round(cFs * 0.68 * 2)))
      }
    }

    const preferCjk = hasCjkText(md || paperEl.textContent || '')
    const fonts = mapFontFamily(opts.fontFamily || bodyCs.fontFamily || paperCs.fontFamily || seed.font, preferCjk)

    return {
      accentHex,
      bodyTextHex,
      bodyHalfPts,
      topBar,
      headerAlign,
      headerLeftBar,
      headerBannerBgHex,
      headerBannerFgHex,
      headerContactColorHex,
      headerContactHalfPts,
      h1SizeHalfPts,
      h2Style,
      codePillBgHex,
      codePillFgHex,
      codePillHalfPts,
      fontAscii: fonts.ascii,
      fontEastAsia: fonts.eastAsia,
      marginTopDxa,
      marginBottomDxa,
      marginLeftDxa,
      marginRightDxa,
      lineSpacingTwips,
      lineSpacingRule: 'atLeast',
      bulletGapDxa,
      flexGapBeforeDxa,
      justify: Boolean(opts.justify),
    }
  } catch {
    return { accentHex: fallbackAccent }
  }
}

async function rasterizeImageToPng(
  src: string,
  spec: {
    widthPx: number
    heightPx: number
    shape?: AvatarShape
    borderWidth?: number
    borderColor?: string
    coverCrop?: boolean
  },
): Promise<Uint8Array | null> {
  if (!src || typeof document === 'undefined') return null
  let objectUrl: string | null = null
  try {
    let imgSrc = src
    // 同源相对路径或 SVG 先通过 fetch 转 Blob URL，避免 Canvas 跨域污染或 SVG 尺寸缺失
    if (src.startsWith('/') || src.startsWith(window.location.origin)) {
      const resp = await fetch(src).catch(() => null)
      if (resp?.ok) {
        const blob = await resp.blob()
        objectUrl = URL.createObjectURL(blob)
        imgSrc = objectUrl
      }
    }

    const img = await new Promise<HTMLImageElement | null>(resolve => {
      const el = new Image()
      if (!imgSrc.startsWith('data:') && !imgSrc.startsWith('blob:')) {
        el.crossOrigin = 'anonymous'
      }
      el.onload = () => resolve(el)
      el.onerror = () => resolve(null)
      el.src = imgSrc
    })
    if (!img || !img.naturalWidth || !img.naturalHeight) return null

    const dpr = 2
    const w = Math.max(24, Math.round(spec.widthPx))
    const h = Math.max(24, Math.round(spec.heightPx))
    const canvas = document.createElement('canvas')
    canvas.width = w * dpr
    canvas.height = h * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.scale(dpr, dpr)

    const bw = Math.max(0, Math.min(8, Math.round(spec.borderWidth ?? 0)))
    const inset = bw / 2
    const clipPath = () => {
      ctx.beginPath()
      if (spec.shape === 'circle') {
        const r = Math.min(w, h) / 2 - inset
        ctx.arc(w / 2, h / 2, Math.max(4, r), 0, Math.PI * 2)
      } else if (spec.shape === 'round-square') {
        const r = Math.min(10, Math.min(w, h) / 4)
        const x = inset
        const y = inset
        const rw = w - inset * 2
        const rh = h - inset * 2
        ctx.moveTo(x + r, y)
        ctx.arcTo(x + rw, y, x + rw, y + rh, r)
        ctx.arcTo(x + rw, y + rh, x, y + rh, r)
        ctx.arcTo(x, y + rh, x, y, r)
        ctx.arcTo(x, y, x + rw, y, r)
        ctx.closePath()
      } else {
        ctx.rect(inset, inset, w - inset * 2, h - inset * 2)
      }
    }

    ctx.save()
    clipPath()
    ctx.clip()

    if (spec.coverCrop) {
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight)
      const dw = img.naturalWidth * scale
      const dh = img.naturalHeight * scale
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
    } else {
      ctx.drawImage(img, 0, 0, w, h)
    }
    ctx.restore()

    if (bw > 0) {
      ctx.save()
      clipPath()
      ctx.lineWidth = bw
      ctx.strokeStyle = spec.borderColor || '#0072E5'
      ctx.stroke()
      ctx.restore()
    }

    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
    if (!blob) return null
    return new Uint8Array(await blob.arrayBuffer())
  } catch {
    return null
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl)
  }
}

/** 浏览器端高保真异步 Word (.docx) 生成：实时采集画布样式 DNA + 真实嵌入圆形/圆角头像与正文插图 */
export async function buildHighFidelityDocxBytes(input: {
  md: string
  title?: string
  seed?: TemplateSeed
  opts?: PaperOptions
  photo?: string
  paperEl?: HTMLElement | null
}): Promise<Uint8Array> {
  const opts = input.opts ?? {}
  const seed = input.seed ?? {}
  const paperEl = input.paperEl ?? null
  const visual = extractVisualProfileFromPaper(paperEl, seed, opts, input.md)
  const accentCss = `#${visual.accentHex || '0072E5'}`

  let imgCounter = 1
  let avatarImage: DocxEmbeddedImage | null = null
  const inlineImages: Record<string, DocxEmbeddedImage> = {}

  // 1. 嵌入头像（按画布实际宽高、圆形/圆角裁切与边框渲染为 2x 高清 PNG）
  if (!opts.avatar?.hidden && !opts.atsBlind) {
    const liveAvatarEl = paperEl?.querySelector('img[data-cv-avatar="1"]') as HTMLImageElement | null
    const avatarSrc =
      liveAvatarEl?.getAttribute('src') ||
      normalizeAvatarUrl(input.photo) ||
      normalizeAvatarUrl(seed.avatar?.url)
    if (avatarSrc) {
      const shape = opts.avatar?.shape ?? (seed.avatar ? normalizeAvatarShape(seed.avatar.type) : 'round-square')
      const liveW = liveAvatarEl ? Math.round(liveAvatarEl.offsetWidth || Number.parseFloat(liveAvatarEl.style.width) || 0) : 0
      const widthPx = Math.max(48, Math.min(180, opts.avatar?.width ?? (liveW || 86)))
      const heightPx = shape === 'circle' ? widthPx : Math.round(widthPx * 1.25)
      const borderColorRaw = resolveImageBorderColor(opts.avatar?.borderColor)
      const resolvedBorderColor = borderColorRaw.startsWith('var(') ? accentCss : borderColorRaw
      const bytes = await rasterizeImageToPng(avatarSrc, {
        widthPx,
        heightPx,
        shape,
        borderWidth: opts.avatar?.borderWidth ?? 0,
        borderColor: resolvedBorderColor,
        coverCrop: true,
      })
      if (bytes) {
        avatarImage = {
          fileName: `image${imgCounter++}.png`,
          ext: 'png',
          bytes,
          widthPx: Math.min(110, widthPx),
          heightPx: shape === 'circle' ? Math.min(110, widthPx) : Math.round(Math.min(110, widthPx) * 1.25),
          alt: '个人头像',
        }
      }
    }
  }

  // 2. 嵌入正文非水印插图
  if (paperEl) {
    const bodyImgs = Array.from(paperEl.querySelectorAll('img')).filter(
      el => el.getAttribute('data-cv-avatar') !== '1' && el.getAttribute('data-cv-layer') !== 'watermark',
    ) as HTMLImageElement[]
    for (const imgEl of bodyImgs) {
      const key = imgEl.getAttribute('data-cv-img-key')
      const src = imgEl.getAttribute('src') || ''
      if (!key || !src) continue
      const cfg = opts.images?.[key]
      const widthPx = Math.max(40, Math.min(540, cfg?.width ?? (Math.round(imgEl.offsetWidth) || 180)))
      const natRatio =
        imgEl.naturalWidth > 0 && imgEl.naturalHeight > 0 ? imgEl.naturalHeight / imgEl.naturalWidth : 0.65
      const heightPx = Math.max(24, Math.round(widthPx * natRatio))
      const borderColorRaw = resolveImageBorderColor(cfg?.borderColor)
      const resolvedBorderColor = borderColorRaw.startsWith('var(') ? accentCss : borderColorRaw
      const bytes = await rasterizeImageToPng(src, {
        widthPx,
        heightPx,
        shape: cfg?.radius && cfg.radius > 0 ? 'round-square' : 'square',
        borderWidth: cfg?.borderWidth ?? 0,
        borderColor: resolvedBorderColor,
        coverCrop: false,
      })
      if (bytes) {
        inlineImages[key] = {
          fileName: `image${imgCounter++}.png`,
          ext: 'png',
          bytes,
          widthPx,
          heightPx,
          alt: imgEl.getAttribute('alt') || '插图',
          align: cfg?.align ?? 'center',
        }
      }
    }
  }

  return buildResumeDocxBytes(input.md, {
    title: input.title,
    color: opts.color || seed.primaryBgColor || seed.primaryColor,
    fontSize: opts.fontSize,
    paperSize: resolvePaperSize(opts, seed),
    opts,
    seed,
    visual,
    avatarImage,
    inlineImages,
  })
}
