import { describe, expect, it } from 'vitest'
import {
  buildAuthEmailTemplate,
  getAllAuthEmailTemplates,
  localeFromCountryCode,
  parseAcceptLanguageHeader,
  renderEmailTemplateVars,
  resolveEmailLocale,
  SUPPORTED_EMAIL_LOCALES,
} from './emailTemplates'

describe('shared/emailTemplates (4-tier locale engine & 7-locale white-label HTML/text templates)', () => {
  it('resolves email locale using strict 4-tier priority: explicit > user > Accept-Language > CF-IPCountry > en', () => {
    // 1. Explicit UI locale always wins (e.g. Chinese student in US browsing /zh gets zh; expat in Tokyo browsing / gets en)
    expect(
      resolveEmailLocale({ explicitLocale: 'zh', userLocale: 'en', acceptLanguage: 'en-US', cfCountry: 'US' }),
    ).toBe('zh')
    expect(
      resolveEmailLocale({ explicitLocale: 'ja', acceptLanguage: 'zh-CN', cfCountry: 'CN' }),
    ).toBe('ja')
    expect(
      resolveEmailLocale({ explicitLocale: 'zh-TW', acceptLanguage: 'zh-CN', cfCountry: 'CN' }),
    ).toBe('zh-TW')

    // 2. Persisted userLocale wins when explicitLocale absent
    expect(
      resolveEmailLocale({ userLocale: 'de', acceptLanguage: 'en-US', cfCountry: 'US' }),
    ).toBe('de')

    // 3. Accept-Language q-weight parsing
    expect(parseAcceptLanguageHeader('en-US;q=0.7, ja-JP;q=0.9, zh-CN;q=0.5')).toBe('ja')
    expect(parseAcceptLanguageHeader('fr-FR,fr;q=0.9,en;q=0.8')).toBe('fr')
    expect(parseAcceptLanguageHeader('zh-Hant-TW,zh;q=0.8')).toBe('zh-TW')
    expect(resolveEmailLocale({ acceptLanguage: 'ko-KR,ko;q=0.9', cfCountry: 'US' })).toBe('ko')

    // 4. Cloudflare CF-IPCountry fallback when no explicit/user/header
    expect(localeFromCountryCode('CN')).toBe('zh')
    expect(localeFromCountryCode('TW')).toBe('zh-TW')
    expect(localeFromCountryCode('HK')).toBe('zh-TW')
    expect(localeFromCountryCode('JP')).toBe('ja')
    expect(localeFromCountryCode('KR')).toBe('ko')
    expect(localeFromCountryCode('DE')).toBe('de')
    expect(localeFromCountryCode('FR')).toBe('fr')
    expect(localeFromCountryCode('US')).toBe('en')
    expect(localeFromCountryCode('GB')).toBe('en')
    expect(resolveEmailLocale({ cfCountry: 'JP' })).toBe('ja')
    expect(resolveEmailLocale({ cfCountry: 'XX' })).toBe('en')
    expect(resolveEmailLocale({})).toBe('en')
  })

  it('builds complete, Zalize-free, table-compatible HTML + plain-text templates across all 7 locales and 5 keys', () => {
    const all = getAllAuthEmailTemplates()
    expect(all).toHaveLength(SUPPORTED_EMAIL_LOCALES.length * 5)

    for (const tpl of all) {
      expect(tpl.subject.trim().length, `${tpl.key}.${tpl.locale} subject`).toBeGreaterThan(4)
      expect(tpl.html).toContain('role="presentation"')
      expect(tpl.html).toContain('#126CE0')
      expect(tpl.html).toContain('notecv.com')
      expect(tpl.html.toLowerCase()).not.toContain('zalize')
      expect(tpl.text.toLowerCase()).not.toContain('zalize')
      expect(tpl.fromDisplay).toContain('noreply@notecv.com')
      if (tpl.key !== 'auth_password_changed') {
        expect(tpl.html).toContain('{{code}}')
        expect(tpl.text).toContain('{{code}}')
      }
    }

    const jaReg = buildAuthEmailTemplate('auth_register_otp', 'ja')
    const rendered = renderEmailTemplateVars(jaReg.html, { code: '842916', expires_minutes: 10 })
    expect(rendered).toContain('842916')
    expect(rendered).toContain('10分間')
    expect(rendered).toContain('lang="ja"')
  })
})
