import {
  isAnyContainerOpen,
  isBLock,
  isHorizontalLine,
  isNoOrderList,
  isOrderList,
  isPreCode,
  isTable,
  isTitle,
  native,
  parseSingleLineCols,
} from '../../utils/index'
import { parseBlock } from './parseBlock'
import { parseCode } from './parseCode'
import { parseHorizontalLine } from './parseHorLine'
import parseLayout, { renderSingleLineCols } from './parseLayout'
import { parseNoOrderList } from './parseNoOrderList'
import { parseOrderList } from './parseOrderList'
import { parseTable } from './parseTable'
import { parseNormalText } from './parseText'
import { parseTitle } from './parseTitle'

export type TemplateList = string[]
export type TemplateStr = string
export interface ITransformOptions {
  lineNumber?: boolean
  highlight?: boolean
  xss?: boolean
  sourceMap?: boolean
  lineMap?: number[]
}

const defaultOptions: ITransformOptions = {
  lineNumber: false,
  highlight: false,
  xss: true, // 默认进行 xss 处理
}

export function markdownToHTML(template: string, options?: ITransformOptions) {
  const op = Object.assign({ ...defaultOptions }, options || defaultOptions)
  let templateStr: TemplateStr = ''
  const templates: TemplateList = op.xss ? native(template).split('\n') : template.split('\n')
  const len = templates?.length || 0
  const lineMap = op.sourceMap ? (op.lineMap ?? templates.map((_, idx) => idx)) : undefined
  const lineOf = (idx: number) => (lineMap ? lineMap[idx] : undefined)

  for (let i = 0; i < len; ) {
    if (isTitle(templates[i])) {
      templateStr += parseTitle(templates[i], lineOf(i))
    } else if (isAnyContainerOpen(templates[i])) {
      const { result, startIdx } = parseLayout(templates, i, len, op, lineMap)
      i = startIdx
      templateStr += result
    } else if (isHorizontalLine(templates[i])) {
      templateStr += parseHorizontalLine(templates[i], lineOf(i))
    } else if (isTable(templates[i])) {
      const { result, startIdx } = parseTable(templates, i, len, lineMap)
      i = startIdx
      templateStr += result
    } else if (isNoOrderList(templates[i])) {
      const { result, startIdx } = parseNoOrderList(templates, i, len, lineMap)
      i = startIdx - 1
      templateStr += result
    } else if (isOrderList(templates[i])) {
      const { result, startIdx } = parseOrderList(templates, i, len, lineMap)
      i = startIdx - 1
      templateStr += result
    } else if (isPreCode(templates[i])) {
      const { result, startIdx } = parseCode(templates, i, len, op)
      i = startIdx
      templateStr += result
    } else if (isBLock(templates[i].trim())) {
      templateStr += parseBlock(templates[i].trim(), lineOf(i))
    } else {
      const trimmed = templates[i].trim()
      if (trimmed) {
        const singleCols = parseSingleLineCols(trimmed)
        if (singleCols) {
          templateStr += renderSingleLineCols(singleCols, lineOf(i))
        } else {
          templateStr += parseNormalText(trimmed, false, lineOf(i))
        }
      }
    }
    i++
  }
  return templateStr
}
