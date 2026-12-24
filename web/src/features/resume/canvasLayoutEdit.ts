// 多栏排版（::: start ... ::: end）与 GFM 表格的结构化编辑引擎：支持列对齐、列宽比例、加减列与加减行
import {
  defaultColumnAligns,
  defaultColumnWidths,
  formatColumnDirective,
  resolveColumnAligns,
  resolveColumnWidths,
  type ColumnAlign,
} from '../../../../shared/columnRatios'
import {
  columnSpec,
  isMultColumn,
  isMultColumnEnd,
  isMultColumnStart,
} from '../../../../shared/mth/utils/index'

export type { ColumnAlign } from '../../../../shared/columnRatios'

export interface FlexColumn {
  colIdx: number
  headerLine: number
  startLine: number
  endLine: number
  width?: number
  align?: ColumnAlign
}

export interface FlexColContext {
  blockStartLine: number
  blockEndLine: number
  activeColIdx: number
  columns: FlexColumn[]
}

export interface TableContext {
  startLine: number
  sepLine: number | null
  endLine: number
  activeRowLine: number
  activeColIdx: number
  colCount: number
  alignments: Array<ColumnAlign | undefined>
  isHeader: boolean
}

function formatFlexDirective(
  isFirst: boolean,
  spec: { width?: number; align?: ColumnAlign },
): string {
  return formatColumnDirective(isFirst, spec)
}

export function inspectFlexContext(md: string, lineIdx: number): FlexColContext | null {
  const lines = md.split('\n')
  if (lineIdx < 0 || lineIdx >= lines.length) return null

  // 找到包裹 lineIdx 的最内层 ::: start ... ::: end 块
  const stack: number[] = []
  let bestStart = -1
  let bestEnd = -1

  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim()
    if (isMultColumnStart(t)) {
      stack.push(i)
    } else if (isMultColumnEnd(t)) {
      const start = stack.pop()
      if (start !== undefined && start < lineIdx && i > lineIdx) {
        if (bestStart === -1 || start > bestStart) {
          bestStart = start
          bestEnd = i
        }
      }
    }
  }
  if (bestStart === -1 || bestEnd === -1) return null

  // 按嵌套深度 0 拆分该块的全部列
  const columns: FlexColumn[] = []
  let depth = 0
  let curHeader = bestStart
  let curSpec = columnSpec(lines[bestStart])

  for (let i = bestStart + 1; i < bestEnd; i++) {
    const t = lines[i].trim()
    if (isMultColumnStart(t)) {
      depth++
    } else if (isMultColumnEnd(t)) {
      depth = Math.max(0, depth - 1)
    } else if (depth === 0 && isMultColumn(t)) {
      columns.push({
        colIdx: columns.length,
        headerLine: curHeader,
        startLine: curHeader + 1,
        endLine: i - 1,
        width: curSpec.width,
        align: curSpec.align,
      })
      curHeader = i
      curSpec = columnSpec(t)
    }
  }
  columns.push({
    colIdx: columns.length,
    headerLine: curHeader,
    startLine: curHeader + 1,
    endLine: bestEnd - 1,
    width: curSpec.width,
    align: curSpec.align,
  })

  const activeColIdx = columns.findIndex(c => lineIdx >= c.startLine && lineIdx <= c.endLine)
  if (activeColIdx < 0) return null

  return {
    blockStartLine: bestStart,
    blockEndLine: bestEnd,
    activeColIdx,
    columns,
  }
}

export function setFlexColumnStyle(
  md: string,
  lineIdx: number,
  patch: { align?: ColumnAlign; width?: number | 'auto' },
): string {
  const ctx = inspectFlexContext(md, lineIdx)
  if (!ctx) return md
  const lines = md.split('\n')
  const col = ctx.columns[ctx.activeColIdx]
  const nextWidth = patch.width === 'auto' ? undefined : patch.width !== undefined ? patch.width : col.width
  const nextAlign = patch.align !== undefined ? patch.align : col.align
  lines[col.headerLine] = formatFlexDirective(col.colIdx === 0, {
    width: nextWidth,
    align: nextAlign,
  })
  return lines.join('\n')
}

export function setFlexBlockDistribution(
  md: string,
  lineIdx: number,
  widths: readonly number[],
  aligns?: ReadonlyArray<ColumnAlign>,
): string {
  const ctx = inspectFlexContext(md, lineIdx)
  if (!ctx || ctx.columns.length < 2) return md
  const count = ctx.columns.length
  const resolvedW = resolveColumnWidths(widths, count)
  const resolvedA = aligns
    ? resolveColumnAligns(aligns, count)
    : resolveColumnAligns(ctx.columns.map(c => c.align), count)
  const lines = md.split('\n')
  for (let i = 0; i < count; i++) {
    const col = ctx.columns[i]
    lines[col.headerLine] = formatFlexDirective(i === 0, {
      width: resolvedW[i],
      align: resolvedA[i],
    })
  }
  return lines.join('\n')
}

