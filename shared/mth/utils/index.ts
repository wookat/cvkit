import { type IListItem } from '../lib/core/parseNoOrderList'
import { parseNormalText } from '../lib/core/parseText'

export type ColumnAlign = 'left' | 'center' | 'right' | 'justify'

export interface ColumnSpec {
  width?: number
  align?: ColumnAlign
}

export interface ParsedSingleLineCols {
  cols: string[]
  widths?: Array<number | undefined>
  aligns?: Array<ColumnAlign | undefined>
  hasExplicitSpecs: boolean
}

// 正则（非贪婪匹配）
export const matchTitle = /^(#+)\s+(.*)$/,
  matchOrderList = /^\s*(\d+)\.\s(.*)/,
  matchSuperLink = /\[([^\[\]\n]+)\]\(([^)\n]+)\)/,
  matchImage = /!\[([^\]]*)\]\(([^)\n]+)\)/

export function processFormat(list: string[]) {
  if (/^\s+/.test(list[0])) {
    list[0] = list[0].replace(/^(\s+)/g, () => '\n')
  }
  if (!list[0].startsWith('\n')) {
    list[0] = '\n' + list[0]
  }
}

export function genTemplateStringOfNodes(nodes: IListItem[], isOrder: boolean) {
  let listString = ''
  for (const node of nodes) {
    const childrenString = node.children.length
      ? genTemplateStringOfNodes(node.children, isOrder)
      : ''
    if (node.line !== undefined) {
      if (node.children.length) {
        listString += `<li><span data-md-line="${node.line}">${parseNormalText(node.value, true)}</span>${childrenString}</li>`
      } else {
        listString += `<li data-md-line="${node.line}">${parseNormalText(node.value, true)}</li>`
      }
    } else {
      listString += `<li>${parseNormalText(node.value + childrenString, true)}</li>`
    }
  }
  return `<${isOrder ? 'ol' : 'ul'}>${listString}</${isOrder ? 'ol' : 'ul'}>`
}

export function isOrderList(s: string) {
  return matchOrderList.test(s)
}

export function isNoOrderList(s: string) {
  const idx = s.indexOf('- ')
  return idx === 0 || (idx !== -1 && !s.slice(0, idx).trim())
}

export function isTitle(s: string) {
  return /^\s*#{1,6}\s/.test(s)
}

export function isImage(s: string) {
  return matchImage.test(s)
}

export function isSuperLink(s: string) {
  return matchSuperLink.test(s)
}

export function isPreCode(s: string) {
  return s.trimStart().startsWith('```')
}

export function isBLock(s: string) {
  return /^>/.test(s.trim())
}

export function isNeedEndChar(i: number, n: number, ch: string) {
  return i < n - 1 ? ch : ''
}

export function isHTMLTag(s: string) {
  return [
    'span',
    'p',
    'q',
    'ul',
    'li',
    'ol',
    'div',
    'strong',
    'a',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'i',
  ].includes(s)
}

export function isFile(s: string) {
  return [
    'txt',
    'vue',
    'js',
    'css',
    'html',
    'png',
    'jpg',
    'gif',
    'ts',
    'less',
    'scss',
    'json',
    'md',
  ].includes(s)
}

export function isNormalData(content: string) {
  return (
    !content.includes('<') &&
    !content.includes(')') &&
    !content.includes('(') &&
    !content.includes('{') &&
    !content.includes('}')
  )
}

export function isComments(s: string) {
  return s.startsWith('//') || s.startsWith('/*') || s.startsWith('*') || s.startsWith('#')
}

