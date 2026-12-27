import { describe, expect, it } from 'vitest'
import {
  BRAND,
  BRAND_MARK_SVG_INNER,
  CONCEPT_A_SVG_INNER,
  brandDisplayName,
  brandHostOf,
  brandOgImageUrl,
  brandWatermarkText,
  resolveBrandOrigin,
  ssrBrandMarkHtml,
} from './brand'

describe('shared/brand', () => {
  it('exposes unified NoteCV / 轻记简历 / 輕記履歷 identity, Sunlit Blue tokens, and origin resolution', () => {
    expect(BRAND.name).toBe('NoteCV')
    expect(BRAND.nameZh).toBe('轻记简历')
    expect(BRAND.nameZhTw).toBe('輕記履歷')
    expect(BRAND.defaultOrigin).toBe('https://notecv.com')
    expect(BRAND.primaryHex).toBe('#126CE0')
    expect(BRAND.primaryHoverHex).toBe('#0D5CC4')
    expect(BRAND.inkHex).toBe('#141B29')

    expect(brandDisplayName('zh')).toBe('轻记简历')
    expect(brandDisplayName('zh-TW')).toBe('輕記履歷')
    expect(brandDisplayName('en')).toBe('NoteCV')
    expect(brandDisplayName('ja')).toBe('NoteCV')

    expect(resolveBrandOrigin('https://notecv.com/editor?tpl=22')).toBe('https://notecv.com')
    expect(resolveBrandOrigin('https://codecv.zalize.com/')).toBe('https://codecv.zalize.com')
    expect(resolveBrandOrigin('')).toBe('https://notecv.com')
    expect(resolveBrandOrigin('not-a-url')).toBe('https://notecv.com')

    expect(brandHostOf('https://notecv.com/editor')).toBe('notecv.com')
    expect(brandOgImageUrl('https://notecv.com', 'zh')).toBe('https://notecv.com/og-cover.png')
    expect(brandOgImageUrl('https://notecv.com', 'en')).toBe('https://notecv.com/og-cover-en.png')
    expect(brandOgImageUrl('https://notecv.com', 'ja')).toBe('https://notecv.com/og-cover-en.png')
    expect(brandWatermarkText('https://notecv.com')).toContain('notecv.com')
    expect(brandWatermarkText('https://notecv.com')).toContain('轻记简历')
  })

  it('renders crisp unified folded-resume SVG mark for SSR and Favicon', () => {
    expect(BRAND_MARK_SVG_INNER).toContain('#126CE0')
    expect(CONCEPT_A_SVG_INNER).toBe(BRAND_MARK_SVG_INNER)
    const html = ssrBrandMarkHtml(20)
    expect(html).toContain('<svg')
    expect(html).toContain('viewBox="0 0 24 24"')
    expect(html).toContain('#126CE0')
    expect(html).not.toContain('cv-mark')
    expect(html).not.toContain('#F24822')
  })
})
