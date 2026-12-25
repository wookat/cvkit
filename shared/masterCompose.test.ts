import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { composeMasterResumeMd, pickNeutralPaperOpts, SECTION_TITLE } from './compose'
import { SECTION_KEYS } from './schemas'

describe('Master Resume Workbench shared contracts & composeMasterResumeMd', () => {
  it('expands SECTION_KEYS to 9 canonical sections including work and research', () => {
    expect(SECTION_KEYS).toEqual([
      'education',
      'work',
      'internship',
      'research',
      'project',
      'award',
      'skill',
      'selfeval',
      'other',
    ])
    expect(SECTION_TITLE.work).toBe('工作经历')
    expect(SECTION_TITLE.research).toBe('科研与学术')
  })

  it('wraps headerMd inside ::: header (without double wrapping) and falls back to # masterName', () => {
    const withPlainHeader = composeMasterResumeMd({
      masterName: '林见微的大简历',
      headerMd: '# 林见微\n:phone: 13800138000 | :email: hi@example.com',
      items: [],
      variantsByItem: {},
      mode: 'primary',
    })
    expect(withPlainHeader).toContain('::: header\n# 林见微\n:phone: 13800138000 | :email: hi@example.com\n:::')

    const withWrappedHeader = composeMasterResumeMd({
      masterName: '林见微的大简历',
      headerMd: '::: header\n# 林见微\n:::',
      items: [],
      variantsByItem: {},
      mode: 'primary',
    })
    expect(withWrappedHeader.match(/::: header/g)?.length).toBe(1)

    const fallbackHeader = composeMasterResumeMd({
      masterName: '我的大简历',
      headerMd: '',
      items: [],
      variantsByItem: {},
      mode: 'primary',
    })
    expect(fallbackHeader).toContain('# 我的大简历')
  })

  it('orders sections canonically, renders period multi-column rows, and picks selected > origin > first in primary mode', () => {
    const md = composeMasterResumeMd({
      masterName: '林见微的大简历',
      headerMd: '# 林见微',
      items: [
        { id: 'i_proj', section: 'project', title: '分布式索引引擎', period: '2024.06 - 2024.12', sort: 0 },
        { id: 'i_work', section: 'work', title: '字节跳动 · 高级研发', period: '2023.07 - 至今', sort: 0 },
        { id: 'i_edu', section: 'education', title: '浙江大学 · 计算机科学', period: '2019.09 - 2023.06', sort: 0 },
        { id: 'i_res', section: 'research', title: 'ACL 2024 一作论文', period: '2022.09 - 2023.05', sort: 0 },
      ],
      variantsByItem: {
        i_edu: [{ id: 'v_e1', label: '默认', kind: 'origin', contentMd: '- GPA 3.92/4.0（前 3%）' }],
        i_work: [
          { id: 'v_w1', label: '原始口语', kind: 'origin', contentMd: '- 做了高并发网关优化' },
          { id: 'v_w2', label: '架构师版', kind: 'branch', contentMd: '- 主导百万 QPS 网关重构，P99 降低 **42%**' },
        ],
        i_res: [{ id: 'v_r1', label: '默认', kind: 'origin', contentMd: '- 提出稀疏注意力压缩算法' }],
        i_proj: [
          { id: 'v_p1', label: '通用版', kind: 'branch', contentMd: '- 构建检索服务' },
          { id: 'v_p2', label: '原始母本', kind: 'origin', contentMd: '- 原始详述版本：涵盖 LSM-Tree 与 Raft 选主' },
        ],
      },
      mode: 'primary',
      selectedVariantByItem: { i_work: 'v_w2' },
    })

    expect(md.indexOf('## 教育背景')).toBeLessThan(md.indexOf('## 工作经历'))
    expect(md.indexOf('## 工作经历')).toBeLessThan(md.indexOf('## 科研与学术'))
    expect(md.indexOf('## 科研与学术')).toBeLessThan(md.indexOf('## 项目经历'))
    expect(md).toContain('{72L 28R} **字节跳动 · 高级研发** || 2023.07 - 至今')
    expect(md).toContain('主导百万 QPS 网关重构')
    expect(md).not.toContain('做了高并发网关优化')
    expect(md).toContain('原始详述版本：涵盖 LSM-Tree')
    expect(md).not.toContain('构建检索服务')
  })

  it('expands all variants with branch/origin tags in all_branches mode', () => {
    const md = composeMasterResumeMd({
      masterName: '大简历',
      items: [{ id: 'i1', section: 'project', title: '推荐系统', period: '2024.01 - 2024.06', sort: 0 }],
      variantsByItem: {
        i1: [
          { id: 'v1', label: '原始详述', kind: 'origin', contentMd: '- 原始细节 A' },
          { id: 'v2', label: '算法岗版', kind: 'branch', contentMd: '- AUC 提升 **+2.1%**' },
        ],
      },
      mode: 'all_branches',
    })
    expect(md).toContain('[母本 · 原始详述]')
    expect(md).toContain('原始细节 A')
    expect(md).toContain('[分支 · 算法岗版]')
    expect(md).toContain('AUC 提升 **+2.1%**')
  })

  it('pickNeutralPaperOpts keeps only layout-neutral keys (paperSize, atsBlind, justify)', () => {
    const out = pickNeutralPaperOpts({
      color: '#111111',
      fontSize: 16,
      lineHeight: 1.8,
      marginY: 42,
      marginX: 48,
      paperSize: 'letter',
      atsBlind: true,
      justify: true,
      customCss: 'h2 { color: red; }',
    })
    expect(out).toEqual({
      paperSize: 'letter',
      atsBlind: true,
      justify: true,
    })
  })

  it('ships public/css/style_plain.css with zero !important and zero mm units', () => {
    const cssPath = resolve(process.cwd(), 'public/css/style_plain.css')
    expect(existsSync(cssPath)).toBe(true)
    const css = readFileSync(cssPath, 'utf8')
    expect(css.length).toBeGreaterThan(200)
    expect(css).not.toMatch(/!important/i)
    expect(css).not.toMatch(/\d+(?:\.\d+)?mm\b/i)
  })
})