// 水平分割线（统一兼容 --- / *** / ___ 标准 Markdown 分割线）
export function isHorizontalLine(s: string) {
  return /^\s*(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$/.test(s)
}

export function isFrontChar(i: number, s: string) {
  return i !== 0 ? s : ''
}

export function isTable(s: string) {
  return s.trim()[0] === '|'
}

export function native(s: string) {
  return s.replace(/</g, '&lt;')
}

const MAX_DATA_IMG_CHARS = 512_000
const RASTER_DATA_IMG_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i
const SAFE_LINK_SCHEME_RE = /^(https?:|mailto:|tel:)/i
const HAS_SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i

export function escapeAttr(s: string): string {
  return String(s ?? '')
    .replace(/&(?!(?:lt|gt|amp|quot|#39);)/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function decodeHtmlEntitiesForSchemeCheck(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
      const cp = parseInt(hex, 16)
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : ''
    })
    .replace(/&#(\d+);?/g, (_, dec) => {
      const cp = parseInt(dec, 10)
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : ''
    })
    .replace(/&colon;/gi, ':')
    .replace(/&tab;/gi, '\t')
    .replace(/&newline;/gi, '\n')
}

export function sanitizeLinkHref(raw: string): string {
  const trimmed = String(raw ?? '').trim()
  if (!trimmed || /\s/.test(trimmed)) return '#'
  const compact = decodeHtmlEntitiesForSchemeCheck(trimmed).replace(/[\u0000-\u0020]+/g, '')
  if (HAS_SCHEME_RE.test(compact) && !SAFE_LINK_SCHEME_RE.test(compact)) {
    return '#'
  }
  return escapeAttr(trimmed)
}

export function sanitizeImageSrc(raw: string): string {
  const trimmed = String(raw ?? '').trim()
  if (!trimmed || /\s/.test(trimmed)) return ''
  if (RASTER_DATA_IMG_RE.test(trimmed)) {
    return trimmed.length <= MAX_DATA_IMG_CHARS ? escapeAttr(trimmed) : ''
  }
  if (/^https?:\/\//i.test(trimmed) || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
    return escapeAttr(trimmed)
  }
  return ''
}

// ---- CVMD 1.0 统一列规格解析（68L / 32R / 30C / 25J / 50 / R / L / C / J） ----

const ALIGN_MAP: Readonly<Record<string, ColumnAlign>> = {
  l: 'left',
  c: 'center',
  r: 'right',
  j: 'justify',
  left: 'left',
  center: 'center',
  right: 'right',
  justify: 'justify',
}

export function parseColSpecToken(raw: string): ColumnSpec | null {
  const t = raw.trim().toLowerCase()
  if (!t) return null
  if (t === '-' || t === 'auto') return {}
  const m = /^(\d{1,2})?(l|c|r|j|left|center|right|justify)?$/.exec(t)
  if (!m || (!m[1] && !m[2])) return null
  const spec: ColumnSpec = {}
  if (m[1]) {
    const w = Number(m[1])
    if (w >= 5 && w <= 95) spec.width = w
  }
  if (m[2]) spec.align = ALIGN_MAP[m[2]]
  return spec
}

export function parseColSpecList(raw: string): ColumnSpec[] {
  const parts = raw.trim().split(/\s+/).filter(Boolean)
  const out: ColumnSpec[] = []
  for (const part of parts) {
    const spec = parseColSpecToken(part)
    if (!spec) return []
    out.push(spec)
  }
  return out
}

export function formatColSpecToken(spec: ColumnSpec): string {
  const w = typeof spec.width === 'number' && Number.isFinite(spec.width) ? String(Math.round(spec.width)) : ''
  const a =
    spec.align === 'left'
      ? 'L'
      : spec.align === 'center'
        ? 'C'
        : spec.align === 'right'
          ? 'R'
          : spec.align === 'justify'
            ? 'J'
            : ''
  return `${w}${a}`
}

const SINGLE_LINE_SPEC_PREFIX_RE = /^\{((?:\s*(?:\d{1,2}[LCRJ]?|[LCRJ]|-)){2,6})\}\s+/i

/** 解析 CVMD 1.0 单行多栏：A || B || C 或 {68L 32R} A || B（严格保护块前缀、行内代码、链接与 \|| 转义） */
export function parseSingleLineCols(rawLine: string): ParsedSingleLineCols | null {
  if (!rawLine || !rawLine.includes('||')) return null
  const trimmed = rawLine.trim()
  if (!trimmed) return null
  // 零误伤守卫：块级行绝不触发单行 ||
  if (
    trimmed.startsWith('#') ||
    trimmed.startsWith('- ') ||
    /^\d+\.\s/.test(trimmed) ||
    trimmed.startsWith('>') ||
    trimmed.startsWith('|') ||
    trimmed.startsWith('```') ||
    trimmed.startsWith(':::')
  ) {
    return null
  }

  let body = trimmed
  let explicitSpecs: ColumnSpec[] | null = null
  const prefixMatch = SINGLE_LINE_SPEC_PREFIX_RE.exec(body)
  if (prefixMatch) {
    const parsed = parseColSpecList(prefixMatch[1])
    if (parsed.length >= 2) {
      explicitSpecs = parsed
      body = body.slice(prefixMatch[0].length)
    }
  }

  // 扫描切分 ||：跳过反引号代码段、链接/图片 (...) 以及转义 \||
  const cols: string[] = []
  let cur = ''
  let i = 0
  const n = body.length
  while (i < n) {
    // 跳过行内代码
    if (body[i] === '`') {
      let tickLen = 1
      while (i + tickLen < n && body[i + tickLen] === '`') tickLen++
      const fence = '`'.repeat(tickLen)
      const closeIdx = body.indexOf(fence, i + tickLen)
      if (closeIdx !== -1) {
        cur += body.slice(i, closeIdx + tickLen)
        i = closeIdx + tickLen
        continue
      }
      cur += fence
      i += tickLen
      continue
    }

    // 跳过链接/图片 URL 括号区 [..](...) / ![..](...)（仅匹配紧邻的 ] 接 (，绝不跨列吞掉 [文字]{#hex} || [链接](url)）
    if (body[i] === '[' && (i === 0 || body[i - 1] !== '\\')) {
      const closeBracket = body.indexOf(']', i + 1)
      if (
        closeBracket !== -1 &&
        body[closeBracket + 1] === '(' &&
        !body.slice(i + 1, closeBracket).includes('[')
      ) {
        const closeParen = body.indexOf(')', closeBracket + 2)
        if (closeParen !== -1) {
          cur += body.slice(i, closeParen + 1)
          i = closeParen + 1
          continue
        }
      }
    }

    // 转义 \|| 保留为 \||（交由 parseNormalText 还原字面 ||，不触发分栏）
    if (body[i] === '\\' && body[i + 1] === '|' && body[i + 2] === '|') {
      cur += '\\||'
      i += 3
      continue
    }

    // 连续 3 个及以上竖线（如 |||）整体视为字面量，不切分也不遗留尾巴
    if (body[i] === '|' && body[i + 1] === '|') {
      let runLen = 2
      while (i + runLen < n && body[i + runLen] === '|') runLen++
      if (runLen >= 3) {
        cur += body.slice(i, i + runLen)
        i += runLen
        continue
      }
      cols.push(cur.trim())
      cur = ''
      i += 2
      continue
    }

    cur += body[i]
    i++
  }
  cols.push(cur.trim())

  if (cols.length < 2 || cols.length > 6) return null
  if (cols.every(c => !c)) return null

  if (explicitSpecs) {
    const widths: Array<number | undefined> = cols.map((_, idx) => explicitSpecs[idx]?.width)
    const aligns: Array<ColumnAlign | undefined> = cols.map((_, idx) => explicitSpecs[idx]?.align)
    return { cols, widths, aligns, hasExplicitSpecs: true }
  }
  return { cols, hasExplicitSpecs: false }
}

// ---- CVMD 1.0 容器指令（::: header / ::: main / ::: cols / ||| / :::） ----

export function isCvmdHeaderOpen(s: string): boolean {
  return /^:::+\s*header$/i.test(s.trim())
}

export function isCvmdMainOpen(s: string): boolean {
  return /^:::+\s*main$/i.test(s.trim())
}

export function isCvmdColsOpen(s: string): boolean {
  return /^:::+\s*cols(?:\s+(?:(?:\d{1,2}[LCRJ]?|[LCRJ]|-)\s*)+)?$/i.test(s.trim())
}

export function parseCvmdColsSpecs(s: string): ColumnSpec[] {
  const m = /^:::+\s*cols(?:\s+(.+))?$/i.exec(s.trim())
  if (!m || !m[1]) return []
  return parseColSpecList(m[1])
}

export function isCvmdColSep(s: string): boolean {
  return /^\|\|\|(?:\s+(?:\d{1,2}[LCRJ]?|[LCRJ]))?$/i.test(s.trim())
}

export function parseCvmdColSepSpec(s: string): ColumnSpec | null {
  const m = /^\|\|\|\s+(.+)$/i.exec(s.trim())
  if (!m) return null
  return parseColSpecToken(m[1])
}

export function isCvmdClose(s: string): boolean {
  return /^:::+$/.test(s.trim())
}

// ---- 历史 CodeCV 指令（保留向后兼容读取） ----

export function isMultColumnStart(s: string) {
  return /^:::+\s*start(?:\s+\d+)?(?:\s+(?:left|right|center|justify))?$/i.test(s.trim())
}

export function isMultColumnEnd(s: string) {
  return /^:::+\s*end$/i.test(s.trim())
}

export function isMultColumn(s: string) {
  return /^:::+\s*(?:(?:\d+(?:\s+(?:left|right|center|justify))?)|(?:left|right|center|justify))?$/i.test(s.trim())
}

export function columnSpec(s: string): ColumnSpec {
  const t = s.trim()
  const ms = /^:::+\s*start(?:\s+(\d+))?(?:\s+(left|right|center|justify))?$/i.exec(t)
  if (ms) {
    return {
      ...(ms[1] ? { width: +ms[1] } : {}),
      ...(ms[2] ? { align: ms[2].toLowerCase() as ColumnAlign } : {}),
    }
  }
  const mc = /^:::+\s*(?:(\d+)(?:\s+(left|right|center|justify))?|(left|right|center|justify))$/i.exec(t)
  if (mc) {
    const align = (mc[2] || mc[3])?.toLowerCase() as ColumnAlign | undefined
    return {
      ...(mc[1] ? { width: +mc[1] } : {}),
      ...(align ? { align } : {}),
    }
  }
  return {}
}

export function isHeadLayoutStart(s: string) {
  return s.trim() === '::: headStart'
}

export function isHeadLayoutEnd(s: string) {
  return s.trim() === '::: headEnd'
}

export function isMainLayoutStart(s: string) {
  return s.trim() === '::: mainStart'
}

export function isMainLayoutEnd(s: string) {
  return s.trim() === '::: mainEnd'
}

export function isAnyContainerOpen(s: string): boolean {
  return (
    isCvmdHeaderOpen(s) ||
    isCvmdMainOpen(s) ||
    isCvmdColsOpen(s) ||
    isHeadLayoutStart(s) ||
    isMainLayoutStart(s) ||
    isMultColumnStart(s)
  )
}
