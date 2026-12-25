import { describe, expect, it } from 'vitest'
import {
  defaultColumnAligns,
  defaultColumnWidths,
  getColumnPresets,
  rebalanceColumnWidths,
  resolveColumnWidths,
} from './columnRatios'
import {
  deleteSectionInMarkdown,
  moveSectionInMarkdown,
  parseMarkdownToBlocks,
  serializeBlocksToMarkdown,
} from './resumeBlocks'
import {
  parseSimpleFlexBlock,
  serializeSimpleFlexBlock,
  setFlexBlockDistribution,
} from '../web/src/features/resume/canvasLayoutEdit'

describe('columnRatios & multi-column persistence', () => {
  it('provides summing-to-100 presets for 2, 3, 4, 5, and 6 columns and supports justify alignment', () => {
    for (const count of [2, 3, 4, 5, 6]) {
      const presets = getColumnPresets(count)
      expect(presets.length).toBeGreaterThanOrEqual(2)
      for (const p of presets) {
        expect(p.widths).toHaveLength(count)
        expect(p.widths.reduce((a, b) => a + b, 0)).toBe(100)
      }
      expect(defaultColumnWidths(count).reduce((a, b) => a + b, 0)).toBe(100)
      expect(defaultColumnAligns(count)).toHaveLength(count)
    }

    const md5 = `## 基本信息\n{20J 20J 20J 20J 20J} **姓名：林见微** || 党员 || 硕士 || 上海 || 随时到岗`
    const doc5 = parseMarkdownToBlocks(md5)
    const ent5 = doc5.sections[0].entries?.[0]
    expect(ent5?.layout).toBe('5col')
    expect(ent5?.cols).toHaveLength(5)
    expect(ent5?.colAligns).toEqual(['justify', 'justify', 'justify', 'justify', 'justify'])
    ent5!.dirty = true
    const out5 = serializeBlocksToMarkdown(doc5)
    expect(out5).toContain('{20J 20J 20J 20J 20J}')
  })

  it('rebalances sibling columns cleanly while preserving sum = 100 and min 5%', () => {
    const next = rebalanceColumnWidths([46, 30, 24], 0, 60)
    expect(next[0]).toBe(60)
    expect(next.reduce((a, b) => a + b, 0)).toBe(100)
    expect(next.every(w => w >= 5 && w <= 90)).toBe(true)

    const extreme = rebalanceColumnWidths([50, 25, 25], 0, 99)
    expect(extreme[0]).toBe(90)
    expect(extreme.reduce((a, b) => a + b, 0)).toBe(100)
  })

  it('fills omitted widths cleanly in resolveColumnWidths and sums to 100', () => {
    expect(resolveColumnWidths([50, undefined, undefined], 3)).toEqual([50, 25, 25])
    expect(resolveColumnWidths([33, undefined, undefined], 3).reduce((a, b) => a + b, 0)).toBe(100)
    expect(resolveColumnWidths([undefined, undefined], 2)).toEqual([68, 32])

    // Escapes ::: or ``` typed inside a cell so parseSimpleFlexBlock never breaks
    const safeBlock = serializeSimpleFlexBlock({
      widths: [50, 50],
      aligns: ['left', 'right'],
      contents: ['::: injected', '```code'],
    })
    const reparsed = parseSimpleFlexBlock(safeBlock)
    expect(reparsed).not.toBeNull()
    expect(reparsed?.contents).toHaveLength(2)
  })

  it('parses and preserves custom colWidths and colAligns through resumeBlocks round-trip', () => {
    const md = `# Alex Chen

## Experience
::: start 50 left
**Stripe — Staff Engineer**
::: 25 center
San Francisco
::: 25 right
Jan 2022 – Present
::: end
- Led ledger pipeline at 42,000 TPS.`

    const doc = parseMarkdownToBlocks(md)
    expect(doc.sections).toHaveLength(1)
    expect(doc.sections[0].startLine).toBe(2)
    const entry = doc.sections[0].entries?.[0]
    expect(entry?.layout).toBe('3col')
    expect(entry?.colWidths).toEqual([50, 25, 25])
    expect(entry?.colAligns).toEqual(['left', 'center', 'right'])

    // Modify entry ratio & align -> serialize emits crisp CVMD 1.0 single-line ||
    entry!.colWidths = [60, 20, 20]
    entry!.colAligns = ['left', 'left', 'right']
    entry!.dirty = true
    const out = serializeBlocksToMarkdown(doc)
    expect(out).toContain('{60L 20L 20R} **Stripe — Staff Engineer** || San Francisco || Jan 2022 – Present')
  })

  it('updates entire flex block widths & aligns via setFlexBlockDistribution and parseSimpleFlexBlock', () => {
    const md = `## 实习经历
::: start 33 left
**字节跳动**
::: 34 center
前端实习生
::: 33 right
2024.06 - 2024.09
::: end`

    const updated = setFlexBlockDistribution(md, 2, [50, 30, 20], ['left', 'left', 'right'])
    expect(updated).toContain('::: start 50 left')
    expect(updated).toContain('::: 30 left')
    expect(updated).toContain('::: 20 right')

    const parsed = parseSimpleFlexBlock(updated.split('\n').slice(1).join('\n'))
    expect(parsed).toMatchObject({
      widths: [50, 30, 20],
      aligns: ['left', 'left', 'right'],
      contents: ['**字节跳动**', '前端实习生', '2024.06 - 2024.09'],
    })
    const serializedCvmd = serializeSimpleFlexBlock(parsed!)
    expect(parseSimpleFlexBlock(serializedCvmd)).toMatchObject({
      widths: [50, 30, 20],
      aligns: ['left', 'left', 'right'],
      contents: ['**字节跳动**', '前端实习生', '2024.06 - 2024.09'],
    })
  })

  it('moves and deletes sections losslessly via moveSectionInMarkdown and deleteSectionInMarkdown', () => {
    const md = `# Alex Chen

## Summary
Staff SWE.

## Skills
- TypeScript

## Education
UC Berkeley`

    const moved = moveSectionInMarkdown(md, 2, -1)
    const docMoved = parseMarkdownToBlocks(moved)
    expect(docMoved.sections.map(s => s.title)).toEqual(['Summary', 'Education', 'Skills'])

    const deleted = deleteSectionInMarkdown(moved, 0)
    const docDel = parseMarkdownToBlocks(deleted)
    expect(docDel.sections.map(s => s.title)).toEqual(['Education', 'Skills'])
  })
})
