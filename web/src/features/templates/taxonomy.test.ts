import { describe, expect, it } from 'vitest'
import catalog from './catalog.json'
import {
  SCENARIO_PRESETS,
  TAXONOMY_GROUPS,
  matchTemplateMeta,
  matchTaxonomy,
  normalizeTemplateTag,
} from './taxonomy'

describe('Template gallery 6-industry taxonomy and quick scenario presets', () => {
  it('deduplicates synonym tags cleanly', () => {
    expect(normalizeTemplateTag('应届')).toBe('校招/应届')
    expect(normalizeTemplateTag('应届生')).toBe('校招/应届')
    expect(normalizeTemplateTag('2026届校招')).toBe('校招/应届')
    expect(normalizeTemplateTag('简洁')).toBe('极简')
    expect(normalizeTemplateTag('简约')).toBe('极简')
    expect(normalizeTemplateTag('Ai')).toBe('AI')
  })

  it('exposes 6 universal industry tracks under role axis covering all 160 templates', () => {
    expect(TAXONOMY_GROUPS.map(g => g.key)).toEqual(['stage', 'role', 'style'])
    const roleGroup = TAXONOMY_GROUPS.find(g => g.key === 'role')!
    expect(roleGroup.options.map(o => o.value)).toEqual([
      'tech',
      'engineering',
      'academic',
      'finance-law',
      'humanities',
      'medical-general',
    ])

    const entries = Object.entries(catalog as Record<string, { tags?: string[] }>)
    expect(entries).toHaveLength(160)
    for (const opt of roleGroup.options) {
      const count = entries.filter(([, t]) => matchTaxonomy(t.tags ?? [], { role: opt.value })).length
      expect(count, `industry ${opt.value} should have >= 5 matching templates`).toBeGreaterThanOrEqual(5)
    }
    const unmatched = entries
      .filter(([, t]) => !roleGroup.options.some(opt => matchTaxonomy(t.tags ?? [], { role: opt.value })))
      .map(([id]) => id)
    expect(unmatched, `orphaned templates with zero matching industry tracks`).toEqual([])
  })

  it('matches templates across all 3 axes and provides 7 quick scenario presets', () => {
    expect(matchTaxonomy(['应届生', 'React', '简约'], { stage: 'campus', role: 'tech', style: 'minimal' })).toBe(true)
    expect(matchTaxonomy(['机械', '传统工科', '社招'], { stage: 'social', role: 'engineering' })).toBe(true)
    expect(matchTaxonomy(['研究生复试', '科研论文'], { role: 'academic' })).toBe(true)
    expect(matchTaxonomy(['法务', '律师', '社招'], { role: 'finance-law' })).toBe(true)
    expect(matchTaxonomy(['教师', '新媒体运营'], { role: 'humanities' })).toBe(true)
    expect(matchTaxonomy(['医疗', '护理'], { role: 'medical-general' })).toBe(true)
    expect(matchTaxonomy(['应届生', 'React', '简约'], { stage: 'social' })).toBe(false)

    expect(SCENARIO_PRESETS.map(p => p.id)).toEqual([
      'campus',
      'social',
      'engineering',
      'academic',
      'finance-law',
      'humanities',
      'english',
    ])
  })

  it('supports 160-template flagship tier and language filtering', () => {
    const all = Object.values(
      catalog as Record<string, { tags?: string[]; tier?: 'flagship' | 'classic'; lang?: 'zh' | 'en' | 'bilingual' }>,
    )
    expect(all).toHaveLength(160)
    const flagships = all.filter(t => matchTemplateMeta(t, { tier: 'flagship' }))
    const enOnly = all.filter(t => matchTemplateMeta(t, { lang: 'en' }))
    const bilingual = all.filter(t => matchTemplateMeta(t, { lang: 'bilingual' }))
    expect(flagships).toHaveLength(46)
    expect(enOnly.length).toBeGreaterThanOrEqual(24)
    expect(bilingual.length).toBeGreaterThanOrEqual(2)
  })
})
