import { describe, expect, it } from 'vitest'
import {
  BRAND,
  CONCEPT_A_SVG_INNER,
  brandHostOf,
  brandWatermarkText,
  resolveBrandOrigin,
  ssrBrandMarkHtml,
} from './brand'

describe('shared/brand', () => {
  it('exposes unified Concept A cobalt primary tokens and dynamic origin resolution', () => {
    expect(BRAND.name).toBe('cvkit')
    expect(BRAND.primaryHex).toBe('#0072E5')
    expect(BRAND.primaryHoverHex).toBe('#005EC4')
    expect(BRAND.inkHex).toBe('#18181B')

    expect(resolveBrandOrigin('https://resugrid.com/editor?tpl=22')).toBe('https://resugrid.com')
    expect(resolveBrandOrigin('https://codecv.zalize.com/')).toBe('https://codecv.zalize.com')
    expect(resolveBrandOrigin('')).toBe(BRAND.defaultOrigin)
    expect(resolveBrandOrigin('not-a-url')).toBe(BRAND.defaultOrigin)

    expect(brandHostOf('https://resugrid.com/editor')).toBe('resugrid.com')
    expect(brandWatermarkText('https://resugrid.com')).toContain('resugrid.com')
  })

  it('renders crisp Concept A geometric grid SVG mark for SSR and Favicon', () => {
    expect(CONCEPT_A_SVG_INNER).toContain('#0072E5')
    const html = ssrBrandMarkHtml(18)
    expect(html).toContain('<svg')
    expect(html).toContain('viewBox="0 0 24 24"')
    expect(html).toContain('#0072E5')
    expect(html).not.toContain('cv-mark')
    expect(html).not.toContain('#F24822')
  })
})
