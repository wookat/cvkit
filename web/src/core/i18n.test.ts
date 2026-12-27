import { describe, expect, it } from 'vitest'
import { I18N_DICT, SUPPORTED_LOCALES, detectInitialLocale, translate, type I18nKey } from './i18n'

describe('web/src/core/i18n (7 languages)', () => {
  it('maintains 100% key parity across all 7 languages with non-empty values', () => {
    const zhKeys = Object.keys(I18N_DICT.zh).sort()
    expect(zhKeys.length).toBeGreaterThanOrEqual(100)
    expect(SUPPORTED_LOCALES.map(l => l.code)).toEqual(['zh', 'zh-TW', 'en', 'ja', 'ko', 'de', 'fr'])

    for (const meta of SUPPORTED_LOCALES) {
      const dict = I18N_DICT[meta.code]
      expect(Object.keys(dict).sort(), `key parity for ${meta.code}`).toEqual(zhKeys)
      for (const k of zhKeys as I18nKey[]) {
        expect(dict[k].trim().length, `empty key ${meta.code}.${k}`).toBeGreaterThan(0)
      }
    }
  })

  it('interpolates variables and detects all 7 locales from URL path, query, storage, and browser language', () => {
    expect(translate('zh', 'tpl.count', { shown: 36, total: 200 })).toBe('36 / 200')
    expect(translate('ja', 'landing.featured.all', { total: 200 })).toContain('200')
    expect(translate('de', 'landing.hero.h1')).toContain('Einmal erfassen')
    expect(translate('fr', 'landing.hero.h1')).toContain('Notez une fois')
    expect(translate('ko', 'landing.hero.h1')).toContain('경력은 한 번만')
    expect(translate('zh-TW', 'landing.hero.h1')).toContain('經歷記一次')

    // URL path takes highest priority
    expect(detectInitialLocale('zh', 'zh-CN', '/ja')).toBe('ja')
    expect(detectInitialLocale('zh', 'zh-CN', '/ko')).toBe('ko')
    expect(detectInitialLocale('zh', 'zh-CN', '/de')).toBe('de')
    expect(detectInitialLocale('zh', 'zh-CN', '/fr')).toBe('fr')
    expect(detectInitialLocale('zh', 'zh-CN', '/zh-tw')).toBe('zh-TW')
    expect(detectInitialLocale('zh', 'zh-CN', '/en/master-cv')).toBe('en')

    // Query & stored override browser language
    expect(detectInitialLocale(null, 'en-US', '/', '?lang=ja')).toBe('ja')
    expect(detectInitialLocale('de', 'zh-CN')).toBe('de')
    expect(detectInitialLocale('zh', 'en-US')).toBe('zh')

    // Browser auto-detect
    expect(detectInitialLocale(null, 'ja-JP')).toBe('ja')
    expect(detectInitialLocale(null, 'ko-KR')).toBe('ko')
    expect(detectInitialLocale(null, 'de-DE')).toBe('de')
    expect(detectInitialLocale(null, 'fr-FR')).toBe('fr')
    expect(detectInitialLocale(null, 'zh-TW')).toBe('zh-TW')
    expect(detectInitialLocale(null, 'en-US')).toBe('en')
    expect(detectInitialLocale(null, 'zh-Hans-CN')).toBe('zh')
    expect(detectInitialLocale(null, '')).toBe('zh')
  })
})
