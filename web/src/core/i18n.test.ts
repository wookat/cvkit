import { describe, expect, it } from 'vitest'
import { I18N_DICT, detectInitialLocale, translate } from './i18n'

describe('web/src/core/i18n', () => {
  it('maintains 100% key parity between zh and en dictionaries with non-empty values', () => {
    const zhKeys = Object.keys(I18N_DICT.zh).sort()
    const enKeys = Object.keys(I18N_DICT.en).sort()
    expect(enKeys).toEqual(zhKeys)
    expect(zhKeys.length).toBeGreaterThanOrEqual(40)
    for (const k of zhKeys as Array<keyof typeof I18N_DICT.zh>) {
      expect(I18N_DICT.zh[k].trim().length, `empty zh key ${k}`).toBeGreaterThan(0)
      expect(I18N_DICT.en[k].trim().length, `empty en key ${k}`).toBeGreaterThan(0)
    }
  })

  it('interpolates variables and detects locale honoring stored override over browser language', () => {
    expect(translate('zh', 'tpl.count', { shown: 36, total: 150 })).toContain('36')
    expect(translate('en', 'tpl.count', { shown: 36, total: 150 })).toContain('36 / 150')

    expect(detectInitialLocale('en', 'zh-CN')).toBe('en')
    expect(detectInitialLocale('zh', 'en-US')).toBe('zh')
    expect(detectInitialLocale(null, 'en-US')).toBe('en')
    expect(detectInitialLocale(null, 'zh-Hans-CN')).toBe('zh')
    expect(detectInitialLocale(null, '')).toBe('zh')
  })
})
