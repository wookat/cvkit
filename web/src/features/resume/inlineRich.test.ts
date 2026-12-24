// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { serializeEditableDomToMd } from './canvasEdit'
import { inlineMdToHtml, sanitizePastedPlainText } from './InlineRichInput'

describe('web/src/features/resume/InlineRichInput syntax-free codec (Review Focus #2)', () => {
  it('renders inline bold, code, and links to real HTML and round-trips cleanly back to Markdown', () => {
    const md = '优化核心性能 **45%**，使用 `React 19` 并开源至 [GitHub](https://github.com/cvkit)'
    const html = inlineMdToHtml(md)
    expect(html).toContain('<strong>45%</strong>')
    expect(html).toContain('<code')
    expect(html).toContain('React 19')
    expect(html).not.toContain('**')

    const el = document.createElement('div')
    el.innerHTML = html
    expect(serializeEditableDomToMd(el)).toBe(md)
  })

  it('strips dangerous HTML tags while preserving legitimate <50ms, >10k and C++ generics on paste', () => {
    const pasted = '<script>alert(1)</script><b>优化延迟</b> <50ms 且 QPS >10k，使用 std::vector<int>\r\n第二行内容   多余空格'
    const clean = sanitizePastedPlainText(pasted)
    expect(clean).not.toContain('<script>')
    expect(clean).not.toContain('<b>')
    expect(clean).not.toContain('\n')
    expect(clean).toContain('优化延迟 <50ms 且 QPS >10k')
    expect(clean).toContain('std::vector<int>')
    expect(clean).toContain('第二行内容')
  })
})
