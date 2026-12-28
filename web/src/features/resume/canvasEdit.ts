// 画布直改双向编解码器：将画布内 contentEditable DOM 精准反向序列化回 CVMD 1.0 Markdown（保真 :icon:/:::/||/==高亮==/[字]{#hex}/加粗/代码/表格/前缀）
import { formatCvmdSpecsHeader } from '../../../../shared/columnRatios'
import {
  isAnyContainerOpen,
  isCvmdClose,
  isCvmdColSep,
  isCvmdColsOpen,
  isCvmdHeaderOpen,
  isCvmdMainOpen,
  parseSingleLineCols,
} from '../../../../shared/mth/utils/index'
import { inspectFlexContext } from './canvasLayoutEdit'

const DIRECTIVE_RE = /^\s*(?::::|\|\|\|(?:\s|$))/
const HEADING_PREFIX_RE = /^(\s*#{1,6}\s+)/
const UL_PREFIX_RE = /^(\s*-\s+)/
const OL_PREFIX_RE = /^(\s*(\d+)\.\s+)/
const QUOTE_PREFIX_RE = /^(\s*>\s*)/
const ICON_CLASS_RE = /\bicon-([A-Za-z0-9_-]+)\b/

function rgbToHex(raw: string): string {
  const s = raw.trim()
  if (/^#[0-9a-f]{3,8}$/i.test(s)) return s.toLowerCase()
  const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s)
  if (!m) return ''
  const toHex = (n: string) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0')
  return `#${toHex(m[1])}${toHex(m[2])}${toHex(m[3])}`
}

function serializeNodes(nodes: NodeListOf<ChildNode> | ChildNode[]): string {
  let out = ''
  const arr = Array.from(nodes)
  for (let i = 0; i < arr.length; i++) {
    const node = arr[i]
    if (node.nodeType === 3) {
      const txt = (node.textContent || '')
        .replace(/\u2060/g, '')
        .replace(/\r?\n/g, ' ')
        .replace(/\u00a0{2,}/g, m => '&nbsp;'.repeat(m.length))
      out += txt.replace(/\u00a0/g, ' ')
      continue
    }
    if (node.nodeType !== 1) continue
    const el = node as HTMLElement
    const tag = el.tagName.toUpperCase()

    // 绝不吞入嵌套子列表或尾部换行占位
    if (tag === 'UL' || tag === 'OL' || tag === 'BR') continue

    // 矢量图标保真：<i class="cv-ic iconfont icon-vuejs"><svg>...</svg></i> -> :vuejs:
    if ((tag === 'I' || tag === 'SPAN') && el.classList.contains('iconfont')) {
      const m = ICON_CLASS_RE.exec(el.className)
      if (m) {
        if (out.length > 0 && !/\s$/.test(out)) out += ' '
        out += `:${m[1]}:`
        const next = arr[i + 1]
        const nextStartsSpace =
          next?.nodeType === 3 && /^\s/.test((next.textContent || '').replace(/\u2060/g, ''))
        if (!nextStartsSpace) out += ' '
      }
      continue
    }

    if (tag === 'IMG') {
      const alt = el.getAttribute('alt') || ''
      const src = el.getAttribute('src') || ''
      if (src) out += `![${alt}](${src})`
      continue
    }

    const inner = serializeNodes(el.childNodes)

    if (tag === 'STRONG' || tag === 'B') {
      out += inner ? `**${inner}**` : ''
    } else if (tag === 'I' || tag === 'EM') {
      out += inner ? `*${inner}*` : ''
    } else if (tag === 'DEL' || tag === 'S' || tag === 'STRIKE') {
      out += inner ? `~~${inner}~~` : ''
    } else if (tag === 'CODE') {
      out += inner ? `\`${inner}\`` : ''
    } else if (tag === 'A') {
      const href = (el.getAttribute('href') || '').trim()
      out += href && inner ? `[${inner}](${href})` : inner
    } else if (tag === 'SPAN') {
      const bgHex = el.classList.contains('font-bg')
        ? rgbToHex(el.style.background || el.style.backgroundColor || '')
        : ''
      const fgHex = !bgHex ? rgbToHex(el.style.color || '') : ''
      if (bgHex && inner) {
        out += bgHex === '#fef08a' ? `==${inner}==` : `==${inner}==(${bgHex})`
      } else if (fgHex && inner) {
        out += `[${inner}]{${fgHex}}`
      } else {
        out += inner
      }
    } else {
      out += inner
    }
  }
  return out
}

export function serializeEditableDomToMd(el: HTMLElement): string {
  return serializeNodes(el.childNodes).replace(/\s+$/, '')
}

function replaceTableCell(line: string, colIdx: number, newVal: string): string {
  const parts = line.split('|')
  // 标准表格行 `| col0 | col1 |` split 后 parts[0]=''，有效列从 index 1 开始
  const targetSlot = colIdx + 1
  if (targetSlot < 1 || targetSlot >= parts.length - 1) return line
  const safeVal = newVal.replace(/\|/g, '｜').trim()
  parts[targetSlot] = ` ${safeVal} `
  return parts.join('|')
}

function replaceSingleLineFlexCol(line: string, flexColIdx: number, newVal: string): string {
  const parsed = parseSingleLineCols(line)
  if (!parsed || flexColIdx < 0 || flexColIdx >= parsed.cols.length) return line
  const nextCols = [...parsed.cols]
  nextCols[flexColIdx] = newVal.replace(/\r?\n/g, ' ').replace(/(?<!\\)\|\|/g, '\\||').trim()
  const joined = nextCols.join(' || ')
  if (!parsed.hasExplicitSpecs) return joined
  const specStr = formatCvmdSpecsHeader(
    nextCols.map((_, idx) => ({ width: parsed.widths?.[idx], align: parsed.aligns?.[idx] })),
  )
  return specStr ? `{${specStr}} ${joined}` : joined
}

export function applyCanvasLineEdit(
  md: string,
  lineIdx: number,
  newInnerMd: string,
  colIdx?: number,
  flexColIdx?: number,
): string {
  const lines = md.split('\n')
  if (lineIdx < 0 || lineIdx >= lines.length) return md
  const orig = lines[lineIdx]
  if (DIRECTIVE_RE.test(orig)) return md

  if (typeof colIdx === 'number' && orig.trim().startsWith('|')) {
    lines[lineIdx] = replaceTableCell(orig, colIdx, newInnerMd)
    return lines.join('\n')
  }

  if (typeof flexColIdx === 'number' && parseSingleLineCols(orig)) {
    lines[lineIdx] = replaceSingleLineFlexCol(orig, flexColIdx, newInnerMd)
    return lines.join('\n')
  }

  const clean = newInnerMd.replace(/\r?\n/g, ' ')
  const heading = HEADING_PREFIX_RE.exec(orig)
  if (heading) {
    lines[lineIdx] = `${heading[1]}${clean}`
    return lines.join('\n')
  }
  const ul = UL_PREFIX_RE.exec(orig)
  if (ul) {
    lines[lineIdx] = `${ul[1]}${clean}`
    return lines.join('\n')
  }
  const ol = OL_PREFIX_RE.exec(orig)
  if (ol) {
    lines[lineIdx] = `${ol[1]}${clean}`
    return lines.join('\n')
  }
  const quote = QUOTE_PREFIX_RE.exec(orig)
  if (quote) {
    lines[lineIdx] = `${quote[1]}${clean}`
    return lines.join('\n')
  }

  lines[lineIdx] = clean
  return lines.join('\n')
}

export function insertCanvasLineAfter(
  md: string,
  lineIdx: number,
  initialText = '',
): { md: string; nextLineIdx: number } {
  const lines = md.split('\n')
  if (lineIdx < 0 || lineIdx >= lines.length) return { md, nextLineIdx: lineIdx }
  const orig = lines[lineIdx]
  if (DIRECTIVE_RE.test(orig)) return { md, nextLineIdx: lineIdx }

  const text = initialText.replace(/\r?\n/g, ' ')
  const ul = UL_PREFIX_RE.exec(orig)
  const ol = OL_PREFIX_RE.exec(orig)
  const quote = QUOTE_PREFIX_RE.exec(orig)

  let inserted: string
  if (ul) {
    inserted = `${ul[1]}${text || '新要点'}`
  } else if (ol) {
    const indent = orig.slice(0, orig.indexOf(ol[2]))
    const nextNum = Number(ol[2]) + 1
    inserted = `${indent}${nextNum}. ${text || '新条目'}`
  } else if (quote) {
    inserted = `${quote[1]}${text || '新内容'}`
  } else {
    inserted = text || '新段落'
  }

  const nextLineIdx = lineIdx + 1
  lines.splice(nextLineIdx, 0, inserted)
  return { md: lines.join('\n'), nextLineIdx }
}

/** 按光标真实位置拆分当前行（句中回车带走后半句；单行 || 单元格内回车在多栏行下方插入新行，不撕裂 || 语法） */
export function splitCanvasLineAtCaret(
  md: string,
  lineIdx: number,
  beforeMd: string,
  afterMd: string,
  flexColIdx?: number,
): { md: string; nextLineIdx: number; selectAll: boolean } {
  const lines = md.split('\n')
  if (lineIdx < 0 || lineIdx >= lines.length) return { md, nextLineIdx: lineIdx, selectAll: false }
  const orig = lines[lineIdx]
  if (DIRECTIVE_RE.test(orig) || orig.trim().startsWith('|')) {
    return { md, nextLineIdx: lineIdx, selectAll: false }
  }

  const before = beforeMd.replace(/\r?\n/g, ' ').replace(/\s+$/, '')
  const after = afterMd.replace(/\r?\n/g, ' ').replace(/^\s+/, '')

  if (typeof flexColIdx === 'number' && parseSingleLineCols(orig)) {
    lines[lineIdx] = replaceSingleLineFlexCol(orig, flexColIdx, before || ' ')
    lines.splice(lineIdx + 1, 0, after || '新段落')
    return { md: lines.join('\n'), nextLineIdx: lineIdx + 1, selectAll: !after }
  }

  const heading = HEADING_PREFIX_RE.exec(orig)
  if (heading) {
    if (!before) return { md, nextLineIdx: lineIdx, selectAll: false }
    lines[lineIdx] = `${heading[1]}${before}`
    lines.splice(lineIdx + 1, 0, after || '新段落')
    return { md: lines.join('\n'), nextLineIdx: lineIdx + 1, selectAll: !after }
  }

  const ul = UL_PREFIX_RE.exec(orig)
  if (ul) {
    lines[lineIdx] = `${ul[1]}${before}`
    const insertAt = !after ? listSubtreeEnd(lines, lineIdx) + 1 : lineIdx + 1
    lines.splice(insertAt, 0, `${ul[1]}${after}`)
    return { md: lines.join('\n'), nextLineIdx: insertAt, selectAll: false }
  }

  const ol = OL_PREFIX_RE.exec(orig)
  if (ol) {
    const indent = orig.slice(0, orig.indexOf(ol[2]))
    const nextNum = Number(ol[2]) + 1
    lines[lineIdx] = `${ol[1]}${before}`
    const insertAt = !after ? listSubtreeEnd(lines, lineIdx) + 1 : lineIdx + 1
    lines.splice(insertAt, 0, `${indent}${nextNum}. ${after}`)
    return { md: lines.join('\n'), nextLineIdx: insertAt, selectAll: false }
  }

  const quote = QUOTE_PREFIX_RE.exec(orig)
  if (quote) {
    lines[lineIdx] = `${quote[1]}${before}`
    lines.splice(lineIdx + 1, 0, `${quote[1]}${after}`)
    return { md: lines.join('\n'), nextLineIdx: lineIdx + 1, selectAll: false }
  }

  lines[lineIdx] = before
  lines.splice(lineIdx + 1, 0, after || '新段落')
  return { md: lines.join('\n'), nextLineIdx: lineIdx + 1, selectAll: !after }
}

/** 提取 contentEditable 当前光标前后两段 Markdown，保真加粗/斜体/代码/图标/超链接 */
export function extractSplitAtSelection(
  root: ShadowRoot | Document,
  activeEl: HTMLElement,
): { beforeMd: string; afterMd: string } | null {
  const sel = getSelectionInRoot(root)
  if (!sel || sel.rangeCount === 0) return null
  const range = sel.getRangeAt(0)
  if (!activeEl.contains(range.commonAncestorContainer)) return null

  const beforeRange = document.createRange()
  beforeRange.setStart(activeEl, 0)
  beforeRange.setEnd(range.startContainer, range.startOffset)
  const beforeWrap = document.createElement('div')
  beforeWrap.appendChild(beforeRange.cloneContents())

  const afterRange = document.createRange()
  afterRange.setStart(range.endContainer, range.endOffset)
  afterRange.setEnd(activeEl, activeEl.childNodes.length)
  const afterWrap = document.createElement('div')
  afterWrap.appendChild(afterRange.cloneContents())

  return {
    beforeMd: serializeEditableDomToMd(beforeWrap),
    afterMd: serializeEditableDomToMd(afterWrap),
  }
}

const AVATAR_MD_RE = /!\[[^\]]*(?:头像|avatar)[^\]]*\]\(/i

function listItemIndent(line: string): number | null {
  const m = /^(\s*)(?:-\s|\d+\.\s)/.exec(line)
  return m ? m[1].length : null
}

function listSubtreeEnd(lines: string[], idx: number): number {
  const baseIndent = listItemIndent(lines[idx])
  if (baseIndent === null) return idx
  let end = idx
  for (let j = idx + 1; j < lines.length; j++) {
    const ind = listItemIndent(lines[j])
    if (ind !== null && ind > baseIndent) {
      end = j
    } else {
      break
    }
  }
  return end
}

function isEnvelopeBoundary(line: string): boolean {
  const t = line.trim()
  return (
    /^##\s+/.test(t) ||
    isCvmdHeaderOpen(t) ||
    isCvmdMainOpen(t) ||
    isCvmdColSep(t) ||
    /^:::+\s*(?:headStart|headEnd|mainStart|mainEnd)\b/i.test(t)
  )
}

function findCodeFenceRangeAt(lines: string[], idx: number): { start: number; end: number } | null {
  let openIdx = -1
  for (let j = 0; j < lines.length; j++) {
    if (lines[j].trimStart().startsWith('```')) {
      if (openIdx < 0) {
        openIdx = j
      } else {
        if (idx >= openIdx && idx <= j) return { start: openIdx, end: j }
        openIdx = -1
      }
    }
  }
  if (openIdx >= 0 && idx >= openIdx) return { start: openIdx, end: lines.length - 1 }
  return null
}

function findUnitRangeAt(lines: string[], idx: number): { start: number; end: number } | null {
  if (idx < 0 || idx >= lines.length) return null
  const t = lines[idx].trim()
  if (!t || isEnvelopeBoundary(lines[idx])) return null

  const fence = findCodeFenceRangeAt(lines, idx)
  if (fence) return fence

  // Complete CVMD 1.0 ::: cols ... ::: block
  if (isCvmdColsOpen(t)) {
    let depth = 1
    for (let j = idx + 1; j < lines.length; j++) {
      const tj = lines[j].trim()
      if (isAnyContainerOpen(tj)) depth++
      else if (isCvmdClose(tj)) {
        depth--
        if (depth === 0) return { start: idx, end: j }
      }
    }
    return null
  }
  if (isCvmdClose(t)) {
    let depth = 1
    for (let j = idx - 1; j >= 0; j--) {
      const tj = lines[j].trim()
      if (isCvmdClose(tj)) depth++
      else if (isAnyContainerOpen(tj)) {
        depth--
        if (depth === 0) return isCvmdColsOpen(tj) ? { start: j, end: idx } : null
      }
    }
    return null
  }

  // Complete legacy ::: start ... ::: end block
  if (/^:::+\s*start\b/i.test(t)) {
    let depth = 1
    for (let j = idx + 1; j < lines.length; j++) {
      const tj = lines[j].trim()
      if (/^:::+\s*start\b/i.test(tj)) depth++
      else if (/^:::+\s*end\b/i.test(tj)) {
        depth--
        if (depth === 0) return { start: idx, end: j }
      }
    }
    return null
  }
  if (/^:::+\s*end\b/i.test(t)) {
    let depth = 1
    for (let j = idx - 1; j >= 0; j--) {
      const tj = lines[j].trim()
      if (/^:::+\s*end\b/i.test(tj)) depth++
      else if (/^:::+\s*start\b/i.test(tj)) {
        depth--
        if (depth === 0) return { start: j, end: idx }
      }
    }
    return null
  }
  if (DIRECTIVE_RE.test(lines[idx]) || t.startsWith('|')) return null

  const ind = listItemIndent(lines[idx])
  if (ind !== null) {
    return { start: idx, end: listSubtreeEnd(lines, idx) }
  }
  return { start: idx, end: idx }
}

function isRowLevelFlexContext(
  lines: string[],
  flexCtx: ReturnType<typeof inspectFlexContext>,
): flexCtx is NonNullable<ReturnType<typeof inspectFlexContext>> {
  if (!flexCtx) return false
  if (flexCtx.kind === 'single-line') return true
  const block = lines.slice(flexCtx.blockStartLine, flexCtx.blockEndLine + 1)
  if (block.length > 8) return false
  if (block.some(l => AVATAR_MD_RE.test(l))) return false
  if (block.some(l => /^\s*(?:#{1,3}\s|:::\s*(?:header|main)\b|-\s|\d+\.\s)/i.test(l))) return false
  return true
}

/** 上移/下移画布内文本块：支持要点（含子要点）逐条上下移、段落上下移、以及整块多栏经历行（::: start ... ::: end）整体上下移动 */
export function moveCanvasBlock(
  md: string,
  lineIdx: number,
  delta: -1 | 1,
): { md: string; focusLineIdx: number } {
  const lines = md.split('\n')
  if (lineIdx < 0 || lineIdx >= lines.length) return { md, focusLineIdx: lineIdx }
  if (
    DIRECTIVE_RE.test(lines[lineIdx]) ||
    lines[lineIdx].trim().startsWith('|') ||
    isEnvelopeBoundary(lines[lineIdx]) ||
    findCodeFenceRangeAt(lines, lineIdx) !== null
  ) {
    return { md, focusLineIdx: lineIdx }
  }

  const flexCtx = inspectFlexContext(md, lineIdx)
  const rowFlex = isRowLevelFlexContext(lines, flexCtx) ? flexCtx : null
  const curRange = rowFlex
    ? { start: rowFlex.blockStartLine, end: rowFlex.blockEndLine }
    : (findUnitRangeAt(lines, lineIdx) ?? { start: lineIdx, end: lineIdx })
  const offsetInUnit = lineIdx - curRange.start

  // Scan outward in `delta` direction for nearest movable sibling unit without crossing ## or envelope markers
  let probe = delta < 0 ? curRange.start - 1 : curRange.end + 1
  while (probe >= 0 && probe < lines.length && lines[probe].trim() === '') {
    probe += delta
  }
  if (probe < 0 || probe >= lines.length) return { md, focusLineIdx: lineIdx }

  // When moving up past an indented child list item, walk up to its same-level parent item
  const curIndent = rowFlex ? null : listItemIndent(lines[curRange.start])
  if (delta < 0 && curIndent !== null) {
    const probeInd = listItemIndent(lines[probe])
    if (probeInd !== null && probeInd > curIndent) {
      while (probe > 0) {
        const prevInd = listItemIndent(lines[probe - 1])
        if (prevInd === null) break
        probe--
        if (prevInd <= curIndent) break
      }
    } else if (probeInd !== null && probeInd < curIndent) {
      return { md, focusLineIdx: lineIdx }
    }
  } else if (delta > 0 && curIndent !== null && curIndent > 0) {
    const probeInd = listItemIndent(lines[probe])
    if (probeInd === null || probeInd < curIndent) return { md, focusLineIdx: lineIdx }
  }

  const siblingRange = findUnitRangeAt(lines, probe)
  if (!siblingRange) return { md, focusLineIdx: lineIdx }

  const first = delta < 0 ? siblingRange : curRange
  const second = delta < 0 ? curRange : siblingRange
  const firstSlice = lines.slice(first.start, first.end + 1)
  const betweenSlice = lines.slice(first.end + 1, second.start)
  const secondSlice = lines.slice(second.start, second.end + 1)

  const replacement = [...secondSlice, ...betweenSlice, ...firstSlice]
  lines.splice(first.start, second.end - first.start + 1, ...replacement)

  const nextStart = delta < 0 ? first.start : first.start + secondSlice.length + betweenSlice.length
  return { md: lines.join('\n'), focusLineIdx: nextStart + offsetInUnit }
}

/** 复制当前行或单行多栏块到紧邻下方（含头像的多栏页眉与整页双栏侧栏容器仅复制当前行/要点，避免克隆整页） */
export function duplicateCanvasLine(
  md: string,
  lineIdx: number,
): { md: string; focusLineIdx: number } {
  const lines = md.split('\n')
  if (lineIdx < 0 || lineIdx >= lines.length) return { md, focusLineIdx: lineIdx }
  if (DIRECTIVE_RE.test(lines[lineIdx]) || lines[lineIdx].trim().startsWith('|')) {
    return { md, focusLineIdx: lineIdx }
  }
  const flexCtx = inspectFlexContext(md, lineIdx)
  if (isRowLevelFlexContext(lines, flexCtx)) {
    const block = lines.slice(flexCtx.blockStartLine, flexCtx.blockEndLine + 1)
    const offset = lineIdx - flexCtx.blockStartLine
    const insertAt = flexCtx.blockEndLine + 1
    lines.splice(insertAt, 0, ...block)
    return { md: lines.join('\n'), focusLineIdx: insertAt + offset }
  }
  const unitEnd = listSubtreeEnd(lines, lineIdx)
  const slice = lines.slice(lineIdx, unitEnd + 1)
  lines.splice(unitEnd + 1, 0, ...slice)
  return { md: lines.join('\n'), focusLineIdx: unitEnd + 1 }
}

export function deleteCanvasEmptyLine(
  md: string,
  lineIdx: number,
): { md: string; focusLineIdx: number | null } {
  const lines = md.split('\n')
  if (lineIdx < 0 || lineIdx >= lines.length) return { md, focusLineIdx: null }
  if (DIRECTIVE_RE.test(lines[lineIdx])) return { md, focusLineIdx: null }
  if (lines[lineIdx].trim().startsWith('|')) return { md, focusLineIdx: null }

  lines.splice(lineIdx, 1)
  let focusLineIdx: number | null = null
  for (let i = Math.min(lineIdx - 1, lines.length - 1); i >= 0; i--) {
    if (lines[i].trim() && !DIRECTIVE_RE.test(lines[i])) {
      focusLineIdx = i
      break
    }
  }
  return { md: lines.join('\n'), focusLineIdx }
}

export function stripCanvasEditorAttrs(paperEl: HTMLElement): string {
  const clone = paperEl.cloneNode(true) as HTMLElement
  clone.removeAttribute('data-cv-paper-view')
  clone.removeAttribute('data-cv-dragging')
  clone.style.removeProperty('height')
  for (const el of Array.from(clone.querySelectorAll('*'))) {
    const hm = el as HTMLElement
    if (hm.getAttribute('data-cv-pb-push') === '1') {
      const origMt = hm.getAttribute('data-cv-pb-orig-mt') || ''
      if (origMt) hm.style.marginTop = origMt
      else hm.style.removeProperty('margin-top')
    }
    el.removeAttribute('data-cv-pb-push')
    el.removeAttribute('data-cv-pb-orig-mt')
    el.removeAttribute('data-md-line')
    el.removeAttribute('data-md-col')
    el.removeAttribute('data-md-flex-col')
    el.removeAttribute('data-module-idx')
    el.removeAttribute('data-module-line')
    el.removeAttribute('data-module-title')
    el.removeAttribute('contenteditable')
    el.removeAttribute('data-cv-editing')
    el.removeAttribute('data-cv-live-pulse')
    el.removeAttribute('data-cv-module-focus')
    el.removeAttribute('spellcheck')
    el.removeAttribute('tabindex')
  }
  return clone.outerHTML
}

export type InlineFormatKind = 'strong' | 'i' | 'code' | 'highlight' | 'link'

function getSelectionInRoot(root: ShadowRoot | Document): Selection | null {
  const sr = root as ShadowRoot & { getSelection?: () => Selection | null }
  if (typeof sr.getSelection === 'function') {
    const sel = sr.getSelection()
    if (sel && sel.rangeCount > 0) return sel
  }
  return typeof window !== 'undefined' ? window.getSelection() : null
}

function pruneEmptyInlineWrappers(container: HTMLElement) {
  const tags = new Set(['STRONG', 'B', 'I', 'EM', 'CODE', 'A', 'SPAN', 'DEL', 'S'])
  let changed = true
  while (changed) {
    changed = false
    for (const node of Array.from(container.querySelectorAll('*'))) {
      const el = node as HTMLElement
      if (!tags.has(el.tagName.toUpperCase())) continue
      if (el.classList.contains('iconfont')) continue
      if (!el.textContent && !el.querySelector('img, svg, i.iconfont')) {
        el.remove()
        changed = true
      }
    }
  }
}

export function applyInlineFormatInElement(
  root: ShadowRoot | Document,
  activeEl: HTMLElement,
  kind: InlineFormatKind,
  href?: string,
): boolean {
  const sel = getSelectionInRoot(root)
  if (!sel || sel.rangeCount === 0) return false
  const range = sel.getRangeAt(0)
  if (!activeEl.contains(range.commonAncestorContainer)) return false

  const targetTag =
    kind === 'strong'
      ? 'STRONG'
      : kind === 'i'
        ? 'I'
        : kind === 'code'
          ? 'CODE'
          : kind === 'link'
            ? 'A'
            : 'SPAN'

  // 若选区已处于同类标签内，则剥壳取消该格式
  let anc: Node | null = range.commonAncestorContainer
  while (anc && anc !== activeEl) {
    if (anc.nodeType === 1) {
      const el = anc as HTMLElement
      const isMatch =
        kind === 'highlight'
          ? el.tagName === 'SPAN' && el.classList.contains('font-bg')
          : kind === 'i'
            ? (el.tagName === 'I' && !el.classList.contains('iconfont')) || el.tagName === 'EM'
            : kind === 'strong'
              ? el.tagName === 'STRONG' || el.tagName === 'B'
              : el.tagName === targetTag
      if (isMatch) {
        const parent = el.parentNode
        if (!parent) return false
        const frag = document.createDocumentFragment()
        while (el.firstChild) frag.appendChild(el.firstChild)
        parent.replaceChild(frag, el)
        pruneEmptyInlineWrappers(activeEl)
        return true
      }
    }
    anc = anc.parentNode
  }

  if (range.collapsed) return false

  const wrapper = document.createElement(targetTag.toLowerCase())
  if (kind === 'code') wrapper.className = 'single-code'
  if (kind === 'highlight') {
    wrapper.className = 'font-bg'
    wrapper.style.background = '#fef08a'
  }
  if (kind === 'link') {
    const cleanHref = (href || '').trim()
    if (!/^(https?:\/\/|mailto:|tel:)/i.test(cleanHref)) return false
    wrapper.setAttribute('href', cleanHref)
  }

  const contents = range.extractContents()
  wrapper.appendChild(contents)
  range.insertNode(wrapper)
  pruneEmptyInlineWrappers(activeEl)

  sel.removeAllRanges()
  const nextRange = document.createRange()
  nextRange.selectNodeContents(wrapper)
  sel.addRange(nextRange)
  return true
}

