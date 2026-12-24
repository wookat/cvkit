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
  type ColumnSpec,
  type ParsedSingleLineCols,
} from '../../utils/index'
import { parseNormalText } from './parseText'
import { type ITransformOptions, markdownToHTML } from './parseToHTML'

export function colSpecStyleAttr(spec: ColumnSpec | undefined): string {
  if (!spec) return ''
  const parts: string[] = []
  if (spec.width != null) {
    parts.push(`width:${spec.width}%`)
  } else if (spec.align) {
    parts.push('flex:1')
  }
  if (spec.align) parts.push(`text-align:${spec.align}`)
  return parts.length ? ` style="${parts.join(';')}"` : ''
}

/** 渲染 CVMD 1.0 单行多栏 A || B（未写规格时不注入内联 width，保证 160 套皮肤 100% 像素对齐） */
export function renderSingleLineCols(parsed: ParsedSingleLineCols, line?: number): string {
  const items = parsed.cols
    .map((col, colIdx) => {
      const spec: ColumnSpec | undefined = parsed.hasExplicitSpecs
        ? {
            ...(parsed.widths?.[colIdx] != null ? { width: parsed.widths[colIdx] } : {}),
            ...(parsed.aligns?.[colIdx] ? { align: parsed.aligns[colIdx] } : {}),
          }
        : undefined
      const lineAttr =
        line !== undefined ? ` data-md-line="${line}" data-md-flex-col="${colIdx}"` : ''
      return `<div class="flex-layout-item"${colSpecStyleAttr(spec)}><p${lineAttr}>${parseNormalText(col, true)}</p></div>`
    })
    .join('')
  return `<div class="flex-layout">${items}</div>`
}

type ContainerKind =
  | 'header'
  | 'main'
  | 'cols'
  | 'legacy_header'
  | 'legacy_main'
  | 'legacy_cols'

type MappedSegment =
  | { kind: 'md'; lines: string[]; map: number[] }
  | { kind: 'html'; html: string }

function detectContainerKind(line: string): ContainerKind {
  if (isCvmdHeaderOpen(line)) return 'header'
  if (isCvmdMainOpen(line)) return 'main'
  if (isCvmdColsOpen(line)) return 'cols'
  if (isHeadLayoutStart(line)) return 'legacy_header'
  if (isMainLayoutStart(line)) return 'legacy_main'
  return 'legacy_cols'
}

function isMatchingClose(kind: ContainerKind, line: string): boolean {
  if (kind === 'header' || kind === 'main' || kind === 'cols') return isCvmdClose(line)
  if (kind === 'legacy_header') return isHeadLayoutEnd(line)
  if (kind === 'legacy_main') return isMainLayoutEnd(line)
  return isMultColumnEnd(line)
}

/** 统一单栈容器解析器：原生支持 CVMD 1.0（::: header / ::: main / ::: cols + ||| + :::）与历史指令任意深度嵌套 */
export default function parseLayout(
  templates: string[],
  startIndex: number,
  templateLength: number,
  options: ITransformOptions,
  lineMap?: number[],
): { result: string; startIdx: number } {
  const kind = detectContainerKind(templates[startIndex])
  const isCols = kind === 'cols' || kind === 'legacy_cols'
  const headerSpecs: ColumnSpec[] = kind === 'cols' ? parseCvmdColsSpecs(templates[startIndex]) : []

  let colIdx = 0
  let pendingSpec: ColumnSpec =
    kind === 'legacy_cols' ? columnSpec(templates[startIndex]) : (headerSpecs[0] ?? {})

  let segments: MappedSegment[] = []
  const columnsHtml: string[] = []

  const pushMdLine = (line: string, srcIdx: number) => {
    const last = segments[segments.length - 1]
    if (last && last.kind === 'md') {
      last.lines.push(line)
      if (lineMap) last.map.push(lineMap[srcIdx])
    } else {
      segments.push({
        kind: 'md',
        lines: [line],
        map: lineMap ? [lineMap[srcIdx]] : [],
      })
    }
  }

  const renderSegments = (): string => {
    const inner = segments
      .map(seg =>
        seg.kind === 'html'
          ? seg.html
          : markdownToHTML(seg.lines.join('\n'), {
              ...options,
              xss: false,
              lineMap: lineMap ? seg.map : undefined,
            }),
      )
      .join('')
    segments = []
    return inner
  }

  const flushCol = (spec: ColumnSpec) => {
    columnsHtml.push(`<div class="flex-layout-item"${colSpecStyleAttr(spec)}>${renderSegments()}</div>`)
  }

  let i = startIndex + 1
  while (i < templateLength) {
    const line = templates[i]

    // 围栏代码块原子消费：避免代码块内的 ::: 或 ||| 提前闭合外层容器
    if (isPreCode(line)) {
      pushMdLine(line, i)
      i++
      while (i < templateLength && !isPreCode(templates[i])) {
        pushMdLine(templates[i], i)
        i++
      }
      if (i < templateLength) {
        pushMdLine(templates[i], i)
        i++
      }
      continue
    }

    // 仅匹配当前容器自身的闭合符
    if (isMatchingClose(kind, line)) {
      break
    }

    // 嵌套容器递归进入（先于列分隔判断，保证内层 ||| / ::: 只作用于内层）
    if (isAnyContainerOpen(line)) {
      const child = parseLayout(templates, i, templateLength, options, lineMap)
      segments.push({ kind: 'html', html: child.result })
      i = child.startIdx + 1
      continue
    }

    // 列分隔符仅在 cols 容器顶层生效
    if (kind === 'cols' && isCvmdColSep(line)) {
      flushCol(pendingSpec)
      colIdx++
      pendingSpec = parseCvmdColSepSpec(line) ?? headerSpecs[colIdx] ?? {}
      i++
      continue
    }

    if (kind === 'legacy_cols' && isMultColumn(line)) {
      flushCol(pendingSpec)
      colIdx++
      pendingSpec = columnSpec(line)
      i++
      continue
    }

    if (line.trim()) {
      pushMdLine(line, i)
    }
    i++
  }

  if (isCols) {
    flushCol(pendingSpec)
    return { result: `<div class="flex-layout">${columnsHtml.join('')}</div>`, startIdx: i }
  }

  const cls = kind === 'header' || kind === 'legacy_header' ? 'head-layout' : 'main-layout'
  return { result: `<div class="${cls}">${renderSegments()}</div>`, startIdx: i }
}
