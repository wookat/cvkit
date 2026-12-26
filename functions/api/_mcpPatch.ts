// MCP 简历精准 Patch、多栏/表格结构编辑与行号格式化纯函数引擎（零副作用，完整单测覆盖）
import {
  addFlexColumnAfter,
  addTableColumnAfter,
  addTableRowAfter,
  inspectFlexContext,
  inspectTableContext,
  removeFlexColumn,
  removeTableColumn,
  removeTableRow,
  setFlexColumnStyle,
  setTableColumnAlign,
  type ColumnAlign,
} from '../../web/src/features/resume/canvasLayoutEdit'
import { computeChangedLines } from './_live'

export type ResumePatchOp =
  | { mode: 'replace_text'; target: string; replacement: string; replaceAll?: boolean }
  | { mode: 'replace_lines'; startLine: number; endLine?: number; content: string }
  | { mode: 'insert_after_line'; line: number; content: string }
  | { mode: 'delete_lines'; startLine: number; endLine?: number }

export type LayoutEditAction =
  | 'set_col_style'
  | 'add_col'
  | 'remove_col'
  | 'set_table_align'
  | 'add_table_col'
  | 'remove_table_col'
  | 'add_table_row'
  | 'remove_table_row'

export interface LayoutEditParams {
  line: number // 1-based line number
  action: LayoutEditAction
  col?: number // 0-based table column index
  align?: ColumnAlign
  width?: number | 'auto'
  placeholder?: string
}

const INLINE_IMAGE_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/
const INLINE_IMAGE_MEDIA_PATH_RE = /^\/i\/[0-9a-f]{12,20}\.(?:webp|jpg|png|gif)$/
const INLINE_IMAGE_LOCAL_PATH_RE = /^\/images\/[A-Za-z0-9_.-]+\.(?:svg|png|jpe?g|webp|gif)$/i
const INLINE_IMAGE_HTTPS_RE = /^https:\/\/[^\s)"'<>]{4,500}$/i
const MAX_INLINE_IMAGE_CHARS = 90_000

/** 格式化为 1-based 行号视图（L1: ...），便于 Agent 精准定位 resume_patch / resume_layout_edit */
export function formatNumberedLines(md: string): string {
  const lines = md ? md.split('\n') : ['']
  return lines.map((line, idx) => `L${idx + 1}: ${line}`).join('\n')
}

export function sanitizeInlineImageSrc(raw: string): string {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return ''
  if (INLINE_IMAGE_MEDIA_PATH_RE.test(trimmed) || INLINE_IMAGE_LOCAL_PATH_RE.test(trimmed)) return trimmed
  if (trimmed.startsWith('data:image/')) {
    if (trimmed.length > MAX_INLINE_IMAGE_CHARS) return ''
    return INLINE_IMAGE_DATA_URL_RE.test(trimmed) ? trimmed : ''
  }
  if (INLINE_IMAGE_HTTPS_RE.test(trimmed)) return trimmed
  return ''
}

export function applyResumePatches(
  initialMd: string,
  edits: ResumePatchOp[],
): { ok: true; md: string; changedLines: number[]; appliedCount: number } | { ok: false; error: string } {
  let current = initialMd
  const touched = new Set<number>()

  for (let i = 0; i < edits.length; i++) {
    const op = edits[i] as unknown as Record<string, unknown> | null | undefined
    if (!op || typeof op !== 'object') {
      return { ok: false, error: `第 ${i + 1} 条编辑参数格式无效` }
    }
    if (op.mode === 'replace_text') {
      if (typeof op.target !== 'string' || !op.target) return { ok: false, error: `第 ${i + 1} 条编辑 target 必须为非空字符串` }
      if (typeof op.replacement !== 'string') return { ok: false, error: `第 ${i + 1} 条编辑缺少字符串 replacement` }
      const firstIdx = current.indexOf(op.target)
      if (firstIdx === -1) {
        return { ok: false, error: `第 ${i + 1} 条编辑未找到目标文本：${op.target.slice(0, 60)}` }
      }
      if (!op.replaceAll && current.indexOf(op.target, firstIdx + 1) !== -1) {
        return {
          ok: false,
          error: `第 ${i + 1} 条编辑目标文本在简历中出现多次，请提供更多上下文或设 replaceAll=true`,
        }
      }
      const next = op.replaceAll
        ? current.split(op.target).join(op.replacement)
        : current.slice(0, firstIdx) + op.replacement + current.slice(firstIdx + op.target.length)
      for (const ln of computeChangedLines(current, next)) touched.add(ln)
      current = next
      continue
    }

    const lines = current ? current.split('\n') : []
    if (op.mode === 'replace_lines') {
      if (typeof op.content !== 'string') return { ok: false, error: `第 ${i + 1} 条编辑缺少字符串 content` }
      const start = op.startLine
      const end = op.endLine ?? op.startLine
      if (typeof start !== 'number' || !Number.isInteger(start) || typeof end !== 'number' || !Number.isInteger(end) || start < 1 || end < start || end > lines.length) {
        return {
          ok: false,
          error: `第 ${i + 1} 条编辑行号越界（请求 ${String(start)}-${String(end)}，当前共 ${lines.length} 行）`,
        }
      }
      const replacementLines = op.content.split('\n')
      lines.splice(start - 1, end - start + 1, ...replacementLines)
      for (let k = 0; k < replacementLines.length; k++) touched.add(start - 1 + k)
      current = lines.join('\n')
      continue
    }

    if (op.mode === 'insert_after_line') {
      if (typeof op.content !== 'string') return { ok: false, error: `第 ${i + 1} 条编辑缺少字符串 content` }
      if (typeof op.line !== 'number' || !Number.isInteger(op.line) || op.line < 0 || op.line > lines.length) {
        return {
          ok: false,
          error: `第 ${i + 1} 条编辑插入行号越界（请求 line=${String(op.line)}，允许 0-${lines.length}）`,
        }
      }
      const inserted = op.content.split('\n')
      lines.splice(op.line, 0, ...inserted)
      for (let k = 0; k < inserted.length; k++) touched.add(op.line + k)
      current = lines.join('\n')
      continue
    }

    if (op.mode === 'delete_lines') {
      const start = op.startLine
      const end = op.endLine ?? op.startLine
      if (typeof start !== 'number' || !Number.isInteger(start) || typeof end !== 'number' || !Number.isInteger(end) || start < 1 || end < start || end > lines.length) {
        return {
          ok: false,
          error: `第 ${i + 1} 条删除行号越界（请求 ${String(start)}-${String(end)}，当前共 ${lines.length} 行）`,
        }
      }
      lines.splice(start - 1, end - start + 1)
      if (lines.length > 0) touched.add(Math.min(start - 1, lines.length - 1))
      current = lines.join('\n')
      continue
    }

    return { ok: false, error: `第 ${i + 1} 条编辑使用了不支持的 mode：${String(op.mode)}` }
  }

  return {
    ok: true,
    md: current,
    changedLines: [...touched].sort((a, b) => a - b).slice(0, 24),
    appliedCount: edits.length,
  }
}

