// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { convertResumeDOM, fontMark } from '../../../../shared/mth/render'
import { markdownToHTML } from '../../../../shared/mth'
import {
  buildPaperExtraCss,
  createResumePaper,
  paperStyle,
  sanitizeCustomCss,
  scopeCustomCss,
  type TemplateSeed,
} from './renderContract'
import { sanitizeClientPaperOpts } from './paperOpts'
import { buildPrintHtml } from './useResumeExport'
import { skinHref } from './composer'
import catalog from '../templates/catalog.json'

const publicDir = resolve(process.cwd(), 'public')
const readSeed = (id: string): TemplateSeed =>
  JSON.parse(readFileSync(resolve(publicDir, `seeds/tpl/${id}.json`), 'utf8'))

describe('all 160 templates use the cvkit rendering contract', () => {
  it('keeps the full catalog including 46 original global & industry flagships', () => {
    expect(Object.keys(catalog)).toHaveLength(160)
    for (const id of [
      'fg_37_cn_mechanical_eng',
      'fg_38_cn_electrical_ic',
      'fg_39_cn_civil_arch',
      'fg_40_cn_grad_reexam',
      'fg_41_cn_law_legal',
      'fg_42_cn_accounting_cpa',
      'fg_43_cn_teacher_edu',
      'fg_44_cn_media_pr',
      'fg_45_cn_medical_nurse',
      'fg_46_cn_hr_admin',
    ]) {
      expect(id in catalog, `missing flagship ${id}`).toBe(true)
    }
  })
  for (const id of Object.keys(catalog)) {
    it(id, () => {
      const seed = readSeed(id)
      expect(existsSync(resolve(publicDir, skinHref(seed.slug || id).slice(1)))).toBe(true)
      const original = document.createElement('div')
      original.innerHTML = markdownToHTML(seed.content || '')
      const html = convertResumeDOM(seed.content || '')
      expect(html.querySelectorAll('h2')).toHaveLength(original.querySelectorAll('h2').length)
      const source = original.querySelector('.main-layout') || original
      const sectionCount = Array.from(source.children).filter(h => h.tagName === 'H2').length
      const target = html.querySelector('.main-layout') || html
      expect(target.querySelectorAll(':scope > .resume-module')).toHaveLength(sectionCount)
      expect(html.querySelectorAll('.head-layout')).toHaveLength(original.querySelectorAll('.head-layout').length)
      expect(html.querySelectorAll('.main-layout')).toHaveLength(original.querySelectorAll('.main-layout').length)
      expect(html.querySelectorAll('.flex-layout')).toHaveLength(original.querySelectorAll('.flex-layout').length)
      expect(paperStyle(seed)['--markdown-primary-color']).toBe(seed.primaryColor || '#000')
      expect(paperStyle(seed)['--markdown-primary-bg-color']).toBe(seed.primaryBgColor || '#333')
      expect(paperStyle(seed)['line-height']).toBe(`${seed.lineHeight || 25}px`)
      expect(seed.content || '').not.toMatch(
        /(?:[xX×]{3,}|20[xX]{2}|编不来|牛逼杯|马牛逼|巴拉巴拉|阿巴阿巴|扫地项目|看美女|自行发挥|http:\/\/https:\/\/)/i,
      )
    })
  }

  it('restores foreground marks and pills', () => {
    const html = convertResumeDOM('## !bg[教育背景](#ffdc63)\n!c[重点](#aabbcc)')
    expect(html.querySelector('.font-bg')?.textContent).toBe('教育背景')
    expect(html.querySelector('p span')?.getAttribute('style')).toBe('color:#aabbcc')
    expect(fontMark('ordinary')).toBe('ordinary')
  })

  it('does not place sections outside the main layout', () => {
    const html = convertResumeDOM('::: headStart\n# 姓名\n::: headEnd\n::: mainStart\n## 教育\n内容\n## 项目\n内容\n::: mainEnd')
    expect(html.querySelectorAll('.main-layout > .resume-module')).toHaveLength(2)
    expect(html.querySelector('.head-layout .resume-module')).toBeNull()
  })

  it('applies user overrides without losing foreground or default font', () => {
    const style = paperStyle(readSeed('14heading'), { color: '#0000ff', lineHeight: 1.4, fontSize: 16 })
    expect(style['--markdown-primary-bg-color']).toBe('#0000ff')
    expect(style['--markdown-primary-color']).toBe('#363434')
    expect(style['line-height']).toBe('1.4')
    expect(style['font-size']).toBe('16px')
    expect(style['font-family']).toContain('Noto Sans SC')
  })

  it('supports uploading, repositioning, resizing, reshaping, and hiding inline & floating avatars cleanly', () => {
    const seed22 = readSeed('22')
    const photo = 'data:image/jpeg;base64,AAAA'

    // 1. Inline Markdown avatar (template 22) adopts uploaded photo without mutating Markdown
    const pReplaced = createResumePaper(seed22.content || '', seed22, {}, photo)
    const imgReplaced = pReplaced.querySelector('img[data-cv-avatar="1"]')
    expect(imgReplaced?.getAttribute('src')).toBe(photo)
    expect(imgReplaced?.getAttribute('alt')).toBe('个人头像')

    // 2. Dragged/floating inline avatar detaches onto paper with exact left/top/width/shape and removes empty flex column
    const pFloat = createResumePaper(
      seed22.content || '',
      seed22,
      { avatar: { floating: true, left: 620, top: 36, width: 100, shape: 'circle' } },
      photo,
    )
    const imgFloat = pFloat.querySelector(':scope > img[data-cv-avatar="1"]') as HTMLImageElement | null
    expect(imgFloat).not.toBeNull()
    expect(imgFloat?.style.position).toBe('absolute')
    expect(imgFloat?.style.left).toBe('620px')
    expect(imgFloat?.style.top).toBe('36px')
    expect(imgFloat?.style.width).toBe('100px')
    expect(imgFloat?.style.height).toBe('100px')
    expect(imgFloat?.style.borderRadius).toBe('50%')
    expect(pFloat.querySelectorAll('.head-layout .flex-layout-item')).toHaveLength(2)

    // 3. Hidden avatar removes inline avatar cleanly
    const pHidden = createResumePaper(seed22.content || '', seed22, { avatar: { hidden: true } }, photo)
    expect(pHidden.querySelector('img[data-cv-avatar="1"]')).toBeNull()
    expect(pHidden.querySelector('img[alt="个人头像"]')).toBeNull()

    // 4. Adding photo on a template with NO seed.avatar and NO inline Markdown avatar appends a movable floating avatar
    const pNoDefault = createResumePaper('## 个人简介\n内容', { avatar: null }, {}, photo)
    const imgAdded = pNoDefault.querySelector(':scope > img[data-cv-avatar="1"]') as HTMLImageElement | null
    expect(imgAdded).not.toBeNull()
    expect(imgAdded?.getAttribute('src')).toBe(photo)
    expect(imgAdded?.style.position).toBe('absolute')

    // 5. Seed avatar with string top ('20') and radius type renders accurately
    const pRadius = createResumePaper('## 简介', {
      avatar: { top: '20' as unknown as number, left: 660, type: 'radius', url: '/images/avatar-placeholder.svg' },
    })
    const imgRadius = pRadius.querySelector('img[data-cv-avatar="1"]') as HTMLImageElement | null
    expect(imgRadius?.style.top).toBe('20px')
    expect(imgRadius?.style.borderRadius).toBe('10px')

    // 6. Client paper opts sanitizes valid & rejects invalid avatar config
    expect(
      sanitizeClientPaperOpts({
        avatar: { floating: true, left: 612.6, top: 44.2, width: 108, shape: 'round-square' },
      }),
    ).toEqual({
      avatar: { floating: true, left: 613, top: 44, width: 108, shape: 'round-square' },
    })
    expect(
      sanitizeClientPaperOpts({
        avatar: { left: -50, top: 9999, width: 12, shape: 'evil' },
      }),
    ).toEqual({})
  })

  it('applies US Letter dimensions and hides avatars non-destructively in atsBlind mode', () => {
    const seed = readSeed('fg_25_cn_campus_pro')
    const pLetter = createResumePaper(seed.content || '', seed, { paperSize: 'letter', atsBlind: true }, '')
    expect(pLetter.getAttribute('data-paper')).toBe('letter')
    expect(pLetter.style.getPropertyValue('--paper-width')).toBe('816px')
    expect(pLetter.style.getPropertyValue('--paper-height')).toBe('1056px')
    expect(pLetter.querySelector('img[alt="个人头像"]')).toBeNull()

    const pStandard = createResumePaper(seed.content || '', seed, { paperSize: 'a4', atsBlind: false }, '')
    expect(pStandard.getAttribute('data-paper')).toBe('a4')
    expect(pStandard.style.getPropertyValue('--paper-width')).toBe('794px')
    expect(pStandard.querySelector('img[data-cv-avatar="1"]')).not.toBeNull()
  })

  it('keeps uniform 4-side canvas border, uncropped cover thumbnails, and generous page margins on all 46 flagship skins', () => {
    // 1. PreviewPane must wrap the zoomed .re-render inside an outer w-fit border-[1.5px] frame so right/bottom borders are never covered by inner paper
    const previewSrc = readFileSync(resolve(process.cwd(), 'web/src/features/resume/PreviewPane.tsx'), 'utf8')
    expect(previewSrc).toContain('mx-auto relative w-fit border-[1.5px]')
    expect(previewSrc).not.toContain('re-render relative border-[1.5px]')

    // 2. All resume cover thumbnail grids must use object-contain (never object-cover) so US Letter covers never crop horizontal margins
    const thumbSrc = readFileSync(resolve(process.cwd(), 'web/src/components/ResumeThumb.tsx'), 'utf8')
    expect(thumbSrc).not.toContain('object-cover object-top')
    expect(thumbSrc).toContain('object-contain object-top')
    for (const rel of [
      'web/src/features/templates/TemplateGallery.tsx',
      'web/src/features/landing/Landing.tsx',
      'web/src/features/resume/EditorPage.tsx',
      'web/src/features/resume/ResumeList.tsx',
    ]) {
      const src = readFileSync(resolve(process.cwd(), rel), 'utf8')
      expect(src, `${rel} must use object-contain for cover thumbnails`).not.toContain('object-cover object-top')
      expect(
        src.includes('object-contain object-top') || src.includes('<ResumeThumb'),
        `${rel} should render cover thumbnails with object-contain object-top or <ResumeThumb>`,
      ).toBe(true)
    }

    // 3. All 46 flagship CSS skins must preserve generous horizontal (>= 46px) and vertical (>= 40px) page margins
    for (const id of Object.keys(catalog)) {
      if (!id.startsWith('fg_')) continue
      const css = readFileSync(resolve(publicDir, `css/style_${id}.css`), 'utf8')
      const block = css.match(/\.markdown-transform-html\s*\{([^}]+)\}/)?.[1] ?? ''
      const padMatch = block.match(/padding:\s*([^;]+);/)
      expect(padMatch, `missing padding on ${id}`).toBeTruthy()
      const nums = (padMatch?.[1] ?? '').match(/\d+/g)?.map(Number) ?? []
      if (css.includes('Executive Top Banner')) {
        expect(nums[2] ?? 0, `tight bottom padding on ${id}`).toBeGreaterThanOrEqual(40)
        const sidePad = css.match(/padding-left:\s*(\d+)px/)?.[1]
        expect(Number(sidePad), `tight side padding on ${id}`).toBeGreaterThanOrEqual(46)
      } else {
        expect(nums[0] ?? 0, `tight top padding on ${id}`).toBeGreaterThanOrEqual(40)
        expect(nums[1] ?? nums[0] ?? 0, `tight horizontal padding on ${id}`).toBeGreaterThanOrEqual(46)
      }
    }
  })

  it('supports 3-tier precision styling: margins, justify, elementStyles matrix, and security-scoped customCss across preview & print', () => {
    const seed = readSeed('fg_02_silicon_mono')
    const safe = sanitizeClientPaperOpts({
      marginY: 28,
      marginX: 36,
      letterSpacing: 0.4,
      paragraphGap: 6,
      moduleGap: 14,
      justify: true,
      elementStyles: {
        h2: { mt: 16, mb: 8, fs: 15.5, ls: 0.8 },
        li: { mt: 4 },
        evil: { mt: 99 },
      },
      customCss:
        '/* bypass */ @import url("https://evil.example/x.css"); h2 { letter-spacing: 0.08em; background: u/**/rl(https://evil.example/p); } body { color: #111; } </style><script>alert(1)</script>',
    })

    expect(safe.marginY).toBe(28)
    expect(safe.marginX).toBe(36)
    expect(safe.letterSpacing).toBe(0.4)
    expect(safe.paragraphGap).toBe(6)
    expect(safe.moduleGap).toBe(14)
    expect(safe.justify).toBe(true)
    expect(safe.elementStyles).toEqual({
      h2: { mt: 16, mb: 8, fs: 15.5, ls: 0.8 },
      li: { mt: 4 },
    })
    expect(safe.customCss).toBeTruthy()
    expect(safe.customCss).not.toContain('@import')
    expect(safe.customCss).not.toContain('</style')
    expect(safe.customCss).not.toContain('<script')

    const st = paperStyle(seed, safe)
    expect(st['padding-top']).toBe('28px')
    expect(st['padding-bottom']).toBe('28px')
    expect(st['padding-left']).toBe('36px')
    expect(st['padding-right']).toBe('36px')

    const extraCss = buildPaperExtraCss(safe)
    expect(extraCss).toContain('.markdown-transform-html.jufe{letter-spacing:0.4px}')
    expect(extraCss).toContain('.markdown-transform-html.jufe > p,.markdown-transform-html.jufe .resume-module > p,.markdown-transform-html.jufe li{margin-top:6px;margin-bottom:6px}')
    expect(extraCss).toContain('.markdown-transform-html.jufe .resume-module{margin-top:14px;margin-bottom:14px}')
    expect(extraCss).toContain('.markdown-transform-html.jufe .resume-module > h2{margin-top:0}')
    expect(extraCss).toContain('.markdown-transform-html.jufe p,.markdown-transform-html.jufe li{text-align:justify')
    expect(extraCss).toContain('.markdown-transform-html.jufe h2{margin-top:16px;margin-bottom:8px;font-size:15.5px;letter-spacing:0.8px}')
    expect(extraCss).toContain('.markdown-transform-html.jufe li{margin-top:4px}')
    expect(extraCss).toContain('.markdown-transform-html.jufe h2{letter-spacing:0.08em}')
    expect(extraCss).toContain('.markdown-transform-html.jufe{color:#111}')
    expect(extraCss).not.toContain('url(')
    expect(extraCss).not.toContain('evil.example')
    expect(extraCss).not.toContain('!important')

    expect(sanitizeCustomCss('  /* comment only */  ')).toBeUndefined()
    expect(scopeCustomCss('@media print { h2 { color: black; } }')).toContain(
      '@media print{.markdown-transform-html.jufe h2{color:black}}',
    )

    // Adversarial CSS hardening: unicode escape, image-set/src, unclosed /*, nested comments, unclosed quote, position:fixed, selector prefix bug
    const hostile = scopeCustomCss(`
      h1 { position: fixed; inset: 0; background-image: \\75 rl(https://evil.example/a); }
      h2 { background: image-set("https://evil.example/b" 1x); content: "unclosed; color: #111 /* }
      .markdown-transform-html-custom { color: green; }
      p { color: #222; }
    `)
    expect(hostile).not.toContain('fixed')
    expect(hostile).not.toContain('evil.example')
    expect(hostile).not.toContain('image-set')
    expect(hostile).not.toContain('/*')
    expect(hostile).not.toContain('*/')
    expect(hostile).not.toContain('unclosed')
    expect(hostile).toContain('.markdown-transform-html.jufe .markdown-transform-html-custom{color:green}')
    expect(hostile).toContain('.markdown-transform-html.jufe p{color:#222}')

    const printHtml = buildPrintHtml({
      origin: 'https://codecv.zalize.com',
      title: 'Test',
      skinPath: '/css/style_fg_02_silicon_mono.css',
      bodyHtml: '<div class="markdown-transform-html jufe"></div>',
      showBrand: false,
      extraCss,
    })
    expect(printHtml).toContain('.markdown-transform-html.jufe h2{margin-top:16px;margin-bottom:8px;font-size:15.5px;letter-spacing:0.8px}')
  })

  it('stamps data-module-idx, data-module-title, and data-module-line (never conflicting data-md-line) on .resume-module', () => {
    const dom = convertResumeDOM('# Alex\n\n## Summary\nHello\n\n## Skills\n- TS', document, { sourceMap: true })
    const mods = Array.from(dom.querySelectorAll('.resume-module'))
    expect(mods).toHaveLength(2)
    expect(mods[0].getAttribute('data-module-idx')).toBe('0')
    expect(mods[0].getAttribute('data-module-title')).toBe('Summary')
    expect(mods[0].getAttribute('data-module-line')).toBe('2')
    expect(mods[0].getAttribute('data-md-line')).toBeNull()
    expect(mods[1].getAttribute('data-module-idx')).toBe('1')
    expect(mods[1].getAttribute('data-module-title')).toBe('Skills')
    expect(mods[1].getAttribute('data-module-line')).toBe('5')
  })
})
