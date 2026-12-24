// 双向无损「结构化简历区块 ⇄ 统一 Markdown」核心引擎（覆盖全部 160 套皮肤零降级、零语法暴露、局部脏标记保真）
import {
  defaultColumnAligns,
  defaultColumnWidths,
  formatColumnDirective,
  resolveColumnAligns,
  resolveColumnWidths,
  type ColumnAlign,
} from './columnRatios'
import { columnSpec } from './mth/utils/index'

export type { ColumnAlign } from './columnRatios'
export type HeaderColLayout = '1col' | '2col' | '3col' | '4col'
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
  const m = s.trim().match(/^icon:([a-zA-Z0-9_-]+)\s+(.*)$/)
  if (m) return { iconToken: m[1], rest: m[2].trim() }
  return { rest: s.trim() }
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

  // Extract inline or trailing backtick pill badges anywhere in col[0] (e.g. `985` `211` `双一流`)
  const badges: string[] = []
  s = s.replace(/`([^`]{1,28})`/g, (_, inner: string) => {
    const t = inner.trim()
    if (t) badges.push(t)
    return ' '
  })

  // Strip any remaining inline icon: tokens & bold markers so form inputs stay 100% syntax-free
  s = s.replace(/\bicon:[a-zA-Z0-9_-]+\s*/g, ' ')
  s = stripBoldMarkers(s)
  return { ...(iconToken ? { iconToken } : {}), text: cleanSpaces(s), badges }
}

export function formatTitleCol(col: { iconToken?: string; text: string; badges: string[] }): string {
  const cleanText = cleanSpaces(stripBoldMarkers(col.text || ''))
  const parts: string[] = []
  if (col.iconToken) parts.push(`icon:${col.iconToken}`)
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

  // Split by ·, |, ｜, " / ", or whitespace before a new icon:* token while keeping URLs inside (...://...) intact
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
      if (/\s/.test(ch) && buf.trim().length > 0 && /^\s+icon:[a-zA-Z0-9_-]+\s+/.test(line.slice(i))) {
        segments.push(buf.trim())
        buf = ''
        continue
      }
    }
    buf += ch
  }
  if (buf.trim()) segments.push(buf.trim())

  const items: ContactItem[] = []
  for (const seg of segments) {
    let rest = seg.trim()
    let icon: string | undefined
    const im = rest.match(/^icon:([a-zA-Z0-9_-]+)\s+/)
    if (im) {
      icon = im[1]
      rest = rest.slice(im[0].length).trim()
    }
    let href: string | undefined
    const linkMatch = rest.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (linkMatch) {
      rest = linkMatch[1].trim()
      href = linkMatch[2].trim()
    } else {
      // Inline link inside segment like "博客：[linzy.dev](https://...)"
      const inlineLink = rest.match(/^(.*?)\[([^\]]+)\]\(([^)]+)\)(.*)$/)
      if (inlineLink) {
        const prefix = inlineLink[1].trim()
        const label = inlineLink[2].trim()
        const suffix = inlineLink[4].trim()
        rest = [prefix, label, suffix].filter(Boolean).join(' ').trim()
        href = inlineLink[3].trim()
      }
    }
    rest = cleanSpaces(stripBoldMarkers(rest.replace(/\bicon:[a-zA-Z0-9_-]+\s*/g, ' ')))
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
      const iconPart = it.icon ? `icon:${it.icon} ` : ''
      const label = it.text.trim() || it.href?.trim() || ''
      const content = it.href?.trim() ? `[${label}](${it.href.trim()})` : label
      return `${iconPart}${content}`
    })
    .join(' · ')
}

function parseTopLevelFlexBlock(
  lines: string[],
  startIdx: number,
): { endIdx: number; colArgs: string[]; cols: string[][] } {
  const firstLine = lines[startIdx].trim()
  const firstArgs = firstLine.replace(/^:::\s*start\b/i, '').trim()
  const colArgs: string[] = [firstArgs]
  const cols: string[][] = [[]]
  let depth = 1
  let i = startIdx + 1

  while (i < lines.length && depth > 0) {
    const t = lines[i].trim()
    if (/^:::\s*start\b/i.test(t)) {
      depth++
      cols[cols.length - 1].push(lines[i])
      i++
      continue
    }
    if (/^:::\s*end\b/i.test(t)) {
      depth--
      if (depth === 0) {
        return { endIdx: i, colArgs, cols }
      }
      cols[cols.length - 1].push(lines[i])
      i++
      continue
    }
    if (depth === 1 && /^:::(?:\s+(.*))?$/.test(t) && !/^:::\s*(?:headStart|headEnd|mainStart|mainEnd)\b/i.test(t)) {
      const arg = t.replace(/^:::/, '').trim()
      colArgs.push(arg)
      cols.push([])
      i++
      continue
    }
    cols[cols.length - 1].push(lines[i])
    i++
  }
  return { endIdx: lines.length - 1, colArgs, cols }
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
  // Pattern: **Label：** text or **Label**: text
  const boldKv = stripped.match(/^\*\*([^*]{1,28}?)\*\*\s*[:：]\s*(.*)$/)
  if (boldKv) {
    return { id: nextId('kv'), label: boldKv[1].trim(), text: boldKv[2].trim() }
  }
  // Pattern: **Label：**text (colon inside bold)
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

    // 1. Multi-column entry header (::: start ... ::: end)
    if (/^:::\s*start\b/i.test(t)) {
      flush()
      const { endIdx, colArgs, cols } = parseTopLevelFlexBlock(bodyLines, i)
      const blockLines = bodyLines.slice(i, endIdx + 1)
      const nonEmptyCols = cols.map(c => c.map(x => x.trim()).filter(Boolean))
      const extraSubLines: string[] = []
      const extraBullets: string[] = []

      const flatCols = nonEmptyCols.map(cLines => {
        if (!cLines.length) return ''
        // Preserve secondary line(s) in ANY column (e.g. major/role under col 0, tech stack or links in col 1+)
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

      // Collapse >4 columns safely into 4
      const clampedCols =
        flatCols.length <= 4
          ? flatCols
          : [flatCols[0], flatCols[1], flatCols.slice(2, -1).join(' · '), flatCols[flatCols.length - 1]]

      const col0 = extractTitleBadgesAndIcon(clampedCols[0] || '')
      const otherCols = clampedCols.slice(1).map(c => {
        const cleaned = c.replace(/\bicon:[a-zA-Z0-9_-]+\s*/g, ' ')
        return cleanSpaces(stripBoldMarkers(cleaned))
      })
      const allCols = [col0.text, ...otherCols]
      const layout: HeaderColLayout =
        allCols.length >= 4 ? '4col' : allCols.length === 3 ? '3col' : allCols.length === 2 ? '2col' : '1col'

      const parsedSpecs = colArgs.slice(0, allCols.length).map((arg, idx) =>
        columnSpec(idx === 0 ? `::: start ${arg}`.trim() : `::: ${arg}`.trim()),
      )
      const hasCustomWidth = parsedSpecs.some(s => s.width !== undefined)
      const hasCustomAlign = parsedSpecs.some(s => s.align !== undefined)
      const colWidths =
        allCols.length >= 2 && hasCustomWidth
          ? resolveColumnWidths(parsedSpecs.map(s => s.width), allCols.length)
          : undefined
      const colAligns =
        allCols.length >= 2 && hasCustomAlign
          ? resolveColumnAligns(parsedSpecs.map(s => s.align), allCols.length)
          : undefined

      cur = {
        id: nextId('ent'),
        rawMd: '',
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

    // 3. Repeated "- **单位名称**：..." / "- **项目名称**：..." style entry starter (like template 35)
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

    // Attach to current entry (or create an implicit entry if lines precede the first explicit header)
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

function parseSectionBody(
  title: string,
  iconToken: string | undefined,
  bodyLines: string[],
  rawSectionMd: string,
): ResumeSectionBlock {
  // 1. Detect GFM table (with optional preamble above it, e.g. 5graduation_reexam / 37)
  let tableStart = -1
  for (let i = 0; i < bodyLines.length - 1; i++) {
    if (bodyLines[i].trim().includes('|') && isGfmSeparator(bodyLines[i + 1])) {
      tableStart = i
      break
    }
  }
  if (tableStart >= 0) {
    const preambleMd = bodyLines.slice(0, tableStart).join('\n').trim()
    const preambleFlex = /^:::\s*start\b/im.test(preambleMd)
    const preambleItems: KeyValueItem[] = []
    if (preambleMd) {
      for (const rawLine of preambleMd.split('\n')) {
        const t = rawLine.trim()
        if (!t || /^:::/.test(t)) continue
        const item = parseBulletItem(t)
        item.label = cleanSpaces(stripBoldMarkers(item.label))
        item.text = cleanSpaces(stripBoldMarkers(item.text))
        if (item.label || item.text) preambleItems.push(item)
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
      kind: 'table',
      ...(preambleMd ? { preambleMd } : {}),
      ...(preambleItems.length ? { preambleItems, preambleFlex } : {}),
      table: { headers, rows },
    }
  }

  // Trim blank lines around body
  const nonEmpty = bodyLines.filter(l => l.trim().length > 0)
  if (!nonEmpty.length) {
    return {
      id: nextId('sec'),
      rawMd: rawSectionMd,
      dirty: false,
      title,
      ...(iconToken ? { iconToken } : {}),
      kind: 'text',
      paragraphs: [''],
    }
  }

  // 2. Detect single multi-column pure bullet grid (2-col or 3-col, e.g. 23/25 Professional Skills)
  const firstNonEmptyIdx = bodyLines.findIndex(l => l.trim().length > 0)
  if (firstNonEmptyIdx >= 0 && /^:::\s*start\b/i.test(bodyLines[firstNonEmptyIdx].trim())) {
    const { endIdx, cols } = parseTopLevelFlexBlock(bodyLines, firstNonEmptyIdx)
    const restNonEmpty = bodyLines.slice(endIdx + 1).filter(l => l.trim().length > 0)
    if (
      restNonEmpty.length === 0 &&
      cols.length >= 2 &&
      cols.every(c => isPureBulletList(c))
    ) {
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
        kind: 'list',
        listLayout: '2col-grid',
        items,
      }
    }
  }

  // 3. Detect multi-entry section (contains ::: start, ### heading, or repeated entry headers)
  const hasEntrySignal = bodyLines.some(
    l =>
      /^:::\s*start\b/i.test(l.trim()) ||
      /^###\s+\S/.test(l.trim()) ||
      /^-\s+\*\*(?:单位名称|公司名称|项目名称|实习单位|学校名称|机构名称)\*\*\s*[:：]/.test(l.trim()),
  )
  if (hasEntrySignal) {
    return {
      id: nextId('sec'),
      rawMd: rawSectionMd,
      dirty: false,
      title,
      ...(iconToken ? { iconToken } : {}),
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
    kind: 'text',
    paragraphs: paragraphs.length ? paragraphs : [''],
  }
}

function parseH2Heading(line: string): { title: string; iconToken?: string } {
  const rest = line.trim().replace(/^##\s+/, '').replace(/&nbsp;/gi, ' ').replace(/\u00a0/g, ' ').trim()
  const im = rest.match(/^icon:([a-zA-Z0-9_-]+)\s+/)
  if (im) {
    return { iconToken: im[1], title: rest.slice(im[0].length).trim() }
  }
  return { title: rest }
}

function parseHeaderBlock(rawHeaderMd: string, fallbackName = '我的简历'): HeaderBlock {
  const lines = rawHeaderMd.split('\n')
  let hasHeadWrapper = false
  let innerLines = lines

  const firstIdx = lines.findIndex(l => l.trim().length > 0)
  let lastIdx = lines.length - 1
  while (lastIdx >= 0 && !lines[lastIdx].trim()) lastIdx--

  if (
    firstIdx >= 0 &&
    lastIdx > firstIdx &&
    /^:::\s*headStart\b/i.test(lines[firstIdx].trim()) &&
    /^:::\s*headEnd\b/i.test(lines[lastIdx].trim())
  ) {
    hasHeadWrapper = true
    innerLines = lines.slice(firstIdx + 1, lastIdx)
  }

  const structuralMeta: HeaderStructuralMeta = {}
  let nameHeadingLevel: 1 | 2 | 3 = 1
  let name = ''
  let headline = ''
  const contacts: ContactItem[] = []
  let colIndex = 0
  let seenTextCol = false

  for (const raw of innerLines) {
    const t = raw.trim()
    if (!t) continue
    if (/^:::\s*start\b/i.test(t)) {
      if (!structuralMeta.outerColArgs) {
        structuralMeta.outerColArgs = [t.replace(/^:::\s*start\b/i, '').trim()]
      } else {
        structuralMeta.nestedMetaCols = (structuralMeta.nestedMetaCols ?? 0) + 1
      }
      continue
    }
    if (/^:::\s*end\b/i.test(t)) continue
    if (/^:::(?:\s+(.*))?$/.test(t)) {
      colIndex += 1
      if (structuralMeta.outerColArgs && !structuralMeta.nestedMetaCols) {
        structuralMeta.outerColArgs.push(t.replace(/^:::/, '').trim())
      }
      continue
    }

    // Image lines (avatar or school badge)
    if (/^!\[[^\]]*\]\([^)]+\)$/.test(t)) {
      if (/学校|校徽|school|badge/i.test(t) && !structuralMeta.badgeMd) {
        structuralMeta.badgeMd = t
      } else if (!structuralMeta.avatarMd) {
        structuralMeta.avatarMd = t
        structuralMeta.avatarSide = seenTextCol ? 'right' : colIndex === 0 ? 'left' : 'right'
      }
      continue
    }

    // Heading (#, ##, ###)
    const hm = t.match(/^(#{1,3})\s+(.+)$/)
    if (hm && !name) {
      seenTextCol = true
      nameHeadingLevel = hm[1].length as 1 | 2 | 3
      const rawTitle = hm[2].replace(/&nbsp;/gi, ' ').replace(/\u00a0/g, ' ').trim()
      // Split inline "林知远   Web前端开发工程师" if separated by 2+ spaces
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
    // First non-contact bold/role line right after name -> headline
    // Keep fully wrapped **Headline · Role** lines as headline when they contain no explicit contact tokens
    const hasExplicitContact = /icon:|@|https?:\/\/|github\.com|linkedin\.com|\d{3,}[-.\s]?\d{3,}/.test(t)
    const isWrappedBoldHeadline = /^\*\*[^*]+\*\*$/.test(t) && !hasExplicitContact
    const looksContact = hasExplicitContact || (!isWrappedBoldHeadline && /[|｜·]/.test(t))
    if (!headline && !looksContact && t.length <= 90) {
      headline = cleanSpaces(stripBoldMarkers(t))
      continue
    }

    // Otherwise extract contact items
    const parsedItems = splitContactItems(t)
    contacts.push(...parsedItems)
  }

  // Fallback if header had no #/##/### heading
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
    name,
    headline,
    contacts,
  }
}

function parseSplitPageEnvelope(md: string, leadingWs: string, trailingWs: string, trimmed: string): ResumeDocumentModel {
  // Pattern: ::: start \n ::: headStart ... ::: headEnd \n ::: \n ## sections... \n ::: end
  const lines = trimmed.split('\n')
  const headStartIdx = lines.findIndex(l => /^:::\s*headStart\b/i.test(l.trim()))
  const headEndIdx = lines.findIndex((l, idx) => idx > headStartIdx && /^:::\s*headEnd\b/i.test(l.trim()))
  const sepIdx = lines.findIndex((l, idx) => idx > headEndIdx && /^:::\s*$/.test(l.trim()))
  const endIdx = lines.length - 1

  const headLines = lines.slice(headStartIdx, headEndIdx + 1)
  // Parse left sidebar ### sub-sections cleanly
  const innerHead = headLines.slice(1, -1)
  const firstH3 = innerHead.findIndex(l => /^###\s+/.test(l.trim()))
  const topHeadLines = firstH3 >= 0 ? innerHead.slice(0, firstH3) : innerHead
  const header = parseHeaderBlock(`::: headStart\n${topHeadLines.join('\n')}\n::: headEnd`)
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

  // Right column standard ## sections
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

function parseSidebarRowsEnvelope(md: string, leadingWs: string, trailingWs: string, trimmed: string): ResumeDocumentModel {
  // Pattern (18art): ::: headStart ... ::: headEnd \n ::: mainStart \n (::: start \n ## ... \n ::: ... \n ::: end)+ \n ::: mainEnd
  const lines = trimmed.split('\n')
  const mainStartIdx = lines.findIndex(l => /^:::\s*mainStart\b/i.test(l.trim()))
  const mainEndIdx = findLastLineIndex(lines, l => /^:::\s*mainEnd\b/i.test(l.trim()))
  const headerRaw = lines.slice(0, mainStartIdx).join('\n').trimEnd()
  const header = parseHeaderBlock(headerRaw)

  const bodyLines = lines.slice(mainStartIdx + 1, mainEndIdx >= 0 ? mainEndIdx : lines.length)
  const leadingLineOffset = leadingWs ? leadingWs.split('\n').length - 1 : 0
  // Group top-level ::: start ... ::: end rows into sections (new section whenever col0 starts with ## )
  const rawSections: Array<{ title: string; iconToken?: string; startLine: number; contentLines: string[]; rawRows: string[] }> = []
  let i = 0
  while (i < bodyLines.length) {
    if (!/^:::\s*start\b/i.test(bodyLines[i].trim())) {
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
        target.contentLines.push(`- **${col0Text.replace(/^#+\s*/, '')}**：${col1Lines.map(x => x.trim()).filter(Boolean).join(' ')}`)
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

function splitStandardSections(bodyText: string, lineOffset = 0): {
  leadingText: string
  sections: ResumeSectionBlock[]
  sectionSeps: string[]
} {
  const lines = bodyText.split('\n')
  const h2Indices: number[] = []
  let flexDepth = 0
  let inHead = false

  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim()
    if (/^:::\s*headStart\b/i.test(t)) {
      inHead = true
      continue
    }
    if (/^:::\s*headEnd\b/i.test(t)) {
      inHead = false
      continue
    }
    if (/^:::\s*start\b/i.test(t)) {
      flexDepth++
      continue
    }
    if (/^:::\s*end\b/i.test(t)) {
      flexDepth = Math.max(0, flexDepth - 1)
      continue
    }
    if (!inHead && flexDepth === 0 && /^##\s+\S/.test(t)) {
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
    // Separate trailing blank lines between sections cleanly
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

  // 1. Detect split-page envelope (9business)
  if (/^:::\s*start\s*\n\s*:::\s*headStart\b/i.test(trimmed) && /:::\s*end\s*$/i.test(trimmed)) {
    return parseSplitPageEnvelope(source, leadingWs, trailingWs, trimmed)
  }

  // 2. Detect mainStart envelope (either sidebar-rows like 18art or main-wrap like 16/17/3)
  const mainStartRe = /^:::\s*mainStart\b/im
  if (mainStartRe.test(trimmed)) {
    const lines = trimmed.split('\n')
    const msIdx = lines.findIndex(l => /^:::\s*mainStart\b/i.test(l.trim()))
    const meIdx = findLastLineIndex(lines, l => /^:::\s*mainEnd\b/i.test(l.trim()))
    const innerMain = lines.slice(msIdx + 1, meIdx >= 0 ? meIdx : lines.length).join('\n')
    if (/^:::\s*start\b[^\n]*\n\s*##\s+/im.test(innerMain)) {
      return parseSidebarRowsEnvelope(source, leadingWs, trailingWs, trimmed)
    }

    const headerRaw = lines.slice(0, msIdx).join('\n').trimEnd()
    const header = parseHeaderBlock(headerRaw)
    const leadingLineOffset = leadingWs ? leadingWs.split('\n').length - 1 : 0
    const { sections, sectionSeps } = splitStandardSections(innerMain, leadingLineOffset + msIdx + 1)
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

// ---- Serializers ----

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
    body = ['::: start', meta.badgeMd, ':::', ...textLines, ':::', meta.avatarMd, '::: end'].join('\n')
  } else if (meta?.avatarMd) {
    // Only wrap avatar in side-by-side ::: start 24/76 if the original header used outer flex columns
    if (meta.outerColArgs && meta.outerColArgs.length >= 2) {
      body =
        meta.avatarSide === 'left'
          ? ['::: start 24 left', meta.avatarMd, '::: 76 left', ...textLines, '::: end'].join('\n')
          : ['::: start 76 left', ...textLines, '::: 24 right', meta.avatarMd, '::: end'].join('\n')
    } else {
      body =
        meta.avatarSide === 'right'
          ? [...textLines, meta.avatarMd].join('\n')
          : [meta.avatarMd, ...textLines].join('\n')
    }
  } else {
    body = textLines.join('\n')
  }

  if (h.sidebarSections?.length) {
    const sideStr = h.sidebarSections
      .map(sec => serializeSectionBlock(sec, '###'))
      .join('\n\n')
    body = `${body}\n${sideStr}`
  }

  return h.hasHeadWrapper ? `::: headStart\n${body}\n::: headEnd` : body
}

function serializeExperienceEntry(e: ExperienceEntry): string {
  if (!e.dirty && e.rawMd) return e.rawMd
  const lines: string[] = []
  const c0 = formatTitleCol({
    iconToken: e.iconToken,
    text: e.cols[0] ?? '',
    badges: e.badges ?? [],
  })
  const c1 = (e.cols[1] ?? '').trim()
  const c2 = (e.cols[2] ?? '').trim()
  const c3 = (e.cols[3] ?? '').trim()

  if (e.layout === '1col') {
    if (c0) lines.push(c0)
  } else {
    const colCount = e.layout === '2col' ? 2 : e.layout === '3col' ? 3 : 4
    const widths =
      e.colWidths && e.colWidths.length === colCount
        ? resolveColumnWidths(e.colWidths, colCount)
        : defaultColumnWidths(colCount)
    const aligns =
      e.colAligns && e.colAligns.length === colCount
        ? resolveColumnAligns(e.colAligns, colCount)
        : defaultColumnAligns(colCount)
    const vals =
      colCount === 2
        ? [c0 || '**标题**', c1 || c2 || '']
        : colCount === 3
          ? [c0 || '**名称**', c1 || '', c2 || '']
          : [c0 || '**名称**', c1 || '', c2 || '', c3 || '']
    for (let idx = 0; idx < colCount; idx++) {
      lines.push(formatColumnDirective(idx === 0, { width: widths[idx], align: aligns[idx] }))
      lines.push(vals[idx])
    }
    lines.push('::: end')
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
  if (lbl && txt) return `- **${lbl}：** ${txt}`
  if (lbl) return `- **${lbl}**`
  return `- ${txt}`
}

function serializeSectionBody(sec: ResumeSectionBlock): string {
  if (sec.kind === 'entries') {
    return (sec.entries ?? []).map(serializeExperienceEntry).filter(Boolean).join('\n\n')
  }
  if (sec.kind === 'list') {
    const items = (sec.items ?? []).filter(it => it.label.trim() || it.text.trim())
    if (!items.length) return ''
    if (sec.listLayout === '2col-grid' && items.length >= 2) {
      const mid = Math.ceil(items.length / 2)
      const left = items.slice(0, mid).map(serializeKeyValueItem).join('\n')
      const right = items.slice(mid).map(serializeKeyValueItem).join('\n')
      return `::: start 50 left\n${left}\n::: 50 left\n${right}\n::: end`
    }
    return items.map(serializeKeyValueItem).join('\n')
  }
  if (sec.kind === 'table' && sec.table) {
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
          if (lbl && txt) return `**${lbl}**：${txt}`
          if (lbl) return `**${lbl}**`
          return txt
        })
        .filter(Boolean)
      if (formatted.length > 0) {
        preambleOut = sec.preambleFlex
          ? `::: start\n${formatted.join('\n:::\n')}\n::: end`
          : formatted.join('\n')
      }
    } else if (sec.preambleMd?.trim()) {
      preambleOut = sec.preambleMd.trim()
    }
    return preambleOut ? `${preambleOut}\n${tableMd}` : tableMd
  }
  if (sec.kind === 'text') {
    return (sec.paragraphs ?? []).map(p => p.trim()).filter(Boolean).join('\n\n')
  }
  return sec.rawMd
}

function serializeSectionBlock(sec: ResumeSectionBlock, headingPrefix: '##' | '###' = '##'): string {
  const anyEntryDirty = sec.kind === 'entries' && (sec.entries ?? []).some(e => e.dirty)
  if (!sec.dirty && !anyEntryDirty && sec.rawMd) return sec.rawMd
  const iconPart = sec.iconToken ? `icon:${sec.iconToken} ` : ''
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

  // Fast-path byte-identical preservation when untouched
  if (!doc._structureDirty && !anyHeaderDirty && !anySectionDirty && doc._rawSource !== undefined) {
    return doc._rawSource
  }

  if (doc.pageEnvelope === 'split-page') {
    const headStr = serializeHeaderBlock(doc.header)
    const secStr = doc.sections.map(s => serializeSectionBlock(s)).join('\n\n')
    return `${doc._leadingWs}::: start\n${headStr}\n:::\n${secStr}\n::: end${doc._trailingWs}`
  }

  if (doc.pageEnvelope === 'sidebar-rows') {
    const headStr = serializeHeaderBlock(doc.header)
    const secStr = doc.sections
      .map(s => {
        const anyEntryDirty = s.kind === 'entries' && (s.entries ?? []).some(e => e.dirty)
        if (!s.dirty && !anyEntryDirty && s.rawMd) return s.rawMd
        const iconPart = s.iconToken ? `icon:${s.iconToken} ` : ''
        const body = serializeSectionBody(s)
        return `::: start\n## ${iconPart}${s.title.trim() || '新模块'}\n:::\n${body}\n::: end`
      })
      .join('\n')
    return `${doc._leadingWs}${headStr}\n::: mainStart\n${secStr}\n::: mainEnd${doc._trailingWs}`
  }

  const headStr = serializeHeaderBlock(doc.header)
  const secParts = doc.sections.map(s => serializeSectionBlock(s))
  let bodyJoined = ''
  for (let i = 0; i < secParts.length; i++) {
    if (i > 0) bodyJoined += doc._sectionSeps[i - 1] ?? '\n\n'
    bodyJoined += secParts[i]
  }

  if (doc.pageEnvelope === 'main-wrap') {
    return `${doc._leadingWs}${headStr}\n::: mainStart\n${bodyJoined}\n::: mainEnd${doc._trailingWs}`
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
