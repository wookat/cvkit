import { describe, expect, it } from 'vitest'
import {
  DEFAULT_TEMPLATE_ID,
  INDUSTRY_AXES,
  SCENARIO_AXES,
  STYLE_AXES,
  TEMPLATE_LANGUAGES,
  type CatalogEntry,
} from '../../../../shared/templateCatalogMeta'
import catalogJson from './catalog.json'
import { buildAffinityProfile } from './affinity'
import {
  LAYOUT_FAMILY_IDS,
  SCENARIO_PRESETS,
  cleanCardTags,
  matchCatalogEntry,
  normalizeTemplateTag,
  sortTemplates,
} from './taxonomy'

const CATALOG = catalogJson as unknown as Record<string, CatalogEntry>
const ENTRIES = Object.entries(CATALOG) as Array<readonly [string, CatalogEntry]>

describe('Template gallery 275-flagship orthogonal taxonomy & 4-mode sorting', () => {
  it('deduplicates synonym tags cleanly', () => {
    expect(normalizeTemplateTag('应届')).toBe('校招/应届')
    expect(normalizeTemplateTag('应届生')).toBe('校招/应届')
    expect(normalizeTemplateTag('简洁')).toBe('极简')
    expect(normalizeTemplateTag('Ai')).toBe('AI')
    expect(cleanCardTags(['应届', '应届生', '极简', '简洁'], 3)).toEqual(['校招/应届', '极简'])
  })

  it('covers all 275 100% flagship templates across 6 pure languages, 6 layout families, and zero-overlap axes', () => {
    expect(ENTRIES).toHaveLength(275)
    expect(CATALOG[DEFAULT_TEMPLATE_ID]).toBeDefined()

    // Zero classic tier and zero bilingual templates
    for (const [id, meta] of ENTRIES) {
      expect(meta.tier, `${id} must be flagship`).toBe('flagship')
      expect(meta.lang as string, `${id} must never be bilingual`).not.toBe('bilingual')
    }

    // All 6 pure languages populated
    for (const l of TEMPLATE_LANGUAGES) {
      const count = ENTRIES.filter(([, m]) => matchCatalogEntry(m, { lang: l.code })).length
      expect(count, `lang ${l.code} must have >= 3 templates`).toBeGreaterThanOrEqual(3)
    }

    // Every scenarioGroup, industry, and style axis populated with zero orphaned templates
    const sgIds = new Set(SCENARIO_AXES.map(a => a.id))
    const indIds = new Set(INDUSTRY_AXES.map(a => a.id))
    const styIds = new Set(STYLE_AXES.map(a => a.id))
    for (const [id, meta] of ENTRIES) {
      expect(Boolean(meta.scenarioGroup && sgIds.has(meta.scenarioGroup)), `${id} scenarioGroup=${meta.scenarioGroup}`).toBe(true)
      expect(Boolean(meta.industry && indIds.has(meta.industry)), `${id} industry=${meta.industry}`).toBe(true)
      expect(Boolean(meta.style && styIds.has(meta.style)), `${id} style=${meta.style}`).toBe(true)
    }

    for (const axis of SCENARIO_AXES) {
      expect(ENTRIES.filter(([, m]) => matchCatalogEntry(m, { scenarioGroup: axis.id })).length).toBeGreaterThanOrEqual(3)
    }
    for (const axis of INDUSTRY_AXES) {
      expect(ENTRIES.filter(([, m]) => matchCatalogEntry(m, { industry: axis.id })).length).toBeGreaterThanOrEqual(5)
    }
    for (const axis of STYLE_AXES) {
      expect(ENTRIES.filter(([, m]) => matchCatalogEntry(m, { style: axis.id })).length).toBeGreaterThanOrEqual(5)
    }
    for (const layoutId of LAYOUT_FAMILY_IDS) {
      expect(
        ENTRIES.filter(([, m]) => matchCatalogEntry(m, { layout: layoutId })).length,
        `layout ${layoutId} must match >= 5 templates`,
      ).toBeGreaterThanOrEqual(5)
    }

    // Quick attribute toggles & presets all match real templates
    expect(ENTRIES.filter(([, m]) => matchCatalogEntry(m, { withPhoto: true })).length).toBeGreaterThanOrEqual(40)
    expect(ENTRIES.filter(([, m]) => matchCatalogEntry(m, { multiPage: true })).length).toBeGreaterThanOrEqual(20)
    expect(ENTRIES.filter(([, m]) => matchCatalogEntry(m, { letterOnly: true })).length).toBeGreaterThanOrEqual(15)
    for (const preset of SCENARIO_PRESETS) {
      expect(
        ENTRIES.filter(([, m]) => matchCatalogEntry(m, preset.filter)).length,
        `preset ${preset.id} must match templates`,
      ).toBeGreaterThanOrEqual(3)
    }
  })

  it('sorts templates accurately across recommended, for-you, most-used, and hottest modes with graceful empty-stats fallback', () => {
    const emptyMostUsed = sortTemplates(ENTRIES, 'most-used', {})
    const emptyHottest = sortTemplates(ENTRIES, 'hottest', {})
    expect(emptyMostUsed).toHaveLength(275)
    expect(emptyHottest).toHaveLength(275)
    // Falls back cleanly to recommendWeight desc when stats is empty
    expect((emptyMostUsed[0][1].recommendWeight ?? 0)).toBeGreaterThanOrEqual(emptyMostUsed[274][1].recommendWeight ?? 0)

    const stats = {
      fg_181_ja_shokumu_swe: { uses: 999, favs: 12, hot: 18 },
      fg_189_ko_backend_swe: { uses: 20, favs: 5, hot: 999 },
    }
    expect(sortTemplates(ENTRIES, 'most-used', stats)[0][0]).toBe('fg_181_ja_shokumu_swe')
    expect(sortTemplates(ENTRIES, 'hottest', stats)[0][0]).toBe('fg_189_ko_backend_swe')

    // For-you prioritizes matching Japanese + tech-ai + structured affinity over generic defaults
    const affinity = buildAffinityProfile(CATALOG, {
      signals: [
        { templateId: 'fg_181_ja_shokumu_swe', action: 'use', ts: Date.now() },
        { templateId: 'fg_182_ja_shokumu_pm', action: 'favorite', ts: Date.now() },
      ],
    })
    const forYou = sortTemplates(ENTRIES, 'for-you', {}, affinity, 'zh')
    const top5Langs = forYou.slice(0, 5).map(([, m]) => m.lang)
    expect(top5Langs.filter(l => l === 'ja').length).toBeGreaterThanOrEqual(3)
  })
})
