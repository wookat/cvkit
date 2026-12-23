import { isHeadLayoutEnd } from '../../utils/index'
import { ITransformOptions, markdownToHTML } from './parseToHTML'

export default function parseHeadLayout(
  templates: string[],
  i: number,
  templateLength: number,
  options: ITransformOptions,
  lineMap?: number[],
) {
  let resultStr = `<div class=head-layout>`,
    subStr = ''
  const subLines: string[] = []
  const subMap: number[] = []
  ++i
  while (i < templateLength && !isHeadLayoutEnd(templates[i])) {
    if (templates[i].trim()) {
      subStr += templates[i] + '\n'
      if (lineMap) {
        subLines.push(templates[i])
        subMap.push(lineMap[i])
      }
    }
    i++
  }
  resultStr +=
    (lineMap
      ? markdownToHTML(subLines.join('\n'), { ...options, xss: false, lineMap: subMap })
      : markdownToHTML(subStr, { ...options, xss: false })) + '</div>'
  return { result: resultStr, startIdx: i }
}
