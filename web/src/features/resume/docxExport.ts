// 零依赖纯 TypeScript 原生可编辑 OOXML (.docx) 导出引擎（支持 A4 / US Letter 纸张、CVMD 1.0 单行 || 与块级 ::: cols 无边框 Word 表格与 GFM 表格）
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
import type { PaperSize } from './renderContract'

export interface DocxExportOptions {
  title?: string
  color?: string
  fontSize?: number
  paperSize?: PaperSize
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

    // Local file header (30 bytes + filename)
    const lfh = new Uint8Array(30 + nameBytes.length)
    const lv = new DataView(lfh.buffer)
    lv.setUint32(0, 0x04034b50, true) // signature
    lv.setUint16(4, 20, true) // version needed (2.0)
    lv.setUint16(6, 0x0800, true) // UTF-8 filename flag
    lv.setUint16(8, 0, true) // compression: 0 (store)
    lv.setUint16(10, 0, true) // mod time
    lv.setUint16(12, 0x5421, true) // mod date
    lv.setUint32(14, crc, true)
    lv.setUint32(18, size, true)
    lv.setUint32(22, size, true)
    lv.setUint16(26, nameBytes.length, true)
    lv.setUint16(28, 0, true) // extra length
    lfh.set(nameBytes, 30)

    localParts.push(lfh, data)

