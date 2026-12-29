import { JSDOM } from 'jsdom'
import { describe, expect, it } from 'vitest'
import { sanitizePhotoDataUrl } from '../functions/_paper'
import { isAvatarImageRef } from '../web/src/features/resume/imageMarkdown'
import { sanitizeClientPaperOpts } from '../web/src/features/resume/paperOpts'
import { createResumePaper } from '../web/src/features/resume/renderContract'
import { TemplateSubmissionCreateSchema } from './schemas'
import {
  DEFAULT_TEMPLATE_ID,
  INDUSTRY_AXES,
  SCENARIO_AXES,
  STYLE_AXES,
  TEMPLATE_LANGUAGES,
  isTemplateLang,
  normalizeTemplateLang,
} from './templateCatalogMeta'

describe('Flagship unified template metadata contract & avatar allowlist', () => {
  it('defines canonical DEFAULT_TEMPLATE_ID and 6 pure languages with zero bilingual', () => {
    expect(DEFAULT_TEMPLATE_ID).toBe('fg_26_cn_tech_senior')
    expect(TEMPLATE_LANGUAGES.map(l => l.code)).toEqual(['zh', 'en', 'ja', 'ko', 'de', 'fr'])
    expect(isTemplateLang('zh')).toBe(true)
    expect(isTemplateLang('ja')).toBe(true)
    expect(isTemplateLang('ko')).toBe(true)
    expect(isTemplateLang('de')).toBe(true)
    expect(isTemplateLang('fr')).toBe(true)
    expect(isTemplateLang('bilingual')).toBe(false)
    expect(normalizeTemplateLang('bilingual')).toBe('zh')
    expect(normalizeTemplateLang('ja')).toBe('ja')

    expect(SCENARIO_AXES.map(x => x.id)).toHaveLength(9)
    expect(SCENARIO_AXES.map(x => x.id)).toContain('licensed-pro')
    expect(INDUSTRY_AXES.map(x => x.id)).toHaveLength(7)
    expect(STYLE_AXES.map(x => x.id)).toHaveLength(7)
  })

  it('rejects bilingual and accepts all 6 pure languages in TemplateSubmissionCreateSchema', () => {
    const base = {
      name: '青瓷极简算法校招版',
      sampleMd: '## 教育背景\n- 清华大学 计算机科学与技术 本科（GPA 3.9/4.0）',
    }
    expect(TemplateSubmissionCreateSchema.safeParse({ ...base, lang: 'bilingual' }).success).toBe(false)
    for (const lang of ['zh', 'en', 'ja', 'ko', 'de', 'fr'] as const) {
      const parsed = TemplateSubmissionCreateSchema.safeParse({ ...base, lang })
      expect(parsed.success, `lang ${lang} should be accepted`).toBe(true)
      if (parsed.success) {
        expect(parsed.data.baseTemplateId).toBe(DEFAULT_TEMPLATE_ID)
      }
    }
  })

  it('recognizes /images/avatars/*.webp across avatar detection, paperOpts, _paper sanitizer, and atsBlind stripping', () => {
    expect(isAvatarImageRef('', '/images/avatars/tech-m.webp')).toBe(true)
    expect(isAvatarImageRef('个人头像', '/images/avatars/campus-f.webp')).toBe(true)
    expect(isAvatarImageRef('架构图', '/i/abcdef123456.webp')).toBe(false)

    expect(sanitizePhotoDataUrl('/images/avatars/corporate-f.webp')).toBe('/images/avatars/corporate-f.webp')
    expect(sanitizePhotoDataUrl('/images/avatars/../secret.webp')).toBe('')
    expect(sanitizePhotoDataUrl('/images/avatars/bad/path.webp')).toBe('')

    const opts = sanitizeClientPaperOpts({
      images: {
        '/images/avatars/campus-f.webp#0': { width: 96, align: 'right' },
      },
    })
    expect(opts.images?.['/images/avatars/campus-f.webp#0']?.width).toBe(96)

    const dom = new JSDOM('<!doctype html><html><body></body></html>')
    const paper = createResumePaper(
      '![个人头像](/images/avatars/tech-m.webp)\n\n## 工作经历\n- 核心分布式系统架构设计',
      {},
      { atsBlind: true },
      '',
      dom.window.document,
    )
    expect(paper.querySelectorAll('img')).toHaveLength(0)

    const paperWithPhoto = createResumePaper(
      '![个人头像](/images/avatars/tech-m.webp)\n\n## 工作经历\n- 核心分布式系统架构设计',
      {},
      {},
      '',
      dom.window.document,
    )
    const avatarImg = paperWithPhoto.querySelector('img[data-cv-avatar="1"]')
    expect(avatarImg?.getAttribute('src')).toBe('/images/avatars/tech-m.webp')
  })
})
