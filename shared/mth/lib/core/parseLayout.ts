import {
  columnSpec,
  isHeadLayoutStart,
  isMultColumn,
  isMultColumnEnd,
  isMultColumnStart,
} from '../../utils/index'
import parseHeadLayout from './parseHeadLayout'
import { ITransformOptions, markdownToHTML } from './parseToHTML'

function specStyle(spec: { width?: number; align?: string }) {
  const parts: string[] = []
  if (spec.width != null) {
    parts.push(`width:${spec.width}%`)
  } else if (spec.align) {
    parts.push('flex:1')
  }
  if (spec.align) parts.push(`text-align:${spec.align}`)
  return parts.length ? ` style="${parts.join(';')}"` : ''
}

type MappedSegment =
  | { kind: 'md'; lines: string[]; map: number[] }
  | { kind: 'html'; html: string }

export default function parseLayout(
  templates: string[],
  i: number,
  templateLength: number,
  options: ITransformOptions,
  lineMap?: number[],
) {
  let resultStr = `<div class=flex-layout>`,
    tmpS = ''
  let pending = columnSpec(templates[i])
  let segments: MappedSegment[] = []

  const flushMapped = (spec: { width?: number; align?: string }) => {
    const inner = segments
      .map(seg =>
        seg.kind === 'html'
          ? seg.html
          : markdownToHTML(seg.lines.join('\n'), { ...options, xss: false, lineMap: seg.map }),
      )
      .join('')
    segments = []
    return `<div class=flex-layout-item${specStyle(spec)}>${inner}</div>`
  }

  const item = (spec: { width?: number; align?: string }) =>
    lineMap
      ? flushMapped(spec)
      : `<div class=flex-layout-item${specStyle(spec)}>${markdownToHTML(tmpS, {
          ...options,
          xss: false,
        })}</div>`

  ++i
  while (i < templateLength && !isMultColumnEnd(templates[i])) {
    if (isMultColumnStart(templates[i])) {
      const { result, startIdx } = parseLayout(templates, i, templateLength, options, lineMap)
      if (lineMap) segments.push({ kind: 'html', html: result })
      else tmpS += result
      i = startIdx
    } else if (isHeadLayoutStart(templates[i])) {
      const { result, startIdx } = parseHeadLayout(templates, i, templateLength, options, lineMap)
      if (lineMap) segments.push({ kind: 'html', html: result })
      else tmpS += result
      i = startIdx
    } else if (isMultColumn(templates[i])) {
      resultStr += item(pending)
      tmpS = ''
      pending = columnSpec(templates[i])
    } else if (templates[i].trim()) {
      if (lineMap) {
        const last = segments[segments.length - 1]
        if (last && last.kind === 'md') {
          last.lines.push(templates[i])
          last.map.push(lineMap[i])
        } else {
          segments.push({ kind: 'md', lines: [templates[i]], map: [lineMap[i]] })
        }
      } else {
        tmpS += '\n' + templates[i] + '\n'
      }
    }
    i++
  }
  resultStr += item(pending)
  resultStr += `</div>`
  return { result: resultStr, startIdx: i }
}
