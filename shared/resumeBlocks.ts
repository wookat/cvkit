// 双向无损「结构化简历区块 ⇄ CVMD 1.0 Markdown」核心引擎（覆盖全部 160 套皮肤零降级、零语法暴露、正文图片全量保真、局部脏标记无损）
import {
  defaultColumnAligns,
  defaultColumnWidths,
  formatCvmdSpecsHeader,
  resolveColumnAligns,
  resolveColumnWidths,
  type ColumnAlign,
} from './columnRatios'
import { ICON_NAME_SET } from './mth/icons'
import {
  columnSpec,
  isAnyContainerOpen,
  isCvmdClose,
  isCvmdColSep,
  isCvmdColsOpen,
  isCvmdHeaderOpen,
  isCvmdMainOpen,
  isHeadLayoutEnd,
  isHeadLayoutStart,
  isMainLayoutEnd,
  isMainLayoutStart,
  isMultColumn,
  isMultColumnEnd,
  isMultColumnStart,
  isPreCode,
  parseCvmdColSepSpec,
  parseCvmdColsSpecs,
  parseSingleLineCols,
  type ColumnSpec,
} from './mth/utils/index'

export type { ColumnAlign } from './columnRatios'
export type HeaderColLayout = '1col' | '2col' | '3col' | '4col' | '5col' | '6col'

export function colLayoutToCount(layout: HeaderColLayout): number {
  const n = Number.parseInt(layout, 10)
  return Number.isFinite(n) && n >= 1 && n <= 6 ? n : 1
}

export function countToColLayout(count: number): HeaderColLayout {
  const clamped = Math.max(1, Math.min(6, Math.round(count)))
  return `${clamped}col` as HeaderColLayout
}
export type ListDisplayLayout = 'list' | '2col-grid' | 'paragraph'
export type PageEnvelope = 'standard' | 'main-wrap' | 'sidebar-rows' | 'split-page'
export type SectionKind = 'entries' | 'list' | 'text' | 'table' | 'raw'

export interface ContactItem {
  id: string
  icon?: string
  text: string
  href?: string
}

export interface HeaderStructuralMeta {
  avatarMd?: string
  avatarSide?: 'left' | 'right'
  badgeMd?: string
  outerColArgs?: string[]
  nestedMetaCols?: number
}

export interface HeaderBlock {
  rawMd: string
  dirty: boolean
  hasHeadWrapper: boolean
  nameHeadingLevel: 1 | 2 | 3
  structuralMeta?: HeaderStructuralMeta
  preservedImages?: string[]
  name: string
  headline: string
  contacts: ContactItem[]
  sidebarSections?: ResumeSectionBlock[]
}

export interface ExperienceEntry {
  id: string
  rawMd: string
  dirty: boolean
  layout: HeaderColLayout
  cols: string[]
  colWidths?: number[]
  colAligns?: ColumnAlign[]
  iconToken?: string
  badges: string[]
  summary: string
  bullets: string[]
}

export interface KeyValueItem {
  id: string
  label: string
  text: string
}

export interface TableBlockData {
  headers: string[]
  rows: string[][]
}

export interface ResumeSectionBlock {
  id: string
  rawMd: string
  dirty: boolean
  title: string
  iconToken?: string
  startLine?: number
  kind: SectionKind
  preservedImages?: string[]
  preambleMd?: string
  preambleItems?: KeyValueItem[]
  preambleFlex?: boolean
  entries?: ExperienceEntry[]
  listLayout?: 'list' | '2col-grid'
  items?: KeyValueItem[]
  paragraphs?: string[]
  table?: TableBlockData
}

export interface ResumeDocumentModel {
  pageEnvelope: PageEnvelope
  header: HeaderBlock
  sections: ResumeSectionBlock[]
  /** 内部原样保真元数据（供序列化器在未修改区域 100% 字节无损输出） */
  _rawSource: string
  _leadingWs: string
  _trailingWs: string
  _headerBodySep: string
  _sectionSeps: string[]
  _structureDirty?: boolean
}

const STANDALONE_IMG_RE = /^!\[[^\]]*\]\([^)\n]+\)$/

let idCounter = 0
function nextId(prefix: string): string {
  idCounter += 1
  return `${prefix}_${idCounter}`
}

function cleanSpaces(s: string): string {
  return s.replace(/&nbsp;/gi, ' ').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()
}

function stripBoldMarkers(s: string): string {
  return s.replace(/\*\*/g, '').trim()
}

function stripIconPrefix(s: string): { iconToken?: string; rest: string } {
  const t = s.trim()
  const cvmd = /^:([a-zA-Z0-9_]+):\s+(.*)$/.exec(t)
  if (cvmd && ICON_NAME_SET.has(cvmd[1].toLowerCase())) {
    return { iconToken: cvmd[1].toLowerCase(), rest: cvmd[2].trim() }
  }
  const leg = /^icon:([a-zA-Z0-9_-]+)\s+(.*)$/.exec(t)
  if (leg) return { iconToken: leg[1], rest: leg[2].trim() }
  return { rest: t }
}

function stripInlineIcons(s: string): string {
  return s
    .replace(/\bicon:[a-zA-Z0-9_-]+\s*/g, ' ')
    .replace(/(^|[^A-Za-z0-9_/:-]):([a-zA-Z0-9_]+):(?![A-Za-z0-9_/:-])\s*/g, (m, lead: string, name: string) =>
      ICON_NAME_SET.has(name.toLowerCase()) ? `${lead} ` : m,
    )
}

export function extractTitleBadgesAndIcon(rawCol: string): {
  iconToken?: string
  text: string
  badges: string[]
} {
  let s = rawCol.replace(/&nbsp;/gi, ' ').replace(/\u00a0/g, ' ').trim()
  const iconRes = stripIconPrefix(s)
  const iconToken = iconRes.iconToken
  s = iconRes.rest

  const badges: string[] = []
  s = s.replace(/`([^`]{1,28})`/g, (_match, inner: string, offset: number, full: string) => {
    const before = full.slice(0, offset)
    const openParens = (before.match(/[(\uff08]/g)?.length ?? 0) - (before.match(/[)\uff09]/g)?.length ?? 0)
    if (openParens > 0) return inner.trim()
    const t = inner.trim()
    if (t) badges.push(t)
    return ' '
  })

  s = stripInlineIcons(s)
  s = stripBoldMarkers(s)
  return { ...(iconToken ? { iconToken } : {}), text: cleanSpaces(s), badges }
}

export function formatTitleCol(col: { iconToken?: string; text: string; badges: string[] }): string {
  const cleanText = cleanSpaces(stripBoldMarkers(col.text || ''))
  const parts: string[] = []
  if (col.iconToken) parts.push(`:${col.iconToken}:`)
  if (cleanText) parts.push(`**${cleanText}**`)
  for (const b of col.badges ?? []) {
    const t = b.trim().replace(/`/g, '')
    if (t) parts.push(`\`${t}\``)
  }
  return parts.join(' ')
}

export function splitContactItems(rawLine: string): ContactItem[] {
  const line = rawLine.replace(/&nbsp;/gi, ' ').replace(/\u00a0/g, ' ').trim()
  if (!line) return []

  const segments: string[] = []
  let buf = ''
  let parenDepth = 0
  let bracketDepth = 0
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '[') bracketDepth++
    else if (ch === ']' && bracketDepth > 0) bracketDepth--
    else if (ch === '(') parenDepth++
    else if (ch === ')' && parenDepth > 0) parenDepth--

    if (parenDepth === 0 && bracketDepth === 0) {
      if (ch === '·' || ch === '|' || ch === '｜') {
        if (buf.trim()) segments.push(buf.trim())
        buf = ''
        continue
      }
      if (ch === '/' && line[i - 1] === ' ' && line[i + 1] === ' ') {
        if (buf.trim()) segments.push(buf.trim())
        buf = ''
        continue
      }
      if (/\s/.test(ch) && buf.trim().length > 0) {
        const ahead = line.slice(i)
        const nextCvmdIcon = /^\s+:([a-zA-Z0-9_]+):\s+/.exec(ahead)
        const nextLegIcon = /^\s+icon:[a-zA-Z0-9_-]+\s+/.test(ahead)
        if ((nextCvmdIcon && ICON_NAME_SET.has(nextCvmdIcon[1].toLowerCase())) || nextLegIcon) {
          segments.push(buf.trim())
          buf = ''
          continue
        }
      }
    }
    buf += ch
  }
  if (buf.trim()) segments.push(buf.trim())

  const items: ContactItem[] = []
  for (const seg of segments) {
    const iconRes = stripIconPrefix(seg)
    let rest = iconRes.rest
    const icon = iconRes.iconToken
    let href: string | undefined
    const linkMatch = rest.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (linkMatch) {
      rest = linkMatch[1].trim()
      href = linkMatch[2].trim()
    } else {
      const inlineLink = rest.match(/^(.*?)\[([^\]]+)\]\(([^)]+)\)(.*)$/)
      if (inlineLink) {
        const prefix = inlineLink[1].trim()
        const label = inlineLink[2].trim()
        const suffix = inlineLink[4].trim()
        rest = [prefix, label, suffix].filter(Boolean).join(' ').trim()
        href = inlineLink[3].trim()
      }
    }
    rest = cleanSpaces(stripBoldMarkers(stripInlineIcons(rest)))
    if (!rest && !href) continue
    items.push({
      id: nextId('ct'),
      ...(icon ? { icon } : {}),
      text: rest || href || '',
      ...(href ? { href } : {}),
    })
  }
  return items
}

