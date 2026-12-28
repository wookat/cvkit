import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  buildScenarioPromptGuidance,
  FACTORY_QUALITY_GATES_BRIEF,
  getPersonaLabel,
  getScenarioById,
  getScenarioLabel,
  getVisiblePersonasForLocale,
  getVisibleScenariosForLocale,
  RESUME_SCENARIOS,
  SCENARIO_GROUPS,
  SPECIAL_PERSONAS,
} from './resumeScenarios'
import { buildRegionNormDirective, defaultTemplateIdForLocale } from './localeRegion'

describe('shared/resumeScenarios (4-axis composable taxonomy & Playbooks parity)', () => {
  it('covers all 22 scenarios across 5 groups and 8 orthogonal special personas with unique IDs', () => {
    expect(SCENARIO_GROUPS).toHaveLength(5)
    expect(RESUME_SCENARIOS).toHaveLength(22)
    expect(SPECIAL_PERSONAS).toHaveLength(8)

    const scenarioIds = new Set(RESUME_SCENARIOS.map(s => s.id))
    expect(scenarioIds.size).toBe(22)

    const personaIds = new Set(SPECIAL_PERSONAS.map(p => p.id))
    expect(personaIds.size).toBe(8)

    // Kaoyan, Baoyan, PhD apply, and Academic CV are strictly separated
    expect(getScenarioById('academic-kaoyan')?.label).toContain('考研复试')
    expect(getScenarioById('academic-baoyan')?.label).toContain('保研')
    expect(getScenarioById('academic-phd-apply')?.label).toContain('申博')
    expect(getScenarioById('academic-cv')?.label).toContain('学术 CV')
  })

  it('generates composed prompt guidance combining scenario rules and special persona modifiers', () => {
    const g = buildScenarioPromptGuidance('academic-kaoyan', ['cross-major', 'vocational'])
    expect(g).toContain('考研复试')
    expect(g).toContain('初试总分')
    expect(g).toContain('跨专业')
    expect(g).toContain('大专/高职/专升本')
    expect(FACTORY_QUALITY_GATES_BRIEF).toContain('[约 X%]')
  })

  it('ships every referenced Playbook file in both public/skills/cvkit and .agents/skills/cvkit', () => {
    const root = process.cwd()
    const requiredPlaybooks = new Set([
      ...RESUME_SCENARIOS.map(s => s.playbookFile),
      '09-personas-special.md',
      '10-industries-majors.md',
    ])
    expect(requiredPlaybooks.size).toBe(10)
    for (const file of requiredPlaybooks) {
      expect(existsSync(path.join(root, 'public', 'skills', 'cvkit', 'references', 'playbooks', file))).toBe(true)
      expect(existsSync(path.join(root, '.agents', 'skills', 'cvkit', 'references', 'playbooks', file))).toBe(true)
    }
    expect(existsSync(path.join(root, 'public', 'install.md'))).toBe(true)
    expect(existsSync(path.join(root, 'public', 'setup.ps1'))).toBe(true)
    expect(existsSync(path.join(root, 'public', 'setup.sh'))).toBe(true)
  })

  it('regionalizes visible scenarios, personas, templates, and AI directives by locale & region', () => {
    // Mainland China keeps all 22 scenarios & 8 personas
    expect(getVisibleScenariosForLocale('zh', 'cn')).toHaveLength(22)
    expect(getVisiblePersonasForLocale('zh')).toHaveLength(8)

    // International English hides China-domestic exams & personas and prioritizes US/UK ATS
    const enScenarios = getVisibleScenariosForLocale('en', 'na')
    const enIds = enScenarios.map(s => s.id)
    expect(enIds[0]).toBe('global-us-uk')
    expect(enIds).not.toContain('academic-kaoyan')
    expect(enIds).not.toContain('academic-baoyan')
    expect(enIds).not.toContain('public-civil')
    expect(enIds).not.toContain('public-soe-bank')
    expect(enIds).not.toContain('campus-mgmt-trainee')

    const enPersonas = getVisiblePersonasForLocale('en').map(p => p.id)
    expect(enPersonas).not.toContain('elite-school')
    expect(enPersonas).not.toContain('vocational')
    expect(enPersonas).not.toContain('returnee')
    expect(enPersonas).toContain('return-to-work')
    expect(enPersonas).toContain('veteran')

    // Japan prioritizes Rirekisho / Shokumu in native Japanese
    const jaScenarios = getVisibleScenariosForLocale('ja', 'jp')
    expect(jaScenarios[0].id).toBe('global-japan')
    expect(getScenarioLabel(jaScenarios[0], 'ja')).toContain('履歴書')
    expect(getPersonaLabel(SPECIAL_PERSONAS[4], 'en')).toBe('Career Returner')

    // Germany & France prioritize EU DIN A4 / GDPR
    expect(getVisibleScenariosForLocale('de', 'eu')[0].id).toBe('global-eu-apac')
    expect(getVisibleScenariosForLocale('fr', 'eu')[0].id).toBe('global-eu-apac')

    // Regional template fallbacks & AI directives match locale
    expect(defaultTemplateIdForLocale('en')).toBe('fg_01_ivy_classic')
    expect(defaultTemplateIdForLocale('ja')).toBe('fg_181_ja_shokumu_swe')
    expect(defaultTemplateIdForLocale('de')).toBe('fg_196_de_software_eng')
    expect(defaultTemplateIdForLocale('zh')).toBe('fg_26_cn_tech_senior')
    expect(buildRegionNormDirective('en', 'na')).toContain('US Letter')
    expect(buildRegionNormDirective('en', 'uk-au')).toContain('A4')
    expect(buildRegionNormDirective('ja', 'jp')).toContain('Japanese')
  })
})