export interface ParsedFlexColumnBlock {
  widths: number[]
  aligns: ColumnAlign[]
  contents: string[]
}

/** 解析单个顶层无嵌套 ::: start ... ::: end 多栏块（供标准 Markdown 可视化分栏卡片复用） */
export function parseSimpleFlexBlock(rawBlock: string): ParsedFlexColumnBlock | null {
  const lines = rawBlock.replace(/\r\n/g, '\n').trim().split('\n')
  if (lines.length < 2 || !isMultColumnStart(lines[0]) || !isMultColumnEnd(lines[lines.length - 1])) {
    return null
  }
  const specs: Array<{ width?: number; align?: ColumnAlign }> = [columnSpec(lines[0])]
  const cols: string[][] = [[]]
  for (let i = 1; i < lines.length - 1; i++) {
    const t = lines[i].trim()
    if (isMultColumnStart(t) || isMultColumnEnd(t)) return null
    if (isMultColumn(t)) {
      specs.push(columnSpec(t))
      cols.push([])
    } else {
      cols[cols.length - 1].push(lines[i])
    }
  }
  const count = cols.length
  return {
    widths: resolveColumnWidths(specs.map(s => s.width), count),
    aligns: resolveColumnAligns(specs.map(s => s.align), count),
    contents: cols.map(c => c.join('\n').trim()),
  }
}

function sanitizeFlexCellText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(l => {
      const t = l.trim()
      if (/^:::/.test(t) || /^```/.test(t)) return l.replace(/^(\s*)(:::|```)/, '$1\\$2')
      return l
    })
    .join('\n')
    .trim()
}

export function serializeSimpleFlexBlock(block: ParsedFlexColumnBlock): string {
  const count = Math.max(1, block.contents.length)
  if (count === 1) return sanitizeFlexCellText(block.contents[0] ?? '')
  const widths = resolveColumnWidths(block.widths, count)
  const aligns = resolveColumnAligns(block.aligns, count)
  const out: string[] = []
  for (let i = 0; i < count; i++) {
    out.push(formatFlexDirective(i === 0, { width: widths[i], align: aligns[i] }))
    out.push(sanitizeFlexCellText(block.contents[i] ?? ''))
  }
  out.push('::: end')
  return out.join('\n')
}

function defaultColumnPresets(count: number): Array<{ width: number; align: ColumnAlign }> {
  const ws = defaultColumnWidths(count)
  const als = defaultColumnAligns(count)
  return ws.map((width, idx) => ({ width, align: als[idx] }))
}

export function addFlexColumnAfter(
  md: string,
  lineIdx: number,
  placeholder = '新列内容',
): { md: string; focusLineIdx: number } {
  const ctx = inspectFlexContext(md, lineIdx)
  if (!ctx) return { md, focusLineIdx: lineIdx }
  const lines = md.split('\n')
  const curCol = ctx.columns[ctx.activeColIdx]
  const newCount = ctx.columns.length + 1
  const presets = defaultColumnPresets(newCount)

  // 按新列数智能分配对齐与等宽比例（如 2 栏扩 3 栏自动呈现 左/中/右 对齐）
  const insertAt = curCol.endLine + 1
  const newColIdx = ctx.activeColIdx + 1

  // 先更新现有列头（保留用户已有自定义对齐，若无则使用推荐预设）
  for (let i = 0; i < ctx.columns.length; i++) {
    const col = ctx.columns[i]
    const targetIdx = i >= newColIdx ? i + 1 : i
    const preset = presets[targetIdx]
    lines[col.headerLine] = formatFlexDirective(targetIdx === 0, {
      width: preset.width,
      align: col.align ?? preset.align,
    })
  }

  const newPreset = presets[newColIdx]
  const sepDirective = formatFlexDirective(false, newPreset)
  lines.splice(insertAt, 0, sepDirective, placeholder)
  return { md: lines.join('\n'), focusLineIdx: insertAt + 1 }
}

