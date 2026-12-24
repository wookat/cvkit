// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { convertResumeDOM } from '../../../../shared/mth/render'
import { normalizeMd } from '../../core/serial/normalize'
import {
  addFlexColumnAfter,
  addTableColumnAfter,
  addTableRowAfter,
  inspectFlexContext,
  inspectTableContext,
  removeFlexColumn,
  removeTableColumn,
  removeTableRow,
  setFlexColumnStyle,
  setTableColumnAlign,
} from './canvasLayoutEdit'
import { INSERT_SNIPPETS, insertSnippetIntoMd } from './insertSnippets'

describe('Unified 3-mode syntax: HR, multi-column alignment, and GFM tables', () => {
  it('renders ---, ***, and ___ identically as <hr> without swallowing the next line, and canonicalizes to ---', () => {
    const md = ['***', '第一行文本', '___', '第二行文本', '---', '第三行文本'].join('\n')
    const dom = convertResumeDOM(md, document, { sourceMap: true })
    expect(dom.querySelectorAll('hr')).toHaveLength(3)
    expect(dom.textContent).not.toContain('*')
    expect(dom.textContent).toContain('第一行文本')
    expect(dom.textContent).toContain('第二行文本')
    expect(dom.textContent).toContain('第三行文本')
    expect(dom.querySelector('hr[data-md-line="0"]')).not.toBeNull()

    const canon = normalizeMd('***\n___\n- - -\n')
    expect(canon).toBe('---\n---\n---\n')
  })

  it('supports width + alignment on ::: start and ::: column directives across all combinations', () => {
    const md = [
      '::: start 34 left',
      '**字节跳动**',
      '::: 33 center',
      '后端开发工程师',
      '::: 33 right',
      '2022.06 - 2024.05',
      '::: end',
      '::: start left',
      '左列',
      '::: center',
      '中列',
      '::: right',
      '右列',
      '::: end',
    ].join('\n')

    const dom = convertResumeDOM(md, document, { sourceMap: true })
    const layouts = dom.querySelectorAll('.flex-layout')
    expect(layouts).toHaveLength(2)

    const items1 = layouts[0].querySelectorAll('.flex-layout-item')
    expect(items1).toHaveLength(3)
    expect(items1[0].getAttribute('style')).toContain('width:34%')
    expect(items1[0].getAttribute('style')).toContain('text-align:left')
    expect(items1[1].getAttribute('style')).toContain('width:33%')
    expect(items1[1].getAttribute('style')).toContain('text-align:center')
    expect(items1[2].getAttribute('style')).toContain('width:33%')
    expect(items1[2].getAttribute('style')).toContain('text-align:right')

    const items2 = layouts[1].querySelectorAll('.flex-layout-item')
    expect(items2).toHaveLength(3)
    expect(items2[1].getAttribute('style')).toContain('flex:1')
    expect(items2[1].getAttribute('style')).toContain('text-align:center')
    expect(items2[2].getAttribute('style')).toContain('text-align:right')
  })

  it('renders GFM tables with :--- / :---: / ---: alignment, no literal separator row, and inline markdown', () => {
    const md = [
      '| 公司 | 岗位 | 时间 |',
      '| :--- | :---: | ---: |',
      '| **字节跳动** | `后端开发` | 2022.06 - 2022.09 |',
    ].join('\n')

    const dom = convertResumeDOM(md, document, { sourceMap: true })
    const ths = dom.querySelectorAll('thead th')
    const tds = dom.querySelectorAll('tbody td')
    expect(ths).toHaveLength(3)
    expect(tds).toHaveLength(3)
    expect(dom.textContent).not.toContain(':---')
    expect(ths[0].getAttribute('style')).toContain('text-align:left')
    expect(ths[1].getAttribute('style')).toContain('text-align:center')
    expect(ths[2].getAttribute('style')).toContain('text-align:right')
    expect(tds[2].getAttribute('style')).toContain('text-align:right')
    expect(tds[0].querySelector('strong')?.textContent).toBe('字节跳动')
    expect(tds[1].querySelector('code')?.textContent).toBe('后端开发')
  })

  it('parses inline bold, code, and links inside > blockquotes cleanly', () => {
    const dom = convertResumeDOM('> **核心定位**：熟练掌握 `TypeScript` 与 [cvkit](https://codecv.zalize.com)', document)
    const bq = dom.querySelector('blockquote')
    expect(bq).not.toBeNull()
    expect(bq?.querySelector('strong')?.textContent).toBe('核心定位')
    expect(bq?.querySelector('code')?.textContent).toBe('TypeScript')
    expect(bq?.querySelector('a')?.getAttribute('href')).toBe('https://codecv.zalize.com')
    expect(bq?.textContent).not.toContain('**')
  })
})

