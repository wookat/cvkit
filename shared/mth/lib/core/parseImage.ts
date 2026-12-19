import { escapeAttr, matchImage, sanitizeImageSrc } from '../../utils/index'

export function parseImage(s: string) {
  let result = ''
  while (matchImage.test(s)) {
    const altStartIdx = s.indexOf('![')
    const prefix = s.slice(0, altStartIdx)
    result += prefix
    s = s.slice(altStartIdx + 2)
    const altEndIdx = s.indexOf('](')
    const alt = s.slice(0, altEndIdx)
    s = s.slice(altEndIdx + 2)
    const linkEnd = s.indexOf(')')
    const link = s.slice(0, linkEnd)
    s = s.slice(linkEnd + 1)
    result += `<p><img alt="${escapeAttr(alt)}" src="${sanitizeImageSrc(link)}" /></p>`
  }
  return result + s
}
