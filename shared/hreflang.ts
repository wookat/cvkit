// 全站双向互链 hreflang 单一事实源（SSOT）
// 统一驱动 _i18nLanding.ts、_seo/render.ts、_seo/enRender.ts、_seo/intlRender.ts 与 sitemap.xml.ts，
// 保证每个多语集群 100% 双向对称且零重复 hreflang 标签。

export interface HreflangEntry {
  readonly lang: string
  readonly path: string
}

export type HreflangGroupKey = 'landing' | 'templates-hub' | 'master' | 'privacy' | 'terms'

export const HREFLANG_GROUPS: Readonly<Record<HreflangGroupKey, ReadonlyArray<HreflangEntry>>> = {
  landing: [
    { lang: 'en', path: '/' },
    { lang: 'zh-CN', path: '/zh' },
    { lang: 'zh-TW', path: '/zh-tw' },
    { lang: 'ja', path: '/ja' },
    { lang: 'ko', path: '/ko' },
    { lang: 'de', path: '/de' },
    { lang: 'fr', path: '/fr' },
    { lang: 'x-default', path: '/' },
  ],
  'templates-hub': [
    { lang: 'en', path: '/en/ats-resume-templates' },
    { lang: 'zh-CN', path: '/jianli' },
    { lang: 'ja', path: '/ja/rirekisho' },
    { lang: 'ko', path: '/ko/resume-templates' },
    { lang: 'de', path: '/de/lebenslauf-vorlagen' },
    { lang: 'fr', path: '/fr/modele-cv-gratuit' },
    { lang: 'x-default', path: '/en/ats-resume-templates' },
  ],
  master: [
    { lang: 'en', path: '/en/master-cv' },
    { lang: 'zh-CN', path: '/master' },
    { lang: 'x-default', path: '/master' },
  ],
  privacy: [
    { lang: 'zh-CN', path: '/privacy' },
    { lang: 'en', path: '/en/privacy' },
    { lang: 'de', path: '/de/datenschutz' },
    { lang: 'fr', path: '/fr/confidentialite' },
    { lang: 'x-default', path: '/en/privacy' },
  ],
  terms: [
    { lang: 'zh-CN', path: '/terms' },
    { lang: 'en', path: '/en/terms' },
    { lang: 'x-default', path: '/en/terms' },
  ],
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function normalizeOrigin(origin: string): string {
  return origin.replace(/\/+$/, '')
}

function resolveHref(cleanOrigin: string, path: string): string {
  return path === '/' ? `${cleanOrigin}/` : `${cleanOrigin}${path}`
}

/**
 * Render deduplicated HTML `<link rel="alternate" hreflang="..." href="..." />` tags
 * for a canonical reciprocal hreflang group. Guarantees zero duplicate `hreflang` values.
 */
export function renderHreflangLinks(origin: string, groupKey: 'landing' | 'templates-hub'): string {
  const cleanOrigin = normalizeOrigin(origin)
  const seen = new Set<string>()
  const lines: string[] = []
  for (const entry of HREFLANG_GROUPS[groupKey]) {
    const key = entry.lang.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    const href = resolveHref(cleanOrigin, entry.path)
    lines.push(`<link rel="alternate" hreflang="${escapeAttr(entry.lang)}" href="${escapeAttr(href)}" />`)
  }
  return lines.join('\n')
}

/**
 * Render `<xhtml:link rel="alternate" ... />` entries for XML sitemaps using the same SSOT.
 */
export function renderXhtmlHreflangLinks(origin: string, groupKey: HreflangGroupKey): string {
  const cleanOrigin = normalizeOrigin(origin)
  const seen = new Set<string>()
  const out: string[] = []
  for (const entry of HREFLANG_GROUPS[groupKey]) {
    const key = entry.lang.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    const href = resolveHref(cleanOrigin, entry.path)
    out.push(`<xhtml:link rel="alternate" hreflang="${escapeAttr(entry.lang)}" href="${escapeAttr(href)}" />`)
  }
  return out.join('')
}
