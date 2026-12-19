import { describe, expect, it } from 'vitest'
import { parseMarkdownToMasterItems } from './mdImport'

describe('web/src/core/mdImport', () => {
  it('splits Chinese/English resume Markdown into structured master items and strips ::: directives', () => {
    const md = [
      '# 张三',
      '::: start',
      '前端工程师 | 13800000000',
      '::: end',
      '## 教育背景',
      '- 清华大学 计算机科学与技术 本科（2020-2024）',
      '## 实习经历',
      '::: start',
      '**字节跳动 · 前端实习生**',
      ':::',
      '- 负责核心编辑器性能优化，LCP 降低 45%',
      '::: end',
      '## 项目经历',
      '- **cvkit 简历平台**：支持 114 套皮肤与 MCP 闭环',
      '## 专业技能',
      '- TypeScript / React / Cloudflare Workers',
      '## 奖项荣誉',
      '- ACM 区域赛金牌',
    ].join('\n')

    const items = parseMarkdownToMasterItems(md)
    expect(items.length).toBeGreaterThanOrEqual(5)
    expect(items.find(i => i.section === 'education')?.contentMd).toContain('清华大学')
    expect(items.find(i => i.section === 'internship')?.contentMd).toContain('LCP 降低 45%')
    expect(items.find(i => i.section === 'project')?.contentMd).toContain('cvkit')
    expect(items.find(i => i.section === 'skill')?.contentMd).toContain('TypeScript')
    expect(items.find(i => i.section === 'award')?.contentMd).toContain('ACM')
    // Preamble before first ## (name & contact) must be preserved
    expect(items.some(i => i.contentMd.includes('张三') && i.contentMd.includes('13800000000'))).toBe(true)
    for (const it of items) {
      expect(it.contentMd).not.toMatch(/^\s*:::/m)
    }
  })

  it('handles plain text without ## headings as a single fallback item', () => {
    const items = parseMarkdownToMasterItems('熟悉 React、Node.js，三年全栈开发经验。')
    expect(items).toHaveLength(1)
    expect(items[0].section).toBe('other')
    expect(items[0].contentMd).toContain('三年全栈开发经验')
  })
})
