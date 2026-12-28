// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { markdownToHTML } from '../../../../shared/mth'
import { convertResumeDOM } from '../../../../shared/mth/render'
import {
  applyCanvasLineEdit,
  applyInlineFormatInElement,
  deleteCanvasEmptyLine,
  duplicateCanvasLine,
  insertCanvasLineAfter,
  moveCanvasBlock,
  serializeEditableDomToMd,
  splitCanvasLineAtCaret,
  stripCanvasEditorAttrs,
} from './canvasEdit'
import { getAdjacentFlexColLine, swapFlexColumn } from './canvasLayoutEdit'
import { unwrapDirectives, writebackStandardMd } from './ContentEditor'

describe('Task 1: opt-in line sourceMap & bidirectional canvas DOM <-> Markdown codec', () => {
  const sampleMd = [
    '::: headStart',
    '::: start',
    '![个人头像](/images/avatar-placeholder.svg)',
    ':::',
    '### 林知远 &nbsp;&nbsp; Web前端开发工程师',
    'icon:vuejs Vue 贡献者 / [个人博客](https://example.com)',
    '::: end',
    '::: headEnd',
    '',
    '## 专业技能',
    '- **技术栈**：`React` `TypeScript`',
    '- 项目职责：',
    '  - 负责核心引擎研发',
    '  - 推动性能提升 50%',
    '',
    '> 座右铭：持续交付价值',
    '',
    '| 维度 | 水平 |',
    '| --- | --- |',
    '| 前端 | 精通 |',
  ].join('\n')

  it('emits ZERO data-md-line by default, and exact 0-based line indices when sourceMap: true', () => {
    const plain = convertResumeDOM(sampleMd, document)
    expect(plain.querySelector('[data-md-line]')).toBeNull()

    const mapped = convertResumeDOM(sampleMd, document, { sourceMap: true })
    // Line 4: ### 林知远 ...
    const h3 = mapped.querySelector('h3[data-md-line="4"]')
    expect(h3).not.toBeNull()
    expect(h3?.textContent).toContain('林知远')

    // Line 5: icon:vuejs ...
    const pIcon = mapped.querySelector('p[data-md-line="5"]')
    expect(pIcon).not.toBeNull()
    expect(pIcon?.querySelector('.icon-vuejs')).not.toBeNull()

    // Line 9: ## 专业技能
    const h2 = mapped.querySelector('h2[data-md-line="9"]')
    expect(h2?.textContent).toBe('专业技能')

    // Line 10: leaf bullet item
    const li10 = mapped.querySelector('li[data-md-line="10"]')
    expect(li10).not.toBeNull()
    expect(li10?.textContent).toContain('技术栈')

    // Line 11: parent bullet item with nested children -> wrapped in span[data-md-line="11"], NOT containing child ul!
    const parentSpan = mapped.querySelector('span[data-md-line="11"]')
    expect(parentSpan).not.toBeNull()
    expect(parentSpan?.querySelector('ul')).toBeNull()
    expect(mapped.querySelector('li[data-md-line="12"]')?.textContent).toContain('负责核心引擎研发')
    expect(mapped.querySelector('li[data-md-line="13"]')?.textContent).toContain('推动性能提升 50%')

    // Line 15: blockquote
    expect(mapped.querySelector('blockquote[data-md-line="15"]')?.textContent).toContain('持续交付价值')

    // Line 17 & 19: table header & body cells with data-md-col
    expect(mapped.querySelector('th[data-md-line="17"][data-md-col="1"]')?.textContent?.trim()).toBe('水平')
    expect(mapped.querySelector('td[data-md-line="19"][data-md-col="0"]')?.textContent?.trim()).toBe('前端')
    expect(mapped.querySelector('td[data-md-line="19"][data-md-col="1"]')?.textContent?.trim()).toBe('精通')
  })

  it('serializes edited DOM back to cvkit Markdown while preserving icons, bold, code, links, and font marks', () => {
    const el = document.createElement('p')
    el.innerHTML =
      '<i class="iconfont icon-bytedance"></i><strong>字节跳动</strong> · <i>前端</i> · <code class="single-code">TypeScript</code> · <a href="https://github.com/wookat">GitHub</a> · <span class="font-bg" style="background:#ffdc63">核心</span> · <span style="color:#0072e5">亮点</span>'
    expect(serializeEditableDomToMd(el)).toBe(
      ':bytedance: **字节跳动** · *前端* · `TypeScript` · [GitHub](https://github.com/wookat) · ==核心==(#ffdc63) · [亮点]{#0072e5}',
    )

    // Real markdownToHTML round-trip with inline SVG <i class="cv-ic iconfont icon-...">
    const rendered = document.createElement('div')
    rendered.innerHTML = markdownToHTML(':github: **项目架构** · :email: hello@cvkit.dev')
    const p = rendered.querySelector('p') as HTMLElement
    expect(p).toBeTruthy()
    expect(p.querySelector('i.iconfont.icon-github svg')).toBeTruthy()
    expect(serializeEditableDomToMd(p)).toBe(':github: **项目架构** · :email: hello@cvkit.dev')
  })

  it('applies single-line edits preserving heading/list/quote/table prefixes and protects ::: directives', () => {
    // Heading prefix preserved
    const r1 = applyCanvasLineEdit(sampleMd, 9, '核心技能与架构')
    expect(r1.split('\n')[9]).toBe('## 核心技能与架构')

    // Nested list indent & bullet prefix preserved
    const r2 = applyCanvasLineEdit(sampleMd, 12, '主导核心渲染引擎研发')
    expect(r2.split('\n')[12]).toBe('  - 主导核心渲染引擎研发')

    // Table column replacement preserves other columns
    const r3 = applyCanvasLineEdit(sampleMd, 19, '专家', 1)
    expect(r3.split('\n')[19]).toBe('| 前端 | 专家 |')

    // Directive lines are immutable from canvas line editor
    const rDir = applyCanvasLineEdit(sampleMd, 0, 'hacked')
    expect(rDir.split('\n')[0]).toBe('::: headStart')
  })

  it('inserts matching sibling lines on Enter and safely deletes empty lines on Backspace', () => {
    const ins1 = insertCanvasLineAfter(sampleMd, 12, '新增一条成果')
    expect(ins1.nextLineIdx).toBe(13)
    expect(ins1.md.split('\n')[13]).toBe('  - 新增一条成果')

    const insOrd = insertCanvasLineAfter('1. 第一项\n2. 第二项', 0, '插入项')
    expect(insOrd.nextLineIdx).toBe(1)
    expect(insOrd.md.split('\n')[1]).toBe('2. 插入项')

    const del1 = deleteCanvasEmptyLine(sampleMd, 12)
    expect(del1.md.split('\n')[12]).toBe('  - 推动性能提升 50%')
    expect(del1.focusLineIdx).toBe(11)

    // Never deletes ::: directive
    const delDir = deleteCanvasEmptyLine(sampleMd, 0)
    expect(delDir.md).toBe(sampleMd)
  })

  it('strips all editor attributes cleanly for pure PDF print HTML', () => {
    const mapped = convertResumeDOM('## 教育背景\n- 清华大学', document, { sourceMap: true })
    const h2 = mapped.querySelector('h2') as HTMLElement
    h2.setAttribute('contenteditable', 'true')
    h2.setAttribute('data-cv-editing', '1')
    const pureHtml = stripCanvasEditorAttrs(mapped)
    expect(pureHtml).not.toContain('data-md-line')
    expect(pureHtml).not.toContain('data-md-col')
    expect(pureHtml).not.toContain('contenteditable')
    expect(pureHtml).not.toContain('data-cv-editing')
    expect(pureHtml).toContain('<h2>教育背景</h2>')
  })

  it('toggles inline bold/code/highlight/link cleanly and blocks javascript: URLs', () => {
    const p = document.createElement('p')
    p.textContent = '负责渲染引擎开发'
    document.body.appendChild(p)
    const textNode = p.firstChild as Text
    const sel = window.getSelection()!
    const r = document.createRange()
    r.setStart(textNode, 2)
    r.setEnd(textNode, 6) // 渲染引擎
    sel.removeAllRanges()
    sel.addRange(r)

    expect(applyInlineFormatInElement(document, p, 'strong')).toBe(true)
    expect(serializeEditableDomToMd(p)).toBe('负责**渲染引擎**开发')

    // Toggle off bold
    expect(applyInlineFormatInElement(document, p, 'strong')).toBe(true)
    expect(serializeEditableDomToMd(p)).toBe('负责渲染引擎开发')

    // Re-select and test link + XSS rejection
    const nextText = p.childNodes[1] as Text
    const r2 = document.createRange()
    r2.selectNodeContents(nextText)
    sel.removeAllRanges()
    sel.addRange(r2)
    expect(applyInlineFormatInElement(document, p, 'link', 'javascript:alert(1)')).toBe(false)
    expect(applyInlineFormatInElement(document, p, 'link', 'https://codecv.zalize.com')).toBe(true)
    expect(serializeEditableDomToMd(p)).toBe('负责[渲染引擎](https://codecv.zalize.com)开发')

    p.remove()
  })

  it('strips GFM autolink angle brackets and redundant blank lines in Standard MD writeback', () => {
    const raw = [
      '```cvdir',
      '::: headStart',
      '```',
      '',
      '',
      'icon:email <zhiyuan.lin@example.com>',
      '',
      '<https://github.com/linzy-dev>',
      '',
      '',
      '```cvdir',
      '::: headEnd',
      '```',
    ].join('\n')
    const unwrapped = unwrapDirectives(raw)
    expect(unwrapped).not.toContain('<zhiyuan.lin@example.com>')
    expect(unwrapped).toContain('icon:email zhiyuan.lin@example.com')
    expect(unwrapped).toContain('https://github.com/linzy-dev')
    expect(unwrapped).not.toMatch(/\n{3,}/)

    const out = writebackStandardMd('::: headStart\nicon:email zhiyuan.lin@example.com\n::: headEnd', raw)
    expect(out).not.toContain('<zhiyuan.lin@example.com>')
    expect(out).toContain('::: headStart')
    expect(out).toContain('::: headEnd')
  })

  it('moves bullets, paragraphs, and whole multi-column blocks up/down without crossing section boundaries', () => {
    const md = [
      '## Experience',
      '::: start 68 left',
      '**Stripe**',
      '::: 32 right',
      '2022 - Present',
      '::: end',
      '- Bullet A',
      '- Bullet B',
      '- Bullet C',
    ].join('\n')

    // Move Bullet B up -> swaps with Bullet A
    const up = moveCanvasBlock(md, 7, -1)
    expect(up.focusLineIdx).toBe(6)
    expect(up.md.split('\n')[6]).toBe('- Bullet B')
    expect(up.md.split('\n')[7]).toBe('- Bullet A')

    // Move Bullet B up again -> leaps cleanly OVER the whole ::: start ... ::: end block
    const overFlex = moveCanvasBlock(up.md, 6, -1)
    expect(overFlex.md.split('\n')[1]).toBe('- Bullet B')
    expect(overFlex.md.split('\n')[2]).toBe('::: start 68 left')

    // Cannot cross ## Experience heading
    const blocked = moveCanvasBlock(overFlex.md, 1, -1)
    expect(blocked.md).toBe(overFlex.md)

    // Move whole flex block down past Bullet A
    const flexDown = moveCanvasBlock(md, 2, 1)
    expect(flexDown.md.split('\n')[1]).toBe('- Bullet A')
    expect(flexDown.md.split('\n')[2]).toBe('::: start 68 left')
    expect(flexDown.focusLineIdx).toBe(3)
  })

  it('splits bullets truly at caret (empty tail on end-of-line Enter), duplicates lines, swaps flex columns, and jumps columns via Tab', () => {
    const splitMid = splitCanvasLineAtCaret('- Architected multi-region pipeline', 0, 'Architected', 'multi-region pipeline')
    expect(splitMid.md).toBe('- Architected\n- multi-region pipeline')
    expect(splitMid.nextLineIdx).toBe(1)

    const splitEnd = splitCanvasLineAtCaret('- Architected pipeline', 0, 'Architected pipeline', '')
    expect(splitEnd.md).toBe('- Architected pipeline\n- ')
    expect(splitEnd.nextLineIdx).toBe(1)
    expect(splitEnd.selectAll).toBe(false)

    // Empty bullet and empty ordered list item must render consistently in BOTH sourceMap:true and sourceMap:false (PDF/SSR)
    const mappedEmptyUl = convertResumeDOM(splitEnd.md, document, { sourceMap: true })
    expect(mappedEmptyUl.querySelector('li[data-md-line="1"]')).not.toBeNull()
    const pdfEmptyUl = markdownToHTML('- Architected pipeline\n- ')
    expect(pdfEmptyUl).toContain('<ul>')
    expect(pdfEmptyUl).not.toContain('- \n')
    const mappedEmptyOl = convertResumeDOM('1. First\n2. ', document, { sourceMap: true })
    expect(mappedEmptyOl.querySelector('li[data-md-line="1"]')).not.toBeNull()
    const pdfEmptyOl = markdownToHTML('1. First\n2. ')
    expect(pdfEmptyOl).toContain('<ol>')

    // Icon + link renders inside CSS white-space:nowrap wrapper with ZERO U+2060 pollution & lossless round-trip
    const iconLinkHtml = markdownToHTML('icon:linkedin [linkedin.com/in/alex](https://linkedin.com/in/alex)')
    expect(iconLinkHtml).toContain('class="cv-ic-grp"')
    expect(iconLinkHtml).toContain('white-space:nowrap')
    expect(iconLinkHtml).not.toContain('\u2060')
    expect(iconLinkHtml).not.toContain('&#8288;')
    const iconDiv = document.createElement('div')
    iconDiv.innerHTML = iconLinkHtml
    expect(serializeEditableDomToMd(iconDiv.querySelector('p')!)).toBe(
      ':linkedin: [linkedin.com/in/alex](https://linkedin.com/in/alex)',
    )

    // CVMD 1.0 single-line || canvas cell edit & Enter below row without tearing || syntax
    const singleRowMd = '{68L 32R} **字节跳动** || 2023.06 - 2024.09'
    const editedCell = applyCanvasLineEdit(singleRowMd, 0, '**腾讯科技**', undefined, 0)
    expect(editedCell).toBe('{68L 32R} **腾讯科技** || 2023.06 - 2024.09')
    const splitSingle = splitCanvasLineAtCaret(singleRowMd, 0, '**字节跳动**', '新描述行', 0)
    expect(splitSingle.md).toBe('{68L 32R} **字节跳动** || 2023.06 - 2024.09\n新描述行')
    expect(splitSingle.nextLineIdx).toBe(1)

    // Nested list subtree moves atomically; heading offset-0 Enter does not corrupt heading; avatar flex block does not duplicate avatar
    const nestedMd = '- Parent A\n  - Child A1\n- Parent B'
    const movedNested = moveCanvasBlock(nestedMd, 0, 1)
    expect(movedNested.md).toBe('- Parent B\n- Parent A\n  - Child A1')
    expect(splitCanvasLineAtCaret('## Experience', 0, '', 'Experience').md).toBe('## Experience')
    const avatarFlex = '::: start\n![个人头像](/images/avatar-placeholder.svg)\n:::\n# Alex\n::: end'
    const dupAvatar = duplicateCanvasLine(avatarFlex, 3)
    expect(dupAvatar.md.match(/个人头像/g)?.length).toBe(1)

    // getAdjacentFlexColLine skips empty columns cleanly
    const sparseFlex = '::: start\nLeft\n:::\n\n:::\nRight\n::: end'
    expect(getAdjacentFlexColLine(sparseFlex, 1, 1)).toBe(5)

    const dup = duplicateCanvasLine('- First\n- Second', 0)
    expect(dup.md).toBe('- First\n- First\n- Second')
    expect(dup.focusLineIdx).toBe(1)

    const flexMd = '::: start 60 left\n**Stripe**\n::: 40 right\n2022\n::: end'
    expect(getAdjacentFlexColLine(flexMd, 1, 1)).toBe(3)
    expect(getAdjacentFlexColLine(flexMd, 3, -1)).toBe(1)
    expect(getAdjacentFlexColLine(flexMd, 3, 1)).toBeNull()

    const swapped = swapFlexColumn(flexMd, 1, 1)
    expect(swapped.md).toContain('::: start 40 right\n2022\n::: 60 left\n**Stripe**')
    expect(swapped.focusLineIdx).toBe(3)

    // Sequential bold -> highlight -> code never leaves empty <strong></strong> wrappers
    const li = document.createElement('li')
    li.textContent = 'Architected pipeline'
    document.body.appendChild(li)
    const sel = window.getSelection()!
    const r = document.createRange()
    r.setStart(li.firstChild!, 0)
    r.setEnd(li.firstChild!, 11)
    sel.removeAllRanges()
    sel.addRange(r)
    expect(applyInlineFormatInElement(document, li, 'strong')).toBe(true)
    expect(applyInlineFormatInElement(document, li, 'highlight')).toBe(true)
    expect(applyInlineFormatInElement(document, li, 'code')).toBe(true)
    expect(li.innerHTML).not.toContain('<strong></strong>')
    li.remove()

    // Duplicating or moving a bullet inside a page-level 2-column sidebar container only affects that bullet, NEVER clones the entire resume!
    const sidebarPageMd = [
      '::: cols 32L 68R',
      '::: header',
      '# Alex Rivera',
      '### Skills',
      '- Go, Rust',
      ':::',
      '|||',
      '## Experience',
      '{70L 30R} **Stripe** || 2022 – Present',
      '- Built payment pipeline handling 40k TPS',
      '- Cut p99 latency by 52%',
      ':::',
    ].join('\n')
    const dupSidebarBullet = duplicateCanvasLine(sidebarPageMd, 9)
    expect(dupSidebarBullet.md.split('\n').length).toBe(sidebarPageMd.split('\n').length + 1)
    expect(dupSidebarBullet.md.match(/## Experience/g)?.length).toBe(1)

    const moveSidebarBullet = moveCanvasBlock(sidebarPageMd, 10, -1)
    expect(moveSidebarBullet.md.split('\n')[9]).toBe('- Cut p99 latency by 52%')
    expect(moveSidebarBullet.md.split('\n')[10]).toBe('- Built payment pipeline handling 40k TPS')
  })
})
