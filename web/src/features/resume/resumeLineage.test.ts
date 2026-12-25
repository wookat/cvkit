import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { MasterSummary, ResumeSummary } from '../../../../shared/types'
import { filterResumesByOrigin, isMasterDerivedResume, resolveMasterLabel } from './resumeLineage'

const MASTERS: MasterSummary[] = [
  { id: 'm_1', name: '林见微的大简历', createdAt: 1, updatedAt: 1 },
  { id: 'm_2', name: '科研学术母库', createdAt: 2, updatedAt: 2 },
]

const RESUMES: ResumeSummary[] = [
  {
    id: 'r_standalone_clean',
    masterId: null,
    originKind: 'standalone',
    templateId: '22',
    title: '模板直建简历',
    createdAt: 1,
    updatedAt: 1,
  },
  {
    id: 'r_standalone_legacy_stamped',
    masterId: 'm_1',
    originKind: 'standalone',
    templateId: '22',
    title: '历史误标 masterId 的独立简历',
    createdAt: 2,
    updatedAt: 2,
  },
  {
    id: 'r_derived_1',
    masterId: 'm_1',
    originKind: 'master_derived',
    templateId: 'fg_02_silicon_mono',
    title: '字节跳动高级前端定制版',
    targetJd: 'React + TypeScript',
    createdAt: 3,
    updatedAt: 3,
  },
  {
    id: 'r_derived_2',
    masterId: 'm_2',
    originKind: 'master_derived',
    templateId: 'fg_11_latex_academic',
    title: '海外 PhD 申请 CV',
    createdAt: 4,
    updatedAt: 4,
  },
]

describe('Resume master-lineage classification (Review Focus #2)', () => {
  it('only classifies resumes with originKind === master_derived AND non-empty masterId as master-derived', () => {
    expect(isMasterDerivedResume(RESUMES[0])).toBe(false)
    expect(isMasterDerivedResume(RESUMES[1])).toBe(false)
    expect(isMasterDerivedResume(RESUMES[2])).toBe(true)
    expect(isMasterDerivedResume(RESUMES[3])).toBe(true)
  })

  it('filters resumes cleanly by all / derived / standalone', () => {
    expect(filterResumesByOrigin(RESUMES, 'all').map(r => r.id)).toHaveLength(4)
    expect(filterResumesByOrigin(RESUMES, 'derived').map(r => r.id)).toEqual(['r_derived_1', 'r_derived_2'])
    expect(filterResumesByOrigin(RESUMES, 'standalone').map(r => r.id)).toEqual([
      'r_standalone_clean',
      'r_standalone_legacy_stamped',
    ])
  })

  it('resolves the human-readable source master name or fallback label', () => {
    expect(resolveMasterLabel(RESUMES[2], MASTERS)).toBe('林见微的大简历')
    expect(resolveMasterLabel(RESUMES[3], MASTERS)).toBe('科研学术母库')
    expect(resolveMasterLabel(RESUMES[1], MASTERS)).toBeNull()
  })

  it('guards Master Workbench UI regressions (I1 URL sync, I2 valid status tokens, I6 MasterLibrary passes master prop)', () => {
    const root = process.cwd()
    // I1: App.tsx must sync ?m= URL param when switching master inside /master
    const appSrc = readFileSync(resolve(root, 'web/src/App.tsx'), 'utf8')
    expect(appSrc).toMatch(/<MasterManagerPage[\s\S]*onSelectMaster=\{[^}]*navigate\(/)

    // I2: MasterAgentDock.tsx must not reference undefined --success-fg / --danger-fg / --danger-border / --danger-soft tokens
    const dockSrc = readFileSync(resolve(root, 'web/src/features/master/MasterAgentDock.tsx'), 'utf8')
    expect(dockSrc).not.toMatch(/var\(--(?:success-fg|danger-fg|danger-border|danger-soft)\)/)

    // I6: MasterLibrary.tsx must pass master prop into JdTailorPanel so local headerMd/defaultPaperOptsJson survive
    const libSrc = readFileSync(resolve(root, 'web/src/features/master/MasterLibrary.tsx'), 'utf8')
    expect(libSrc).toMatch(/<JdTailorPanel[\s\S]*master=/)
  })
})
