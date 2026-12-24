import { describe, expect, it } from 'vitest'
import { markdownToHTML } from './index'
import { renderInlineSvgIcon } from './icons'

const LEGACY_AND_GLOBAL_ICONS = [
  'email', 'mail', 'github', 'phone', 'business', 'alibaba', 'bytedance', 'user', 'location',
  'gitee', 'school', 'project', 'trophy', 'yuque', 'city', 'tencent', 'juejin', 'technology',
  'meituan', 'wechat', 'work', 'star', 'practice', 'link', 'home', 'fillstar', 'taobao',
  'profile', 'huawei', 'shunfeng', 'jingdong', 'comment', 'man', 'vuejs', 'like_fill', 'book1',
  'huadongshifan', 'zhejiangdaxue', 'qinghuadaxue', 'beijingdaxue', 'shanghaijiaotongdaxue',
  'tsinghua', 'beijingliguangdaxue', 'fudan', 'xiaohongshu', 'linkedin', 'application', 'douyin',
  'globe', 'scholar', 'orcid', 'calendar', 'award', 'code', 'layers', 'spark',
] as const

describe('shared/mth/icons self-owned inline SVG engine', () => {
  it('renders crisp currentColor SVG glyphs for all 48 legacy icons and new international icons', () => {
    for (const name of LEGACY_AND_GLOBAL_ICONS) {
      const svg = renderInlineSvgIcon(name)
      expect(svg, `missing svg for ${name}`).toContain('<svg')
      expect(svg).toContain('viewBox="0 0 24 24"')
      expect(svg).toContain('currentColor')
    }
    expect(renderInlineSvgIcon('unknown_future_icon')).toContain('<svg')
  })

  it('embeds inline SVG safely inside markdownToHTML without external iconfont dependencies', () => {
    const html = markdownToHTML('icon:phone 138-0000-0000 | icon:email a@b.com | icon:linkedin /in/alex')
    expect(html).toContain('class="cv-ic iconfont icon-phone"')
    expect(html).toContain('class="cv-ic iconfont icon-email"')
    expect(html).toContain('class="cv-ic iconfont icon-linkedin"')
    expect(html).toContain('<svg')
    expect(html).not.toContain('<i></i>')
  })
})