export function serializeContactItems(items: ContactItem[]): string {
  return items
    .filter(it => it.text.trim() || it.href?.trim())
    .map(it => {
      const iconPart = it.icon ? `:${it.icon}: ` : ''
      const label = it.text.trim() || it.href?.trim() || ''
      const content = it.href?.trim() ? `[${label}](${it.href.trim()})` : label
      return `${iconPart}${content}`
    })
    .join(' · ')
}

/** 找到 CVMD 1.0 容器（::: header / ::: main / ::: cols）的栈匹配闭合行 ::: */
function findMatchingCvmdClose(lines: string[], startIdx: number): number {
  let depth = 1
  let inCode = false
  for (let i = startIdx + 1; i < lines.length; i++) {
    const t = lines[i].trim()
    if (isPreCode(t)) {
      inCode = !inCode
      continue
    }
    if (inCode) continue
    if (isCvmdHeaderOpen(t) || isCvmdMainOpen(t) || isCvmdColsOpen(t)) {
      depth++
    } else if (isCvmdClose(t)) {
      depth--
      if (depth === 0) return i
    }
  }
  return lines.length - 1
}

function parseTopLevelFlexBlock(
  lines: string[],
  startIdx: number,
): { endIdx: number; colSpecs: ColumnSpec[]; cols: string[][] } {
  const firstLine = lines[startIdx].trim()
  const isCvmd = isCvmdColsOpen(firstLine)

  if (isCvmd) {
    const headerSpecs = parseCvmdColsSpecs(firstLine)
    const colSpecs: ColumnSpec[] = [headerSpecs[0] ?? {}]
    const cols: string[][] = [[]]
    let depth = 1
    let inCode = false
    let i = startIdx + 1

    while (i < lines.length && depth > 0) {
      const t = lines[i].trim()
      if (isPreCode(t)) {
        inCode = !inCode
        cols[cols.length - 1].push(lines[i])
        i++
        continue
      }
      if (inCode) {
        cols[cols.length - 1].push(lines[i])
        i++
        continue
      }
      if (isCvmdHeaderOpen(t) || isCvmdMainOpen(t) || isCvmdColsOpen(t)) {
        depth++
        cols[cols.length - 1].push(lines[i])
        i++
        continue
      }
      if (isCvmdClose(t)) {
        depth--
        if (depth === 0) return { endIdx: i, colSpecs, cols }
        cols[cols.length - 1].push(lines[i])
        i++
        continue
      }
      if (depth === 1 && isCvmdColSep(t)) {
        const nextSpec = parseCvmdColSepSpec(t) ?? headerSpecs[cols.length] ?? {}
        colSpecs.push(nextSpec)
        cols.push([])
        i++
        continue
      }
      cols[cols.length - 1].push(lines[i])
      i++
    }
    return { endIdx: lines.length - 1, colSpecs, cols }
  }

  // Legacy ::: start ... ::: ... ::: end
  const colSpecs: ColumnSpec[] = [columnSpec(firstLine)]
  const cols: string[][] = [[]]
  let depth = 1
  let i = startIdx + 1

  while (i < lines.length && depth > 0) {
    const t = lines[i].trim()
    if (isMultColumnStart(t)) {
      depth++
      cols[cols.length - 1].push(lines[i])
      i++
      continue
    }
    if (isMultColumnEnd(t)) {
      depth--
      if (depth === 0) return { endIdx: i, colSpecs, cols }
      cols[cols.length - 1].push(lines[i])
      i++
      continue
    }
    if (
      depth === 1 &&
      isMultColumn(t) &&
      !isHeadLayoutStart(t) &&
      !isHeadLayoutEnd(t) &&
      !isMainLayoutStart(t) &&
      !isMainLayoutEnd(t)
    ) {
      colSpecs.push(columnSpec(t))
      cols.push([])
      i++
      continue
    }
    cols[cols.length - 1].push(lines[i])
    i++
  }
  return { endIdx: lines.length - 1, colSpecs, cols }
}

function isGfmSeparator(line: string): boolean {
  return /^\|?[\s:-]+(?:\|[\s:-]+)+\|?$/.test(line.trim()) && line.includes('-') && line.includes('|')
}

function parseGfmRow(line: string): string[] {
  let t = line.trim()
  if (t.startsWith('|')) t = t.slice(1)
  if (t.endsWith('|')) t = t.slice(0, -1)
  return t.split('|').map(c => c.trim())
}

function parseBulletItem(rawLine: string): KeyValueItem {
  const stripped = rawLine.trim().replace(/^(?:[-*+]|\d+[.)])\s+/, '').trim()
  const boldKv = stripped.match(/^\*\*([^*]{1,28}?)\*\*\s*[:：]\s*(.*)$/)
  if (boldKv) {
    return { id: nextId('kv'), label: boldKv[1].trim(), text: boldKv[2].trim() }
  }
  const boldKvIn = stripped.match(/^\*\*([^*]{1,28}?)[:：]\*\*\s*(.*)$/)
  if (boldKvIn) {
    return { id: nextId('kv'), label: boldKvIn[1].trim(), text: boldKvIn[2].trim() }
  }
  return { id: nextId('kv'), label: '', text: stripped }
}

function isBulletLine(line: string): boolean {
  return /^\s*(?:[-*+]|\d+[.)])\s+\S/.test(line)
}

function isPureBulletList(lines: string[]): boolean {
  const nonEmpty = lines.filter(l => l.trim().length > 0)
  return nonEmpty.length > 0 && nonEmpty.every(l => isBulletLine(l))
}

function buildEntryFromCols(
  rawLines: string[],
  flatCols: string[],
  parsedSpecs: ColumnSpec[],
  extraSubLines: string[],
  extraBullets: string[],
): ExperienceEntry {
  const clampedCols =
    flatCols.length <= 6
      ? flatCols
      : [...flatCols.slice(0, 4), flatCols.slice(4, -1).join(' · '), flatCols[flatCols.length - 1]]

  const col0 = extractTitleBadgesAndIcon(clampedCols[0] || '')
  const otherCols = clampedCols.slice(1).map(c => cleanSpaces(stripBoldMarkers(stripInlineIcons(c))))
  const allCols = [col0.text, ...otherCols]
  const layout: HeaderColLayout = countToColLayout(allCols.length)

  const specs = parsedSpecs.slice(0, allCols.length)
  const hasCustomWidth = specs.some(s => s.width !== undefined)
  const hasCustomAlign = specs.some(s => s.align !== undefined)
  const colWidths =
    allCols.length >= 2 && hasCustomWidth
      ? resolveColumnWidths(specs.map(s => s.width), allCols.length)
      : undefined
  const colAligns =
    allCols.length >= 2 && hasCustomAlign
      ? resolveColumnAligns(specs.map(s => s.align), allCols.length)
      : undefined

  return {
    id: nextId('ent'),
    rawMd: rawLines.join('\n').trim(),
    dirty: false,
    layout,
    cols: allCols,
    ...(colWidths ? { colWidths } : {}),
    ...(colAligns ? { colAligns } : {}),
    ...(col0.iconToken ? { iconToken: col0.iconToken } : {}),
    badges: col0.badges,
    summary: extraSubLines.join('\n'),
    bullets: extraBullets,
  }
}

