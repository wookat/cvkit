import { describe, expect, it } from 'vitest'
import catalog from './catalog.json'
import { TAXONOMY_GROUPS, matchTemplateMeta, matchTaxonomy, normalizeTemplateTag } from './taxonomy'

describe('Template gallery structured 3-axis taxonomy', () => {
  it('deduplicates synonym tags cleanly', () => {
    expect(normalizeTemplateTag('应届')).toBe('校招/应届')
    expect(normalizeTemplateTag('应届生')).toBe('校招/应届')
    expect(normalizeTemplateTag('2026届校招')).toBe('校招/应届')
    expect(normalizeTemplateTag('简洁')).toBe('极简')
    expect(normalizeTemplateTag('简约')).toBe('极简')
    expect(normalizeTemplateTag('Ai')).toBe('AI')
  })

  it('exposes exactly 3 structured groups (stage, role, style) with non-empty options', () => {
    expect(TAXONOMY_GROUPS.map(g => g.key)).toEqual(['stage', 'role', 'style'])
    for (const g of TAXONOMY_GROUPS) {
      expect(g.options.length).toBeGreaterThanOrEqual(4)
    }
  })

  it('matches templates across all 3 axes and covers real catalog entries', () => {
    expect(matchTaxonomy(['应届生', 'React', '简约'], { stage: 'campus', role: 'frontend', style: 'minimal' })).toBe(true)
    expect(matchTaxonomy(['应届生', 'React', '简约'], { stage: 'social' })).toBe(false)
    expect(matchTaxonomy(['校招', '大模型', '证件照'], { stage: 'campus', role: 'ai-data', style: 'avatar' })).toBe(true)

    const entries = Object.values(catalog as Record<string, { tags?: string[] }>)
    const campusCount = entries.filter(t => matchTaxonomy(t.tags ?? [], { stage: 'campus' })).length
    const minimalCount = entries.filter(t => matchTaxonomy(t.tags ?? [], { style: 'minimal' })).length
    expect(campusCount).toBeGreaterThan(50)
    expect(minimalCount).toBeGreaterThan(20)
  })

  it('supports 150-template flagship tier and language filtering', () => {
    const all = Object.values(
      catalog as Record<string, { tags?: string[]; tier?: 'flagship' | 'classic'; lang?: 'zh' | 'en' | 'bilingual' }>,
    )
    expect(all).toHaveLength(150)
    const flagships = all.filter(t => matchTemplateMeta(t, { tier: 'flagship' }))
    const enOnly = all.filter(t => matchTemplateMeta(t, { lang: 'en' }))
    const bilingual = all.filter(t => matchTemplateMeta(t, { lang: 'bilingual' }))
    expect(flagships).toHaveLength(36)
    expect(enOnly.length).toBeGreaterThanOrEqual(24)
    expect(bilingual.length).toBeGreaterThanOrEqual(2)
  })
})
