// O(1) 快速通道历史 CodeCV 语法 → CVMD 1.0 确定性无损迁移器（幂等、跳过代码块与行内代码）
import { ICON_NAME_SET } from './mth/icons'
import {
  columnSpec,
  formatColSpecToken,
  isHeadLayoutEnd,
  isHeadLayoutStart,
  isMainLayoutEnd,
  isMainLayoutStart,
  isMultColumn,
  isMultColumnEnd,
  isMultColumnStart,
  isPreCode,
  type ColumnSpec,
} from './mth/utils/index'

const LEGACY_CODECV_RE =
  /(?:^\s*:::\s*(?:start|end|headStart|headEnd|mainStart|mainEnd)\b|\bicon:[A-Za-z0-9_]+|!(?:bg|c)\[)/m

const BLOCK_LINE_PREFIX_RE = /^(?:#{1,6}\s|-\s|\d+\.\s|>|\||```|:::)/

/** O(1) 快速检测：纯 CVMD 1.0 文档直接返回 false，零开销跳过 */
export function hasLegacyCodeCvSyntax(md: string): boolean {
  return Boolean(md) && LEGACY_CODECV_RE.test(md)
}

/** 仅对反引号行内代码之外的片段执行行内语法转换（icon:* → :name:、!bg[...](#hex) → ==...==(#hex)、!c[...](#hex) → [...]{#hex}） */
function migrateInlineLine(line: string): string {
  if (!line.includes('icon:') && !line.includes('!bg[') && !line.includes('!c[')) return line
  let out = ''
  let i = 0
  const n = line.length
  let plain = ''

  const flushPlain = () => {
    if (!plain) return
    let seg = plain
    seg = seg.replace(
      /!bg\[([^\[\]\n]+)\]\((#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8}))\)/g,
      '==$1==($2)',
    )
    seg = seg.replace(
      /!c\[([^\[\]\n]+)\]\((#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}))\)/g,
      '[$1]{$2}',
    )
    seg = seg.replace(/(^|[^A-Za-z0-9_/\-:])icon:([A-Za-z0-9_]+)/g, (_m, lead: string, name: string) => {
      const lower = name.toLowerCase()
      return ICON_NAME_SET.has(lower) ? `${lead}:${lower}:` : `${lead}icon:${name}`
    })
    out += seg
    plain = ''
  }

  while (i < n) {
    if (line[i] === '`') {
      let tickLen = 1
      while (i + tickLen < n && line[i + tickLen] === '`') tickLen++
      const fence = '`'.repeat(tickLen)
      const closeIdx = line.indexOf(fence, i + tickLen)
      if (closeIdx !== -1) {
        flushPlain()
        out += line.slice(i, closeIdx + tickLen)
        i = closeIdx + tickLen
        continue
      }
    }
    plain += line[i]
    i++
  }
  flushPlain()
  return out
}

function escapeLiteralDoublePipeOutsideCode(s: string): string {
  if (!s.includes('||')) return s
  let out = ''
  let i = 0
  const n = s.length
  while (i < n) {
    if (s[i] === '`') {
      let tickLen = 1
      while (i + tickLen < n && s[i + tickLen] === '`') tickLen++
      const fence = '`'.repeat(tickLen)
      const closeIdx = s.indexOf(fence, i + tickLen)
      if (closeIdx !== -1) {
        out += s.slice(i, closeIdx + tickLen)
        i = closeIdx + tickLen
        continue
      }
    }
    if (s[i] === '[' && (i === 0 || s[i - 1] !== '\\')) {
      const cb = s.indexOf(']', i + 1)
      if (cb !== -1 && s[cb + 1] === '(' && !s.slice(i + 1, cb).includes('[')) {
        const cp = s.indexOf(')', cb + 2)
        if (cp !== -1) {
          out += s.slice(i, cp + 1)
          i = cp + 1
          continue
        }
      }
    }
    if (s[i] === '|' && s[i + 1] === '|' && (i === 0 || s[i - 1] !== '\\')) {
      out += '\\||'
      i += 2
      continue
    }
    out += s[i]
    i++
  }
  return out
}

function canCollapseColsToSingleLine(cols: Array<{ spec: ColumnSpec; lines: string[] }>): boolean {
  if (cols.length < 2 || cols.length > 4) return false
  for (const col of cols) {
    const nonEmpty = col.lines.map(l => l.trim()).filter(Boolean)
    if (nonEmpty.length !== 1) return false
    const line = nonEmpty[0]
    if (BLOCK_LINE_PREFIX_RE.test(line)) return false
    if (line.includes('![')) return false
  }
  return true
}

function formatBlockSpecs(specs: ColumnSpec[]): string {
  const hasAny = specs.some(s => s.width != null || s.align)
  if (!hasAny) return ''
  return specs
    .map(s => formatColSpecToken(s) || '-')
    .join(' ')
    .trim()
}

function convertLinesRange(lines: string[], start: number, end: number): string[] {
  const out: string[] = []
  let i = start

  while (i < end) {
    const raw = lines[i]

    // 围栏代码块原样保留
    if (isPreCode(raw)) {
      out.push(raw)
      i++
      while (i < end && !isPreCode(lines[i])) {
        out.push(lines[i])
        i++
      }
      if (i < end) {
        out.push(lines[i])
        i++
      }
      continue
    }

    if (isHeadLayoutStart(raw)) {
      const closeIdx = findMatchingLegacyEnd(lines, i + 1, end, 'head')
      out.push('::: header')
      out.push(...convertLinesRange(lines, i + 1, closeIdx))
      out.push(':::')
      i = closeIdx < end ? closeIdx + 1 : end
      continue
    }

    if (isMainLayoutStart(raw)) {
      const closeIdx = findMatchingLegacyEnd(lines, i + 1, end, 'main')
      out.push('::: main')
      out.push(...convertLinesRange(lines, i + 1, closeIdx))
      out.push(':::')
      i = closeIdx < end ? closeIdx + 1 : end
      continue
    }

    if (isMultColumnStart(raw)) {
      const { cols, nextIdx } = collectLegacyCols(lines, i, end)
      const migratedCols = cols.map(c => ({
        spec: c.spec,
        lines: convertLinesRange(c.lines, 0, c.lines.length),
      }))

      if (canCollapseColsToSingleLine(migratedCols)) {
        const specStr = formatBlockSpecs(migratedCols.map(c => c.spec))
        const joined = migratedCols
          .map(c => escapeLiteralDoublePipeOutsideCode(c.lines.map(l => l.trim()).filter(Boolean)[0]))
          .join(' || ')
        out.push(specStr ? `{${specStr}} ${joined}` : joined)
      } else {
        const specStr = formatBlockSpecs(migratedCols.map(c => c.spec))
        out.push(specStr ? `::: cols ${specStr}` : '::: cols')
        migratedCols.forEach((col, cIdx) => {
          if (cIdx > 0) out.push('|||')
          out.push(...col.lines)
        })
        out.push(':::')
      }
      i = nextIdx
      continue
    }

    out.push(migrateInlineLine(raw))
    i++
  }

  return out
}

function findMatchingLegacyEnd(lines: string[], start: number, end: number, kind: 'head' | 'main'): number {
  let depth = 0
  let inCode = false
  for (let i = start; i < end; i++) {
    if (isPreCode(lines[i])) {
      inCode = !inCode
      continue
    }
    if (inCode) continue
    if (kind === 'head') {
      if (isHeadLayoutStart(lines[i])) depth++
      else if (isHeadLayoutEnd(lines[i])) {
        if (depth === 0) return i
        depth--
      }
    } else {
      if (isMainLayoutStart(lines[i])) depth++
      else if (isMainLayoutEnd(lines[i])) {
        if (depth === 0) return i
        depth--
      }
    }
  }
  return end
}

function collectLegacyCols(
  lines: string[],
  startIdx: number,
  end: number,
): { cols: Array<{ spec: ColumnSpec; lines: string[] }>; nextIdx: number } {
  const cols: Array<{ spec: ColumnSpec; lines: string[] }> = [
    { spec: columnSpec(lines[startIdx]), lines: [] },
  ]
  let depth = 0
  let inCode = false
  let i = startIdx + 1
  for (; i < end; i++) {
    const line = lines[i]
    if (isPreCode(line)) {
      inCode = !inCode
      cols[cols.length - 1].lines.push(line)
      continue
    }
    if (inCode) {
      cols[cols.length - 1].lines.push(line)
      continue
    }
    if (isMultColumnStart(line)) {
      depth++
      cols[cols.length - 1].lines.push(line)
      continue
    }
    if (isMultColumnEnd(line)) {
      if (depth === 0) return { cols, nextIdx: i + 1 }
      depth--
      cols[cols.length - 1].lines.push(line)
      continue
    }
    if (depth === 0 && isMultColumn(line)) {
      cols.push({ spec: columnSpec(line), lines: [] })
      continue
    }
    cols[cols.length - 1].lines.push(line)
  }
  return { cols, nextIdx: end }
}

/** 将历史 CodeCV 语法无损迁移为 CVMD 1.0；若输入已是 CVMD 1.0，则 O(1) 原样返回 */
export function migrateLegacyCodeCvMd(md: string): string {
  if (!hasLegacyCodeCvSyntax(md)) return md
  const normalized = md.replace(/\r\n/g, '\n')
  return convertLinesRange(normalized.split('\n'), 0, normalized.split('\n').length).join('\n')
}
