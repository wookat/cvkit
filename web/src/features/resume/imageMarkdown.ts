// Markdown 正文图片解析与安全编辑工具（识别内联头像 / 替换 / 删除 / 光标处插入）

export interface MarkdownImageMatch {
  index: number
  alt: string
  src: string
  start: number
  end: number
  raw: string
}

const MD_IMAGE_RE = /!\[([^\]]*)\]\(([^\s)]+)\)/g

export function isAvatarImageRef(alt: string, src: string): boolean {
  const a = (alt || '').trim()
  const s = (src || '').trim()
  return (
    a.includes('个人头像') ||
    a.includes('头像') ||
    /avatar/i.test(a) ||
    /\/images\/avatar-placeholder\.svg$/i.test(s) ||
    s === 'avatar.jpg'
  )
}

export function findMarkdownImages(md: string): MarkdownImageMatch[] {
  const list: MarkdownImageMatch[] = []
  let idx = 0
  for (const m of md.matchAll(MD_IMAGE_RE)) {
    const start = m.index ?? 0
    list.push({
      index: idx++,
      alt: m[1] ?? '',
      src: m[2] ?? '',
      start,
      end: start + m[0].length,
      raw: m[0],
    })
  }
  return list
}

export function hasInlineAvatarMarkdown(md: string): boolean {
  return findMarkdownImages(md).some(item => isAvatarImageRef(item.alt, item.src))
}

function locateImageMatch(
  md: string,
  targetSrc: string,
  targetAlt: string,
  occurrence: number,
): MarkdownImageMatch | null {
  const all = findMarkdownImages(md)
  const exact = all.filter(item => item.src === targetSrc && item.alt === targetAlt)
  if (exact[occurrence]) return exact[occurrence]
  const bySrc = all.filter(item => item.src === targetSrc)
  if (bySrc[occurrence]) return bySrc[occurrence]
  return bySrc[0] ?? exact[0] ?? null
}

export function replaceMarkdownImageAt(
  md: string,
  targetSrc: string,
  targetAlt: string,
  occurrence: number,
  newSrc: string,
): string {
  const hit = locateImageMatch(md, targetSrc, targetAlt, occurrence)
  if (!hit) return md
  return `${md.slice(0, hit.start)}![${hit.alt}](${newSrc})${md.slice(hit.end)}`
}

export function removeMarkdownImageAt(
  md: string,
  targetSrc: string,
  targetAlt: string,
  occurrence: number,
): string {
  const hit = locateImageMatch(md, targetSrc, targetAlt, occurrence)
  if (!hit) return md
  const before = md.slice(0, hit.start)
  const after = md.slice(hit.end)
  const lineStart = before.lastIndexOf('\n') + 1
  const nextNl = after.indexOf('\n')
  const lineTail = nextNl === -1 ? after : after.slice(0, nextNl)
  const lineHead = before.slice(lineStart)
  // 若图片独占一行，则连同该行换行一起清理，保持 Markdown 整洁
  if (!lineHead.trim() && !lineTail.trim()) {
    const cutStart = lineStart > 0 ? lineStart - 1 : 0
    const cutEnd = nextNl === -1 ? md.length : hit.end + nextNl + (lineStart === 0 ? 1 : 0)
    return `${md.slice(0, cutStart)}${md.slice(cutEnd)}`
  }
  return `${before}${after}`
}

export function insertMarkdownImage(
  md: string,
  src: string,
  alt = '插图',
  cursorOffset?: number,
): { md: string; nextCursor: number } {
  const safeAlt = alt.replace(/[\]\r\n]/g, '').trim() || '插图'
  const token = `![${safeAlt}](${src})`
  if (typeof cursorOffset === 'number' && cursorOffset >= 0 && cursorOffset <= md.length) {
    const before = md.slice(0, cursorOffset)
    const after = md.slice(cursorOffset)
    const prefix = before.length === 0 || before.endsWith('\n') ? '' : '\n'
    const suffix = after.startsWith('\n') ? '' : '\n'
    const inserted = `${prefix}${token}${suffix}`
    return {
      md: `${before}${inserted}${after}`,
      nextCursor: before.length + inserted.length,
    }
  }
  const prefix = md.length === 0 ? '' : md.endsWith('\n') ? '' : '\n'
  const next = `${md}${prefix}${token}\n`
  return { md: next, nextCursor: next.length }
}