export function removeFlexColumn(
  md: string,
  lineIdx: number,
): { md: string; focusLineIdx: number | null } {
  const ctx = inspectFlexContext(md, lineIdx)
  if (!ctx) return { md, focusLineIdx: null }
  const lines = md.split('\n')
  const col = ctx.columns[ctx.activeColIdx]

  if (ctx.columns.length <= 1) {
    // 仅剩最后一列时直接移除整块
    lines.splice(ctx.blockStartLine, ctx.blockEndLine - ctx.blockStartLine + 1)
    return { md: lines.join('\n'), focusLineIdx: Math.max(0, ctx.blockStartLine - 1) }
  }

  const remaining = ctx.columns.filter((_, idx) => idx !== ctx.activeColIdx)
  const presets = defaultColumnPresets(remaining.length)

  const rebuilt: string[] = []
  for (let i = 0; i < remaining.length; i++) {
    const c = remaining[i]
    const body = lines.slice(c.startLine, c.endLine + 1)
    if (remaining.length === 1) {
      rebuilt.push(...body)
    } else {
      const preset = presets[i]
      rebuilt.push(
        formatFlexDirective(i === 0, {
          width: c.width ? preset.width : undefined,
          align: c.align ?? (c.width ? preset.align : undefined),
        }),
        ...body,
      )
    }
  }
  if (remaining.length > 1) rebuilt.push('::: end')

  lines.splice(ctx.blockStartLine, ctx.blockEndLine - ctx.blockStartLine + 1, ...rebuilt)
  const focusLineIdx = Math.min(ctx.blockStartLine + (remaining.length > 1 ? 1 : 0), lines.length - 1)
  void col
  return { md: lines.join('\n'), focusLineIdx }
}

/** 左右互换多栏中的两列（连同各自宽度与对齐一同交换），并返回新焦点行号 */
export function swapFlexColumn(
  md: string,
  lineIdx: number,
  delta: -1 | 1,
): { md: string; focusLineIdx: number } {
  const ctx = inspectFlexContext(md, lineIdx)
  if (!ctx || ctx.columns.length < 2) return { md, focusLineIdx: lineIdx }
  const targetIdx = ctx.activeColIdx + delta
  if (targetIdx < 0 || targetIdx >= ctx.columns.length) return { md, focusLineIdx: lineIdx }

  const lines = md.split('\n')
  const colItems = ctx.columns.map(c => ({
    width: c.width,
    align: c.align,
    body: lines.slice(c.startLine, c.endLine + 1),
  }))

  const tmp = colItems[ctx.activeColIdx]
  colItems[ctx.activeColIdx] = colItems[targetIdx]
  colItems[targetIdx] = tmp

  const activeOffset = Math.max(0, lineIdx - ctx.columns[ctx.activeColIdx].startLine)
  const rebuilt: string[] = []
  let focusLineIdx = ctx.blockStartLine + 1
  for (let i = 0; i < colItems.length; i++) {
    const item = colItems[i]
    rebuilt.push(formatFlexDirective(i === 0, { width: item.width, align: item.align }))
    const colStartInDoc = ctx.blockStartLine + rebuilt.length
    if (i === targetIdx) {
      const clampedOffset = Math.min(activeOffset, Math.max(0, item.body.length - 1))
      focusLineIdx = colStartInDoc + clampedOffset
    }
    rebuilt.push(...item.body)
  }
  rebuilt.push('::: end')

  lines.splice(ctx.blockStartLine, ctx.blockEndLine - ctx.blockStartLine + 1, ...rebuilt)
  return { md: lines.join('\n'), focusLineIdx }
}

/** 获取多栏中相邻列的首行有效内容索引（供画布直改 Tab / Shift+Tab 丝滑切列，跳过空列与 ::: 指令） */
export function getAdjacentFlexColLine(md: string, lineIdx: number, delta: -1 | 1): number | null {
  const ctx = inspectFlexContext(md, lineIdx)
  if (!ctx || ctx.columns.length < 2) return null
  const lines = md.split('\n')
  for (let idx = ctx.activeColIdx + delta; idx >= 0 && idx < ctx.columns.length; idx += delta) {
    const col = ctx.columns[idx]
    if (col.startLine > col.endLine) continue
    for (let i = col.startLine; i <= col.endLine; i++) {
      const t = lines[i]?.trim()
      if (t && !/^:::/.test(t)) return i
    }
  }
  return null
}

// ---- GFM 表格结构化编辑 ----

function splitCells(line: string): string[] {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|')
}

function isSepRow(line: string): boolean {
  const cells = splitCells(line)
  return cells.length > 0 && cells.every(c => /^:?-{2,}:?$/.test(c.trim()))
}

function parseAligns(line: string): Array<ColumnAlign | undefined> {
  return splitCells(line).map(c => {
    const t = c.trim()
    const l = t.startsWith(':')
    const r = t.endsWith(':')
    if (l && r) return 'center'
    if (r) return 'right'
    if (l) return 'left'
    return undefined
  })
}

function formatAlignToken(align?: ColumnAlign): string {
  if (align === 'center') return ':---:'
  if (align === 'right') return '---:'
  if (align === 'left') return ':---'
  return '---'
}

