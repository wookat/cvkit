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
// 处理图标（100% 原创内联 SVG；当图标后紧跟链接/加粗/代码/词组时用 white-space:nowrap 原子包裹，零 U+2060 污染 ATS 复制与光标）
function parseIcon(text: string) {
  return text.replace(
    /icon:(\w+)([ \t]+)(<a\b[^>]*>[\s\S]*?<\/a>|<strong\b[^>]*>[\s\S]*?<\/strong>|<code\b[^>]*>[\s\S]*?<\/code>|[^\s<]+)|icon:(\w+)(?=\s|$)/g,
    (
      _,
      name1: string | undefined,
      sp: string | undefined,
      token: string | undefined,
      name2: string | undefined,
    ) => {
      if (name1 && token) {
        return `<span class="cv-ic-grp" style="white-space:nowrap"><i class="cv-ic iconfont icon-${name1}" aria-hidden="true">${renderInlineSvgIcon(name1)}</i>${sp}${token}</span>`
      }
      const name = name1 || name2 || ''
      return `<i class="cv-ic iconfont icon-${name}" aria-hidden="true">${renderInlineSvgIcon(name)}</i>`
    },
  )
}
