// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { createResumePaper } from './renderContract'
import { buildPrintHtml } from './useResumeExport'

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
    expect(html).toContain('由 简记 NoteCV 制作 · codecv.zalize.com')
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
})
