// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import {
  canonicalImageKey,
  enumerateInlineImages,
  expandMediaUrlsForExport,
  insertMarkdownImage,
  migrateImageConfigKey,
  removeMarkdownImageAt,
  replaceImageConfigAt,
  shiftImageConfigsOnDelete,
  shiftImageConfigsOnInsert,
} from './imageMarkdown'
import {
  buildPaperExtraCss,
  createResumePaper,
  IMAGE_SHADOW_CSS,
  type PaperOptions,
} from './renderContract'
import { sanitizeClientPaperOpts } from './paperOpts'
import { buildPrintHtml } from './useResumeExport'

describe('Task 4: Avatar border/shadow & 4-way isomorphic inline-image / watermark engine', () => {
  it('renders avatar borderWidth, borderColor (accent -> --markdown-primary-bg-color), and inline shadow only on paper img', () => {
    const md = '# 林知远\n![个人头像](/i/a8f20c94e1b7.webp)\n## 经历\n- 研发架构'
    const opts: PaperOptions = {
      color: '#0072e5',
      avatar: {
        width: 96,
        shape: 'circle',
        borderWidth: 3,
        borderColor: 'accent',
        shadow: 'soft',
      },
    }
    const paper = createResumePaper(md, {}, opts, '', document)
    const img = paper.querySelector('img[data-cv-avatar="1"]') as HTMLImageElement | null
    expect(img).not.toBeNull()
    expect(img?.style.border).toContain('3px solid')
    expect(img?.style.border).toContain('var(--markdown-primary-bg-color)')
    expect(img?.style.boxShadow).toBe(IMAGE_SHADOW_CSS.soft)

    // Custom hex color & strong shadow
    const paper2 = createResumePaper(
      md,
      {},
      { avatar: { borderWidth: 2, borderColor: '#ffffff', shadow: 'strong' } },
      '',
      document,
    )
    const img2 = paper2.querySelector('img[data-cv-avatar="1"]') as HTMLImageElement | null
    expect(img2?.style.border).toContain('2px solid')
    expect(img2?.style.boxShadow).toBe(IMAGE_SHADOW_CSS.strong)
  })

  it('styles /i/ inline images with 160px default centered WITHOUT clobbering template /images/*.svg badges', () => {
    const md = [
      '![学校](/images/school-badge-placeholder.svg)',
      '## 项目',
      '![架构图](/i/a8f20c94e1b7.webp)',
    ].join('\n')

    const paper = createResumePaper(md, {}, {}, '', document)
    const imgs = Array.from(paper.querySelectorAll('img'))
    expect(imgs).toHaveLength(2)

    // Template built-in school badge MUST NOT be overwritten with 160px or block margins
    const badge = imgs[0]
    expect(badge.getAttribute('src')).toBe('/images/school-badge-placeholder.svg')
    expect(badge.style.width).toBe('')

    // Hosted /i/ inline image gets safe default 160px centered layout
    const inserted = imgs[1]
    expect(inserted.getAttribute('data-cv-layer')).toBe('inline')
    expect(inserted.style.width).toBe('160px')
    expect(inserted.style.display).toBe('block')
    expect(inserted.style.marginLeft).toBe('auto')
    expect(inserted.style.marginRight).toBe('auto')
  })

  it('supports inline align (left/center/right), floating (z-index:4), and watermark (z-index:0 + stacking CSS in buildPaperExtraCss & buildPrintHtml)', () => {
    const md = [
      '# Alex Chen',
      '## 经历',
      '- 核心项目',
      '![左对齐图](/i/111111111111.webp)',
      '![浮动图](/i/222222222222.png)',
      '![水印图](/i/333333333333.webp)',
    ].join('\n')

    const opts: PaperOptions = {
      images: {
        [canonicalImageKey('/i/111111111111.webp', 0)]: {
          width: 240,
          align: 'left',
          placement: 'inline',
          radius: 8,
          borderWidth: 1,
          borderColor: '#e5e7eb',
          shadow: 'soft',
        },
        [canonicalImageKey('/i/222222222222.png', 0)]: {
          width: 140,
          placement: 'floating',
          left: 580,
          top: 420,
          opacity: 0.9,
        },
        [canonicalImageKey('/i/333333333333.webp', 0)]: {
          width: 320,
          placement: 'watermark',
          left: 220,
          top: 500,
          opacity: 0.14,
        },
      },
    }

    const paper = createResumePaper(md, {}, opts, '', document)
    expect(paper.getAttribute('data-has-watermark')).toBe('1')

    const inlineImg = paper.querySelector('img[src="/i/111111111111.webp"]') as HTMLImageElement
    expect(inlineImg.getAttribute('data-cv-layer')).toBe('inline')
    expect(inlineImg.style.width).toBe('240px')
    expect(inlineImg.style.marginLeft).toBe('0px')
    expect(inlineImg.style.marginRight).toBe('auto')
    expect(inlineImg.style.borderRadius).toBe('8px')
    expect(inlineImg.style.boxShadow).toBe(IMAGE_SHADOW_CSS.soft)

    const floatingImg = paper.querySelector('img[src="/i/222222222222.png"]') as HTMLImageElement
    expect(floatingImg.parentElement).toBe(paper)
    expect(floatingImg.getAttribute('data-cv-layer')).toBe('floating')
    expect(floatingImg.style.position).toBe('absolute')
    expect(floatingImg.style.left).toBe('580px')
    expect(floatingImg.style.top).toBe('420px')
    expect(floatingImg.style.zIndex).toBe('4')

    const wmImg = paper.querySelector('img[src="/i/333333333333.webp"]') as HTMLImageElement
    expect(wmImg.parentElement).toBe(paper)
    expect(wmImg.getAttribute('data-cv-layer')).toBe('watermark')
    expect(wmImg.style.position).toBe('absolute')
    expect(wmImg.style.zIndex).toBe('0')
    expect(wmImg.style.opacity).toBe('0.14')
    expect(wmImg.style.pointerEvents).toBe('none')

    // 4-way isomorphic stacking CSS emitted in buildPaperExtraCss and embedded in buildPrintHtml
    const extraCss = buildPaperExtraCss(opts)
    expect(extraCss).toContain('[data-has-watermark="1"]')
    expect(extraCss).toContain('z-index:1')
    expect(extraCss).not.toContain('!important')
    const printHtml = buildPrintHtml({
      origin: 'https://codecv.zalize.com',
      title: 'Test',
      skinPath: '/css/style_22.css',
      bodyHtml: paper.outerHTML,
      showBrand: false,
      extraCss,
    })
    expect(printHtml).toContain('[data-has-watermark="1"]')
  })

  it('enumerates duplicate images stably, shifts configs on delete, migrates keys on replace, and sanitizes paper_opts.images', () => {
    const md = [
      '![头像](/i/000000000000.webp)',
      '![插图A](/i/aaaaaaaaaaaa.webp)',
      '![插图B](/i/aaaaaaaaaaaa.webp)',
      '![插图C](/i/aaaaaaaaaaaa.webp)',
    ].join('\n')

    const list = enumerateInlineImages(md)
    expect(list).toHaveLength(3) // avatar excluded
    expect(list.map(x => x.key)).toEqual([
      '/i/aaaaaaaaaaaa.webp#0',
      '/i/aaaaaaaaaaaa.webp#1',
      '/i/aaaaaaaaaaaa.webp#2',
    ])
    // Same-origin full URL produces identical canonical key
    expect(canonicalImageKey('https://codecv.zalize.com/i/aaaaaaaaaaaa.webp', 1)).toBe(
      '/i/aaaaaaaaaaaa.webp#1',
    )

    const shifted = shiftImageConfigsOnDelete(
      {
        '/i/aaaaaaaaaaaa.webp#0': { width: 120 },
        '/i/aaaaaaaaaaaa.webp#1': { width: 220, placement: 'watermark' as const },
        '/i/aaaaaaaaaaaa.webp#2': { width: 320 },
      },
      '/i/aaaaaaaaaaaa.webp',
      0,
    )
    expect(shifted).toEqual({
      '/i/aaaaaaaaaaaa.webp#0': { width: 220, placement: 'watermark' },
      '/i/aaaaaaaaaaaa.webp#1': { width: 320 },
    })

    const migrated = migrateImageConfigKey(shifted, '/i/aaaaaaaaaaaa.webp#0', '/i/bbbbbbbbbbbb.png#0')
    expect(migrated?.['/i/bbbbbbbbbbbb.png#0']).toEqual({ width: 220, placement: 'watermark' })
    expect(migrated?.['/i/aaaaaaaaaaaa.webp#0']).toBeUndefined()

    const sanitized = sanitizeClientPaperOpts({
      avatar: { borderWidth: 3, borderColor: 'accent', shadow: 'soft' },
      images: {
        '/i/aaaaaaaaaaaa.webp#0': {
          width: 240,
          align: 'right',
          placement: 'watermark',
          left: 200,
          top: 2800,
          opacity: 0.2,
          radius: 12,
          borderWidth: 2,
          borderColor: '#111111',
          shadow: 'strong',
        },
        'bad-evil-key': { width: 99999, placement: 'invalid' },
      },
    })
    expect(sanitized.avatar).toEqual({ borderWidth: 3, borderColor: 'accent', shadow: 'soft' })
    expect(sanitized.images?.['/i/aaaaaaaaaaaa.webp#0']).toEqual({
      width: 240,
      align: 'right',
      placement: 'watermark',
      left: 200,
      top: 2800,
      opacity: 0.2,
      radius: 12,
      borderWidth: 2,
      borderColor: '#111111',
      shadow: 'strong',
    })
    expect(sanitized.images?.['bad-evil-key']).toBeUndefined()
  })

  it('expands /i/<key> relative paths to absolute URLs on .md export while skipping code blocks', () => {
    const md = [
      '![插图](/i/a8f20c94e1b7.webp)',
      '代码示例：`![示例](/i/111111111111.png)`',
      '```md',
      '![代码内](/i/222222222222.jpg)',
      '```',
    ].join('\n')
    const exported = expandMediaUrlsForExport(md, 'https://codecv.zalize.com/')
    expect(exported).toContain('![插图](https://codecv.zalize.com/i/a8f20c94e1b7.webp)')
    expect(exported).toContain('`![示例](/i/111111111111.png)`')
    expect(exported).toContain('![代码内](/i/222222222222.jpg)')
  })

  it('inserts images inside ::: envelope templates, skips code blocks when enumerating, rejects out-of-bounds delete, and shifts duplicate configs cleanly', () => {
    // Important #4: envelope template ending with :::
    const envMd = '::: main\n## 经历\n- 核心交付\n:::'
    const ins = insertMarkdownImage(envMd, '/i/a8f20c94e1b7.webp', '架构图')
    expect(ins.md).toBe('::: main\n## 经历\n- 核心交付\n![架构图](/i/a8f20c94e1b7.webp)\n:::')

    // Minor #10: images in inline code / fenced code are skipped
    const withCode = [
      '示例 `![fake](/i/aaaaaaaaaaaa.webp)`',
      '```md',
      '![fenced](/i/aaaaaaaaaaaa.webp)',
      '```',
      '![real](/i/aaaaaaaaaaaa.webp)',
    ].join('\n')
    const listed = enumerateInlineImages(withCode)
    expect(listed).toHaveLength(1)
    expect(listed[0].alt).toBe('real')
    expect(listed[0].occurrence).toBe(0)

    // Important #5: out-of-bounds occurrence does NOT delete occurrence 0
    expect(removeMarkdownImageAt(withCode, '/i/aaaaaaaaaaaa.webp', '', 2)).toBe(withCode)

    // Important #5: shiftImageConfigsOnInsert & replaceImageConfigAt
    const inserted = shiftImageConfigsOnInsert(
      { '/i/aaaaaaaaaaaa.webp#0': { width: 300 } },
      '/i/aaaaaaaaaaaa.webp',
      0,
      { width: 160 },
    )
    expect(inserted).toEqual({
      '/i/aaaaaaaaaaaa.webp#0': { width: 160 },
      '/i/aaaaaaaaaaaa.webp#1': { width: 300 },
    })

    const replaced = replaceImageConfigAt(
      {
        '/i/aaaaaaaaaaaa.webp#0': { width: 120 },
        '/i/aaaaaaaaaaaa.webp#1': { width: 220 },
        '/i/bbbbbbbbbbbb.png#0': { width: 340 },
      },
      '/i/aaaaaaaaaaaa.webp',
      0,
      '/i/bbbbbbbbbbbb.png',
      0,
    )
    expect(replaced).toEqual({
      '/i/aaaaaaaaaaaa.webp#0': { width: 220 },
      '/i/bbbbbbbbbbbb.png#0': { width: 120 },
      '/i/bbbbbbbbbbbb.png#1': { width: 340 },
    })
  })
})
