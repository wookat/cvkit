import { type IListItem } from '../lib/core/parseNoOrderList'
import { parseNormalText } from '../lib/core/parseText'
// 正则
export const matchTitle = /(#+)\s(.*)/g,
  matchOrderList = /^\s*(\d+)\.\s(.*)/,
  matchSuperLink = /\[(.*)\]\((.*)\)/,
  matchImage = /!\[(.*)\]\((.*)\)/

export function processFormat(list: string[]) {
  // 多个换行合并为一个
  if (/^\s+/.test(list[0])) {
    list[0] = list[0].replace(/^(\s+)/g, () => '\n')
  }
  // 如果第一个元素没有换行符 那么就给他加上（后续的判断需要依赖换行符）
  if (!list[0].startsWith('\n')) {
    list[0] = '\n' + list[0]
  }
}
// 有序列表无序列表的生成
export function genTemplateStringOfNodes(nodes: IListItem[], isOrder: boolean) {
  let listString = ''
  for (const node of nodes) {
    const childrenString = node.children.length
      ? genTemplateStringOfNodes(node.children, isOrder)
      : ''
    if (node.line !== undefined) {
      if (node.children.length) {
        listString += `<li><span data-md-line="${node.line}">${parseNormalText(node.value, true)}</span>${childrenString}</li>`
      } else {
        listString += `<li data-md-line="${node.line}">${parseNormalText(node.value, true)}</li>`
      }
    } else {
      listString += `<li>${parseNormalText(node.value + childrenString, true)}</li>`
    }
  }
  return `<${isOrder ? 'ol' : 'ul'}>${listString}</${isOrder ? 'ol' : 'ul'}>`
}

export function isOrderList(s: string) {
  return matchOrderList.test(s)
}

export function isNoOrderList(s: string) {
  const idx = s.indexOf('- ')
  return idx == 0 || (idx != -1 && !s.slice(0, idx).trim())
}

export function isTitle(s: string) {
  return /^\s*#{1,6}\s/.test(s)
}

export function isImage(s: string) {
  return matchImage.test(s)
}

export function isSuperLink(s: string) {
  return matchSuperLink.test(s)
}

export function isPreCode(s: string) {
  return s.startsWith('```')
}

export function isBLock(s: string) {
  return /^>/.test(s.trim())
}

export function isNeedEndChar(i: number, n: number, ch: string) {
  return i < n - 1 ? ch : ''
}

export function isHTMLTag(s: string) {
  return [
    'span',
    'p',
    'q',
    'ul',
    'li',
    'ol',
    'div',
    'strong',
    'a',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'i'
  ].includes(s)
}
// 暂时写这么多 以后补充...
export function isFile(s: string) {
  return [
    'txt',
    'vue',
    'js',
    'css',
    'html',
    'png',
    'jpg',
    'gif',
    'ts',
    'less',
    'scss',
    'json',
    'md'
  ].includes(s)
}
// 普通数据 上面的匹配条件都没有被匹配到
export function isNormalData(content: string) {
  return (
    !content.includes('<') &&
    !content.includes(')') &&
    !content.includes('(') &&
    !content.includes('{') &&
    !content.includes('}')
  )
}
// 是否是注释节点
export function isComments(s: string) {
  return s.startsWith('//') || s.startsWith('/*') || s.startsWith('*') || s.startsWith('#')
}
// 是否是水平分割线（统一兼容 --- / *** / ___ 标准 Markdown 分割线）
export function isHorizontalLine(s: string) {
  return /^\s*(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$/.test(s)
}

export function isFrontChar(i: number, s: string) {
  return i !== 0 ? s : ''
}

export function isTable(s: string) {
  return s.trim()[0] === '|'
}

export function native(s: string) {
  return s.replace(/</g, '&lt;')
}

const MAX_DATA_IMG_CHARS = 512_000
const RASTER_DATA_IMG_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i
const SAFE_LINK_SCHEME_RE = /^(https?:|mailto:|tel:)/i
const HAS_SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i

export function escapeAttr(s: string): string {
  return String(s ?? '')
    .replace(/&(?!(?:lt|gt|amp|quot|#39);)/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function decodeHtmlEntitiesForSchemeCheck(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
      const cp = parseInt(hex, 16)
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : ''
    })
    .replace(/&#(\d+);?/g, (_, dec) => {
      const cp = parseInt(dec, 10)
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : ''
    })
    .replace(/&colon;/gi, ':')
    .replace(/&tab;/gi, '\t')
    .replace(/&newline;/gi, '\n')
}

export function sanitizeLinkHref(raw: string): string {
  const trimmed = String(raw ?? '').trim()
  if (!trimmed) return '#'
  const compact = decodeHtmlEntitiesForSchemeCheck(trimmed).replace(/[\u0000-\u0020]+/g, '')
  if (HAS_SCHEME_RE.test(compact) && !SAFE_LINK_SCHEME_RE.test(compact)) {
    return '#'
  }
  return escapeAttr(trimmed)
}

export function sanitizeImageSrc(raw: string): string {
  const trimmed = String(raw ?? '').trim()
  if (!trimmed || /\s/.test(trimmed)) return ''
  if (RASTER_DATA_IMG_RE.test(trimmed)) {
    return trimmed.length <= MAX_DATA_IMG_CHARS ? escapeAttr(trimmed) : ''
  }
  if (/^https?:\/\//i.test(trimmed) || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
    return escapeAttr(trimmed)
  }
  return ''
}

// ::: start [N] [left|center|right] —— flex 容器开，支持首列宽度百分比与对齐方式
export function isMultColumnStart(s: string) {
  return /^:::+\s*start(?:\s+\d+)?(?:\s+(?:left|right|center))?$/i.test(s.trim())
}

export function isMultColumnEnd(s: string) {
  return /^:::+\s*end$/i.test(s.trim())
}

// ::: 或 ::: [N] [left|right|center] —— 列分隔，支持独立对齐、宽度百分比或两者组合
export function isMultColumn(s: string) {
  return /^:::+\s*(?:(?:\d+(?:\s+(?:left|right|center))?)|(?:left|right|center))?$/i.test(s.trim())
}

// 提取列规格：'::: start 34 left' → {width:34,align:'left'}；'::: center' → {align:'center'}；'::: 50 right' → {width:50,align:'right'}
export function columnSpec(s: string): { width?: number; align?: 'left' | 'center' | 'right' } {
  const t = s.trim()
  const ms = /^:::+\s*start(?:\s+(\d+))?(?:\s+(left|right|center))?$/i.exec(t)
  if (ms) {
    return {
      ...(ms[1] ? { width: +ms[1] } : {}),
      ...(ms[2] ? { align: ms[2].toLowerCase() as 'left' | 'center' | 'right' } : {}),
    }
  }
  const mc = /^:::+\s*(?:(\d+)(?:\s+(left|right|center))?|(left|right|center))$/i.exec(t)
  if (mc) {
    const align = (mc[2] || mc[3])?.toLowerCase() as 'left' | 'center' | 'right' | undefined
    return {
      ...(mc[1] ? { width: +mc[1] } : {}),
      ...(align ? { align } : {}),
    }
  }
  return {}
}

export function isHeadLayoutStart(s: string) {
  return s.trim() === '::: headStart'
}

export function isHeadLayoutEnd(s: string) {
  return s.trim() === '::: headEnd'
}

export function isMainLayoutStart(s: string) {
  return s.trim() === '::: mainStart'
}

export function isMainLayoutEnd(s: string) {
  return s.trim() === '::: mainEnd'
}
