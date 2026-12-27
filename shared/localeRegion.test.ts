import { describe, expect, it } from 'vitest'
import { detectRegionProfile } from './localeRegion'

describe('shared/localeRegion', () => {
  it('selects US Letter + photo-free ATS guidance for North American English visitors', () => {
    const p = detectRegionProfile('en-US', 'en')
    expect(p.code).toBe('na')
    expect(p.defaultPaper).toBe('letter')
    expect(p.photoNorm).toBe('avoid')
    expect(p.preferredTemplateLang).toBe('en')
  })

  it('selects A4 + photo-free guidance for UK/AU and GDPR EU profiles for German/French browsers', () => {
    const uk = detectRegionProfile('en-GB', 'en')
    expect(uk.code).toBe('uk-au')
    expect(uk.defaultPaper).toBe('a4')
    expect(uk.photoNorm).toBe('avoid')

    const de = detectRegionProfile('de-DE', 'en')
    expect(de.code).toBe('eu')
    expect(de.preferredTemplateLang).toBe('de')
    expect(de.defaultPaper).toBe('a4')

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
})
