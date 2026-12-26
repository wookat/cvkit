// 多栏排版（CVMD 1.0 单行 || / 块级 ::: cols ... ||| ... ::: / 历史 ::: start ... ::: end）与 GFM 表格的结构化编辑引擎
import {
  defaultColumnAligns,
  defaultColumnWidths,
  formatColumnDirective,
  formatCvmdSpecsHeader,
  resolveColumnAligns,
  resolveColumnWidths,
  type ColumnAlign,
} from '../../../../shared/columnRatios'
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
  parseCvmdColSepSpec,
  parseCvmdColsSpecs,
  parseSingleLineCols,
  type ColumnSpec,
} from '../../../../shared/mth/utils/index'

export type { ColumnAlign } from '../../../../shared/columnRatios'

export type FlexBlockKind = 'single-line' | 'cvmd-block' | 'legacy-block'

export interface FlexColumn {
  colIdx: number
  headerLine: number
  startLine: number
  endLine: number
  width?: number
  align?: ColumnAlign
}

export interface FlexColContext {
  kind: FlexBlockKind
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

function escapeColCellDoublePipe(s: string): string {
  return s.replace(/(?<!\\)\|\|/g, '\\||').trim()
}

function serializeSingleLineRow(
  cols: string[],
  specs?: Array<ColumnSpec | undefined>,
): string {
  const safeCols = cols.map(c => escapeColCellDoublePipe(c.replace(/\r?\n/g, ' ')))
  if (safeCols.length <= 1) return safeCols[0] ?? ''
  const specStr = specs ? formatCvmdSpecsHeader(specs.map(s => s ?? {})) : ''
  const joined = safeCols.join(' || ')
  return specStr ? `{${specStr}} ${joined}` : joined
}

function formatFlexDirective(isFirst: boolean, spec: ColumnSpec): string {
  return formatColumnDirective(isFirst, spec)
}

/** 识别行所在的任意多栏上下文（优先 CVMD 1.0 单行 ||，其次统一栈匹配的最内层 ::: cols 或 ::: start 块） */
export function inspectFlexContext(
  md: string,
  lineIdx: number,
  flexColIdx?: number,
): FlexColContext | null {
  const lines = md.split('\n')
  if (lineIdx < 0 || lineIdx >= lines.length) return null

  // 1. CVMD 1.0 单行多栏 A || B 或 {68L 32R} A || B
  const single = parseSingleLineCols(lines[lineIdx])
  if (single) {
    const columns: FlexColumn[] = single.cols.map((_, idx) => ({
      colIdx: idx,
      headerLine: lineIdx,
      startLine: lineIdx,
      endLine: lineIdx,
      width: single.widths?.[idx],
      align: single.aligns?.[idx],
    }))
    const safeActive =
      typeof flexColIdx === 'number'
        ? Math.max(0, Math.min(columns.length - 1, flexColIdx))
        : 0
    return {
      kind: 'single-line',
      blockStartLine: lineIdx,
      blockEndLine: lineIdx,
      activeColIdx: safeActive,
      columns,
    }
  }

  // 2. 统一栈扫描最内层包裹 lineIdx 的 ::: cols ... ::: 或 ::: start ... ::: end 块
  type Frame = { kind: 'cvmd-cols' | 'cvmd-other' | 'legacy-cols' | 'legacy-head' | 'legacy-main'; start: number }
  const stack: Frame[] = []
  let best: { kind: 'cvmd-block' | 'legacy-block'; start: number; end: number } | null = null
  let inCode = false

  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim()
    if (t.startsWith('```')) {
      inCode = !inCode
      continue
    }
    if (inCode) continue

    if (isCvmdColsOpen(t)) {
      stack.push({ kind: 'cvmd-cols', start: i })
    } else if (isCvmdHeaderOpen(t) || isCvmdMainOpen(t)) {
      stack.push({ kind: 'cvmd-other', start: i })
    } else if (isMultColumnStart(t)) {
      stack.push({ kind: 'legacy-cols', start: i })
    } else if (isHeadLayoutStart(t)) {
      stack.push({ kind: 'legacy-head', start: i })
    } else if (isMainLayoutStart(t)) {
      stack.push({ kind: 'legacy-main', start: i })
    } else if (isMultColumnEnd(t)) {
      for (let k = stack.length - 1; k >= 0; k--) {
        if (stack[k].kind === 'legacy-cols') {
          const frame = stack.splice(k, 1)[0]
          if (frame.start < lineIdx && i > lineIdx) {
            if (!best || frame.start > best.start) {
              best = { kind: 'legacy-block', start: frame.start, end: i }
            }
          }
          break
        }
      }
    } else if (isHeadLayoutEnd(t)) {
      for (let k = stack.length - 1; k >= 0; k--) {
        if (stack[k].kind === 'legacy-head') {
          stack.splice(k, 1)
          break
        }
      }
    } else if (isMainLayoutEnd(t)) {
      for (let k = stack.length - 1; k >= 0; k--) {
        if (stack[k].kind === 'legacy-main') {
          stack.splice(k, 1)
          break
        }
      }
    } else if (isCvmdClose(t)) {
      const top = stack[stack.length - 1]
      if (top && (top.kind === 'cvmd-cols' || top.kind === 'cvmd-other')) {
        stack.pop()
        if (top.kind === 'cvmd-cols' && top.start < lineIdx && i > lineIdx) {
          if (!best || top.start > best.start) {
            best = { kind: 'cvmd-block', start: top.start, end: i }
          }
        }
      }
    }
  }

