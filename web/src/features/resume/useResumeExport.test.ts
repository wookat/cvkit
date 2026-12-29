// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { createResumePaper } from './renderContract'
import {
  buildPrintHtml,
  buildStrictAtsExportPayload,
  linearizeCvmdForAts,
  resolveStrictAtsTemplateId,
  STRICT_ATS_CJK_TEMPLATE_ID,
  STRICT_ATS_WESTERN_TEMPLATE_ID,
} from './useResumeExport'

describe('useResumeExport print HTML & avatar normalization', () => {
  it('buildPrintHtml includes <base href>, absolute /common.css + skin + font stylesheets, and exact print color adjust', () => {
    const html = buildPrintHtml({
      origin: 'https://codecv.zalize.com',
      title: '张三 - 前端工程师',
      skinPath: '/css/style_22.css',
      bodyHtml: '<div class="markdown-transform-html jufe"><h2>教育背景</h2></div>',
      showBrand: true,
    })

    expect(html).toContain('<base href="https://codecv.zalize.com/">')
    expect(html).toContain('href="https://codecv.zalize.com/common.css"')
    expect(html).toContain('href="https://codecv.zalize.com/css/style_22.css"')
    expect(html).toContain('href="https://codecv.zalize.com/fonts/resume-fonts.css"')
    expect(html).not.toContain('iconfont.css')
    expect(html).toContain('print-color-adjust:exact')
    expect(html).toContain('@page{size:A4 portrait;margin:34px 0 34px 0}@page :first{margin:0 0 34px 0}')
    expect(html).toContain('break-after:avoid')
    expect(html).toContain('由 轻记简历 制作 · codecv.zalize.com')
    expect(html).not.toContain(':host{')
    expect(html).not.toContain('<script')

    const proHtml = buildPrintHtml({
      origin: 'https://codecv.zalize.com',
      title: 'Pro',
      skinPath: '/css/style_22.css',
      bodyHtml: '<div>ok</div>',
      showBrand: false,
    })
    expect(proHtml).not.toContain('由 cvkit 制作')
  })

  it('normalizes legacy seed avatar.jpg to /images/avatar-placeholder.svg in createResumePaper', () => {
    const paper = createResumePaper('## 个人简介', {
      avatar: { top: 20, left: 20, type: 'circle', url: 'avatar.jpg', width: 90 },
    })
    const img = paper.querySelector('img')
    expect(img).not.toBeNull()
    expect(img?.getAttribute('src')).toBe('/images/avatar-placeholder.svg')
  })

  it('buildPrintHtml emits @page running header & page-number rules when runningHeader is enabled', () => {
    const html = buildPrintHtml({
      origin: 'https://notecv.example.com',
      title: 'Ada Lovelace CV',
      skinPath: '/css/style_fg_11_latex_academic.css',
      bodyHtml: '<div class="markdown-transform-html jufe"><h1>Ada Lovelace</h1></div>',
      showBrand: false,
      paperSize: 'letter',
      runningHeader: {
        enabled: true,
        left: 'Ada Lovelace',
        right: 'Curriculum Vitae',
        hideFirstPage: true,
        pageNumbers: 'x-of-y',
      },
    })
    expect(html).toContain('@top-left{content:"Ada Lovelace"')
    expect(html).toContain('@top-right{content:"Curriculum Vitae"')
    expect(html).toContain('counter(page) " / " counter(pages)')
    expect(html).toContain('@page :first{margin:0 0 34px 0;@top-left{content:none}')
  })

  it('linearizeCvmdForAts strips ::: cols and legacy multi-column wrappers cleanly into strict single-column Markdown', () => {
    const sidebarMd = `::: cols
::: header
# Owen Gallagher
**Staff Full-Stack Engineer**
:email: owen@example.com

### Core Stack
- **Languages:** \`TypeScript\` \`Go\`

### Education
- **University of Washington** — B.S. CS
:::
|||
## Experience
{68L 32R} **Northstar Payments** · Staff SWE || Mar 2023 – Present
- Built unified checkout SDK lifting conversion **+4.8%**.
:::
`
    const linear = linearizeCvmdForAts(sidebarMd)
    expect(linear).not.toContain('::: cols')
    expect(linear).not.toContain('|||')
    expect(linear).toContain('::: header\n# Owen Gallagher')
    expect(linear).toContain('## Core Stack')
    expect(linear).toContain('## Education')
    expect(linear).toContain('## Experience')
    expect(linear).toContain('{68L 32R} **Northstar Payments** · Staff SWE || Mar 2023 – Present')

    const legacyCols = `::: start\nLeft block\n::: right\nRight block\n::: end\n`
    const linearLegacy = linearizeCvmdForAts(legacyCols)
    expect(linearLegacy).not.toContain('::: start')
    expect(linearLegacy).not.toContain('::: right')
    expect(linearLegacy).not.toContain('::: end')
    expect(linearLegacy).toContain('Left block')
    expect(linearLegacy).toContain('Right block')
  })

  it('buildStrictAtsExportPayload picks Western vs CJK strict linear skin, strips cols, drops customCss, and hides avatar', () => {
    expect(resolveStrictAtsTemplateId({ lang: 'en' }, '# Alex')).toBe(STRICT_ATS_WESTERN_TEMPLATE_ID)
    expect(resolveStrictAtsTemplateId({ lang: 'de' }, '# Anna')).toBe(STRICT_ATS_WESTERN_TEMPLATE_ID)
    expect(resolveStrictAtsTemplateId({ lang: 'zh' }, '# 陈明')).toBe(STRICT_ATS_CJK_TEMPLATE_ID)
    expect(resolveStrictAtsTemplateId({ lang: 'ja' }, '# 佐藤')).toBe(STRICT_ATS_CJK_TEMPLATE_ID)
    expect(resolveStrictAtsTemplateId(null, '# 陈明\n高级后端研发工程师，专注分布式存储、云原生架构与稳定性治理体系建设。')).toBe(
      STRICT_ATS_CJK_TEMPLATE_ID,
    )
    expect(resolveStrictAtsTemplateId(null, '# Alex Morgan\nStaff Software Engineer')).toBe(
      STRICT_ATS_WESTERN_TEMPLATE_ID,
    )

    const payload = buildStrictAtsExportPayload({
      md: '::: cols\n# Alex\n|||\n## Experience\n- Impact\n:::',
      meta: { lang: 'en', defaultPaper: 'letter', name: 'Sidebar SWE' },
      opts: {
        paperSize: 'letter',
        fontSize: 13,
        customCss: '.markdown-transform-html { background: red; }',
        avatar: { width: 90, shape: 'circle' },
      },
      title: 'Alex Morgan Resume',
    })
    expect(payload.templateId).toBe('fg_02_silicon_mono')
    expect(payload.name).toBe('Alex Morgan Resume-ats')
    expect(payload.photo).toBeUndefined()
    expect(payload.opts.atsBlind).toBe(true)
    expect(payload.opts.avatar?.hidden).toBe(true)
    expect(payload.opts.customCss).toBeUndefined()
    expect(payload.opts.paperSize).toBe('letter')
    expect(payload.md).not.toContain('::: cols')
    expect(payload.md).not.toContain('|||')
  })
})
