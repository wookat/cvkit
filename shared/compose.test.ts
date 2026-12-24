import { describe, expect, it } from 'vitest'
import { composeResumeMd, SECTION_TITLE, skinHref } from './compose'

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
})
