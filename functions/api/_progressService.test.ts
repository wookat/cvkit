import { describe, expect, it } from 'vitest'
import {
  buildProgressSummary,
  normalizeProgressStage,
  sanitizeProgressLink,
} from './_progressService'

describe('functions/api/_progressService', () => {
  it('normalizes Chinese, English, and academic stage aliases cleanly into canonical PROGRESS_STAGES', () => {
    expect(normalizeProgressStage('已投递')).toBe('已投递')
    expect(normalizeProgressStage('Applied')).toBe('已投递')
    expect(normalizeProgressStage('outreach')).toBe('已投递')
    expect(normalizeProgressStage('Screening')).toBe('筛选中')
    expect(normalizeProgressStage('OA')).toBe('笔试')
    expect(normalizeProgressStage('online assessment')).toBe('笔试')
    expect(normalizeProgressStage('Round 1')).toBe('一面')
    expect(normalizeProgressStage('PI Interview')).toBe('一面')
    expect(normalizeProgressStage('Round 2')).toBe('二面')
    expect(normalizeProgressStage('Final Round')).toBe('三面')
    expect(normalizeProgressStage('Offer')).toBe('Offer')
    expect(normalizeProgressStage('Admitted')).toBe('Offer')
    expect(normalizeProgressStage('Rejected')).toBe('流程终止')
    expect(normalizeProgressStage('Closed')).toBe('流程终止')
    expect(normalizeProgressStage('拒信')).toBe('流程终止')
    expect(normalizeProgressStage('')).toBe('已投递')
  })

  it('sanitizes links to http/https only and computes funnel summary counts accurately', () => {
    expect(sanitizeProgressLink('https://jobs.stripe.com/123')).toBe('https://jobs.stripe.com/123')
    expect(sanitizeProgressLink('javascript:alert(1)')).toBe('')
    expect(sanitizeProgressLink('not-a-url')).toBe('')

    const sum = buildProgressSummary([
      { status: '已投递' },
      { status: '笔试' },
      { status: '一面' },
      { status: '二面' },
      { status: 'Offer' },
      { status: '流程终止' },
    ])
    expect(sum.total).toBe(6)
    expect(sum.interviewing).toBe(3)
    expect(sum.offer).toBe(1)
    expect(sum.closed).toBe(1)
    expect(sum.byStage['一面']).toBe(1)
  })
})
