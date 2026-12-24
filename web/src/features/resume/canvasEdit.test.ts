// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { markdownToHTML } from '../../../../shared/mth'
import { convertResumeDOM } from '../../../../shared/mth/render'
import {
  applyCanvasLineEdit,
  applyInlineFormatInElement,
  deleteCanvasEmptyLine,
  insertCanvasLineAfter,
  serializeEditableDomToMd,
  stripCanvasEditorAttrs,
} from './canvasEdit'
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
      'icon:bytedance **字节跳动** · *前端* · `TypeScript` · [GitHub](https://github.com/wookat) · !bg[核心](#ffdc63) · !c[亮点](#0072e5)',
    )

    // Real markdownToHTML round-trip with inline SVG <i class="cv-ic iconfont icon-...">
    const rendered = document.createElement('div')
    rendered.innerHTML = markdownToHTML('icon:github **项目架构** · icon:email hello@cvkit.dev')
    const p = rendered.querySelector('p') as HTMLElement
    expect(p).toBeTruthy()
    expect(p.querySelector('i.iconfont.icon-github svg')).toBeTruthy()
    expect(serializeEditableDomToMd(p)).toBe('icon:github **项目架构** · icon:email hello@cvkit.dev')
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
})
