import { renderInlineSvgIcon } from '../../icons'
import { parseImage } from './parseImage'
import { parseSuperLink } from './parseSuperLink'

export function parseNormalText(text: string, inner = false, line?: number) {
  let result = processStrongText(text)
  result = processObliqueText(result)
  result = parseSingleLineCode(result)
  result = processDeleteText(result)
  result = parseImage(result)
  result = parseSuperLink(result)
  result = parseIcon(result)
  if (inner) return result
  return line !== undefined ? `<p data-md-line="${line}">${result}</p>` : `<p>${result}</p>`
}

function processStrongText(text: string) {
  let result = '',
    idx = -1
  while ((idx = text.indexOf('**')) != -1) {
    result += text.slice(0, idx)
    text = text.slice(idx + 2)
    const lastIdx = text.indexOf('**')
    if (lastIdx == -1) {
      text = '**' + text
      break
    }
    result += `<strong>${text.slice(0, lastIdx)}</strong>`
    text = text.slice(lastIdx + 2)
  }
  text && (result += text)
  return result
}

function processObliqueText(text: string) {
  let result = '',
    idx = -1
  while ((idx = text.indexOf('*')) != -1) {
    result += text.slice(0, idx)
    text = text.slice(idx + 1)
    const lastIdx = text.indexOf('*')
    if (lastIdx == -1) {
      text = '*' + text
      break
    }
    result += `<i>${text.slice(0, lastIdx)}</i>`
    text = text.slice(lastIdx + 1)
  }
  text && (result += text)
  return result
}

// 删除线
function processDeleteText(text: string) {
  let result = '',
    idx = -1
  while ((idx = text.indexOf('~~')) != -1) {
    result += text.slice(0, idx)
    text = text.slice(idx + 2)
    const lastIdx = text.indexOf('~~')
    if (lastIdx == -1) {
      text = '~~' + text
      break
    }
    result += `<del>${text.slice(0, lastIdx)}</del>`
    text = text.slice(lastIdx + 2)
  }
  text && (result += text)
  return result
}
// 处理单行code
function parseSingleLineCode(text: string) {
  let result = '',
    idx = -1
  while ((idx = text.indexOf('`')) != -1) {
    result += text.slice(0, idx)
    text = text.slice(idx + 1)
    const lastIdx = text.indexOf('`')
    if (lastIdx == -1) {
      text = '`' + text
      break
    }
    result += `<code class=single-code>${text.slice(0, lastIdx)}</code>`
    text = text.slice(lastIdx + 1)
  }
  text && (result += text)
  return result
}
// 处理图标（100% 原创内联 SVG，兼容所有 icon:* 语法且零第三方字体依赖）
function parseIcon(text: string) {
  return text.replace(/icon:(\w+)(\s|\b)/g, ($, $1) => {
    return `<span class="cv-ic iconfont icon-${$1}" aria-hidden="true">${renderInlineSvgIcon($1)}</span>`
  })
}
