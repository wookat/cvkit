import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RESUME_SCENARIOS } from '../shared/resumeScenarios'
import {
  INDUSTRY_AXIS_IDS,
  SCENARIO_AXIS_IDS,
  STYLE_AXIS_IDS,
  TEMPLATE_LANG_CODES,
} from '../shared/templateCatalogMeta'
import { ARCHETYPE_IDS, ARCHETYPE_STYLE_MAP } from './skin-engine.mjs'
import { TEMPLATE_MANIFEST } from './template-manifest.mjs'

describe('265-template Flagship Master Manifest invariants', () => {
  it('contains exactly 265 unique fg_* templates with unique personas and valid avatars', () => {
    expect(TEMPLATE_MANIFEST).toHaveLength(265)
    const ids = new Set<string>()
    const personas = new Set<string>()

    for (const sp of TEMPLATE_MANIFEST) {
      expect(sp.id).toMatch(/^fg_\d{2,3}_[a-z0-9_]+$/)
      expect(ids.has(sp.id), `duplicate id ${sp.id}`).toBe(false)
      ids.add(sp.id)

      expect(sp.personaName.trim().length, `missing persona for ${sp.id}`).toBeGreaterThan(1)
      expect(personas.has(sp.personaName), `duplicate persona "${sp.personaName}" on ${sp.id}`).toBe(false)
      personas.add(sp.personaName)

      expect(ARCHETYPE_IDS, `invalid archetype ${sp.archetype} on ${sp.id}`).toContain(sp.archetype)
      expect(sp.style, `style mismatch on ${sp.id}`).toBe(ARCHETYPE_STYLE_MAP[sp.archetype])
      expect(TEMPLATE_LANG_CODES).toContain(sp.lang)
      expect(SCENARIO_AXIS_IDS).toContain(sp.scenarioGroup)
      expect(INDUSTRY_AXIS_IDS).toContain(sp.industry)
      expect(STYLE_AXIS_IDS).toContain(sp.style)
      expect([1, 2, 3]).toContain(sp.pages)
      expect(['a4', 'letter']).toContain(sp.defaultPaper)
      expect(['compact', 'standard', 'airy'], `invalid density on ${sp.id}`).toContain(sp.density)
      expect(typeof sp.recommendWeight, `invalid weight on ${sp.id}`).toBe('number')
      expect(Array.isArray(sp.tags) && sp.tags.length >= 3, `missing tags on ${sp.id}`).toBe(true)
      expect(typeof sp.desc === 'string' && sp.desc.length >= 15, `missing desc on ${sp.id}`).toBe(true)

      if (sp.hasPhoto) {
        expect(sp.avatarPath, `hasPhoto=true requires avatarPath on ${sp.id}`).toMatch(/^\/images\/avatars\/[a-z0-9_-]+\.webp$/)
        expect(existsSync(resolve(process.cwd(), 'public', sp.avatarPath!.slice(1))), `missing avatar ${sp.avatarPath}`).toBe(true)
      } else {
        expect(sp.avatarPath ?? null, `hasPhoto=false must have null avatarPath on ${sp.id}`).toBeNull()
      }

      if (sp.scenarioId === 'global-us-uk' || sp.scenarioId === 'academic-cv') {
        expect(sp.hasPhoto, `ATS blind scenario ${sp.scenarioId} (${sp.id}) must have hasPhoto=false`).toBe(false)
      }
    }

    // Preserves upgraded fg_01..fg_46 (replacing fg_35_cn_bilingual_pro with fg_35_cn_global_mnc)
    expect(ids.has('fg_26_cn_tech_senior')).toBe(true)
    expect(ids.has('fg_25_cn_campus_pro')).toBe(true)
    expect(ids.has('fg_35_cn_global_mnc')).toBe(true)
    expect(ids.has('fg_35_cn_bilingual_pro')).toBe(false)
  })

  it('covers all 22 Playbook scenarios (>=3 templates & >=3 distinct archetypes each), all 22 archetypes, 6 pure languages, and 1/2/3-page mixes', () => {
    const byScenario = new Map<string, Set<string>>()
    const byScenarioCount = new Map<string, number>()
    const byLang = new Map<string, number>()
    const byArch = new Map<string, number>()
    const byGroup = new Map<string, number>()
    const byIndustry = new Map<string, number>()
    const byStyle = new Map<string, number>()
    const byPages = new Map<number, number>()

    for (const sp of TEMPLATE_MANIFEST) {
      if (!byScenario.has(sp.scenarioId)) byScenario.set(sp.scenarioId, new Set())
      byScenario.get(sp.scenarioId)!.add(sp.archetype)
      byScenarioCount.set(sp.scenarioId, (byScenarioCount.get(sp.scenarioId) ?? 0) + 1)
      byLang.set(sp.lang, (byLang.get(sp.lang) ?? 0) + 1)
      byArch.set(sp.archetype, (byArch.get(sp.archetype) ?? 0) + 1)
      byGroup.set(sp.scenarioGroup, (byGroup.get(sp.scenarioGroup) ?? 0) + 1)
      byIndustry.set(sp.industry, (byIndustry.get(sp.industry) ?? 0) + 1)
      byStyle.set(sp.style, (byStyle.get(sp.style) ?? 0) + 1)
      byPages.set(sp.pages, (byPages.get(sp.pages) ?? 0) + 1)
    }

    for (const sc of RESUME_SCENARIOS) {
      expect(byScenarioCount.get(sc.id) ?? 0, `scenario ${sc.id} needs >= 3 templates`).toBeGreaterThanOrEqual(3)
      expect(byScenario.get(sc.id)?.size ?? 0, `scenario ${sc.id} needs >= 3 distinct archetypes`).toBeGreaterThanOrEqual(3)
    }

    for (const arch of ARCHETYPE_IDS) {
      expect(byArch.get(arch) ?? 0, `archetype ${arch} must be used`).toBeGreaterThanOrEqual(3)
    }

    expect(byLang.get('zh') ?? 0).toBeGreaterThanOrEqual(125)
    expect(byLang.get('en') ?? 0).toBeGreaterThanOrEqual(40)
    expect(byLang.get('ja') ?? 0).toBeGreaterThanOrEqual(8)
    expect(byLang.get('ko') ?? 0).toBeGreaterThanOrEqual(6)
    expect(byLang.get('de') ?? 0).toBeGreaterThanOrEqual(3)
    expect(byLang.get('fr') ?? 0).toBeGreaterThanOrEqual(3)

    for (const g of SCENARIO_AXIS_IDS) {
      const count =
        g === 'licensed-pro'
          ? (byGroup.get('licensed-pro') ?? 0) || (byScenarioCount.get('public-licensed') ?? 0)
          : (byGroup.get(g) ?? 0)
      expect(count, `group ${g}`).toBeGreaterThanOrEqual(6)
    }
    for (const ind of INDUSTRY_AXIS_IDS) expect(byIndustry.get(ind) ?? 0, `industry ${ind}`).toBeGreaterThanOrEqual(6)
    for (const st of STYLE_AXIS_IDS) expect(byStyle.get(st) ?? 0, `style ${st}`).toBeGreaterThanOrEqual(6)

    expect(byPages.get(2) ?? 0).toBeGreaterThanOrEqual(20)
    expect(byPages.get(3) ?? 0).toBeGreaterThanOrEqual(6)
  })
})
