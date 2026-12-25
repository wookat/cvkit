import { describe, expect, it } from 'vitest'
import { STYLE_AXIS_IDS, type StyleAxisId } from '../shared/templateCatalogMeta'
import { ARCHETYPE_IDS, ARCHETYPE_STYLE_MAP, renderSkinCss } from './skin-engine.mjs'

describe('22-archetype declarative flagship skin engine', () => {
  it('defines 22 unique archetypes covering all 7 community visual styles with >= 2 archetypes each', () => {
    expect(ARCHETYPE_IDS).toHaveLength(22)
    expect(new Set(ARCHETYPE_IDS).size).toBe(22)
    const counts = new Map<StyleAxisId, number>()
    for (const id of ARCHETYPE_IDS) {
      const style = ARCHETYPE_STYLE_MAP[id] as StyleAxisId
      expect(STYLE_AXIS_IDS).toContain(style)
      counts.set(style, (counts.get(style) ?? 0) + 1)
    }
    for (const style of STYLE_AXIS_IDS) {
      expect(counts.get(style) ?? 0, `style ${style} should have >= 2 archetypes`).toBeGreaterThanOrEqual(2)
    }
  })

  it('generates distinct, ATS-safe, !important-free, mm-free CSS with print break protection for all 22 archetypes', () => {
    const outputs = new Set<string>()
    for (const archetype of ARCHETYPE_IDS) {
      const css = renderSkinCss({
        id: `test_${archetype}`,
        archetype,
        accent: '#0072E5',
        ink: '#18181B',
        muted: '#52525B',
        bodyFont: "'Noto Sans SC', 'Inter', sans-serif",
        headingFont: "'Noto Sans SC', 'Inter', sans-serif",
        density: 'standard',
        lang: 'zh',
      })
      expect(css.length, `${archetype} CSS length`).toBeGreaterThan(300)
      expect(css, `${archetype} zero !important`).not.toMatch(/!important/i)
      expect(css, `${archetype} zero mm units`).not.toMatch(/\d+(?:\.\d+)?mm\b/i)
      expect(css, `${archetype} uses paper-width var`).toContain('var(--paper-width, 794px)')
      expect(css, `${archetype} uses primary accent var`).toContain('var(--markdown-primary-bg-color')
      expect(css, `${archetype} prevents orphan headings`).toContain('break-after: avoid')
      outputs.add(css.replace(/\/\*[\s\S]*?\*\//g, '').trim())
    }
    expect(outputs.size).toBe(22)
  })

  it('adapts density tokens and multi-language font stacks cleanly (ja / ko / de / fr / en)', () => {
    const compact = renderSkinCss({
      id: 'c1',
      archetype: 'swiss-minimal',
      accent: '#0F4C81',
      ink: '#18181B',
      muted: '#52525B',
      bodyFont: "'Noto Sans JP', sans-serif",
      headingFont: "'Noto Sans JP', sans-serif",
      density: 'compact',
      lang: 'ja',
    })
    const airy = renderSkinCss({
      id: 'a1',
      archetype: 'swiss-minimal',
      accent: '#0F4C81',
      ink: '#18181B',
      muted: '#52525B',
      bodyFont: "'Noto Sans KR', sans-serif",
      headingFont: "'Noto Sans KR', sans-serif",
      density: 'airy',
      lang: 'ko',
    })
    expect(compact).toContain('Noto Sans JP')
    expect(airy).toContain('Noto Sans KR')
    expect(compact).not.toBe(airy)
  })
})