describe('Multi-column flex & table canvas direct-editing operations', () => {
  const twoColMd = [
    '## 实习经历',
    '::: start',
    '**字节跳动**',
    ':::',
    '2022.06 - 2022.09',
    '::: end',
    '- 负责核心研发',
  ].join('\n')

  it('inspects multi-column context, adds a middle column, adjusts alignment/width, and removes columns cleanly', () => {
    const ctx = inspectFlexContext(twoColMd, 2)
    expect(ctx).not.toBeNull()
    expect(ctx?.columns).toHaveLength(2)
    expect(ctx?.activeColIdx).toBe(0)

    // Add column after col 0 -> becomes 3-col (Company | Role | Time) with left/center/right alignment!
    const added = addFlexColumnAfter(twoColMd, 2, '后端开发实习生')
    const ctx3 = inspectFlexContext(added.md, added.focusLineIdx)
    expect(ctx3?.columns).toHaveLength(3)
    expect(ctx3?.columns[0].align).toBe('left')
    expect(ctx3?.columns[1].align).toBe('center')
    expect(ctx3?.columns[2].align).toBe('right')
    expect(added.md.split('\n')[added.focusLineIdx]).toBe('后端开发实习生')

    // Change middle column to right-aligned 40%
    const styled = setFlexColumnStyle(added.md, added.focusLineIdx, { align: 'right', width: 40 })
    const ctxStyled = inspectFlexContext(styled, added.focusLineIdx)
    expect(ctxStyled?.columns[1].align).toBe('right')
    expect(ctxStyled?.columns[1].width).toBe(40)

    // Add 4th column
    const added4 = addFlexColumnAfter(styled, added.focusLineIdx, '北京')
    expect(inspectFlexContext(added4.md, added4.focusLineIdx)?.columns).toHaveLength(4)

    // Remove column cleanly
    const removed = removeFlexColumn(added.md, added.focusLineIdx)
    expect(inspectFlexContext(removed.md, 2)?.columns).toHaveLength(2)
  })

  it('edits GFM table columns, rows, and alignments cleanly', () => {
    const tbl = [
      '| 公司 | 岗位 |',
      '| :--- | ---: |',
      '| 字节跳动 | 后端开发 |',
    ].join('\n')

    const tctx = inspectTableContext(tbl, 2, 1)
    expect(tctx).not.toBeNull()
    expect(tctx?.colCount).toBe(2)
    expect(tctx?.alignments).toEqual(['left', 'right'])

    const aligned = setTableColumnAlign(tbl, 2, 1, 'center')
    expect(aligned.split('\n')[1]).toBe('| :--- | :---: |')

    const withCol = addTableColumnAfter(aligned, 2, 1)
    expect(withCol.md.split('\n')[0].split('|').length).toBe(5) // 3 cols
    expect(withCol.focusColIdx).toBe(2)

    const withRow = addTableRowAfter(withCol.md, 2)
    expect(withRow.md.split('\n')).toHaveLength(4)
    expect(withRow.focusLineIdx).toBe(3)

    const delRow = removeTableRow(withRow.md, 3)
    expect(delRow.md.split('\n')).toHaveLength(3)

    const delCol = removeTableColumn(withCol.md, 2, 2)
    expect(delCol.md.split('\n')[0].split('|').length).toBe(4) // back to 2 cols
  })

  it('inserts resume modules cleanly AFTER enclosing ::: end so multi-column blocks are never corrupted', () => {
    const internSnippet = INSERT_SNIPPETS.find(s => s.id === 'internship')!
    expect(internSnippet).toBeDefined()

    // Request insert while focused on line 2 (inside ::: start ... ::: end lines 1..5)
    const res = insertSnippetIntoMd(twoColMd, internSnippet, 2)
    const lines = res.md.split('\n')
    // Original block lines 1..5 remain completely intact!
    expect(lines[1]).toBe('::: start')
    expect(lines[5]).toBe('::: end')
    // Inserted block starts cleanly after line 5 in CVMD 1.0 single-line || syntax
    expect(res.md).toContain('{34L 33C 33R} **公司名称** || 岗位名称 || 2024.06 - 2024.09')
    expect(res.focusLineIdx).toBeGreaterThan(5)
    expect(lines[res.focusLineIdx]).not.toMatch(/^\s*:::/)

    // Request insert while cursor sits inside ::: header ... ::: -> jumps safely AFTER :::
    const cvmdHead = ['::: header', '# 林知远', ':::', '## 教育背景'].join('\n')
    const afterCvmdHead = insertSnippetIntoMd(cvmdHead, internSnippet, 1)
    expect(afterCvmdHead.md.split('\n').indexOf(':::')).toBeLessThan(afterCvmdHead.focusLineIdx)

    // Single-line || flex context supports setFlexColumnStyle, addFlexColumnAfter, removeFlexColumn
    const oneLine = '{68L 32R} **字节跳动** || 2023.06 - 2024.09'
    const ctx1 = inspectFlexContext(oneLine, 0, 1)
    expect(ctx1?.kind).toBe('single-line')
    expect(ctx1?.columns).toHaveLength(2)
    const added1 = addFlexColumnAfter(oneLine, 0, '前端实习生', 0)
    expect(added1.md).toContain('|| 前端实习生 ||')
    expect(added1.focusFlexColIdx).toBe(1)
    const styled1 = setFlexColumnStyle(added1.md, 0, { align: 'right', width: 40 }, 1)
    expect(inspectFlexContext(styled1, 0, 1)?.columns[1]).toMatchObject({ width: 40, align: 'right' })
    const removed1 = removeFlexColumn(styled1, 0, 1)
    expect(inspectFlexContext(removed1.md, 0, 0)?.columns).toHaveLength(2)

    // Request insert while cursor sits inside ::: headStart ... ::: headEnd -> jumps safely AFTER ::: headEnd
    const headMd = ['::: headStart', '# 林知远', '::: headEnd', '## 教育背景'].join('\n')
    const afterHead = insertSnippetIntoMd(headMd, internSnippet, 0)
    const headLines = afterHead.md.split('\n')
    expect(headLines.indexOf('::: headEnd')).toBeLessThan(afterHead.focusLineIdx)
  })
})