export function applyLayoutEdit(
  md: string,
  params: LayoutEditParams,
): { ok: true; md: string; changedLines: number[]; summary: string; updatedLine?: string } | { ok: false; error: string } {
  const lines = md ? md.split('\n') : []
  const lineIdx = params.line - 1
  if (lineIdx < 0 || lineIdx >= lines.length) {
    return { ok: false, error: `行号越界（请求 line=${params.line}，当前共 ${lines.length} 行）` }
  }

  if (params.action === 'set_col_style' || params.action === 'add_col' || params.action === 'remove_col') {
    const ctx = inspectFlexContext(md, lineIdx, params.col)
    if (!ctx) {
      return { ok: false, error: `第 ${params.line} 行不在多栏行（A || B）或 ::: cols / ::: start 多栏块内` }
    }
    if (params.action === 'set_col_style') {
      const nextMd = setFlexColumnStyle(md, lineIdx, { align: params.align, width: params.width }, params.col)
      const nextLines = nextMd.split('\n')
      const targetLineIdx = ctx.kind === 'cvmd-block' ? ctx.blockStartLine : lineIdx
      return {
        ok: true,
        md: nextMd,
        changedLines: [targetLineIdx],
        updatedLine: nextLines[targetLineIdx] ?? '',
        summary: `调整多栏列排版（${params.align ?? '保留对齐'}${params.width ? ` / ${params.width}%` : ''}）`,
      }
    }
    if (params.action === 'add_col') {
      const res = addFlexColumnAfter(md, lineIdx, params.placeholder || '新列内容', params.col)
      return {
        ok: true,
        md: res.md,
        changedLines: [res.focusLineIdx],
        summary: '多栏新增一列并重分配对齐比例',
      }
    }
    const res = removeFlexColumn(md, lineIdx, params.col)
    return {
      ok: true,
      md: res.md,
      changedLines: res.focusLineIdx !== null ? [res.focusLineIdx] : [],
      summary: '移除多栏当前列',
    }
  }

  const colIdx = params.col ?? 0
  const tbl = inspectTableContext(md, lineIdx, colIdx)
  if (!tbl) {
    return { ok: false, error: `第 ${params.line} 行不是有效的 Markdown 表格行（需以 | 开头）` }
  }

  if (params.action === 'set_table_align') {
    if (!params.align) return { ok: false, error: 'set_table_align 必须提供 align（left/center/right）' }
    const tableAlign = params.align === 'justify' ? 'left' : params.align
    const nextMd = setTableColumnAlign(md, lineIdx, colIdx, tableAlign)
    return {
      ok: true,
      md: nextMd,
      changedLines: [lineIdx],
      summary: `设置表格第 ${colIdx + 1} 列对齐方式为 ${tableAlign}`,
    }
  }
  if (params.action === 'add_table_col') {
    const res = addTableColumnAfter(md, lineIdx, colIdx)
    return {
      ok: true,
      md: res.md,
      changedLines: [res.focusLineIdx],
      summary: `表格第 ${colIdx + 1} 列右侧新增一列`,
    }
  }
  if (params.action === 'remove_table_col') {
    const res = removeTableColumn(md, lineIdx, colIdx)
    return {
      ok: true,
      md: res.md,
      changedLines: [res.focusLineIdx],
      summary: `移除表格第 ${colIdx + 1} 列`,
    }
  }
  if (params.action === 'add_table_row') {
    const res = addTableRowAfter(md, lineIdx)
    return {
      ok: true,
      md: res.md,
      changedLines: [res.focusLineIdx],
      summary: '表格下方新增一行',
    }
  }
  if (params.action === 'remove_table_row') {
    const res = removeTableRow(md, lineIdx)
    return {
      ok: true,
      md: res.md,
      changedLines: res.focusLineIdx !== null ? [res.focusLineIdx] : [],
      summary: '移除表格当前行',
    }
  }
  return { ok: false, error: `不支持的布局操作：${String(params.action)}` }
}
