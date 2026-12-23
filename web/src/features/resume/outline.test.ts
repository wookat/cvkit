import { describe, expect, it } from 'vitest'
import { parseMarkdownOutline } from './outline'

describe('parseMarkdownOutline', () => {
  it('extracts H1 and H2 headings with exact 1-based line numbers and ignores fenced code blocks', () => {
    const md = [
      '# 林知远',
      '高级前端架构师 · 上海',
      '',
      '## 工作经历',
      '**星辰数据科技** | 2022 – 至今',
      '```md',
      '## 代码块内伪标题不应解析',
      '```',
      '',
      '## 代表项目',
      '- cvkit 精准简历引擎',
      '### 子项说明',
    ].join('\n')

    expect(parseMarkdownOutline(md)).toEqual([
      { id: 'L1', level: 1, title: '林知远', line: 1 },
      { id: 'L4', level: 2, title: '工作经历', line: 4 },
      { id: 'L10', level: 2, title: '代表项目', line: 10 },
      { id: 'L12', level: 3, title: '子项说明', line: 12 },
    ])
  })

  it('decodes HTML entities like &nbsp; and strips markdown links/formatting in headings', () => {
    const md = '### 小C &nbsp;&nbsp; Web前端开发工程师\n## **工作** &amp; 项目'
    expect(parseMarkdownOutline(md)).toEqual([
      { id: 'L1', level: 3, title: '小C Web前端开发工程师', line: 1 },
      { id: 'L2', level: 2, title: '工作 & 项目', line: 2 },
    ])
  })

  it('returns empty array for empty or whitespace-only markdown', () => {
    expect(parseMarkdownOutline('')).toEqual([])
    expect(parseMarkdownOutline('   \n\n  ')).toEqual([])
  })
})
