import { describe, expect, it } from 'vitest'
import {
  I18N_DICT,
  SUPPORTED_LOCALES,
  detectInitialLocale,
  detectPathPrefixLocale,
  isSearchCrawlerUa,
  translate,
  type I18nKey,
} from './i18n'
import { fmtCount, WORKSPACE_COPY } from './workspaceCopy'

function collectLeafPaths(obj: unknown, prefix = ''): Array<[string, string]> {
  if (typeof obj === 'string') return [[prefix, obj]]
  if (Array.isArray(obj)) {
    return obj.flatMap((v, idx) => collectLeafPaths(v, `${prefix}[${idx}]`))
  }
  if (obj && typeof obj === 'object') {
    return Object.keys(obj)
      .sort()
      .flatMap(k => collectLeafPaths((obj as Record<string, unknown>)[k], prefix ? `${prefix}.${k}` : k))
  }
  return []
}

describe('web/src/core/i18n (7 languages, English-first global root)', () => {
  it('maintains 100% key parity across all 7 languages with English first', () => {
    const zhKeys = Object.keys(I18N_DICT.zh).sort()
    expect(zhKeys.length).toBeGreaterThanOrEqual(100)
    expect(SUPPORTED_LOCALES.map(l => l.code)).toEqual(['en', 'zh', 'zh-TW', 'ja', 'ko', 'de', 'fr'])
    expect(SUPPORTED_LOCALES[0].landingPath).toBe('/')
    expect(SUPPORTED_LOCALES[1].landingPath).toBe('/zh')

    const bannedMultiLangHype = ['6 語種', '6言語', '6개 언어', '6 Sprachen', '6 langues', '6 languages']
    for (const meta of SUPPORTED_LOCALES) {
      const dict = I18N_DICT[meta.code]
      expect(Object.keys(dict).sort(), `key parity for ${meta.code}`).toEqual(zhKeys)
      for (const k of zhKeys as I18nKey[]) {
        expect(dict[k].trim().length, `empty key ${meta.code}.${k}`).toBeGreaterThan(0)
        for (const hype of bannedMultiLangHype) {
          expect(dict[k], `${meta.code}.${k} should not advertise "${hype}"`).not.toContain(hype)
        }
      }
    }
  })

  it('maintains 100% deep key parity in WORKSPACE_COPY across all 7 locales', () => {
    const enEntries = collectLeafPaths(WORKSPACE_COPY.en)
    const enKeys = enEntries.map(([k]) => k)
    expect(enKeys.length).toBeGreaterThanOrEqual(120)

    for (const meta of SUPPORTED_LOCALES) {
      const copy = WORKSPACE_COPY[meta.code]
      const entries = collectLeafPaths(copy)
      expect(entries.map(([k]) => k), `workspaceCopy key parity for ${meta.code}`).toEqual(enKeys)
      expect(copy.progress.stagesJob).toHaveLength(8)
      expect(copy.progress.stagesAcademic).toHaveLength(8)
      for (const [path, val] of entries) {
        expect(val.trim().length, `empty workspaceCopy ${meta.code}.${path}`).toBeGreaterThan(0)
      }
    }

    expect(fmtCount(WORKSPACE_COPY.ja.resumes.filterAll, { n: 5 })).toContain('5')
    expect(fmtCount(WORKSPACE_COPY.de.master.experiencesCount, { n: 3 })).toContain('3')
  })

  it('interpolates variables and resolves English root /, explicit paths, query, storage, and browser language', () => {
    expect(translate('zh', 'tpl.count', { shown: 36, total: 200 })).toBe('36 / 200')
    expect(translate('ja', 'landing.featured.all', { total: 200 })).toContain('200')
    expect(translate('de', 'landing.hero.h1')).toContain('Einmal erfassen')
    expect(translate('fr', 'landing.hero.h1')).toContain('Notez une fois')
    expect(translate('ko', 'landing.hero.h1')).toContain('경력은 한 번만')
    expect(translate('zh-TW', 'landing.hero.h1')).toContain('經歷記一次')

    // Human visitors on `/` auto-switch by browser language or Cloudflare Edge country
    expect(detectInitialLocale(null, 'zh-CN', '/')).toBe('zh')
    expect(detectInitialLocale(null, 'ja-JP', '/')).toBe('ja')
    expect(detectInitialLocale(null, 'en-US', '/', '', 'CN')).toBe('zh')
    expect(detectInitialLocale(null, 'en-US', '/', '', 'TW')).toBe('zh-TW')
    expect(detectInitialLocale(null, 'en-US', '/', '', 'JP')).toBe('ja')
    expect(detectInitialLocale(null, 'en-US', '/', '', 'KR')).toBe('ko')
    expect(detectInitialLocale(null, 'en-US', '/', '', 'DE')).toBe('de')
    expect(detectInitialLocale(null, 'en-US', '/', '', 'FR')).toBe('fr')
    expect(detectInitialLocale(null, 'en-US', '/', '', 'US')).toBe('en')
    expect(detectInitialLocale(null, 'en-US', '/', '', 'GB')).toBe('en')
    // Non-English browser language stays accurate even behind an overseas VPN IP
    expect(detectInitialLocale(null, 'zh-CN', '/', '', 'US')).toBe('zh')
    expect(detectInitialLocale(null, 'en-US', '/', '', 'US', { browserLangs: ['en-US', 'zh-CN'] })).toBe('zh')

    // Stored manual preference (e.g. user clicked EN) is respected on `/` without forcing redirect back
    expect(detectInitialLocale('en', 'zh-CN', '/', '', 'CN')).toBe('en')
    expect(detectInitialLocale('zh', 'en-US', '/', '', 'US')).toBe('zh')

    // Search & AI crawlers on canonical `/` always receive English to protect SEO/GEO indexing
    expect(detectInitialLocale(null, 'zh-CN', '/', '', 'CN', { isBot: true })).toBe('en')
    expect(detectInitialLocale(null, 'ja-JP', '/', '', 'JP', { isBot: true })).toBe('en')
    expect(isSearchCrawlerUa('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true)
    expect(isSearchCrawlerUa('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.0)')).toBe(true)
    expect(isSearchCrawlerUa('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0')).toBe(false)

    // Explicit locale paths take highest priority
    expect(detectInitialLocale('en', 'en-US', '/zh')).toBe('zh')
    expect(detectInitialLocale('zh', 'zh-CN', '/ja')).toBe('ja')
    expect(detectInitialLocale('zh', 'zh-CN', '/ko')).toBe('ko')
    expect(detectInitialLocale('zh', 'zh-CN', '/de')).toBe('de')
    expect(detectInitialLocale('zh', 'zh-CN', '/fr')).toBe('fr')
    expect(detectInitialLocale('zh', 'zh-CN', '/zh-tw')).toBe('zh-TW')
    expect(detectInitialLocale('zh', 'zh-CN', '/en/master-cv')).toBe('en')

    // Query & stored override browser language on app routes
    expect(detectInitialLocale(null, 'en-US', '/', '?lang=ja')).toBe('ja')
    expect(detectInitialLocale('de', 'zh-CN', '/templates')).toBe('de')
    expect(detectInitialLocale('zh', 'en-US', '/master')).toBe('zh')

    // Browser auto-detect on app routes / no path
    expect(detectInitialLocale(null, 'ja-JP')).toBe('ja')
    expect(detectInitialLocale(null, 'ko-KR')).toBe('ko')
    expect(detectInitialLocale(null, 'de-DE')).toBe('de')
    expect(detectInitialLocale(null, 'fr-FR')).toBe('fr')
    expect(detectInitialLocale(null, 'zh-TW')).toBe('zh-TW')
    expect(detectInitialLocale(null, 'en-US')).toBe('en')
    expect(detectInitialLocale(null, 'zh-Hans-CN')).toBe('zh')
    expect(detectInitialLocale(null, '')).toBe('en')

    // Explicit path prefix extraction for tab session persistence
    expect(detectPathPrefixLocale('/zh')).toBe('zh')
    expect(detectPathPrefixLocale('/ja/')).toBe('ja')
    expect(detectPathPrefixLocale('/fr')).toBe('fr')
    expect(detectPathPrefixLocale('/en')).toBe('en')
    expect(detectPathPrefixLocale('/resumes')).toBeNull()
    expect(detectPathPrefixLocale('/')).toBeNull()
  })
})