function parseExperienceEntries(bodyLines: string[]): ExperienceEntry[] {
  const entries: ExperienceEntry[] = []
  let cur: ExperienceEntry | null = null
  let curRawLines: string[] = []

  const flush = () => {
    if (!cur) return
    cur.rawMd = curRawLines.join('\n').trim()
    entries.push(cur)
    cur = null
    curRawLines = []
  }

  let i = 0
  while (i < bodyLines.length) {
    const raw = bodyLines[i]
    const t = raw.trim()

    // 1a. CVMD 1.0 single-line || entry header
    const single = parseSingleLineCols(t)
    if (single) {
      flush()
      const specs: ColumnSpec[] = single.cols.map((_, idx) => ({
        ...(single.widths?.[idx] != null ? { width: single.widths[idx] } : {}),
        ...(single.aligns?.[idx] ? { align: single.aligns[idx] } : {}),
      }))
      cur = buildEntryFromCols([raw], single.cols, specs, [], [])
      curRawLines = [raw]
      i++
      continue
    }

    // 1b. Block multi-column entry header (::: cols ... ||| ... ::: or legacy ::: start ... ::: end)
    if (isCvmdColsOpen(t) || isMultColumnStart(t)) {
      flush()
      const { endIdx, colSpecs, cols } = parseTopLevelFlexBlock(bodyLines, i)
      const blockLines = bodyLines.slice(i, endIdx + 1)
      const nonEmptyCols = cols.map(c => c.map(x => x.trim()).filter(Boolean))
      const extraSubLines: string[] = []
      const extraBullets: string[] = []

      const flatCols = nonEmptyCols.map(cLines => {
        if (!cLines.length) return ''
        for (let k = 1; k < cLines.length; k++) {
          const line = cLines[k]
          if (isBulletLine(line)) {
            const b = line.replace(/^(?:[-*+]|\d+[.)])\s+/, '').trim()
            if (b) extraBullets.push(b)
          } else {
            extraSubLines.push(line)
          }
        }
        return cLines[0].replace(/^[-*+]\s+/, '').replace(/^#{1,4}\s+/, '').trim()
      })

      cur = buildEntryFromCols(blockLines, flatCols, colSpecs, extraSubLines, extraBullets)
      curRawLines = [...blockLines]
      i = endIdx + 1
      continue
    }

    // 2. ### Heading starts a 1col entry
    if (/^###\s+\S/.test(t)) {
      flush()
      const headInfo = extractTitleBadgesAndIcon(t.replace(/^###\s+/, ''))
      cur = {
        id: nextId('ent'),
        rawMd: '',
        dirty: false,
        layout: '1col',
        cols: [headInfo.text],
        ...(headInfo.iconToken ? { iconToken: headInfo.iconToken } : {}),
        badges: headInfo.badges,
        summary: '',
        bullets: [],
      }
      curRawLines = [raw]
      i++
      continue
    }

    // 3. Repeated "- **单位名称**：..." / "- **项目名称**：..." style entry starter
    if (/^-\s+\*\*(?:单位名称|公司名称|项目名称|实习单位|学校名称|机构名称)\*\*\s*[:：]/.test(t)) {
      flush()
      const val = t.replace(/^-\s+\*\*[^*]+\*\*\s*[:：]\s*/, '').trim()
      const headInfo = extractTitleBadgesAndIcon(val)
      cur = {
        id: nextId('ent'),
        rawMd: '',
        dirty: false,
        layout: '1col',
        cols: [headInfo.text],
        ...(headInfo.iconToken ? { iconToken: headInfo.iconToken } : {}),
        badges: headInfo.badges,
        summary: '',
        bullets: [],
      }
      curRawLines = [raw]
      i++
      continue
    }

    if (!t) {
      if (cur) curRawLines.push(raw)
      i++
      continue
    }

    if (!cur) {
      const headInfo = extractTitleBadgesAndIcon(t.replace(/^[-*+]\s+/, ''))
      cur = {
        id: nextId('ent'),
        rawMd: '',
        dirty: false,
        layout: '1col',
        cols: [headInfo.text],
        ...(headInfo.iconToken ? { iconToken: headInfo.iconToken } : {}),
        badges: headInfo.badges,
        summary: '',
        bullets: [],
      }
      curRawLines = [raw]
      i++
      continue
    }

    curRawLines.push(raw)
    if (isBulletLine(raw)) {
      const cleaned = t.replace(/^(?:[-*+]|\d+[.)])\s+/, '').trim()
      if (cleaned) cur.bullets.push(cleaned)
    } else {
      cur.summary = cur.summary ? `${cur.summary}\n${t}` : t
    }
    i++
  }

  flush()
  return entries
}

/** 剥离章节正文中独立的非头像图片行，确保所有 5 种 SectionKind 在填表编辑时绝不丢失或向文本框泄漏 ![...]() */
function extractSectionPreservedImages(lines: string[]): {
  cleanLines: string[]
  preservedImages: string[]
} {
  const cleanLines: string[] = []
  const preservedImages: string[] = []
  let inCode = false
  for (const raw of lines) {
    const t = raw.trim()
    if (isPreCode(t)) {
      inCode = !inCode
      cleanLines.push(raw)
      continue
    }
    if (!inCode && STANDALONE_IMG_RE.test(t)) {
      preservedImages.push(t)
      continue
    }
    cleanLines.push(raw)
  }
  return { cleanLines, preservedImages }
}

function parseSectionBody(
  title: string,
  iconToken: string | undefined,
  rawBodyLines: string[],
  rawSectionMd: string,
): ResumeSectionBlock {
  const { cleanLines: bodyLines, preservedImages } = extractSectionPreservedImages(rawBodyLines)
  const imgProp = preservedImages.length ? { preservedImages } : {}

  // 1. Detect GFM table (with optional preamble above it)
  let tableStart = -1
  for (let i = 0; i < bodyLines.length - 1; i++) {
    if (bodyLines[i].trim().includes('|') && isGfmSeparator(bodyLines[i + 1])) {
      tableStart = i
      break
    }
  }
  if (tableStart >= 0) {
    const preambleMd = bodyLines.slice(0, tableStart).join('\n').trim()
    const preambleFlex =
      /^:::\s*(?:start|cols)\b/im.test(preambleMd) ||
      preambleMd.split('\n').some(l => Boolean(parseSingleLineCols(l)))
    const preambleItems: KeyValueItem[] = []
    if (preambleMd) {
      for (const rawLine of preambleMd.split('\n')) {
        const t = rawLine.trim()
        if (!t || /^:::/.test(t) || isCvmdColSep(t)) continue
        const single = parseSingleLineCols(t)
        const parts = single ? single.cols : [t]
        for (const p of parts) {
          const item = parseBulletItem(p)
          item.label = cleanSpaces(stripBoldMarkers(item.label))
          item.text = cleanSpaces(stripBoldMarkers(item.text))
          if (item.label || item.text) preambleItems.push(item)
        }
      }
    }
    const headers = parseGfmRow(bodyLines[tableStart])
    const rows: string[][] = []
    let r = tableStart + 2
    while (r < bodyLines.length && bodyLines[r].trim().includes('|')) {
      rows.push(parseGfmRow(bodyLines[r]))
      r++
    }
    return {
      id: nextId('sec'),
      rawMd: rawSectionMd,
      dirty: false,
      title,
      ...(iconToken ? { iconToken } : {}),
      ...imgProp,
      kind: 'table',
      ...(preambleMd ? { preambleMd } : {}),
      ...(preambleItems.length ? { preambleItems, preambleFlex } : {}),
      table: { headers, rows },
    }
  }

  const nonEmpty = bodyLines.filter(l => l.trim().length > 0)
  if (!nonEmpty.length) {
    return {
      id: nextId('sec'),
      rawMd: rawSectionMd,
      dirty: false,
      title,
      ...(iconToken ? { iconToken } : {}),
      ...imgProp,
      kind: 'text',
      paragraphs: [''],
    }
  }

  // 2. Detect single multi-column pure bullet grid (2-col or 3-col)
  const firstNonEmptyIdx = bodyLines.findIndex(l => l.trim().length > 0)
  if (
    firstNonEmptyIdx >= 0 &&
    (isCvmdColsOpen(bodyLines[firstNonEmptyIdx]) || isMultColumnStart(bodyLines[firstNonEmptyIdx]))
  ) {
    const { endIdx, cols } = parseTopLevelFlexBlock(bodyLines, firstNonEmptyIdx)
    const restNonEmpty = bodyLines.slice(endIdx + 1).filter(l => l.trim().length > 0)
    if (restNonEmpty.length === 0 && cols.length >= 2 && cols.every(c => isPureBulletList(c))) {
      const items = cols
        .flat()
        .filter(l => isBulletLine(l))
        .map(l => parseBulletItem(l))
      return {
        id: nextId('sec'),
        rawMd: rawSectionMd,
        dirty: false,
        title,
        ...(iconToken ? { iconToken } : {}),
        ...imgProp,
        kind: 'list',
        listLayout: '2col-grid',
        items,
      }
    }
  }

  // 3. Detect multi-entry section (single-line ||, ::: cols, ::: start, ### heading, or repeated entry headers)
  const hasEntrySignal = bodyLines.some(l => {
    const t = l.trim()
    return (
      Boolean(parseSingleLineCols(t)) ||
      isCvmdColsOpen(t) ||
      isMultColumnStart(t) ||
      /^###\s+\S/.test(t) ||
      /^-\s+\*\*(?:单位名称|公司名称|项目名称|实习单位|学校名称|机构名称)\*\*\s*[:：]/.test(t)
    )
  })
  if (hasEntrySignal) {
    return {
      id: nextId('sec'),
      rawMd: rawSectionMd,
      dirty: false,
      title,
      ...(iconToken ? { iconToken } : {}),
      ...imgProp,
      kind: 'entries',
      entries: parseExperienceEntries(bodyLines),
    }
  }

  // 4. Detect bullet list section
  const bulletCount = nonEmpty.filter(l => isBulletLine(l)).length
  if (bulletCount > 0 && bulletCount >= Math.ceil(nonEmpty.length * 0.5)) {
    const items: KeyValueItem[] = []
    for (const l of nonEmpty) {
      if (isBulletLine(l)) {
        items.push(parseBulletItem(l))
      } else if (items.length) {
        items[items.length - 1].text = `${items[items.length - 1].text} ${l.trim()}`.trim()
      } else {
        items.push({ id: nextId('kv'), label: '', text: l.trim() })
      }
    }
    return {
      id: nextId('sec'),
      rawMd: rawSectionMd,
      dirty: false,
      title,
      ...(iconToken ? { iconToken } : {}),
      ...imgProp,
      kind: 'list',
      listLayout: 'list',
      items,
    }
  }

  // 5. Paragraph / text section
  const paragraphs = bodyLines
    .join('\n')
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
  return {
    id: nextId('sec'),
    rawMd: rawSectionMd,
    dirty: false,
    title,
    ...(iconToken ? { iconToken } : {}),
    ...imgProp,
    kind: 'text',
    paragraphs: paragraphs.length ? paragraphs : [''],
  }
}

function parseH2Heading(line: string): { title: string; iconToken?: string } {
  const rest = line.trim().replace(/^##\s+/, '').replace(/&nbsp;/gi, ' ').replace(/\u00a0/g, ' ').trim()
  const iconRes = stripIconPrefix(rest)
  if (iconRes.iconToken) return { iconToken: iconRes.iconToken, title: iconRes.rest }
  return { title: rest }
}

function parseHeaderBlock(rawHeaderMd: string, fallbackName = '我的简历'): HeaderBlock {
  const lines = rawHeaderMd.split('\n')
  let hasHeadWrapper = false
  let innerLines = lines

  const firstIdx = lines.findIndex(l => l.trim().length > 0)
  let lastIdx = lines.length - 1
  while (lastIdx >= 0 && !lines[lastIdx].trim()) lastIdx--

  if (firstIdx >= 0 && lastIdx > firstIdx) {
    const firstTrim = lines[firstIdx].trim()
    const lastTrim = lines[lastIdx].trim()
    if (
      (isCvmdHeaderOpen(firstTrim) && isCvmdClose(lastTrim) && findMatchingCvmdClose(lines, firstIdx) === lastIdx) ||
      (isHeadLayoutStart(firstTrim) && isHeadLayoutEnd(lastTrim))
    ) {
      hasHeadWrapper = true
      innerLines = lines.slice(firstIdx + 1, lastIdx)
    }
  }

  const structuralMeta: HeaderStructuralMeta = {}
  const preservedImages: string[] = []
  let nameHeadingLevel: 1 | 2 | 3 = 1
  let name = ''
  let headline = ''
  const contacts: ContactItem[] = []
  let colIndex = 0
  let seenTextCol = false

  for (const raw of innerLines) {
    const t = raw.trim()
    if (!t) continue
    if (isCvmdColsOpen(t) || isMultColumnStart(t)) {
      if (!structuralMeta.outerColArgs) {
        const arg = isCvmdColsOpen(t)
          ? t.replace(/^:::\s*cols\b/i, '').trim()
          : t.replace(/^:::\s*start\b/i, '').trim()
        structuralMeta.outerColArgs = [arg]
      } else {
        structuralMeta.nestedMetaCols = (structuralMeta.nestedMetaCols ?? 0) + 1
      }
      continue
    }
    if (isMultColumnEnd(t) || isCvmdClose(t)) continue
    if (isCvmdColSep(t) || isMultColumn(t)) {
      colIndex += 1
      if (structuralMeta.outerColArgs && !structuralMeta.nestedMetaCols) {
        structuralMeta.outerColArgs.push(t.replace(/^(?::::|\|\|\|)/, '').trim())
      }
      continue
    }

    // Standalone image lines (avatar, school badge, or extra custom inline/watermark images preserved losslessly)
    if (STANDALONE_IMG_RE.test(t)) {
      if (/学校|校徽|school|badge/i.test(t) && !structuralMeta.badgeMd) {
        structuralMeta.badgeMd = t
      } else if (!structuralMeta.avatarMd && /头像|avatar|photo|portrait|证件照/i.test(t)) {
        structuralMeta.avatarMd = t
        structuralMeta.avatarSide = seenTextCol ? 'right' : colIndex === 0 ? 'left' : 'right'
      } else if (!structuralMeta.avatarMd && (t.includes('/images/avatar-placeholder') || t.includes('/images/avatars/'))) {
        structuralMeta.avatarMd = t
        structuralMeta.avatarSide = seenTextCol ? 'right' : colIndex === 0 ? 'left' : 'right'
      } else {
        preservedImages.push(t)
      }
      continue
    }

    // Single-line || inside header -> split cells into lines cleanly
    const single = parseSingleLineCols(t)
    const expanded = single ? single.cols : [t]

    for (const seg of expanded) {
      const s = seg.trim()
      if (!s) continue
      if (STANDALONE_IMG_RE.test(s)) {
        preservedImages.push(s)
        continue
      }
      const hm = s.match(/^(#{1,3})\s+(.+)$/)
      if (hm && !name) {
        seenTextCol = true
        nameHeadingLevel = hm[1].length as 1 | 2 | 3
        const rawTitle = hm[2].replace(/&nbsp;/gi, ' ').replace(/\u00a0/g, ' ').trim()
        const split2 = rawTitle.match(/^(\S.{0,24}?)\s{2,}(.+)$/)
        if (split2) {
          name = cleanSpaces(stripBoldMarkers(split2[1].trim()))
          if (!headline) headline = cleanSpaces(stripBoldMarkers(split2[2].trim()))
        } else {
          name = cleanSpaces(stripBoldMarkers(rawTitle))
        }
        continue
      }

      seenTextCol = true
      const hasExplicitContact =
        /(?:^|[^A-Za-z0-9_/:-]):(?:email|mail|phone|mobile|github|linkedin|wechat|location|globe|web|blog|user|profile):|icon:|@|https?:\/\/|github\.com|linkedin\.com|\d{3,}[-.\s]?\d{3,}/i.test(
          s,
        )
      const isWrappedBoldHeadline = /^\*\*[^*]+\*\*/.test(s) && !hasExplicitContact
      const looksContact = hasExplicitContact || (!isWrappedBoldHeadline && /[|｜·]/.test(s))
      if (!headline && !looksContact && s.length <= 120) {
        headline = cleanSpaces(stripBoldMarkers(s))
        continue
      }

      const parsedItems = splitContactItems(s)
      contacts.push(...parsedItems)
    }
  }

  if (!name) {
    if (headline) {
      name = headline
      headline = ''
    } else if (contacts.length > 0) {
      name = contacts[0].text
    } else {
      name = fallbackName
    }
  }

  return {
    rawMd: rawHeaderMd,
    dirty: false,
    hasHeadWrapper,
    nameHeadingLevel,
    ...(Object.keys(structuralMeta).length ? { structuralMeta } : {}),
    ...(preservedImages.length ? { preservedImages } : {}),
    name,
    headline,
    contacts,
  }
}

function parseSplitPageEnvelope(md: string, leadingWs: string, trailingWs: string, trimmed: string): ResumeDocumentModel {
  const lines = trimmed.split('\n')
  const isCvmd = isCvmdColsOpen(lines[0])
  const headStartIdx = lines.findIndex(l => (isCvmd ? isCvmdHeaderOpen(l) : isHeadLayoutStart(l)))
  const headEndIdx = isCvmd
    ? findMatchingCvmdClose(lines, headStartIdx)
    : lines.findIndex((l, idx) => idx > headStartIdx && isHeadLayoutEnd(l))
  const sepIdx = lines.findIndex(
    (l, idx) => idx > headEndIdx && (isCvmd ? isCvmdColSep(l) : /^:::\s*$/.test(l.trim())),
  )
  const endIdx = lines.length - 1

  const headLines = lines.slice(headStartIdx, headEndIdx + 1)
  const innerHead = headLines.slice(1, -1)
  const firstH3 = innerHead.findIndex(l => /^###\s+/.test(l.trim()))
  const topHeadLines = firstH3 >= 0 ? innerHead.slice(0, firstH3) : innerHead
  const header = parseHeaderBlock(`::: header\n${topHeadLines.join('\n')}\n:::`)
  header.rawMd = headLines.join('\n')

  if (firstH3 >= 0) {
    const sidebarSections: ResumeSectionBlock[] = []
    let curTitle = ''
    let curIcon: string | undefined
    let curBody: string[] = []
    let curRaw: string[] = []
    const flushSide = () => {
      if (!curTitle) return
      sidebarSections.push(parseSectionBody(curTitle, curIcon, curBody, curRaw.join('\n')))
    }
    for (let i = firstH3; i < innerHead.length; i++) {
      const l = innerHead[i]
      if (/^###\s+/.test(l.trim())) {
        flushSide()
        const h = parseH2Heading(l.trim().replace(/^###/, '##'))
        curTitle = h.title
        curIcon = h.iconToken
        curBody = []
        curRaw = [l]
      } else {
        curBody.push(l)
        curRaw.push(l)
      }
    }
    flushSide()
    header.sidebarSections = sidebarSections
  }

  const leadingLineOffset = leadingWs ? leadingWs.split('\n').length - 1 : 0
  const rightBody = lines.slice(sepIdx + 1, endIdx).join('\n')
  const { sections, sectionSeps } = splitStandardSections(rightBody, leadingLineOffset + sepIdx + 1)

  return {
    pageEnvelope: 'split-page',
    header,
    sections,
    _rawSource: md,
    _leadingWs: leadingWs,
    _trailingWs: trailingWs,
    _headerBodySep: '\n',
    _sectionSeps: sectionSeps,
  }
}

function findLastLineIndex(lines: string[], pred: (line: string) => boolean): number {
  for (let i = lines.length - 1; i >= 0; i--) {
    if (pred(lines[i])) return i
  }
  return -1
}

function parseSidebarRowsEnvelope(
  md: string,
  leadingWs: string,
  trailingWs: string,
  trimmed: string,
  mainStartIdx: number,
  mainEndIdx: number,
): ResumeDocumentModel {
  const lines = trimmed.split('\n')
  const headerRaw = lines.slice(0, mainStartIdx).join('\n').trimEnd()
  const header = parseHeaderBlock(headerRaw)

  const bodyLines = lines.slice(mainStartIdx + 1, mainEndIdx >= 0 ? mainEndIdx : lines.length)
  const leadingLineOffset = leadingWs ? leadingWs.split('\n').length - 1 : 0
  const rawSections: Array<{
    title: string
    iconToken?: string
    startLine: number
    contentLines: string[]
    rawRows: string[]
  }> = []

  let i = 0
  while (i < bodyLines.length) {
    const t = bodyLines[i].trim()
    if (!isCvmdColsOpen(t) && !isMultColumnStart(t)) {
      // 保真直接插入在 ::: main 下的独立图片行
      if (STANDALONE_IMG_RE.test(t) && rawSections.length > 0) {
        const target = rawSections[rawSections.length - 1]
        target.contentLines.push(t)
        target.rawRows.push(t)
      }
      i++
      continue
    }
    const { endIdx, cols } = parseTopLevelFlexBlock(bodyLines, i)
    const rowRaw = bodyLines.slice(i, endIdx + 1).join('\n')
    const col0Text = (cols[0] ?? []).map(x => x.trim()).filter(Boolean)[0] || ''
    const col1Lines = cols.slice(1).flat()

    if (/^##\s+/.test(col0Text)) {
      const h = parseH2Heading(col0Text)
      rawSections.push({
        title: h.title,
        iconToken: h.iconToken,
        startLine: leadingLineOffset + mainStartIdx + 1 + i,
        contentLines: [...col1Lines],
        rawRows: [rowRaw],
      })
    } else if (rawSections.length > 0) {
      const target = rawSections[rawSections.length - 1]
      target.rawRows.push(rowRaw)
      if (col0Text && col0Text !== '&nbsp;') {
        const cleanCol0 = col0Text.replace(/^#+\s*/, '')
        const hasCjk = /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(cleanCol0)
        const joinedCol1 = col1Lines.map(x => x.trim()).filter(Boolean).join(' ')
        target.contentLines.push(
          hasCjk ? `- **${cleanCol0}**：${joinedCol1}` : `- **${cleanCol0}:** ${joinedCol1}`,
        )
      } else {
        target.contentLines.push(...col1Lines)
      }
    }
    i = endIdx + 1
  }

  const sections = rawSections.map(rs => {
    const sec = parseSectionBody(rs.title, rs.iconToken, rs.contentLines, rs.rawRows.join('\n'))
    sec.startLine = rs.startLine
    return sec
  })

  return {
    pageEnvelope: 'sidebar-rows',
    header,
    sections,
    _rawSource: md,
    _leadingWs: leadingWs,
    _trailingWs: trailingWs,
    _headerBodySep: '\n',
    _sectionSeps: sections.slice(1).map(() => '\n'),
  }
}

function splitStandardSections(
  bodyText: string,
  lineOffset = 0,
): {
  leadingText: string
  sections: ResumeSectionBlock[]
  sectionSeps: string[]
} {
  const lines = bodyText.split('\n')
  const h2Indices: number[] = []
  let cvmdDepth = 0
  let legacyFlexDepth = 0
  let inLegacyHead = false
  let inCode = false

  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim()
    if (isPreCode(t)) {
      inCode = !inCode
      continue
    }
    if (inCode) continue
    if (isHeadLayoutStart(t)) {
      inLegacyHead = true
      continue
    }
    if (isHeadLayoutEnd(t)) {
      inLegacyHead = false
      continue
    }
    if (isMultColumnStart(t)) {
      legacyFlexDepth++
      continue
    }
    if (isMultColumnEnd(t)) {
      legacyFlexDepth = Math.max(0, legacyFlexDepth - 1)
      continue
    }
    if (isCvmdHeaderOpen(t) || isCvmdMainOpen(t) || isCvmdColsOpen(t)) {
      cvmdDepth++
      continue
    }
    if (isCvmdClose(t)) {
      cvmdDepth = Math.max(0, cvmdDepth - 1)
      continue
    }
    if (!inLegacyHead && legacyFlexDepth === 0 && cvmdDepth === 0 && /^##\s+\S/.test(t)) {
      h2Indices.push(i)
    }
  }

  if (!h2Indices.length) {
    return { leadingText: bodyText, sections: [], sectionSeps: [] }
  }

  const leadingText = lines.slice(0, h2Indices[0]).join('\n')
  const sections: ResumeSectionBlock[] = []
  const sectionSeps: string[] = []

  for (let s = 0; s < h2Indices.length; s++) {
    const start = h2Indices[s]
    const nextStart = s + 1 < h2Indices.length ? h2Indices[s + 1] : lines.length
    let end = nextStart
    while (end > start + 1 && lines[end - 1].trim() === '') end--
    const secLines = lines.slice(start, end)
    const rawSec = secLines.join('\n')
    const h = parseH2Heading(secLines[0])
    const sec = parseSectionBody(h.title, h.iconToken, secLines.slice(1), rawSec)
    sec.startLine = lineOffset + start
    sections.push(sec)
    if (s + 1 < h2Indices.length) {
      const blankCount = nextStart - end
      sectionSeps.push('\n'.repeat(Math.max(1, blankCount + 1)))
    }
  }

  return { leadingText, sections, sectionSeps }
}

export function parseMarkdownToBlocks(md: string): ResumeDocumentModel {
  const source = String(md || '')
  const leadingMatch = source.match(/^(\s*)/)
  const trailingMatch = source.match(/(\s*)$/)
  const leadingWs = leadingMatch ? leadingMatch[1] : ''
  const trimmed = source.trim()
  const trailingWs = trimmed ? (trailingMatch ? trailingMatch[1] : '') : ''

  if (!trimmed) {
    return {
      pageEnvelope: 'standard',
      header: {
        rawMd: '',
        dirty: false,
        hasHeadWrapper: false,
        nameHeadingLevel: 1,
        name: '我的简历',
        headline: '',
        contacts: [],
      },
      sections: [],
      _rawSource: source,
      _leadingWs: '',
      _trailingWs: '',
      _headerBodySep: '\n\n',
      _sectionSeps: [],
    }
  }

  // 1. Detect split-page envelope (9business: ::: cols + ::: header ... ||| ... ::: OR legacy ::: start + ::: headStart)
  if (
    (/^:::\s*cols\b[^\n]*\n\s*:::\s*header\b/i.test(trimmed) && /:::\s*$/.test(trimmed)) ||
    (/^:::\s*start\s*\n\s*:::\s*headStart\b/i.test(trimmed) && /:::\s*end\s*$/i.test(trimmed))
  ) {
    return parseSplitPageEnvelope(source, leadingWs, trailingWs, trimmed)
  }

  // 2. Detect ::: main or legacy ::: mainStart envelope
  const lines = trimmed.split('\n')
  const cvmdMainIdx = lines.findIndex(l => isCvmdMainOpen(l))
  const legacyMainIdx = cvmdMainIdx >= 0 ? -1 : lines.findIndex(l => isMainLayoutStart(l))
  const mainStartIdx = cvmdMainIdx >= 0 ? cvmdMainIdx : legacyMainIdx

  if (mainStartIdx >= 0) {
    const mainEndIdx =
      cvmdMainIdx >= 0
        ? findMatchingCvmdClose(lines, cvmdMainIdx)
        : findLastLineIndex(lines, l => isMainLayoutEnd(l))
    const innerMain = lines.slice(mainStartIdx + 1, mainEndIdx >= 0 ? mainEndIdx : lines.length).join('\n')
    if (/^:::\s*(?:cols|start)\b[^\n]*\n\s*##\s+/im.test(innerMain)) {
      return parseSidebarRowsEnvelope(source, leadingWs, trailingWs, trimmed, mainStartIdx, mainEndIdx)
    }

    const headerRaw = lines.slice(0, mainStartIdx).join('\n').trimEnd()
    const header = parseHeaderBlock(headerRaw)
    const leadingLineOffset = leadingWs ? leadingWs.split('\n').length - 1 : 0
    const { sections, sectionSeps } = splitStandardSections(innerMain, leadingLineOffset + mainStartIdx + 1)
    return {
      pageEnvelope: 'main-wrap',
      header,
      sections,
      _rawSource: source,
      _leadingWs: leadingWs,
      _trailingWs: trailingWs,
      _headerBodySep: '\n',
      _sectionSeps: sectionSeps,
    }
  }

  // 3. Standard envelope (155 templates)
  const leadingLineOffset = leadingWs ? leadingWs.split('\n').length - 1 : 0
  const { leadingText, sections, sectionSeps } = splitStandardSections(trimmed, leadingLineOffset)
  const trimmedHeader = leadingText.trimEnd()
  const sepLen = Math.max(1, leadingText.length - trimmedHeader.length)
  const headerBodySep = leadingText.slice(trimmedHeader.length) || '\n\n'
  const header = parseHeaderBlock(trimmedHeader, sections[0]?.title || '我的简历')

  return {
    pageEnvelope: 'standard',
    header,
    sections,
    _rawSource: source,
    _leadingWs: leadingWs,
    _trailingWs: trailingWs,
    _headerBodySep: sepLen > 0 ? headerBodySep : '\n\n',
    _sectionSeps: sectionSeps,
  }
}

// ---- CVMD 1.0 Serializers ----

function serializeHeaderBlock(h: HeaderBlock): string {
  const anySidebarDirty = Boolean(h.sidebarSections?.some(s => s.dirty))
  if (!h.dirty && !anySidebarDirty) return h.rawMd
  const hashes = '#'.repeat(h.nameHeadingLevel || 1)
  const cleanName = cleanSpaces(stripBoldMarkers(h.name || '')) || '我的简历'
  const textLines: string[] = [`${hashes} ${cleanName}`]
  const cleanHeadline = cleanSpaces(stripBoldMarkers(h.headline || ''))
  if (cleanHeadline) textLines.push(`**${cleanHeadline}**`)
  const contactLine = serializeContactItems(h.contacts)
  if (contactLine) textLines.push(contactLine)

  const meta = h.structuralMeta
  let body = ''
  if (meta?.badgeMd && meta?.avatarMd) {
    body = ['::: cols', meta.badgeMd, '|||', ...textLines, '|||', meta.avatarMd, ':::'].join('\n')
  } else if (meta?.avatarMd) {
    if (meta.outerColArgs && meta.outerColArgs.length >= 2) {
      const colSpecStr = meta.outerColArgs.join(' ').trim()
      body =
        meta.avatarSide === 'left'
          ? [`::: cols ${colSpecStr || '24L 76L'}`, meta.avatarMd, '|||', ...textLines, ':::'].join('\n')
          : [`::: cols ${colSpecStr || '76L 24R'}`, ...textLines, '|||', meta.avatarMd, ':::'].join('\n')
    } else {
      body =
        meta.avatarSide === 'right'
          ? [...textLines, meta.avatarMd].join('\n')
          : [meta.avatarMd, ...textLines].join('\n')
    }
  } else {
    body = textLines.join('\n')
  }

  if (h.preservedImages?.length) {
    body = `${body}\n${h.preservedImages.join('\n')}`
  }

  if (h.sidebarSections?.length) {
    const sideStr = h.sidebarSections.map(sec => serializeSectionBlock(sec, '###')).join('\n\n')
    body = `${body}\n${sideStr}`
  }

  return h.hasHeadWrapper ? `::: header\n${body}\n:::` : body
}

function serializeExperienceEntry(e: ExperienceEntry): string {
  if (!e.dirty && e.rawMd) return e.rawMd
  const lines: string[] = []
  const c0 = formatTitleCol({
    iconToken: e.iconToken,
    text: e.cols[0] ?? '',
    badges: e.badges ?? [],
  })

  if (e.layout === '1col') {
    if (c0) lines.push(c0)
  } else {
    const colCount = colLayoutToCount(e.layout)
    const widths =
      e.colWidths && e.colWidths.length === colCount
        ? resolveColumnWidths(e.colWidths, colCount)
        : defaultColumnWidths(colCount)
    const aligns =
      e.colAligns && e.colAligns.length === colCount
        ? resolveColumnAligns(e.colAligns, colCount)
        : defaultColumnAligns(colCount)
    const vals = Array.from({ length: colCount }, (_, idx) => {
      if (idx === 0) return c0 || (colCount === 2 ? '**标题**' : '**名称**')
      if (colCount === 2 && idx === 1) return (e.cols[1] ?? e.cols[2] ?? '').trim()
      return (e.cols[idx] ?? '').trim()
    }).map(v => v.replace(/\r?\n/g, ' ').replace(/(?<!\\)\|\|/g, '\\||').trim())
    const specStr = formatCvmdSpecsHeader(widths.map((width, idx) => ({ width, align: aligns[idx] })))
    lines.push(`{${specStr}} ${vals.join(' || ')}`)
  }

  if (e.summary.trim()) {
    lines.push(e.summary.trim())
  }
  for (const b of e.bullets) {
    const bt = b.trim()
    if (bt) lines.push(`- ${bt}`)
  }
  return lines.join('\n')
}

function serializeKeyValueItem(it: KeyValueItem): string {
  const lbl = it.label.trim()
  const txt = it.text.trim()
  if (lbl && txt) {
    if (/[:：]$/.test(lbl)) return `- **${lbl}** ${txt}`
    return /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(lbl)
      ? `- **${lbl}：** ${txt}`
      : `- **${lbl}:** ${txt}`
  }
  if (lbl) return `- **${lbl}**`
  return `- ${txt}`
}

function serializeSectionBody(sec: ResumeSectionBlock): string {
  let body = ''
  if (sec.kind === 'entries') {
    body = (sec.entries ?? []).map(serializeExperienceEntry).filter(Boolean).join('\n\n')
  } else if (sec.kind === 'list') {
    const items = (sec.items ?? []).filter(it => it.label.trim() || it.text.trim())
    if (items.length) {
      if (sec.listLayout === '2col-grid' && items.length >= 2) {
        const mid = Math.ceil(items.length / 2)
        const left = items.slice(0, mid).map(serializeKeyValueItem).join('\n')
        const right = items.slice(mid).map(serializeKeyValueItem).join('\n')
        body = `::: cols 50L 50L\n${left}\n|||\n${right}\n:::`
      } else {
        body = items.map(serializeKeyValueItem).join('\n')
      }
    }
  } else if (sec.kind === 'table' && sec.table) {
    const { headers, rows } = sec.table
    const colCount = Math.max(headers.length, ...rows.map(r => r.length), 1)
    const padRow = (r: string[]) =>
      Array.from({ length: colCount }, (_, idx) => (r[idx] ?? '').trim().replace(/\|/g, '｜'))
    const hLine = `| ${padRow(headers).join(' | ')} |`
    const sLine = `| ${Array.from({ length: colCount }, () => ':---:').join(' | ')} |`
    const bodyRows = rows.map(r => `| ${padRow(r).join(' | ')} |`).join('\n')
    const tableMd = [hLine, sLine, bodyRows].filter(Boolean).join('\n')
    let preambleOut = ''
    if (sec.preambleItems && sec.preambleItems.length > 0) {
      const formatted = sec.preambleItems
        .map(it => {
          const lbl = cleanSpaces(stripBoldMarkers(it.label || ''))
          const txt = cleanSpaces(stripBoldMarkers(it.text || ''))
          if (lbl && txt) {
            if (/[:：]$/.test(lbl)) return `**${lbl}** ${txt}`
            return /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(lbl)
              ? `**${lbl}**：${txt}`
              : `**${lbl}:** ${txt}`
          }
          if (lbl) return `**${lbl}**`
          return txt
        })
        .filter(Boolean)
      if (formatted.length > 0) {
        preambleOut = sec.preambleFlex && formatted.length >= 2 && formatted.length <= 4
          ? formatted.join(' || ')
          : formatted.join('\n')
      }
    } else if (sec.preambleMd?.trim()) {
      preambleOut = sec.preambleMd.trim()
    }
    body = preambleOut ? `${preambleOut}\n${tableMd}` : tableMd
  } else if (sec.kind === 'text') {
    body = (sec.paragraphs ?? []).map(p => p.trim()).filter(Boolean).join('\n\n')
  } else {
    body = sec.rawMd
  }

  if (sec.preservedImages?.length) {
    const imgs = sec.preservedImages.join('\n')
    body = body ? `${body}\n${imgs}` : imgs
  }
  return body
}

function serializeSectionBlock(sec: ResumeSectionBlock, headingPrefix: '##' | '###' = '##'): string {
  const anyEntryDirty = sec.kind === 'entries' && (sec.entries ?? []).some(e => e.dirty)
  if (!sec.dirty && !anyEntryDirty && sec.rawMd) return sec.rawMd
  const iconPart = sec.iconToken ? `:${sec.iconToken}: ` : ''
  const heading = `${headingPrefix} ${iconPart}${sec.title.trim() || '新模块'}`
  const body = serializeSectionBody(sec)
  return body ? `${heading}\n${body}` : heading
}

export function serializeBlocksToMarkdown(doc: ResumeDocumentModel): string {
  const anyHeaderDirty =
    doc.header.dirty || Boolean(doc.header.sidebarSections?.some(s => s.dirty))
  const anySectionDirty = doc.sections.some(
    s => s.dirty || (s.kind === 'entries' && Boolean(s.entries?.some(e => e.dirty))),
  )

  if (!doc._structureDirty && !anyHeaderDirty && !anySectionDirty && doc._rawSource !== undefined) {
    return doc._rawSource
  }

  if (doc.pageEnvelope === 'split-page') {
    const headStr = serializeHeaderBlock(doc.header)
    const secStr = doc.sections.map(s => serializeSectionBlock(s)).join('\n\n')
    return `${doc._leadingWs}::: cols\n${headStr}\n|||\n${secStr}\n:::${doc._trailingWs}`
  }

  if (doc.pageEnvelope === 'sidebar-rows') {
    const headStr = serializeHeaderBlock(doc.header)
    const secStr = doc.sections
      .map(s => {
        const anyEntryDirty = s.kind === 'entries' && (s.entries ?? []).some(e => e.dirty)
        if (!s.dirty && !anyEntryDirty && s.rawMd) return s.rawMd
        const iconPart = s.iconToken ? `:${s.iconToken}: ` : ''
        const body = serializeSectionBody(s)
        return `::: cols\n## ${iconPart}${s.title.trim() || '新模块'}\n|||\n${body}\n:::`
      })
      .join('\n')
    return `${doc._leadingWs}${headStr}\n::: main\n${secStr}\n:::${doc._trailingWs}`
  }

  const headStr = serializeHeaderBlock(doc.header)
  const secParts = doc.sections.map(s => serializeSectionBlock(s))
  let bodyJoined = ''
  for (let i = 0; i < secParts.length; i++) {
    if (i > 0) bodyJoined += doc._sectionSeps[i - 1] ?? '\n\n'
    bodyJoined += secParts[i]
  }

  if (doc.pageEnvelope === 'main-wrap') {
    return `${doc._leadingWs}${headStr}\n::: main\n${bodyJoined}\n:::${doc._trailingWs}`
  }

  if (!headStr) return `${doc._leadingWs}${bodyJoined}${doc._trailingWs}`
  if (!bodyJoined) return `${doc._leadingWs}${headStr}${doc._trailingWs}`
  return `${doc._leadingWs}${headStr}${doc._headerBodySep || '\n\n'}${bodyJoined}${doc._trailingWs}`
}

/** 供画布右侧悬浮工具栏无损上/下移模块（兼容全部 160 套皮肤与 4 种页面包络） */
export function moveSectionInMarkdown(md: string, secIdx: number, delta: -1 | 1): string {
  const doc = parseMarkdownToBlocks(md)
  const target = secIdx + delta
  if (secIdx < 0 || secIdx >= doc.sections.length || target < 0 || target >= doc.sections.length) {
    return md
  }
  const sections = [...doc.sections]
  const [moved] = sections.splice(secIdx, 1)
  sections.splice(target, 0, moved)
  return serializeBlocksToMarkdown({ ...doc, sections, _structureDirty: true })
}

/** 供画布右侧悬浮工具栏无损删除模块 */
export function deleteSectionInMarkdown(md: string, secIdx: number): string {
  const doc = parseMarkdownToBlocks(md)
  if (secIdx < 0 || secIdx >= doc.sections.length) return md
  const sections = doc.sections.filter((_, i) => i !== secIdx)
  return serializeBlocksToMarkdown({ ...doc, sections, _structureDirty: true })
}

export const ARCHETYPE_ENVELOPE_MAP: Readonly<Record<string, PageEnvelope>> = {
  'sidebar-dark-left': 'split-page',
  'sidebar-tint-left': 'split-page',
  'sidebar-right-rail': 'split-page',
  'editorial-magazine': 'split-page',
  'fr-cv-moderne': 'split-page',
  'dark-right-elegant': 'split-page',
  'diagonal-accent-eu': 'split-page',
  'swiss-marginalia': 'sidebar-rows',
  'de-lebenslauf-grid': 'sidebar-rows',
  'authority-framed': 'sidebar-rows',
  'banner-split-body': 'main-wrap',
  'cn-bento-card': 'main-wrap',
  'qiufeng-banner-split': 'main-wrap',
  'halftone-sand-split': 'main-wrap',
  'industrial-nameplate': 'main-wrap',
}

export function getTargetEnvelopeForArchetype(archetype?: string | null): PageEnvelope {
  if (!archetype) return 'standard'
  return ARCHETYPE_ENVELOPE_MAP[archetype] ?? 'standard'
}

const SIDEBAR_SECTION_TITLE_RE =
  /技能|技术|工具|教育|学历|语言|外语|认证|证书|荣誉|奖项|开源|专利|兴趣|优势|能力|信息|资质|skill|stack|tool|tech|educat|language|certif|award|honor|interest|competenc|achieve|profile|summary|免許|資格|語学|学歴|スキル|技術|자격|어학|학력|역량|스택|kenntnis|sprache|studium|ausbildung|zertifik|compétence|langue|formation|certif|outil|intérêt|atout|savoir|distinction/i

const PRIMARY_EXPERIENCE_TITLE_RE =
  /工作|经历|履历|实习|项目|科研|执业|任职|experience|employment|career|work|project|research|職務|職歴|경력|프로젝트|berufserfahrung|praxis|expérience|mission/i

const SUMMARY_LEAD_TITLE_RE =
  /简介|概览|导语|总结|自评|优势|summary|profile|about|lead|objective|要約|自己pr|소개|프로필|kurzprofil|profil|accroche/i

function cloneSectionClean(sec: ResumeSectionBlock): ResumeSectionBlock {
  return {
    ...sec,
    dirty: true,
    entries: sec.entries?.map(e => ({ ...e, dirty: true })),
    items: sec.items?.map(i => ({ ...i })),
    paragraphs: sec.paragraphs ? [...sec.paragraphs] : undefined,
    table: sec.table ? { headers: [...sec.table.headers], rows: sec.table.rows.map(r => [...r]) } : undefined,
    preservedImages: sec.preservedImages ? [...sec.preservedImages] : undefined,
  }
}

function estimateSectionWeight(sec: ResumeSectionBlock): number {
  if (sec.kind === 'entries') {
    return (sec.entries ?? []).reduce((sum, e) => sum + 40 + e.summary.length + e.bullets.join('').length, 0)
  }
  if (sec.kind === 'list') {
    return (sec.items ?? []).reduce((sum, it) => sum + it.label.length + it.text.length + 12, 0)
  }
  if (sec.kind === 'text') {
    return (sec.paragraphs ?? []).join('').length
  }
  if (sec.kind === 'table' && sec.table) {
    return sec.table.rows.length * 45
  }
  return (sec.rawMd || '').length
}

/**
 * 跨版式无损包络转换器（standard ↔ split-page ↔ sidebar-rows ↔ main-wrap）
 * 用于编辑器「更换模板」、大简历「皮肤预览」及「按 JD 派生简历」，保证任意 265 套皮肤间切换零叠字、零白底白字、零内容丢失。
 */
export function adaptMarkdownToArchetype(md: string, targetArchetype?: string | null): string {
  const source = String(md || '')
  if (!source.trim() || !targetArchetype) return source

  const targetEnvelope = getTargetEnvelopeForArchetype(targetArchetype)
  const doc = parseMarkdownToBlocks(source)
  const existingSidebar = doc.header.sidebarSections ?? []

  if (doc.sections.length === 0 && existingSidebar.length === 0) return source

  // Already in the exact target envelope (check special main-wrap ordering only when switching between incompatible main-wrap families)
  if (doc.pageEnvelope === targetEnvelope) {
    if (targetEnvelope !== 'main-wrap') return source
    if (targetArchetype === 'qiufeng-banner-split' || targetArchetype === 'industrial-nameplate') {
      const first = doc.sections[0]
      if (first && PRIMARY_EXPERIENCE_TITLE_RE.test(first.title)) return source
      const expIdx = doc.sections.findIndex(s => PRIMARY_EXPERIENCE_TITLE_RE.test(s.title))
      if (expIdx > 0) {
        const reordered = [...doc.sections]
        const [exp] = reordered.splice(expIdx, 1)
        reordered.unshift(exp)
        return serializeBlocksToMarkdown({ ...doc, sections: reordered, _structureDirty: true })
      }
    }
    return source
  }

  // Merge sidebar sections back into a single unified section list before re-wrapping
  const allSections: ResumeSectionBlock[] = [
    ...doc.sections.map(cloneSectionClean),
    ...existingSidebar.map(cloneSectionClean),
  ]

  const nextHeader: HeaderBlock = {
    ...doc.header,
    dirty: true,
    hasHeadWrapper: true,
    sidebarSections: undefined,
    structuralMeta: doc.header.structuralMeta ? { ...doc.header.structuralMeta } : undefined,
  }

  if (targetEnvelope === 'split-page') {
    // Stack avatar above name inside narrow 202px sidebar instead of horizontal 82L/18R squeeze
    if (nextHeader.structuralMeta?.avatarMd) {
      delete nextHeader.structuralMeta.outerColArgs
      nextHeader.structuralMeta.avatarSide = 'left'
    }

    const sideSecs: ResumeSectionBlock[] = []
    const mainSecs: ResumeSectionBlock[] = []
    for (const sec of allSections) {
      const isPrimary = PRIMARY_EXPERIENCE_TITLE_RE.test(sec.title)
      const isSummary = SUMMARY_LEAD_TITLE_RE.test(sec.title)
      if (!isPrimary && !isSummary && SIDEBAR_SECTION_TITLE_RE.test(sec.title) && sideSecs.length < 4) {
        if (sec.kind === 'list') sec.listLayout = 'list'
        sideSecs.push(sec)
      } else {
        mainSecs.push(sec)
      }
    }
    // Guarantee at least 1 main section and (when >=3 sections) at least 1 sidebar section
    if (mainSecs.length === 0 && sideSecs.length > 0) {
      mainSecs.push(sideSecs.shift()!)
    }
    if (sideSecs.length === 0 && mainSecs.length >= 3) {
      const shortestIdx = mainSecs
        .map((s, idx) => ({ idx, w: estimateSectionWeight(s), primary: PRIMARY_EXPERIENCE_TITLE_RE.test(s.title) }))
        .filter(x => !x.primary)
        .sort((a, b) => a.w - b.w)[0]?.idx
      if (shortestIdx !== undefined) {
        const [picked] = mainSecs.splice(shortestIdx, 1)
        if (picked.kind === 'list') picked.listLayout = 'list'
        sideSecs.push(picked)
      }
    }

    nextHeader.sidebarSections = sideSecs.length ? sideSecs : undefined
    return serializeBlocksToMarkdown({
      ...doc,
      pageEnvelope: 'split-page',
      header: nextHeader,
      sections: mainSecs,
      _structureDirty: true,
    })
  }

  // Moving OUT of split-page -> restore horizontal 82L/18R avatar header so photo sits cleanly on the right
  if (doc.pageEnvelope === 'split-page' && nextHeader.structuralMeta?.avatarMd && !nextHeader.structuralMeta.outerColArgs) {
    nextHeader.structuralMeta.outerColArgs = ['82L 18R']
    nextHeader.structuralMeta.avatarSide = 'right'
  }

  if (targetEnvelope === 'sidebar-rows') {
    for (const sec of allSections) {
      if (sec.kind === 'list' && sec.listLayout === '2col-grid') {
        sec.listLayout = 'list'
      }
    }
    return serializeBlocksToMarkdown({
      ...doc,
      pageEnvelope: 'sidebar-rows',
      header: nextHeader,
      sections: allSections,
      _structureDirty: true,
    })
  }

  if (targetEnvelope === 'main-wrap') {
    let ordered = [...allSections]
    if (targetArchetype === 'qiufeng-banner-split' || targetArchetype === 'industrial-nameplate') {
      // Module 1 spans the wide main column; compact modules stack in the narrow column
      const expIdx = ordered.findIndex(s => PRIMARY_EXPERIENCE_TITLE_RE.test(s.title))
      if (expIdx > 0) {
        const [exp] = ordered.splice(expIdx, 1)
        ordered = [exp, ...ordered]
      }
      // Keep narrow-rail sections single-column list so they never squeeze inside 38% rail
      for (let i = 1; i < ordered.length; i++) {
        if (ordered[i].kind === 'list') ordered[i].listLayout = 'list'
      }
    } else if (targetArchetype === 'banner-split-body') {
      // Module 1 = full-width summary (if present), Module 2 = wide left experience, Modules 3+ = right rail
      const sumIdx = ordered.findIndex(s => SUMMARY_LEAD_TITLE_RE.test(s.title))
      if (sumIdx > 0) {
        const [sum] = ordered.splice(sumIdx, 1)
        ordered = [sum, ...ordered]
      }
      const expStart = sumIdx >= 0 ? 1 : 0
      const expRel = ordered.slice(expStart).findIndex(s => PRIMARY_EXPERIENCE_TITLE_RE.test(s.title))
      if (expRel > 0) {
        const [exp] = ordered.splice(expStart + expRel, 1)
        ordered.splice(expStart, 0, exp)
      }
    } else if (targetArchetype === 'halftone-sand-split') {
      // Module 1 = lead summary (if present), Module 2 = core skills (if present)
      const sumIdx = ordered.findIndex(s => SUMMARY_LEAD_TITLE_RE.test(s.title))
      if (sumIdx > 0) {
        const [sum] = ordered.splice(sumIdx, 1)
        ordered = [sum, ...ordered]
      }
    }
    return serializeBlocksToMarkdown({
      ...doc,
      pageEnvelope: 'main-wrap',
      header: nextHeader,
      sections: ordered,
      _structureDirty: true,
    })
  }

  // targetEnvelope === 'standard'
  return serializeBlocksToMarkdown({
    ...doc,
    pageEnvelope: 'standard',
    header: nextHeader,
    sections: allSections,
    _structureDirty: true,
  })
}
