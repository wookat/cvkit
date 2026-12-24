import { sanitizeLinkHref } from '../../utils/index'

const INLINE_LINK_RE = /\[([^\[\]\n]+)\]\(([^\s)\n]+)\)/g

/** 非贪婪平衡超链接解析（不吞噬同行的 [颜色文字]{#hex} 语法） */
export function parseSuperLink(s: string): string {
  if (!s.includes('](')) return s
  return s.replace(INLINE_LINK_RE, (_m, alt: string, link: string) => {
    return `<a href="${sanitizeLinkHref(link)}">${alt}</a>`
  })
}
