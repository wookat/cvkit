import { describe, expect, it } from 'vitest'
import { computeMasterReadiness } from './masterReadiness'

describe('computeMasterReadiness', () => {
  it('returns empty state with score 0 when profile and items are both missing', () => {
    const res = computeMasterReadiness({
      hasProfileHeader: false,
      items: [],
      totalVariants: 0,
      derivedCount: 0,
    })
    expect(res.score).toBe(0)
    expect(res.level).toBe('empty')
  })

  it('returns building state when partially populated', () => {
    const res = computeMasterReadiness({
      hasProfileHeader: true,
      items: [{ id: '1', section: 'internship' }],
      totalVariants: 1,
      derivedCount: 0,
    })
    expect(res.score).toBeGreaterThanOrEqual(40)
    expect(res.score).toBeLessThan(75)
    expect(res.level).toBe('building')
  })

  it('reaches ready (100) when profile, multi-section items, branches, and derived resumes exist', () => {
    const res = computeMasterReadiness({
      hasProfileHeader: true,
      items: [
        { id: '1', section: 'internship' },
        { id: '2', section: 'project' },
        { id: '3', section: 'education' },
      ],
      totalVariants: 6,
      derivedCount: 2,
    })
    expect(res.score).toBe(100)
    expect(res.level).toBe('ready')
    expect(res.sectionCount).toBe(3)
  })
})
