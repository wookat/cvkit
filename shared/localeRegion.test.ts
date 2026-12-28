import { describe, expect, it } from 'vitest'
import {
  detectRegionProfile,
  formatRegionalDate,
  getProfileNormForLocale,
  localeFromGeoCountry,
} from './localeRegion'

describe('shared/localeRegion', () => {
  it('selects US Letter + photo-free ATS guidance for North American English visitors', () => {
    const p = detectRegionProfile('en-US', 'en')
    expect(p.code).toBe('na')
    expect(p.defaultPaper).toBe('letter')
    expect(p.photoNorm).toBe('avoid')
    expect(p.profileNorm).toBe('intl')
    expect(p.preferredTemplateLang).toBe('en')
  })

  it('selects A4 + photo-free guidance for UK/AU and GDPR EU profiles for German/French browsers', () => {
    const uk = detectRegionProfile('en-GB', 'en')
    expect(uk.code).toBe('uk-au')
    expect(uk.defaultPaper).toBe('a4')
    expect(uk.photoNorm).toBe('avoid')
    expect(uk.profileNorm).toBe('intl')

    const de = detectRegionProfile('de-DE', 'en')
    expect(de.code).toBe('eu')
    expect(de.preferredTemplateLang).toBe('de')
    expect(de.defaultPaper).toBe('a4')
    expect(de.profileNorm).toBe('eu')

    const fr = detectRegionProfile('fr-FR', 'en')
    expect(fr.code).toBe('eu')
    expect(fr.preferredTemplateLang).toBe('fr')
  })

  it('prioritizes Japanese, Korean, German, French, HK/TW/SG, and Mainland China profiles directly by active UI locale', () => {
    expect(detectRegionProfile('en-US', 'ja').preferredTemplateLang).toBe('ja')
    expect(detectRegionProfile('en-US', 'ko').preferredTemplateLang).toBe('ko')
    expect(detectRegionProfile('en-US', 'de').preferredTemplateLang).toBe('de')
    expect(detectRegionProfile('en-US', 'fr').preferredTemplateLang).toBe('fr')
    expect(detectRegionProfile('zh-CN', 'zh-TW').code).toBe('hk-tw-sg')
    expect(detectRegionProfile('ja-JP', 'en').preferredTemplateLang).toBe('ja')
    expect(detectRegionProfile('ko-KR', 'en').preferredTemplateLang).toBe('ko')
    expect(detectRegionProfile('zh-TW', 'zh').code).toBe('hk-tw-sg')
    expect(detectRegionProfile('zh-CN', 'zh').code).toBe('cn')
  })

  it('maps each UI locale to the right regional profile norm and formats dates cleanly', () => {
    expect(getProfileNormForLocale('zh')).toBe('cn')
    expect(getProfileNormForLocale('zh-TW')).toBe('zh-tw')
    expect(getProfileNormForLocale('en')).toBe('intl')
    expect(getProfileNormForLocale('ja')).toBe('jp')
    expect(getProfileNormForLocale('ko')).toBe('kr')
    expect(getProfileNormForLocale('de')).toBe('eu')
    expect(getProfileNormForLocale('fr')).toBe('eu')

    const sample = '2026-08-15T12:00:00Z'
    expect(formatRegionalDate(sample, 'en')).toContain('2026')
    expect(formatRegionalDate(sample, 'de')).toContain('2026')
    expect(formatRegionalDate(sample, 'ja')).toContain('2026')
    expect(formatRegionalDate(sample, 'zh')).toContain('2026')
    expect(formatRegionalDate(null, 'en')).toBe('—')
    expect(formatRegionalDate('not-a-date', 'en')).toBe('—')
  })

  it('maps Cloudflare edge country codes to UI locales and regional paper profiles accurately', () => {
    expect(localeFromGeoCountry('CN')).toBe('zh')
    expect(localeFromGeoCountry('TW')).toBe('zh-TW')
    expect(localeFromGeoCountry('HK')).toBe('zh-TW')
    expect(localeFromGeoCountry('JP')).toBe('ja')
    expect(localeFromGeoCountry('KR')).toBe('ko')
    expect(localeFromGeoCountry('DE')).toBe('de')
    expect(localeFromGeoCountry('AT')).toBe('de')
    expect(localeFromGeoCountry('FR')).toBe('fr')
    expect(localeFromGeoCountry('US')).toBe('en')
    expect(localeFromGeoCountry('GB')).toBe('en')
    expect(localeFromGeoCountry('XX')).toBeNull()
    expect(localeFromGeoCountry('T1')).toBeNull()
    expect(localeFromGeoCountry('')).toBeNull()

    // Edge country refines paper size & regional defaults even with generic en-US browser
    expect(detectRegionProfile('en-US', 'en', 'GB').code).toBe('uk-au')
    expect(detectRegionProfile('en-US', 'en', 'GB').defaultPaper).toBe('a4')
    expect(detectRegionProfile('en-GB', 'en', 'US').code).toBe('na')
    expect(detectRegionProfile('en-GB', 'en', 'US').defaultPaper).toBe('letter')
    expect(detectRegionProfile('en-US', 'en', 'DE').code).toBe('eu')
    expect(detectRegionProfile('en-US', 'en', 'SG').code).toBe('hk-tw-sg')
    expect(detectRegionProfile('zh-CN', 'zh', 'HK').code).toBe('hk-tw-sg')
  })
})
