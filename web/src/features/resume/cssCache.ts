// 零闪烁（Zero-FOUC）样式缓存与内联打包器：并行预拉共享 CSS + 单次合并注入 Shadow DOM <style>，消除 @import 串行瀑布与黑白无样式闪屏

export const BASE_CSS_HREFS = [
  '/iconfont.colors.css',
  '/common.css',
  '/fonts/iconfont.css',
] as const

const IMPORT_RULE_RE = /@import\s+(?:url\([^)]*\)|['"][^'"]*['"])\s*;/gi
const RELATIVE_URL_RE = /url\(\s*(['"]?)(?!data:|https?:|\/|#)([^)'"]+)\1\s*\)/gi

const textCache = new Map<string, string>()
const inflightText = new Map<string, Promise<string>>()
const bundleCache = new Map<string, string>()
const inflightBundle = new Map<string, Promise<string>>()

function dirOf(href: string): string {
  const clean = href.split('?')[0]
  const idx = clean.lastIndexOf('/')
  return idx >= 0 ? clean.slice(0, idx + 1) : '/'
}

function normalizeCssText(href: string, raw: string): string {
  const baseDir = dirOf(href)
  return raw
    .replace(IMPORT_RULE_RE, '')
    .replace(RELATIVE_URL_RE, (_, quote: string, rel: string) => {
      const normalized = rel.startsWith('./') ? rel.slice(2) : rel
      return `url(${quote}${baseDir}${normalized}${quote})`
    })
}

function fetchCssText(href: string): Promise<string> {
  const hit = textCache.get(href)
  if (hit !== undefined) return Promise.resolve(hit)

  const existing = inflightText.get(href)
  if (existing) return existing

  const task = fetch(href)
    .then(async res => {
      if (!res.ok) throw new Error(`样式加载失败（${res.status}）：${href}`)
      const raw = await res.text()
      const normalized = normalizeCssText(href, raw)
      textCache.set(href, normalized)
      inflightText.delete(href)
      return normalized
    })
    .catch(err => {
      inflightText.delete(href)
      throw err
    })

  inflightText.set(href, task)
  return task
}

export function preloadBaseCss(): Promise<void> {
  return Promise.all(BASE_CSS_HREFS.map(href => fetchCssText(href))).then(
    () => undefined,
    () => undefined,
  )
}

export function getCachedSkinBundle(skinHref: string): string | null {
  return bundleCache.get(skinHref) ?? null
}

export function loadSkinBundle(skinHref: string): Promise<string> {
  const cached = bundleCache.get(skinHref)
  if (cached !== undefined) return Promise.resolve(cached)

  const existing = inflightBundle.get(skinHref)
  if (existing) return existing

  const task = Promise.all([...BASE_CSS_HREFS.map(fetchCssText), fetchCssText(skinHref)])
    .then(parts => {
      const combined = parts.join('\n')
      bundleCache.set(skinHref, combined)
      inflightBundle.delete(skinHref)
      return combined
    })
    .catch(err => {
      inflightBundle.delete(skinHref)
      throw err
    })

  inflightBundle.set(skinHref, task)
  return task
}

export function preloadSkinBundle(skinHref: string): void {
  if (!skinHref || bundleCache.has(skinHref)) return
  void loadSkinBundle(skinHref).catch(() => {})
}

export function resetCssCacheForTest(): void {
  textCache.clear()
  inflightText.clear()
  bundleCache.clear()
  inflightBundle.clear()
}
