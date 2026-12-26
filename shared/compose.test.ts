import { describe, expect, it } from 'vitest'
import { composeMasterResumeWithLineMap, composeResumeMd, SECTION_TITLE, skinHref } from './compose'

describe('shared/compose', () => {
  it('groups items by section, sorts by ord, and formats structured CVMD 1.0 multi-column blocks', () => {
    const md = composeResumeMd({
      title: '张三前端简历',
      headLine: '13800138000 | a@b.com',
      items: [
        { section: 'project', title: '项目 B', contentMd: '- 第二项', ord: 2 },
        { section: 'education', title: '清华大学', contentMd: '- 计算机系', ord: 0 },
        { section: 'project', title: '项目 A', contentMd: '- 第一项', ord: 1 },
      ],
    })
    expect(md).toContain('## 张三前端简历')
    expect(md).toContain('13800138000 | a@b.com')
    expect(md).toContain(`## ${SECTION_TITLE.education}`)
    expect(md).toContain(`## ${SECTION_TITLE.project}`)
    expect(md.indexOf('项目 A')).toBeLessThan(md.indexOf('项目 B'))
    expect(md).toContain('::: cols\n**清华大学**\n|||\n- 计算机系\n:::')
  })

  it('preserves and upgrades item contentMd when it already includes layout directives', () => {
    const raw = '::: start\n**自定义**\n:::\n2024\n::: end'
    const md = composeResumeMd({
      title: '测试',
      items: [{ section: 'internship', title: '某司', contentMd: raw }],
    })
    expect(md).toContain('**自定义** || 2024')
    expect(md).not.toContain('**某司**')
  })

  it('keeps skill/award/selfeval bullets full-width single-column without squishing into 2-column sidebars', () => {
    const md = composeResumeMd({
      title: '测试',
      items: [
        { section: 'skill', title: '专业技能', contentMd: '- React / TypeScript\n- Node.js' },
        { section: 'award', title: '奖项荣誉', contentMd: '- 国家奖学金' },
      ],
    })
    expect(md).toContain('## 专业技能\n- React / TypeScript')
    expect(md).not.toContain('::: start\n**专业技能**')
  })

  it('builds normalized skin stylesheet paths with or without cv- prefix', () => {
    expect(skinHref('cv-22')).toBe('/css/style_22.css')
    expect(skinHref('10front_end')).toBe('/css/style_10front_end.css')
  })

  it('produces exact 0-based itemLineRanges for split-view Master CV preview scrolling', () => {
    const { md, itemLineRanges } = composeMasterResumeWithLineMap({
      masterName: '我的大简历',
      headerMd: '# 陈知行\n:phone: 138-0000-0000',
      items: [
        { id: 'edu1', section: 'education', title: '浙江大学', period: '2017 - 2023', sort: 0 },
        { id: 'work1', section: 'work', title: '星云智联', period: '2024 - 至今', sort: 0 },
      ],
      variantsByItem: {
        edu1: [{ id: 'v1', label: '原始母本', kind: 'origin', contentMd: '- 硕士\n- 本科' }],
        work1: [
          { id: 'v2', label: '原始母本', kind: 'origin', contentMd: '- 架构负责' },
          { id: 'v3', label: '一页精简版', kind: 'branch', contentMd: '- 精简成果' },
        ],
      },
      mode: 'primary',
      selectedVariantByItem: { work1: 'v3' },
    })
    const lines = md.split('\n')
    expect(lines[itemLineRanges.edu1.startLine]).toContain('浙江大学')
    expect(lines[itemLineRanges.edu1.endLine]).toContain('本科')
    expect(lines[itemLineRanges.work1.startLine]).toContain('星云智联')
    expect(lines[itemLineRanges.work1.endLine]).toContain('精简成果')
  })
})