    // Central directory header (46 bytes + filename)
    const cdh = new Uint8Array(46 + nameBytes.length)
    const cv = new DataView(cdh.buffer)
    cv.setUint32(0, 0x02014b50, true) // signature
    cv.setUint16(4, 20, true) // version made by
    cv.setUint16(6, 20, true) // version needed
    cv.setUint16(8, 0x0800, true) // UTF-8 flag
    cv.setUint16(10, 0, true) // store
    cv.setUint16(12, 0, true) // time
    cv.setUint16(14, 0x5421, true) // date
    cv.setUint32(16, crc, true)
    cv.setUint32(20, size, true)
    cv.setUint32(24, size, true)
    cv.setUint16(28, nameBytes.length, true)
    cv.setUint16(30, 0, true) // extra len
    cv.setUint16(32, 0, true) // comment len
    cv.setUint16(34, 0, true) // disk number
    cv.setUint16(36, 0, true) // internal attrs
    cv.setUint32(38, 0, true) // external attrs
    cv.setUint32(42, offset, true) // local header offset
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

function normalizeHexColor(hex?: string): string {
  const m = String(hex || '')
    .trim()
    .match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (!m) return '0072E5'
  const raw = m[1]
  return (raw.length === 3 ? `${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}` : raw).toUpperCase()
}

function stripNonTextTokens(s: string): string {
  return s
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '')
    .replace(/!(?:bg|c)\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/==((?:(?!==)[^\n])+?)==(?:\(#[0-9a-fA-F]{3,8}\))?/g, '$1')
    .replace(/\[([^\[\]\n]+)\]\{#[0-9a-fA-F]{3,6}\}/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\bicon:[a-z0-9_-]+\b/gi, '')
    .replace(/(^|[^A-Za-z0-9_/:-]):([a-zA-Z0-9_]+):(?![A-Za-z0-9_/:-])/g, (m, lead: string, name: string) =>
      ICON_NAME_SET.has(name.toLowerCase()) ? lead : m,
    )
    .replace(/\\\|\|/g, '||')
    .replace(/<\/?(?:span|div|strong|em|b|i|a|br)(?:\s[^>]*)?\/?>/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

interface RunStyleSpec {
  bold?: boolean
  italic?: boolean
  code?: boolean
  color?: string
  szHalfPts?: number
}

function formatRPr(spec: RunStyleSpec): string {
  // Strict ECMA-376 <w:rPr> element order: rFonts -> b -> i -> color -> sz -> szCs -> shd
  let inner = ''
  if (spec.code) inner += '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/>'
  if (spec.bold) inner += '<w:b/>'
  if (spec.italic) inner += '<w:i/>'
  if (spec.color) inner += `<w:color w:val="${spec.color}"/>`
  if (spec.szHalfPts) inner += `<w:sz w:val="${spec.szHalfPts}"/><w:szCs w:val="${spec.szHalfPts}"/>`
  if (spec.code) inner += '<w:shd w:val="clear" w:fill="F4F4F5"/>'
  return inner ? `<w:rPr>${inner}</w:rPr>` : ''
}

function buildInlineRunsXml(rawText: string, baseStyle: RunStyleSpec = {}): string {
  const text = stripNonTextTokens(rawText)
  if (!text) return ''

  const tokenRe = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g
  let lastIdx = 0
  let xml = ''

  const emitRun = (val: string, overrides: RunStyleSpec) => {
    if (!val) return
    const rPr = formatRPr({ ...baseStyle, ...overrides })
    xml += `<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(val)}</w:t></w:r>`
  }

  for (const m of text.matchAll(tokenRe)) {
    const idx = m.index ?? 0
    if (idx > lastIdx) emitRun(text.slice(lastIdx, idx), {})
    const tok = m[0]
    if (tok.startsWith('**') && tok.endsWith('**')) {
      emitRun(tok.slice(2, -2), { bold: true })
    } else if (tok.startsWith('`') && tok.endsWith('`')) {
      emitRun(tok.slice(1, -1), { code: true })
    } else if (tok.startsWith('*') && tok.endsWith('*')) {
      emitRun(tok.slice(1, -1), { italic: true })
    }
    lastIdx = idx + tok.length
  }
  if (lastIdx < text.length) emitRun(text.slice(lastIdx), {})
  return xml
}

function pXml(runsXml: string, pPr = ''): string {
  return `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${runsXml}</w:p>`
}

interface ColSpec {
  widthPct: number
  align: 'left' | 'center' | 'right'
  lines: string[]
}

function parseColDirectiveArgs(rest: string, defaultAlign: 'left' | 'center' | 'right'): {
  widthPct: number | null
  align: 'left' | 'center' | 'right'
} {
  const parts = rest.trim().split(/\s+/).filter(Boolean)
  let widthPct: number | null = null
  let align: 'left' | 'center' | 'right' = defaultAlign
  for (const p of parts) {
    if (/^\d{1,3}%?$/.test(p)) {
      const n = Number(p.replace('%', ''))
      if (n >= 5 && n <= 95) widthPct = n
    } else if (p === 'left' || p === 'center' || p === 'right') {
      align = p
    }
  }
  return { widthPct, align }
}

function buildBorderlessColTableXml(cols: ColSpec[], usableWidthDxa: number): string {
  if (!cols.length) return ''
  const totalSpecified = cols.reduce((acc, c) => acc + c.widthPct, 0)
  const colWidths = cols.map(col =>
    Math.max(800, Math.round((usableWidthDxa * col.widthPct) / Math.max(1, totalSpecified))),
  )
  const gridXml = `<w:tblGrid>${colWidths.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`
  const cellsXml = cols
    .map((col, idx) => {
      const cellW = colWidths[idx]
      const jc = col.align === 'right' ? 'right' : col.align === 'center' ? 'center' : 'left'
      // Strict ECMA-376 <w:pPr> order: spacing -> jc
      const body = col.lines
        .filter(l => l.trim().length > 0)
        .map(l => pXml(buildInlineRunsXml(l), `<w:spacing w:before="40" w:after="40"/><w:jc w:val="${jc}"/>`))
        .join('')
      return `<w:tc><w:tcPr><w:tcW w:w="${cellW}" w:type="dxa"/><w:tcBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/></w:tcBorders></w:tcPr>${body || '<w:p/>'}</w:tc>`
    })
    .join('')

  return `<w:tbl><w:tblPr><w:tblW w:w="${usableWidthDxa}" w:type="dxa"/><w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders><w:tblCellMar><w:top w:w="20" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="20" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>${gridXml}<w:tr>${cellsXml}</w:tr></w:tbl>`
}

function buildGfmTableXml(rows: string[][], usableWidthDxa: number): string {
  if (!rows.length) return ''
  const colCount = Math.max(...rows.map(r => r.length), 1)
  const colW = Math.max(900, Math.floor(usableWidthDxa / colCount))
  const gridXml = `<w:tblGrid>${Array.from({ length: colCount }, () => `<w:gridCol w:w="${colW}"/>`).join('')}</w:tblGrid>`
  const rowsXml = rows
    .map((row, rIdx) => {
      const isHeader = rIdx === 0
      const cells = Array.from({ length: colCount }, (_, cIdx) => {
        const text = row[cIdx] ?? ''
        const shd = isHeader ? '<w:shd w:val="clear" w:fill="F4F4F5"/>' : ''
        const runs = buildInlineRunsXml(text, isHeader ? { bold: true } : {})
        return `<w:tc><w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/>${shd}</w:tcPr>${pXml(runs, '<w:spacing w:before="40" w:after="40"/>')}</w:tc>`
      }).join('')
      return `<w:tr>${cells}</w:tr>`
    })
    .join('')

  return `<w:tbl><w:tblPr><w:tblW w:w="${usableWidthDxa}" w:type="dxa"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="E4E4E7"/><w:left w:val="single" w:sz="4" w:color="E4E4E7"/><w:bottom w:val="single" w:sz="4" w:color="E4E4E7"/><w:right w:val="single" w:sz="4" w:color="E4E4E7"/><w:insideH w:val="single" w:sz="4" w:color="E4E4E7"/><w:insideV w:val="single" w:sz="4" w:color="E4E4E7"/></w:tblBorders><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr>${gridXml}${rowsXml}</w:tbl>`
}

function buildDocumentBodyXml(md: string, accentHex: string, usableWidthDxa: number): string {
  const lines = String(md || '').replace(/\r\n?/g, '\n').split('\n')
  const blocks: string[] = []
  let i = 0

  while (i < lines.length) {
    const raw = lines[i]
    const trimmed = raw.trim()

    if (!trimmed) {
      i++
      continue
    }

    // Ignore CVMD 1.0 ::: header / ::: main / ::: & legacy headStart / headEnd / mainStart / mainEnd wrappers
    if (
      isCvmdHeaderOpen(trimmed) ||
      isCvmdMainOpen(trimmed) ||
      isCvmdClose(trimmed) ||
      /^:::\s*(?:headStart|headEnd|mainStart|mainEnd)\b/i.test(trimmed)
    ) {
      i++
      continue
    }

    // CVMD 1.0 block multi-column: ::: cols [specs] ... ||| ... :::
    if (isCvmdColsOpen(trimmed)) {
      const headerSpecs = parseCvmdColsSpecs(trimmed)
      const rawCols: Array<{ widthPct: number | null; align: 'left' | 'center' | 'right'; lines: string[] }> = [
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
      blocks.push(buildBorderlessColTableXml(resolvedCols, usableWidthDxa))
      continue
    }

    // Legacy multi-column block: ::: start ... ::: ... ::: end
    const startMatch = trimmed.match(/^:::\s*start(?:\s+(.*))?$/i)
    if (startMatch) {
      const firstArgs = parseColDirectiveArgs(startMatch[1] || '', 'left')
      const rawCols: Array<{ widthPct: number | null; align: 'left' | 'center' | 'right'; lines: string[] }> = [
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
        align: idx === rawCols.length - 1 && rawCols.length > 1 && c.align === 'left' && !startMatch[1] ? 'right' : c.align,
        lines: c.lines,
      }))
      blocks.push(buildBorderlessColTableXml(resolvedCols, usableWidthDxa))
      continue
    }

    // GFM Table block
    if (trimmed.startsWith('|') && trimmed.endsWith('|') && i + 1 < lines.length && /^\|[\s:-]+(?:\|[\s:-]+)+\|?$/.test(lines[i + 1].trim())) {
      const parseRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map(c => c.trim())
      const rows: string[][] = [parseRow(trimmed)]
      i += 2 // skip separator row
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().includes('|')) {
        rows.push(parseRow(lines[i]))
        i++
      }
      blocks.push(buildGfmTableXml(rows, usableWidthDxa))
      continue
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(trimmed)) {
      blocks.push(
        pXml('', `<w:pBdr><w:bottom w:val="single" w:sz="4" w:space="4" w:color="E4E4E7"/></w:pBdr><w:spacing w:before="60" w:after="60"/>`),
      )
      i++
      continue
    }

    // H1
    if (trimmed.startsWith('# ')) {
      const runs = buildInlineRunsXml(trimmed.slice(2), { bold: true, color: '111114', szHalfPts: 36 })
      blocks.push(pXml(runs, '<w:spacing w:before="40" w:after="80"/>'))
      i++
      continue
    }

    // H2 (section header with accent border; strict ECMA-376 <w:pPr> order: keepNext -> pBdr -> spacing)
    if (trimmed.startsWith('## ')) {
      const runs = buildInlineRunsXml(trimmed.slice(3), { bold: true, color: accentHex, szHalfPts: 24 })
      blocks.push(
        pXml(
          runs,
          `<w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="3" w:color="${accentHex}"/></w:pBdr><w:spacing w:before="180" w:after="80"/>`,
        ),
      )
      i++
      continue
    }

    // H3 (strict ECMA-376 <w:pPr> order: keepNext -> spacing)
    if (trimmed.startsWith('### ')) {
      const runs = buildInlineRunsXml(trimmed.slice(4), { bold: true, color: '18181B', szHalfPts: 21 })
      blocks.push(pXml(runs, '<w:keepNext/><w:spacing w:before="110" w:after="40"/>'))
      i++
      continue
    }

    // Bullet / ordered list item (strict ECMA-376 <w:pPr> order: spacing -> ind)
    const bulletMatch = trimmed.match(/^(?:[-*+•]|(\d+[.)]))\s+(.*)$/)
    if (bulletMatch) {
      const prefix = bulletMatch[1] ? `${bulletMatch[1]} ` : '• '
      const prefixRun = `<w:r><w:rPr><w:color w:val="${accentHex}"/></w:rPr><w:t xml:space="preserve">${escapeXml(prefix)}</w:t></w:r>`
      const runs = buildInlineRunsXml(bulletMatch[2])
      blocks.push(pXml(`${prefixRun}${runs}`, '<w:spacing w:before="20" w:after="40"/><w:ind w:left="300" w:hanging="180"/>'))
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
      blocks.push(buildBorderlessColTableXml(resolvedCols, usableWidthDxa))
      i++
      continue
    }

    // Regular paragraph
    const runs = buildInlineRunsXml(trimmed)
    if (runs) {
      blocks.push(pXml(runs, '<w:spacing w:before="30" w:after="60"/>'))
    }
    i++
  }

  // ECMA-376 requires a paragraph element immediately before <w:sectPr> when body ends with a table
  if (!blocks.length || blocks[blocks.length - 1].endsWith('</w:tbl>')) {
    blocks.push('<w:p/>')
  }
  return blocks.join('')
}

export function buildResumeDocxBytes(md: string, opts: DocxExportOptions = {}): Uint8Array {
  const enc = new TextEncoder()
  const isLetter = opts.paperSize === 'letter'
  const pageW = isLetter ? 12240 : 11906
  const pageH = isLetter ? 15840 : 16838
  const marginX = 864
  const marginY = 720
  const usableWidthDxa = pageW - marginX * 2

  const accentHex = normalizeHexColor(opts.color)
  const ptSize = Math.min(14, Math.max(9, opts.fontSize ? Math.round(opts.fontSize * 0.75) : 10.5))
  const halfPts = Math.round(ptSize * 2)

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`

  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Microsoft YaHei" w:cs="Calibri"/>
        <w:color w:val="18181B"/>
        <w:sz w:val="${halfPts}"/>
        <w:szCs w:val="${halfPts}"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:line="276" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
  </w:style>
</w:styles>`

  const bodyXml = buildDocumentBodyXml(md, accentHex, usableWidthDxa)
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyXml}
    <w:sectPr>
      <w:pgSz w:w="${pageW}" w:h="${pageH}"/>
      <w:pgMar w:top="${marginY}" w:right="${marginX}" w:bottom="${marginY}" w:left="${marginX}" w:header="400" w:footer="400" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`

  return buildStoredZip([
    { name: '[Content_Types].xml', data: enc.encode(contentTypesXml) },
    { name: '_rels/.rels', data: enc.encode(rootRelsXml) },
    { name: 'word/_rels/document.xml.rels', data: enc.encode(docRelsXml) },
    { name: 'word/styles.xml', data: enc.encode(stylesXml) },
    { name: 'word/document.xml', data: enc.encode(documentXml) },
  ])
}
