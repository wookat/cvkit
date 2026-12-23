import { isHorizontalLine } from '../../utils/index'

// 处理水平分割线（统一支持 --- / *** / ___ 并支持画布源码行映射）
export function parseHorizontalLine(text: string, line?: number) {
  if (!isHorizontalLine(text)) {
    return text
  }
  return line !== undefined ? `<hr data-md-line="${line}"/>` : `<hr/>`
}