  if (!best) return null

  // 3. 在最内层块内按深度 0 拆分所有列
  const columns: FlexColumn[] = []
  let depth = 0
  let curHeader = best.start
  const headerSpecs = best.kind === 'cvmd-block' ? parseCvmdColsSpecs(lines[best.start]) : []
  let curSpec: ColumnSpec =
    best.kind === 'cvmd-block' ? (headerSpecs[0] ?? {}) : columnSpec(lines[best.start])
  let innerCode = false

  for (let i = best.start + 1; i < best.end; i++) {
    const t = lines[i].trim()
    if (t.startsWith('```')) {
      innerCode = !innerCode
      continue
    }
    if (innerCode) continue

    if (isAnyContainerOpen(t)) {
      depth++
      continue
    }
    if (isMultColumnEnd(t) || isHeadLayoutEnd(t) || isMainLayoutEnd(t)) {
      depth = Math.max(0, depth - 1)
      continue
    }
    if (isCvmdClose(t)) {
      if (depth > 0) {
        depth--
        continue
      }
    }

    if (depth === 0) {
      if (best.kind === 'cvmd-block' && isCvmdColSep(t)) {
        columns.push({
          colIdx: columns.length,
          headerLine: curHeader,
          startLine: curHeader + 1,
          endLine: i - 1,
          width: curSpec.width,
          align: curSpec.align,
        })
        curHeader = i
        curSpec = parseCvmdColSepSpec(t) ?? headerSpecs[columns.length] ?? {}
      } else if (best.kind === 'legacy-block' && isMultColumn(t)) {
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
  }

  columns.push({
    colIdx: columns.length,
    headerLine: curHeader,
    startLine: curHeader + 1,
    endLine: best.end - 1,
    width: curSpec.width,
    align: curSpec.align,
  })

  const activeColIdx = columns.findIndex(c => lineIdx >= c.startLine && lineIdx <= c.endLine)
  if (activeColIdx < 0) return null

  return {
    kind: best.kind,
    blockStartLine: best.start,
    blockEndLine: best.end,
    activeColIdx,
    columns,
  }
}

function normalizeColumnWidths(specs: ColumnSpec[], changedIdx: number): ColumnSpec[] {
  const total = specs.reduce((acc, s) => acc + (typeof s.width === 'number' ? s.width : 0), 0)
  if (total <= 100) return specs
  const fixedW = specs[changedIdx]?.width
  if (typeof fixedW !== 'number') return specs
  const remainingBudget = Math.max(0, 100 - fixedW)
  const otherIdxs = specs
    .map((s, idx) => (idx !== changedIdx && typeof s.width === 'number' ? idx : -1))
    .filter(idx => idx >= 0)
  const otherSum = otherIdxs.reduce((acc, idx) => acc + (specs[idx].width as number), 0)
  if (!otherIdxs.length || otherSum <= 0) return specs

  const out = specs.map(s => ({ ...s }))
  let assigned = 0
  for (let i = 0; i < otherIdxs.length; i++) {
    const idx = otherIdxs[i]
    const curW = specs[idx].width as number
    const scaled =
      i === otherIdxs.length - 1
        ? Math.max(8, remainingBudget - assigned)
        : Math.max(8, Math.round((curW / otherSum) * remainingBudget))
    out[idx].width = scaled
    assigned += scaled
  }
  return out
}

export function setFlexColumnStyle(
  md: string,
  lineIdx: number,
  patch: { align?: ColumnAlign; width?: number | 'auto' },
  flexColIdx?: number,
): string {
  const ctx = inspectFlexContext(md, lineIdx, flexColIdx)
  if (!ctx) return md
  const lines = md.split('\n')

  if (ctx.kind === 'single-line') {
    const parsed = parseSingleLineCols(lines[lineIdx])
    if (!parsed) return md
    const rawSpecs: ColumnSpec[] = ctx.columns.map((c, idx) => {
      if (idx !== ctx.activeColIdx) return { width: c.width, align: c.align }
      return {
        width: patch.width === 'auto' ? undefined : patch.width !== undefined ? patch.width : c.width,
        align: patch.align !== undefined ? patch.align : c.align,
      }
    })
    const nextSpecs = typeof patch.width === 'number' ? normalizeColumnWidths(rawSpecs, ctx.activeColIdx) : rawSpecs
    lines[lineIdx] = serializeSingleLineRow(parsed.cols, nextSpecs)
    return lines.join('\n')
  }

  if (ctx.kind === 'cvmd-block') {
    const rawSpecs: ColumnSpec[] = ctx.columns.map((c, idx) => {
      if (idx !== ctx.activeColIdx) return { width: c.width, align: c.align }
      return {
        width: patch.width === 'auto' ? undefined : patch.width !== undefined ? patch.width : c.width,
        align: patch.align !== undefined ? patch.align : c.align,
      }
    })
    const nextSpecs = typeof patch.width === 'number' ? normalizeColumnWidths(rawSpecs, ctx.activeColIdx) : rawSpecs
    const specStr = formatCvmdSpecsHeader(nextSpecs)
    lines[ctx.blockStartLine] = specStr ? `::: cols ${specStr}` : '::: cols'
    // 清除列分隔行上可能残留的旧覆盖，避免与头部规格冲突
    for (let i = 1; i < ctx.columns.length; i++) {
      lines[ctx.columns[i].headerLine] = '|||'
    }
    return lines.join('\n')
  }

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
  flexColIdx?: number,
): string {
  const ctx = inspectFlexContext(md, lineIdx, flexColIdx)
  if (!ctx || ctx.columns.length < 2) return md
  const count = ctx.columns.length
  const resolvedW = resolveColumnWidths(widths, count)
  const resolvedA = aligns
    ? resolveColumnAligns(aligns, count)
    : resolveColumnAligns(ctx.columns.map(c => c.align), count)
  const lines = md.split('\n')

  if (ctx.kind === 'single-line') {
    const parsed = parseSingleLineCols(lines[lineIdx])
    if (!parsed) return md
    const specs: ColumnSpec[] = resolvedW.map((width, idx) => ({ width, align: resolvedA[idx] }))
    lines[lineIdx] = serializeSingleLineRow(parsed.cols, specs)
    return lines.join('\n')
  }

  if (ctx.kind === 'cvmd-block') {
    const specs: ColumnSpec[] = resolvedW.map((width, idx) => ({ width, align: resolvedA[idx] }))
    lines[ctx.blockStartLine] = `::: cols ${formatCvmdSpecsHeader(specs)}`
    for (let i = 1; i < count; i++) {
      lines[ctx.columns[i].headerLine] = '|||'
    }
    return lines.join('\n')
  }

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
  singleLine?: boolean
}

const BLOCK_PREFIX_RE = /^(?:#{1,6}\s|-\s|\d+\.\s|>|\||```|:::)/

/** 解析单行 ||、CVMD 1.0 ::: cols ... ||| ... ::: 或历史 ::: start ... ::: end 多栏块（供标准 Markdown 可视化分栏卡片复用） */
export function parseSimpleFlexBlock(rawBlock: string): ParsedFlexColumnBlock | null {
  const normalized = rawBlock.replace(/\r\n/g, '\n').trim()
  if (!normalized) return null

  // 1. 单行 CVMD 1.0 ||
  if (!normalized.includes('\n')) {
    const single = parseSingleLineCols(normalized)
    if (!single) return null
    const count = single.cols.length
    return {
      widths: resolveColumnWidths(single.widths, count),
      aligns: resolveColumnAligns(single.aligns, count),
      contents: single.cols,
      singleLine: true,
    }
  }

  const lines = normalized.split('\n')
  // 2. CVMD 1.0 ::: cols ... ||| ... :::
  if (lines.length >= 2 && isCvmdColsOpen(lines[0]) && isCvmdClose(lines[lines.length - 1])) {
    const headerSpecs = parseCvmdColsSpecs(lines[0])
    const specs: ColumnSpec[] = [headerSpecs[0] ?? {}]
    const cols: string[][] = [[]]
    for (let i = 1; i < lines.length - 1; i++) {
      const t = lines[i].trim()
      if (isAnyContainerOpen(t) || isCvmdClose(t)) return null
      if (isCvmdColSep(t)) {
        specs.push(parseCvmdColSepSpec(t) ?? headerSpecs[cols.length] ?? {})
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
      singleLine: false,
    }
  }

  // 3. 历史 ::: start ... ::: end
  if (lines.length < 2 || !isMultColumnStart(lines[0]) || !isMultColumnEnd(lines[lines.length - 1])) {
    return null
  }
  const specs: ColumnSpec[] = [columnSpec(lines[0])]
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
    singleLine: false,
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

function canSerializeAsSingleLine(contents: string[]): boolean {
  if (contents.length < 2 || contents.length > 4) return false
  return contents.every(c => {
    const t = c.trim()
    return (
      t.length > 0 &&
      !t.includes('\n') &&
      !BLOCK_PREFIX_RE.test(t) &&
      !t.includes('![')
    )
  })
}

/** 序列化可视化多栏卡片为 CVMD 1.0（单行纯文本优先输出 {68L 32R} A || B，多行/含列表或图片输出 ::: cols ... ||| ... :::） */
export function serializeSimpleFlexBlock(block: ParsedFlexColumnBlock): string {
  const count = Math.max(1, block.contents.length)
  if (count === 1) return sanitizeFlexCellText(block.contents[0] ?? '')
  const widths = resolveColumnWidths(block.widths, count)
  const aligns = resolveColumnAligns(block.aligns, count)
  const cleanContents = block.contents.map(c => sanitizeFlexCellText(c ?? ''))
  const specs: ColumnSpec[] = widths.map((width, idx) => ({ width, align: aligns[idx] }))

  if (block.singleLine !== false && canSerializeAsSingleLine(cleanContents)) {
    return serializeSingleLineRow(cleanContents, specs)
  }

  const out: string[] = [`::: cols ${formatCvmdSpecsHeader(specs)}`]
  for (let i = 0; i < count; i++) {
    if (i > 0) out.push('|||')
    out.push(cleanContents[i])
  }
  out.push(':::')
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
  flexColIdx?: number,
): { md: string; focusLineIdx: number; focusFlexColIdx?: number } {
  const ctx = inspectFlexContext(md, lineIdx, flexColIdx)
  if (!ctx) return { md, focusLineIdx: lineIdx }
  const lines = md.split('\n')
  const newCount = ctx.columns.length + 1
  const presets = defaultColumnPresets(newCount)
  const newColIdx = ctx.activeColIdx + 1

  if (ctx.kind === 'single-line') {
    if (ctx.columns.length >= 6) return { md, focusLineIdx: lineIdx, focusFlexColIdx: ctx.activeColIdx }
    const parsed = parseSingleLineCols(lines[lineIdx])
    if (!parsed) return { md, focusLineIdx: lineIdx }
    const nextCols = [...parsed.cols]
    nextCols.splice(newColIdx, 0, placeholder)
    const nextSpecs: ColumnSpec[] = presets.map((preset, idx) => {
      const oldCol = idx === newColIdx ? undefined : ctx.columns[idx > newColIdx ? idx - 1 : idx]
      return { width: preset.width, align: oldCol?.align ?? preset.align }
    })
    lines[lineIdx] = serializeSingleLineRow(nextCols, nextSpecs)
    return { md: lines.join('\n'), focusLineIdx: lineIdx, focusFlexColIdx: newColIdx }
  }

  if (ctx.kind === 'cvmd-block') {
    const curCol = ctx.columns[ctx.activeColIdx]
    const insertAt = curCol.endLine + 1
    const nextSpecs: ColumnSpec[] = presets.map((preset, idx) => {
      const oldCol = idx === newColIdx ? undefined : ctx.columns[idx > newColIdx ? idx - 1 : idx]
      return { width: preset.width, align: oldCol?.align ?? preset.align }
    })
    lines[ctx.blockStartLine] = `::: cols ${formatCvmdSpecsHeader(nextSpecs)}`
    for (let i = 1; i < ctx.columns.length; i++) {
      lines[ctx.columns[i].headerLine] = '|||'
    }
    lines.splice(insertAt, 0, '|||', placeholder)
    return { md: lines.join('\n'), focusLineIdx: insertAt + 1 }
  }

  const curCol = ctx.columns[ctx.activeColIdx]
  const insertAt = curCol.endLine + 1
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
  lines.splice(insertAt, 0, formatFlexDirective(false, newPreset), placeholder)
  return { md: lines.join('\n'), focusLineIdx: insertAt + 1 }
}

export function removeFlexColumn(
  md: string,
  lineIdx: number,
  flexColIdx?: number,
): { md: string; focusLineIdx: number | null; focusFlexColIdx?: number } {
  const ctx = inspectFlexContext(md, lineIdx, flexColIdx)
  if (!ctx) return { md, focusLineIdx: null }
  const lines = md.split('\n')

  if (ctx.kind === 'single-line') {
    const parsed = parseSingleLineCols(lines[lineIdx])
    if (!parsed) return { md, focusLineIdx: null }
    const nextCols = parsed.cols.filter((_, idx) => idx !== ctx.activeColIdx)
    if (nextCols.length <= 1) {
      lines[lineIdx] = nextCols[0] ?? ''
      return { md: lines.join('\n'), focusLineIdx: lineIdx }
    }
    const remaining = ctx.columns.filter((_, idx) => idx !== ctx.activeColIdx)
    const presets = defaultColumnPresets(remaining.length)
    const nextSpecs: ColumnSpec[] = remaining.map((c, idx) => ({
      width: c.width ? presets[idx].width : undefined,
      align: c.align ?? (c.width ? presets[idx].align : undefined),
    }))
    lines[lineIdx] = serializeSingleLineRow(nextCols, nextSpecs)
    return {
      md: lines.join('\n'),
      focusLineIdx: lineIdx,
      focusFlexColIdx: Math.min(ctx.activeColIdx, nextCols.length - 1),
    }
  }

  if (ctx.columns.length <= 1) {
    lines.splice(ctx.blockStartLine, ctx.blockEndLine - ctx.blockStartLine + 1)
    return { md: lines.join('\n'), focusLineIdx: Math.max(0, ctx.blockStartLine - 1) }
  }

  const remaining = ctx.columns.filter((_, idx) => idx !== ctx.activeColIdx)
  const presets = defaultColumnPresets(remaining.length)
  const rebuilt: string[] = []

  if (ctx.kind === 'cvmd-block') {
    if (remaining.length === 1) {
      rebuilt.push(...lines.slice(remaining[0].startLine, remaining[0].endLine + 1))
    } else {
      const nextSpecs: ColumnSpec[] = remaining.map((c, idx) => ({
        width: c.width ? presets[idx].width : undefined,
        align: c.align ?? (c.width ? presets[idx].align : undefined),
      }))
      const specStr = formatCvmdSpecsHeader(nextSpecs)
      rebuilt.push(specStr ? `::: cols ${specStr}` : '::: cols')
      remaining.forEach((c, idx) => {
        if (idx > 0) rebuilt.push('|||')
        rebuilt.push(...lines.slice(c.startLine, c.endLine + 1))
      })
      rebuilt.push(':::')
    }
    lines.splice(ctx.blockStartLine, ctx.blockEndLine - ctx.blockStartLine + 1, ...rebuilt)
    const focusLineIdx = Math.min(ctx.blockStartLine + (remaining.length > 1 ? 1 : 0), lines.length - 1)
    return { md: lines.join('\n'), focusLineIdx }
  }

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
  return { md: lines.join('\n'), focusLineIdx }
}

/** 左右互换多栏中的两列（连同各自宽度与对齐一同交换），并返回新焦点位置 */
export function swapFlexColumn(
  md: string,
  lineIdx: number,
  delta: -1 | 1,
  flexColIdx?: number,
): { md: string; focusLineIdx: number; focusFlexColIdx?: number } {
  const ctx = inspectFlexContext(md, lineIdx, flexColIdx)
  if (!ctx || ctx.columns.length < 2) return { md, focusLineIdx: lineIdx }
  const targetIdx = ctx.activeColIdx + delta
  if (targetIdx < 0 || targetIdx >= ctx.columns.length) return { md, focusLineIdx: lineIdx }

  const lines = md.split('\n')

  if (ctx.kind === 'single-line') {
    const parsed = parseSingleLineCols(lines[lineIdx])
    if (!parsed) return { md, focusLineIdx: lineIdx }
    const nextCols = [...parsed.cols]
    const nextSpecs: ColumnSpec[] = ctx.columns.map(c => ({ width: c.width, align: c.align }))
    const tmpCol = nextCols[ctx.activeColIdx]
    nextCols[ctx.activeColIdx] = nextCols[targetIdx]
    nextCols[targetIdx] = tmpCol
    const tmpSpec = nextSpecs[ctx.activeColIdx]
    nextSpecs[ctx.activeColIdx] = nextSpecs[targetIdx]
    nextSpecs[targetIdx] = tmpSpec
    lines[lineIdx] = serializeSingleLineRow(nextCols, nextSpecs)
    return { md: lines.join('\n'), focusLineIdx: lineIdx, focusFlexColIdx: targetIdx }
  }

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

  if (ctx.kind === 'cvmd-block') {
    const specStr = formatCvmdSpecsHeader(colItems.map(c => ({ width: c.width, align: c.align })))
    rebuilt.push(specStr ? `::: cols ${specStr}` : '::: cols')
    for (let i = 0; i < colItems.length; i++) {
      if (i > 0) rebuilt.push('|||')
      const colStartInDoc = ctx.blockStartLine + rebuilt.length
      if (i === targetIdx) {
        const clampedOffset = Math.min(activeOffset, Math.max(0, colItems[i].body.length - 1))
        focusLineIdx = colStartInDoc + clampedOffset
      }
      rebuilt.push(...colItems[i].body)
    }
    rebuilt.push(':::')
  } else {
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
  }

  lines.splice(ctx.blockStartLine, ctx.blockEndLine - ctx.blockStartLine + 1, ...rebuilt)
  return { md: lines.join('\n'), focusLineIdx }
}

/** 获取多栏中相邻列焦点目标（兼容单行 || 与块级 ::: cols / ::: start） */
export function getAdjacentFlexColTarget(
  md: string,
  lineIdx: number,
  delta: -1 | 1,
  flexColIdx?: number,
): { lineIdx: number; flexColIdx?: number } | null {
  const ctx = inspectFlexContext(md, lineIdx, flexColIdx)
  if (!ctx || ctx.columns.length < 2) return null
  if (ctx.kind === 'single-line') {
    const nextCol = ctx.activeColIdx + delta
    if (nextCol < 0 || nextCol >= ctx.columns.length) return null
    return { lineIdx, flexColIdx: nextCol }
  }
  const lines = md.split('\n')
  for (let idx = ctx.activeColIdx + delta; idx >= 0 && idx < ctx.columns.length; idx += delta) {
    const col = ctx.columns[idx]
    if (col.startLine > col.endLine) continue
    for (let i = col.startLine; i <= col.endLine; i++) {
      const t = lines[i]?.trim()
      if (t && !/^:::/.test(t) && !isCvmdColSep(t)) return { lineIdx: i }
    }
  }
  return null
}

/** 向后兼容包装器 */
export function getAdjacentFlexColLine(md: string, lineIdx: number, delta: -1 | 1): number | null {
  const target = getAdjacentFlexColTarget(md, lineIdx, delta)
  return target ? target.lineIdx : null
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