export function inspectTableContext(
  md: string,
  lineIdx: number,
  colIdx: number,
): TableContext | null {
  const lines = md.split('\n')
  if (lineIdx < 0 || lineIdx >= lines.length || !lines[lineIdx].trim().startsWith('|')) return null

  let startLine = lineIdx
  while (startLine > 0 && lines[startLine - 1].trim().startsWith('|')) startLine--
  let endLine = lineIdx
  while (endLine < lines.length - 1 && lines[endLine + 1].trim().startsWith('|')) endLine++

  const sepLine = startLine + 1 <= endLine && isSepRow(lines[startLine + 1]) ? startLine + 1 : null
  const colCount = splitCells(lines[startLine]).length
  const alignments = sepLine !== null ? parseAligns(lines[sepLine]) : Array(colCount).fill(undefined)

  return {
    startLine,
    sepLine,
    endLine,
    activeRowLine: lineIdx,
    activeColIdx: Math.max(0, Math.min(colIdx, colCount - 1)),
    colCount,
    alignments,
    isHeader: lineIdx === startLine,
  }
}

export function setTableColumnAlign(
  md: string,
  lineIdx: number,
  colIdx: number,
  align: ColumnAlign,
): string {
  const ctx = inspectTableContext(md, lineIdx, colIdx)
  if (!ctx) return md
  const lines = md.split('\n')
  const nextAligns = [...ctx.alignments]
  while (nextAligns.length < ctx.colCount) nextAligns.push(undefined)
  nextAligns[ctx.activeColIdx] = align
  const sepStr = `| ${nextAligns.map(formatAlignToken).join(' | ')} |`
  if (ctx.sepLine !== null) {
    lines[ctx.sepLine] = sepStr
  } else {
    lines.splice(ctx.startLine + 1, 0, sepStr)
  }
  return lines.join('\n')
}

export function addTableColumnAfter(
  md: string,
  lineIdx: number,
  colIdx: number,
): { md: string; focusLineIdx: number; focusColIdx: number } {
  const ctx = inspectTableContext(md, lineIdx, colIdx)
  if (!ctx) return { md, focusLineIdx: lineIdx, focusColIdx: colIdx }
  const lines = md.split('\n')
  const insertCol = ctx.activeColIdx + 1

  for (let r = ctx.startLine; r <= ctx.endLine; r++) {
    const cells = splitCells(lines[r]).map(c => c.trim())
    while (cells.length < ctx.colCount) cells.push('')
    if (r === ctx.sepLine) {
      cells.splice(insertCol, 0, ':---')
    } else if (r === ctx.startLine) {
      cells.splice(insertCol, 0, `列${insertCol + 1}`)
    } else {
      cells.splice(insertCol, 0, '内容')
    }
    lines[r] = `| ${cells.join(' | ')} |`
  }

  return { md: lines.join('\n'), focusLineIdx: lineIdx, focusColIdx: insertCol }
}

export function removeTableColumn(
  md: string,
  lineIdx: number,
  colIdx: number,
): { md: string; focusLineIdx: number; focusColIdx: number } {
  const ctx = inspectTableContext(md, lineIdx, colIdx)
  if (!ctx || ctx.colCount <= 1) return { md, focusLineIdx: lineIdx, focusColIdx: colIdx }
  const lines = md.split('\n')
  for (let r = ctx.startLine; r <= ctx.endLine; r++) {
    const cells = splitCells(lines[r]).map(c => c.trim())
    if (ctx.activeColIdx < cells.length) cells.splice(ctx.activeColIdx, 1)
    lines[r] = `| ${cells.join(' | ')} |`
  }
  return {
    md: lines.join('\n'),
    focusLineIdx: lineIdx,
    focusColIdx: Math.max(0, ctx.activeColIdx - 1),
  }
}

export function addTableRowAfter(
  md: string,
  lineIdx: number,
): { md: string; focusLineIdx: number; focusColIdx: number } {
  const ctx = inspectTableContext(md, lineIdx, 0)
  if (!ctx) return { md, focusLineIdx: lineIdx, focusColIdx: 0 }
  const lines = md.split('\n')
  const insertLine = ctx.isHeader && ctx.sepLine !== null ? ctx.sepLine + 1 : lineIdx + 1
  const newRow = `| ${Array.from({ length: ctx.colCount }, () => '内容').join(' | ')} |`
  lines.splice(insertLine, 0, newRow)
  return { md: lines.join('\n'), focusLineIdx: insertLine, focusColIdx: 0 }
}

export function removeTableRow(
  md: string,
  lineIdx: number,
): { md: string; focusLineIdx: number | null } {
  const ctx = inspectTableContext(md, lineIdx, 0)
  if (!ctx || ctx.isHeader || lineIdx === ctx.sepLine) return { md, focusLineIdx: lineIdx }
  const lines = md.split('\n')
  const bodyRows = ctx.endLine - (ctx.sepLine ?? ctx.startLine)
  if (bodyRows <= 1) return { md, focusLineIdx: lineIdx }
  lines.splice(lineIdx, 1)
  return { md: lines.join('\n'), focusLineIdx: Math.max(ctx.startLine, lineIdx - 1) }
}
