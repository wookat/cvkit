import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  buildScenarioPromptGuidance,
  FACTORY_QUALITY_GATES_BRIEF,
  getScenarioById,
  RESUME_SCENARIOS,
  SCENARIO_GROUPS,
  SPECIAL_PERSONAS,
} from './resumeScenarios'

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
})
