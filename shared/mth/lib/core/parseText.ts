import { ICON_NAME_SET, renderInlineSvgIcon } from '../../icons'
import { parseImage } from './parseImage'
import { parseSuperLink } from './parseSuperLink'

const LEGACY_MARK_RE = /!(bg|c)\[([^\[\]\n]+)\]\((#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8}))\)/g
const HIGHLIGHT_RE = /==((?:(?!==)[^\n])+?)==(?:\((#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8}))\))?/g
const COLOR_SPAN_RE = /\[([^\[\]\n]+)\]\{(#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}))\}/g

const WORD_OR_PATH_BOUNDARY_RE = /[A-Za-z0-9_/:-]/

/** 7 步代码保护行内解析管线：1.保护行内代码 → 2.图片 → 3.超链接与旧版色标 → 4.高亮与配色 → 5.加粗/斜体/删除线 → 6.非词边界白名单 :icon: → 7.还原代码 */
export function parseNormalText(text: string, inner = false, line?: number): string {
  // Step 1: Shield inline code spans `...`
  const codeTokens: string[] = []
  let result = shieldInlineCode(text, codeTokens)

  // Step 1b: Shield escaped \|| so it emits literal || at the end
  const ESC_PIPE_TOKEN = '\uE002ESC_PIPE\uE003'
  if (result.includes('\\||')) {
    result = result.split('\\||').join(ESC_PIPE_TOKEN)
  }

  // Step 2: Non-greedy images (never produces nested <p><p>), immediately shielded so alt/src can never be re-parsed as links/highlights
  const tagTokens: string[] = []
  const shieldHtmlTag = (tag: string) => {
    const idx = tagTokens.length
    tagTokens.push(tag)
    return `\uE004TAG_${idx}\uE005`
  }
  result = parseImage(result)
  if (result.includes('<img ')) {
    result = result.replace(/<img\b[^>]*>/g, shieldHtmlTag)
  }

  // Step 3: Legacy !bg[...](#hex) / !c[...](#hex) before links, then non-greedy [text](url); shield <a> tags before Step 4 so href URLs with == or [..]{#hex} cannot break attributes
  if (result.includes('!bg[') || result.includes('!c[')) {
    result = result.replace(LEGACY_MARK_RE, (_m, kind: string, label: string, hex: string) =>
      kind === 'bg'
        ? `<span class="font-bg" style="background:${hex}">${label}</span>`
        : `<span style="color:${hex}">${label}</span>`,
    )
  }
  result = parseSuperLink(result)
  if (result.includes('<a ') || result.includes('<span ')) {
    result = result.replace(/<\/?(?:a|span)\b[^>]*>/g, shieldHtmlTag)
  }

  // Step 4: CVMD 1.0 ==highlight==(#hex) and [text]{#hex}
  if (result.includes('==')) {
    result = result.replace(
      HIGHLIGHT_RE,
      (_m, body: string, hex?: string) =>
        `<span class="font-bg" style="background:${hex || '#fef08a'}">${body}</span>`,
    )
  }
  if (result.includes(']{#')) {
    result = result.replace(
      COLOR_SPAN_RE,
      (_m, body: string, hex: string) => `<span style="color:${hex}">${body}</span>`,
    )
  }

  // Step 5: Standard emphasis (**bold**, *italic*, ~~del~~) with remaining HTML tags shielded so attributes with * or ~ stay intact
  result = result.replace(/<[^>]+>/g, shieldHtmlTag)
  result = processStrongText(result)
  result = processObliqueText(result)
  result = processDeleteText(result)
  // 还原可能嵌套的 TAG 占位符（例如 [![alt](img)](url) 内嵌 img 于 a 标签内）
  for (let pass = 0; pass < 3 && result.includes('\uE004TAG_'); pass++) {
    result = result.replace(/\uE004TAG_(\d+)\uE005/g, (_m, idx: string) => tagTokens[Number(idx)] ?? '')
  }

  // Step 6: Whitelisted non-word-bounded :icon: (and legacy icon:name), skipping HTML tags
  result = parseIconsOutsideTags(result)

  // Step 7: Restore shielded inline code tokens, escaped \||, and strip benign markdown \[ / \] escapes outside inline code
  if (result.includes('\\[') || result.includes('\\]')) {
    result = result.replace(/\\(\[|\])/g, '$1')
  }
  if (codeTokens.length) {
    result = result.replace(/\uE000CODE_(\d+)\uE001/g, (_m, idx: string) => codeTokens[Number(idx)] ?? '')
  }
  if (result.includes(ESC_PIPE_TOKEN)) {
    result = result.split(ESC_PIPE_TOKEN).join('||')
  }

  if (inner) return result
  return line !== undefined ? `<p data-md-line="${line}">${result}</p>` : `<p>${result}</p>`
}

function shieldInlineCode(text: string, store: string[]): string {
  if (!text.includes('`')) return text
  let out = ''
  let i = 0
  const n = text.length
  while (i < n) {
    if (text[i] === '`') {
      let tickLen = 1
      while (i + tickLen < n && text[i + tickLen] === '`') tickLen++
      const fence = '`'.repeat(tickLen)
      const closeIdx = text.indexOf(fence, i + tickLen)
      if (closeIdx !== -1) {
        const inner = text.slice(i + tickLen, closeIdx)
        const tokenIdx = store.length
        store.push(`<code class="single-code">${inner}</code>`)
        out += `\uE000CODE_${tokenIdx}\uE001`
        i = closeIdx + tickLen
        continue
      }
      out += fence
      i += tickLen
      continue
    }
    out += text[i]
    i++
  }
  return out
}

function processStrongText(text: string): string {
  if (!text.includes('**')) return text
  let result = ''
  let cur = text
  let idx = -1
  while ((idx = cur.indexOf('**')) !== -1) {
    result += cur.slice(0, idx)
    cur = cur.slice(idx + 2)
    const lastIdx = cur.indexOf('**')
    if (lastIdx === -1) {
      cur = `**${cur}`
      break
    }
    result += `<strong>${cur.slice(0, lastIdx)}</strong>`
    cur = cur.slice(lastIdx + 2)
  }
  if (cur) result += cur
  return result
}

function processObliqueText(text: string): string {
  if (!text.includes('*')) return text
  let result = ''
  let cur = text
  let idx = -1
  while ((idx = cur.indexOf('*')) !== -1) {
    result += cur.slice(0, idx)
    cur = cur.slice(idx + 1)
    const lastIdx = cur.indexOf('*')
    if (lastIdx === -1) {
      cur = `*${cur}`
      break
    }
    result += `<i>${cur.slice(0, lastIdx)}</i>`
    cur = cur.slice(lastIdx + 1)
  }
  if (cur) result += cur
  return result
}

function processDeleteText(text: string): string {
  if (!text.includes('~~')) return text
  let result = ''
  let cur = text
  let idx = -1
  while ((idx = cur.indexOf('~~')) !== -1) {
    result += cur.slice(0, idx)
    cur = cur.slice(idx + 2)
    const lastIdx = cur.indexOf('~~')
    if (lastIdx === -1) {
      cur = `~~${cur}`
      break
    }
    result += `<del>${cur.slice(0, lastIdx)}</del>`
    cur = cur.slice(lastIdx + 2)
  }
  if (cur) result += cur
  return result
}

function renderIconTag(name: string): string {
  return `<i class="cv-ic iconfont icon-${name}" aria-hidden="true">${renderInlineSvgIcon(name)}</i>`
}

/** 提取图标后的紧邻原子词组（超链接 / 强调 / 代码占位 / 单个非空白词），用 white-space:nowrap 绑定防孤行 */
function consumeFollowingAtom(str: string, start: number): { space: string; atom: string; end: number } | null {
  let pos = start
  while (pos < str.length && (str[pos] === ' ' || str[pos] === '\t' || str[pos] === '\u00a0')) pos++
  if (pos === start || pos >= str.length) return null
  const space = str.slice(start, pos)
  const rest = str.slice(pos)

  const tagMatch = /^(<a\b[^>]*>[\s\S]*?<\/a>|<strong\b[^>]*>[\s\S]*?<\/strong>|<code\b[^>]*>[\s\S]*?<\/code>)/.exec(rest)
  if (tagMatch) {
    return { space, atom: tagMatch[1], end: pos + tagMatch[1].length }
  }
  const wordMatch = /^(?:(?!:[a-zA-Z0-9_]+:|icon:\w+|&nbsp;)[^\s<｜|])+/.exec(rest)
  if (wordMatch && wordMatch[0]) {
    return { space, atom: wordMatch[0], end: pos + wordMatch[0].length }
  }
  return null
}

function parseIconsOutsideTags(html: string): string {
  if (!html.includes(':')) return html
  let out = ''
  let i = 0
  const n = html.length

  while (i < n) {
    // 跳过任意 HTML 标签内部（防止 href="https://github.com/user:mail/..." 误触）
    if (html[i] === '<') {
      const close = html.indexOf('>', i + 1)
      if (close !== -1) {
        out += html.slice(i, close + 1)
        i = close + 1
        continue
      }
    }

    // CVMD 1.0 :name: 白名单短码（严格非词/非路径边界）
    if (html[i] === ':') {
      const prevChar = i > 0 ? html[i - 1] : ''
      if (!prevChar || !WORD_OR_PATH_BOUNDARY_RE.test(prevChar)) {
        const m = /^:([a-zA-Z0-9_]+):/.exec(html.slice(i))
        if (m) {
          const rawName = m[1]
          const normName = rawName.toLowerCase()
          const afterIdx = i + m[0].length
          const nextChar = afterIdx < n ? html[afterIdx] : ''
          if (ICON_NAME_SET.has(normName) && (!nextChar || !WORD_OR_PATH_BOUNDARY_RE.test(nextChar))) {
            const atom = consumeFollowingAtom(html, afterIdx)
            if (atom) {
              out += `<span class="cv-ic-grp" style="white-space:nowrap">${renderIconTag(normName)}${atom.space}${atom.atom}</span>`
              i = atom.end
            } else {
              out += renderIconTag(normName)
              i = afterIdx
            }
            continue
          }
        }
      }
    }

    // 历史兼容 icon:name（非词边界前缀）
    if (html[i] === 'i' && html.startsWith('icon:', i)) {
      const prevChar = i > 0 ? html[i - 1] : ''
      if (!prevChar || !WORD_OR_PATH_BOUNDARY_RE.test(prevChar)) {
        const m = /^icon:(\w+)/.exec(html.slice(i))
        if (m) {
          const name = m[1]
          const afterIdx = i + m[0].length
          const atom = consumeFollowingAtom(html, afterIdx)
          if (atom) {
            out += `<span class="cv-ic-grp" style="white-space:nowrap">${renderIconTag(name)}${atom.space}${atom.atom}</span>`
            i = atom.end
          } else {
            out += renderIconTag(name)
            i = afterIdx
          }
          continue
        }
      }
    }

    out += html[i]
    i++
  }

  return out
}
