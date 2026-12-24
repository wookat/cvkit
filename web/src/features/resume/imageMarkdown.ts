// Markdown 正文图片解析、稳定 Key 枚举、删除位移迁移与安全编辑工具（前后端 / MCP / 四态编辑共用）

export interface MarkdownImageMatch {
  index: number
  alt: string
  src: string
  start: number
  end: number
  raw: string
}

export interface EnumeratedInlineImage extends MarkdownImageMatch {
  key: string
  canonicalSrc: string
  occurrence: number
}

const MD_IMAGE_RE = /!\[([^\]]*)\]\(([^\s)]+)\)/g
const SAME_ORIGIN_MEDIA_RE = /^https?:\/\/[^/\s]+(\/i\/[0-9a-f]{12,20}\.(?:webp|jpg|png|gif))$/i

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

/** 同步确定性 12 位十六进制摘要（供本地离线回退 data URL 映射为短 key，防止撑爆 paper_opts） */
function shortHash12(input: string): string {
  let h1 = 0x811c9dc5
  let h2 = 0x01000193
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i)
    h1 ^= ch
    h1 = Math.imul(h1, 0x01000193) >>> 0
    h2 ^= ch ^ (i & 0xff)
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0').slice(0, 4)}`
}

export function normalizeCanonicalImageSrc(rawSrc: string): string {
  const trimmed = String(rawSrc || '').trim()
  if (!trimmed) return ''
  const mediaMatch = SAME_ORIGIN_MEDIA_RE.exec(trimmed)
  if (mediaMatch) return mediaMatch[1]
  if (trimmed.startsWith('data:')) {
    return `data:${shortHash12(trimmed)}`
  }
  return trimmed
}

export function canonicalImageKey(src: string, occurrence = 0): string {
  const canon = normalizeCanonicalImageSrc(src)
  const safeOcc = Number.isFinite(occurrence) && occurrence >= 0 ? Math.floor(occurrence) : 0
  return `${canon}#${safeOcc}`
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

/** 枚举全部非头像正文图片并分配稳定 key（<canonicalSrc>#<occurrence>） */
export function enumerateInlineImages(md: string): EnumeratedInlineImage[] {
  const counts = new Map<string, number>()
  const out: EnumeratedInlineImage[] = []
  for (const item of findMarkdownImages(md)) {
    if (isAvatarImageRef(item.alt, item.src)) continue
    const canonicalSrc = normalizeCanonicalImageSrc(item.src)
    const occ = counts.get(canonicalSrc) ?? 0
    counts.set(canonicalSrc, occ + 1)
    out.push({
      ...item,
      canonicalSrc,
      occurrence: occ,
      key: `${canonicalSrc}#${occ}`,
    })
  }
  return out
}

/** 删除重复图片中的第 deletedOcc 张时，原子把 k > deletedOcc 的样式配置前移至 k - 1 */
export function shiftImageConfigsOnDelete<T>(
  images: Record<string, T> | undefined,
  src: string,
  deletedOcc: number,
): Record<string, T> | undefined {
  if (!images) return undefined
  const canon = normalizeCanonicalImageSrc(src)
  const prefix = `${canon}#`
  const next: Record<string, T> = {}
  for (const [k, v] of Object.entries(images)) {
    if (!k.startsWith(prefix)) {
      next[k] = v
      continue
    }
    const idx = Number(k.slice(prefix.length))
    if (!Number.isInteger(idx) || idx < 0) {
      next[k] = v
      continue
    }
    if (idx === deletedOcc) continue
    if (idx > deletedOcc) {
      next[`${prefix}${idx - 1}`] = v
    } else {
      next[k] = v
    }
  }
  return Object.keys(next).length > 0 ? next : undefined
}

/** 替换图片源时把原样式配置原子迁移至新 Key */
export function migrateImageConfigKey<T>(
  images: Record<string, T> | undefined,
  oldKey: string,
  newKey: string,
): Record<string, T> | undefined {
  if (!images || oldKey === newKey || !(oldKey in images)) return images
  const next: Record<string, T> = { ...images }
  next[newKey] = next[oldKey]
  delete next[oldKey]
  return Object.keys(next).length > 0 ? next : undefined
}

/** 导出 .md 时自动将站内相对短链 /i/<hex>.<ext> 补全为绝对 URL，确保外部阅读器/编辑器开箱可见（跳过代码块与行内代码） */
export function expandMediaUrlsForExport(md: string, origin: string): string {
  const cleanOrigin = String(origin || '').replace(/\/+$/, '')
  if (!cleanOrigin || !md.includes('/i/')) return md
  const lines = md.split('\n')
  let inFence = false
  return lines
    .map(line => {
      if (line.trimStart().startsWith('```')) {
        inFence = !inFence
        return line
      }
      if (inFence || !line.includes('/i/')) return line
      let out = ''
      let i = 0
      const n = line.length
      let plain = ''
      const flush = () => {
        if (!plain) return
        out += plain.replace(
          /!\[([^\]]*)\]\((\/i\/[0-9a-f]{12,20}\.(?:webp|jpg|png|gif))\)/g,
          (_m, alt: string, path: string) => `![${alt}](${cleanOrigin}${path})`,
        )
        plain = ''
      }
      while (i < n) {
        if (line[i] === '`') {
          let tickLen = 1
          while (i + tickLen < n && line[i + tickLen] === '`') tickLen++
          const fence = '`'.repeat(tickLen)
          const closeIdx = line.indexOf(fence, i + tickLen)
          if (closeIdx !== -1) {
            flush()
            out += line.slice(i, closeIdx + tickLen)
            i = closeIdx + tickLen
            continue
          }
        }
        plain += line[i]
        i++
      }
      flush()
      return out
    })
    .join('\n')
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
  const all = findMarkdownImages(md).filter(item => !isAvatarImageRef(item.alt, item.src))
  const targetCanon = normalizeCanonicalImageSrc(targetSrc)
  const bySrc = all.filter(
    item => item.src === targetSrc || normalizeCanonicalImageSrc(item.src) === targetCanon,
  )
  if (bySrc[occurrence]) return bySrc[occurrence]
  const exact = bySrc.filter(item => item.alt === targetAlt)
  return exact[occurrence] ?? exact[0] ?? bySrc[0] ?? null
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
