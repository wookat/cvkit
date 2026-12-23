import {
  isHeadLayoutStart,
  isMultColumnStart,
  isTable,
  native,
  isHorizontalLine,
  isMainLayoutStart,
  isBLock,
  isNoOrderList,
  isOrderList,
  isPreCode,
  isTitle,
} from '../../utils/index'
import { parseBlock } from './parseBlock'
import { parseCode } from './parseCode'
import { parseNoOrderList } from './parseNoOrderList'
import { parseOrderList } from './parseOrderList'
import { parseHorizontalLine } from './parseHorLine'
import { parseNormalText } from './parseText'
import { parseTitle } from './parseTitle'
import { parseTable } from './parseTable'
import parseLayout from './parseLayout'
import parseHeadLayout from './parseHeadLayout'
import parseMainLayout from './parseMainLayout'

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
  xss: true, // 默认进行xss处理
}

export function markdownToHTML(template: string, options?: ITransformOptions) {
  let op = options || defaultOptions,
    templateStr: TemplateStr = ''
  op = Object.assign({ ...defaultOptions }, op)
  const templates: TemplateList = op.xss ? native(template).split('\n') : template.split('\n'),
    len = templates?.length || 0
  const lineMap = op.sourceMap ? (op.lineMap ?? templates.map((_, idx) => idx)) : undefined
  const lineOf = (idx: number) => (lineMap ? lineMap[idx] : undefined)

  for (let i = 0; i < len; ) {
    if (isTitle(templates[i])) {
      // 说明为标题
      templateStr += parseTitle(templates[i], lineOf(i))
    } else if (isHeadLayoutStart(templates[i])) {
      const { result, startIdx } = parseHeadLayout(templates, i, len, op, lineMap)
      i = startIdx
      templateStr += result
    } else if (isMainLayoutStart(templates[i])) {
      const { result, startIdx } = parseMainLayout(templates, i, len, op, lineMap)
      i = startIdx
      templateStr += result
    } else if (isMultColumnStart(templates[i])) {
      const { result, startIdx } = parseLayout(templates, i, len, op, lineMap)
      // 重置开始检索的位置
      i = startIdx
      // 将解析得到的结果进行拼接
      templateStr += result
    } else if (isHorizontalLine(templates[i])) {
      // 处理水平分割线（修复旧版多余 ++i 吞行问题）
      templateStr += parseHorizontalLine(templates[i], lineOf(i))
    } else if (isTable(templates[i])) {
      const { result, startIdx } = parseTable(templates, i, len, lineMap)
      // 重置开始检索的位置
      i = startIdx
      // 将解析得到的结果进行拼接
      templateStr += result
    } else if (isNoOrderList(templates[i])) {
      // 说明为无序列表
      const { result, startIdx } = parseNoOrderList(templates, i, len, lineMap)
      // 这里进入了当前分支 下面就不会走了 防止这个选项漏掉 那么我们需要回退一步 下面处理有序列表也是一样的
      // （分支处理结构引出的问题）
      i = startIdx - 1
      templateStr += result
    } else if (isOrderList(templates[i])) {
      // 说明为有序列表
      const { result, startIdx } = parseOrderList(templates, i, len, lineMap)
      i = startIdx - 1
      templateStr += result
    } else if (isPreCode(templates[i])) {
      // 代码块
      const { result, startIdx } = parseCode(templates, i, len, op)
      i = startIdx
      templateStr += result
    } else if (isBLock(templates[i].trim())) {
      // 说明为段落块
      templateStr += parseBlock(templates[i].trim(), lineOf(i))
    } else {
      // 处理普通文字
      if ((templates[i] = templates[i].trim())) {
        templateStr += parseNormalText(templates[i], false, lineOf(i))
      }
    }
    i++
  }
  return templateStr
}
