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
    /^\/images\/avatars\/[a-z0-9_-]+\.(?:webp|png|jpe?g|svg)$/i.test(s) ||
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

/** 查找 Markdown 正文中的全部图片标记（自动跳过围栏代码块与行内代码，确保与 DOM 出现序号严格一致） */
export function findMarkdownImages(md: string): MarkdownImageMatch[] {
  const list: MarkdownImageMatch[] = []
  let idx = 0
  let offset = 0
  let inFence = false
  const lines = md.split('\n')

  for (let li = 0; li < lines.length; li++) {
    const line = lines[li]
    const trimmed = line.trimStart()
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      inFence = !inFence
      offset += line.length + 1
      continue
    }
    if (!inFence && line.includes('![')) {
      // 仅扫描行内代码之外的片段
      let pos = 0
      const n = line.length
      while (pos < n) {
        if (line[pos] === '`') {
          let tickLen = 1
          while (pos + tickLen < n && line[pos + tickLen] === '`') tickLen++
          const fence = '`'.repeat(tickLen)
          const closeIdx = line.indexOf(fence, pos + tickLen)
          if (closeIdx !== -1) {
            pos = closeIdx + tickLen
            continue
          }
          pos += tickLen
          continue
        }
        const nextTick = line.indexOf('`', pos)
        const segEnd = nextTick === -1 ? n : nextTick
        const seg = line.slice(pos, segEnd)
        for (const m of seg.matchAll(MD_IMAGE_RE)) {
          const relStart = m.index ?? 0
          const start = offset + pos + relStart
          list.push({
            index: idx++,
            alt: m[1] ?? '',
            src: m[2] ?? '',
            start,
            end: start + m[0].length,
            raw: m[0],
          })
        }
        pos = segEnd
      }
    }
    offset += line.length + 1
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

/** 在同源重复图片中间位置插入新图片时，将 k >= insertedOcc 的既有样式配置后移至 k + 1 */
export function shiftImageConfigsOnInsert<T>(
  images: Record<string, T> | undefined,
  src: string,
  insertedOcc: number,
  initialConfig?: T,
): Record<string, T> | undefined {
  const canon = normalizeCanonicalImageSrc(src)
  const prefix = `${canon}#`
  const next: Record<string, T> = {}
  if (images) {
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
      if (idx >= insertedOcc) {
        next[`${prefix}${idx + 1}`] = v
      } else {
        next[k] = v
      }
    }
  }
  if (initialConfig !== undefined) {
    next[`${prefix}${insertedOcc}`] = initialConfig
  }
  return Object.keys(next).length > 0 ? next : undefined
}

/** 原子替换指定图片配置：先保留原样式并把旧源 k > oldOcc 前移，再把新源 k >= newOcc 后移并写入保留样式 */
export function replaceImageConfigAt<T>(
  images: Record<string, T> | undefined,
  oldSrc: string,
  oldOcc: number,
  newSrc: string,
  newOcc: number,
): Record<string, T> | undefined {
  if (!images) return undefined
  const oldKey = canonicalImageKey(oldSrc, oldOcc)
  const newKey = canonicalImageKey(newSrc, newOcc)
  if (oldKey === newKey) return images
  const preserved = images[oldKey]
  const afterRemove = shiftImageConfigsOnDelete(images, oldSrc, oldOcc)
  return shiftImageConfigsOnInsert(afterRemove, newSrc, newOcc, preserved)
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

/** 导出 .md 时自动将站内相对短链 /i/<hex>.<ext> 与内置图片 /images/... 补全为绝对 URL，确保外部阅读器/编辑器开箱可见（跳过代码块与行内代码） */
export function expandMediaUrlsForExport(md: string, origin: string): string {
  const cleanOrigin = String(origin || '').replace(/\/+$/, '')
  if (!cleanOrigin || (!md.includes('/i/') && !md.includes('/images/'))) return md
  const lines = md.split('\n')
  let inFence = false
  return lines
    .map(line => {
      if (line.trimStart().startsWith('```')) {
        inFence = !inFence
        return line
      }
      if (inFence || (!line.includes('/i/') && !line.includes('/images/'))) return line
      let out = ''
      let i = 0
      const n = line.length
      let plain = ''
      const flush = () => {
        if (!plain) return
        out += plain.replace(
          /!\[([^\]]*)\]\((\/(?:i\/[0-9a-f]{12,20}|images\/[a-z0-9_./-]+)\.(?:webp|jpg|jpeg|png|gif|svg))\)/gi,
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
  _targetAlt: string,
  occurrence: number,
): MarkdownImageMatch | null {
  if (!Number.isInteger(occurrence) || occurrence < 0) return null
  const all = findMarkdownImages(md).filter(item => !isAvatarImageRef(item.alt, item.src))
  const targetCanon = normalizeCanonicalImageSrc(targetSrc)
  const bySrc = all.filter(
    item => item.src === targetSrc || normalizeCanonicalImageSrc(item.src) === targetCanon,
  )
  return bySrc[occurrence] ?? null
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
): { md: string; nextCursor: number; tokenStart: number } {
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
      tokenStart: before.length + prefix.length,
    }
  }

  // 容器包络保护：若文档以 ::: / ::: mainEnd / ::: end 结尾（如 16prominent_content / 9business 等模板），插在末尾闭合 ::: 之前
  const lines = md.split('\n')
  let lastNonEmpty = lines.length - 1
  while (lastNonEmpty >= 0 && !lines[lastNonEmpty].trim()) lastNonEmpty--
  if (lastNonEmpty >= 0 && /^:::(?:\s+(?:end|mainEnd|headEnd))?$/i.test(lines[lastNonEmpty].trim())) {
    const beforeBlock = lines.slice(0, lastNonEmpty).join('\n')
    const closingTail = lines.slice(lastNonEmpty).join('\n')
    const sep = beforeBlock.length > 0 ? '\n' : ''
    const next = `${beforeBlock}${sep}${token}\n${closingTail}`
    const tokenStart = beforeBlock.length + sep.length
    return { md: next, nextCursor: tokenStart + token.length + 1, tokenStart }
  }

  const prefix = md.length === 0 ? '' : md.endsWith('\n') ? '' : '\n'
  const tokenStart = md.length + prefix.length
  const next = `${md}${prefix}${token}\n`
  return { md: next, nextCursor: next.length, tokenStart }
}
