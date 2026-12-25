import { describe, expect, it } from 'vitest'
import {
  parseInlineTokens,
  parseMarkdownBlocks,
  sanitizeHref,
  stripMarkdownForPreview,
} from './RichMarkdown'

describe('RichMarkdown parser', () => {
  it('parses GFM pipe tables with alignments and escaped pipes', () => {
    const md = [
      '| 维度 | 得分 | 状态 |',
      '| :--- | :---: | ---: |',
      '| 关键词命中 | **88%** | `通过` |',
      '| 指标 \\| 量化 | 92% | ==优秀== |',
    ].join('\n')
    const blocks = parseMarkdownBlocks(md)
    expect(blocks).toHaveLength(1)
    expect(blocks[0]).toEqual({
      type: 'table',
      headers: ['维度', '得分', '状态'],
      aligns: ['left', 'center', 'right'],
      rows: [
        ['关键词命中', '**88%**', '`通过`'],
        ['指标 | 量化', '92%', '==优秀=='],
      ],
    })
  })

  it('parses closed and streaming unclosed fenced code blocks preserving indentation', () => {
    const md = '```ts\nfunction f() {\n  return 42\n}\n```\n\n~~~markdown\n## Streaming'
    const blocks = parseMarkdownBlocks(md)
    expect(blocks).toHaveLength(2)
    expect(blocks[0]).toEqual({
      type: 'code',
      lang: 'ts',
      code: 'function f() {\n  return 42\n}',
    })
    expect(blocks[1]).toEqual({
      type: 'code',
      lang: 'markdown',
      code: '## Streaming',
    })
  })

  it('parses blockquotes, headings, hr, nested lists, and task checkboxes', () => {
    const md = [
      '## 评估结论',
      '> 核心建议：',
      '> - [x] 量化 P99 延迟',
      '> - [ ] 补充压测规模',
      '---',
      '1. 第一步',
      '  - 子项 A',
      '  - 子项 B',
    ].join('\n')
    const blocks = parseMarkdownBlocks(md)
    expect(blocks.map(b => b.type)).toEqual(['heading', 'blockquote', 'hr', 'list'])
    const bq = blocks[1]
    expect(bq.type === 'blockquote' && bq.blocks.map(b => b.type)).toEqual(['paragraph', 'list'])
    const list = blocks[3]
    if (list.type === 'list') {
      expect(list.items).toHaveLength(3)
      expect(list.items[0]).toMatchObject({ ordered: true, indent: 0, text: '第一步' })
      expect(list.items[1]).toMatchObject({ ordered: false, indent: 1, text: '子项 A' })
    }
  })

  it('parses inline bold, italic, strike, nested code, highlight, cvmd icon, and safe links', () => {
    const tokens = parseInlineTokens(
      '支持 **粗体 `code`**、*斜体*、~~删除~~、==高亮==、:github:、`` `双反引号` `` 与 [官网](https://codecv.zalize.com)',
    )
    expect(tokens.some(t => t.type === 'bold')).toBe(true)
    expect(tokens.some(t => t.type === 'italic')).toBe(true)
    expect(tokens.some(t => t.type === 'strike')).toBe(true)
    expect(tokens.some(t => t.type === 'highlight')).toBe(true)
    expect(tokens.some(t => t.type === 'cvmd_icon' && t.name === 'github')).toBe(true)
    expect(tokens.some(t => t.type === 'code' && t.value === '`双反引号`')).toBe(true)
    expect(
      tokens.some(t => t.type === 'link' && t.href === 'https://codecv.zalize.com' && t.external === true),
    ).toBe(true)
  })

  it('blocks dangerous javascript:, data:, and protocol-relative // links and caps deep blockquotes', () => {
    expect(sanitizeHref('javascript:alert(1)')).toBeNull()
    expect(sanitizeHref('data:text/html,<h1>x</h1>')).toBeNull()
    expect(sanitizeHref('//evil.com/phish')).toBeNull()
    expect(sanitizeHref('/\\evil.com/phish')).toBeNull()
    expect(sanitizeHref('https://example.com')).toEqual({ href: 'https://example.com', external: true })
    expect(sanitizeHref('/docs/cvmd-syntax')).toEqual({ href: '/docs/cvmd-syntax', external: false })
    expect(sanitizeHref('mailto:hi@zalize.com')).toEqual({ href: 'mailto:hi@zalize.com', external: false })

    const tokens = parseInlineTokens('[点击](javascript:alert(1)) 与 [跳转](//evil.com)')
    expect(tokens.every(t => t.type !== 'link')).toBe(true)

    const nestedLinks = parseInlineTokens('[[内层](https://a.example)](https://b.example)')
    const outer = nestedLinks.find(t => t.type === 'link')
    expect(outer && outer.type === 'link' && outer.label.every(c => c.type !== 'link')).toBe(true)

    // Deeply nested blockquotes never overflow the call stack
    const deepQuote = `${'> '.repeat(200)}深层引用`
    expect(() => parseMarkdownBlocks(deepQuote)).not.toThrow()
  })

  it('strips markdown syntax cleanly for plain card previews', () => {
    expect(stripMarkdownForPreview('- 峰值 QPS 提升 **45%**，使用 `Redis` 与 [文档](https://a.b)')).toBe(
      '· 峰值 QPS 提升 45%，使用 Redis 与 文档',
    )
  })
})
