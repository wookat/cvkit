import { escapeAttr, sanitizeImageSrc } from '../../utils/index'

const INLINE_IMAGE_RE = /!\[([^\]]*)\]\(([^)\n]+)\)/g

/** 非贪婪行内图片解析（不嵌套多余 <p>，防止多图行或段落产生 <p><p><img/></p></p>） */
export function parseImage(s: string): string {
  if (!s.includes('![')) return s
  return s.replace(INLINE_IMAGE_RE, (_m, alt: string, link: string) => {
    return `<img alt="${escapeAttr(alt)}" src="${sanitizeImageSrc(link)}" />`
  })
}
