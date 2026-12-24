import { describe, expect, it } from 'vitest'
import {
  computeNextFitStep,
  createDraftWithQuotaFallback,
  hydrateSelections,
  isCloudQuotaError,
  shouldAutoCompose,
} from './editorSelection'

describe('editorSelection & iterative page fitting', () => {
  it('waits for variants before hydrating saved selections so contentMd is never wiped to empty', () => {
    const refs = [{ itemId: 'i1', variantId: 'v1', ord: 0 }]
    const items = [{ id: 'i1', section: 'project', title: 'P1' }]
    // Variants not loaded yet -> returns null (do NOT lock hydratedKey!)
    expect(hydrateSelections(refs, items, {})).toBeNull()
    // Variants loaded -> hydrates with real contentMd
    const hydrated = hydrateSelections(refs, items, { i1: [{ id: 'v1', label: '默认', contentMd: '- 完整内容' }] })
    expect(hydrated).toEqual([
      { itemId: 'i1', variantId: 'v1', ord: 0, contentMd: '- 完整内容', section: 'project', title: 'P1' },
    ])
  })
  it('auto-composes only on fresh resumes without manual/AI edits', () => {
    expect(shouldAutoCompose({ isExistingResume: false, hasManualEdit: false })).toBe(true)
    expect(shouldAutoCompose({ isExistingResume: true, hasManualEdit: false })).toBe(false)
    expect(shouldAutoCompose({ isExistingResume: false, hasManualEdit: true })).toBe(false)
    expect(shouldAutoCompose({ isExistingResume: true, hasManualEdit: true })).toBe(false)
  })

  it('steps fontSize and lineHeight down toward floors (10.5px / 1.2) and marks exhausted once both hit floor', () => {
    let fontSize = 14
    let lineHeight = 1.5
    let exhausted = false

    for (let i = 0; i < 12; i++) {
      const next = computeNextFitStep({
        fontSize,
        lineHeight,
        contentHeightPx: 1450,
        targetHeightPx: 1123,
      })
      expect(next.fontSize).toBeGreaterThanOrEqual(10.5)
      expect(next.lineHeight).toBeGreaterThanOrEqual(1.2)
      fontSize = next.fontSize
      lineHeight = next.lineHeight
      exhausted = next.exhausted
      if (exhausted) break
    }
    expect(fontSize).toBe(10.5)
    expect(lineHeight).toBe(1.2)
    expect(exhausted).toBe(true)
  })

  it('makes smaller steps when overflow is small', () => {
    const step = computeNextFitStep({
      fontSize: 14,
      lineHeight: 1.5,
      contentHeightPx: 1160,
      targetHeightPx: 1123,
    })
    expect(step.fontSize).toBe(13.5)
    expect(step.lineHeight).toBe(1.45)
    expect(step.exhausted).toBe(false)
  })

  it('gracefully falls back to local draft when cloud quota is exceeded and rethrows unrelated errors', async () => {
    expect(isCloudQuotaError({ code: 'quota_exceeded', status: 403, message: '云端简历份数已达上限（3）' })).toBe(true)
    expect(isCloudQuotaError({ status: 500, message: 'Internal error' })).toBe(false)

    const fakeLocal = {
      id: 'local_r_fallback',
      masterId: null,
      templateId: 'fg_02_silicon_mono',
      title: 'Silicon Mono',
      targetPages: null,
      updatedAt: 1,
      storage: 'local' as const,
    }
    const res = await createDraftWithQuotaFallback({
      createCloudOrPrimary: async () => {
        throw Object.assign(new Error('云端简历份数已达上限（3），升级会员可建更多'), {
          code: 'quota_exceeded',
          status: 403,
        })
      },
      createLocalFallback: () => fakeLocal,
    })
    expect(res.fellBackToLocal).toBe(true)
    expect(res.resume.id).toBe('local_r_fallback')

    await expect(
      createDraftWithQuotaFallback({
        createCloudOrPrimary: async () => {
          throw Object.assign(new Error('Network offline'), { status: 503 })
        },
        createLocalFallback: () => fakeLocal,
      }),
    ).rejects.toThrow('Network offline')
  })
})
