import { describe, expect, it } from 'vitest'
import catalog from '../web/src/features/templates/catalog.json'
import { checkCommunityContentPolicy } from './communityPolicy'
import {
  EXPERIENCE_GUIDES,
  EXPERIENCE_TRACKS,
  ZH_EXPERIENCE_GUIDES,
  getExperienceGuideBySlug,
  getExperienceGuidesByLang,
  guidesForTemplate,
} from './experienceGuides'

const CATALOG_IDS = new Set(Object.keys(catalog))

describe('shared/experienceGuides (6 tracks × 33 multi-locale flagship guides single source of truth)', () => {
  it('defines 6 pillar tracks, 19 CN guides (preserving all legacy /jianli slugs), and 14 native global guides', () => {
    expect(EXPERIENCE_TRACKS.length).toBe(6)
    expect(ZH_EXPERIENCE_GUIDES.length).toBe(19)
    expect(getExperienceGuidesByLang('zh').length).toBe(19)
    expect(getExperienceGuidesByLang('en').length).toBe(6)
    expect(getExperienceGuidesByLang('ja').length).toBe(2)
    expect(getExperienceGuidesByLang('ko').length).toBe(2)
    expect(getExperienceGuidesByLang('de').length).toBe(2)
    expect(getExperienceGuidesByLang('fr').length).toBe(2)
    expect(EXPERIENCE_GUIDES.length).toBe(33)

    const slugs = new Set(EXPERIENCE_GUIDES.map(g => g.slug))
    expect(slugs.size).toBe(33)
    for (const legacy of ['qianduan', 'java-houduan', 'shuju-fenxi', 'xinmeiti-yunying', 'hushi']) {
      expect(slugs.has(legacy), `missing legacy SEO slug: ${legacy}`).toBe(true)
      expect(getExperienceGuideBySlug(legacy)).toBeDefined()
    }
    expect(getExperienceGuideBySlug('hushi')?.example.seed).toBe('fg_118_cn_icu_nurse')
    expect(getExperienceGuideBySlug('hushi')?.example.tpl).toBe('fg_118_cn_icu_nurse')
  })

  it('references only valid flagship template IDs, contains zero legacy cvkit leaks, and includes full interactive playbook data', () => {
    const validTracks = new Set(EXPERIENCE_TRACKS.map(t => t.id))
    const serialized = JSON.stringify(EXPERIENCE_GUIDES)
    expect(/\bcvkit\b/i.test(serialized)).toBe(false)

    for (const g of EXPERIENCE_GUIDES) {
      expect(validTracks.has(g.track), `invalid track on ${g.slug}: ${g.track}`).toBe(true)
      expect(g.nameEn.trim().length).toBeGreaterThan(2)
      expect(g.introEn.trim().length).toBeGreaterThan(10)
      expect(g.templates.length).toBeGreaterThanOrEqual(3)
      for (const tid of g.templates) {
        expect(CATALOG_IDS.has(tid), `guide ${g.slug} references unknown template ${tid}`).toBe(true)
      }
      expect(CATALOG_IDS.has(g.example.tpl), `guide ${g.slug} example.tpl unknown: ${g.example.tpl}`).toBe(true)
      expect(CATALOG_IDS.has(g.example.seed), `guide ${g.slug} example.seed unknown: ${g.example.seed}`).toBe(true)
      expect(g.sixSecondChecklist.length).toBeGreaterThanOrEqual(3)
      expect(g.mandatoryFields.length).toBeGreaterThanOrEqual(3)
      expect(g.bannedFields.length).toBeGreaterThanOrEqual(3)
      expect(g.rewrites.length).toBeGreaterThanOrEqual(2)
      for (const r of g.rewrites) {
        expect(r.bad.trim().length).toBeGreaterThan(4)
        expect(r.good.trim().length).toBeGreaterThan(10)
        expect(r.why.trim().length).toBeGreaterThan(4)
        expect(r.formula.trim().length).toBeGreaterThan(4)
      }
      expect(g.sections.length).toBeGreaterThanOrEqual(4)
      expect(g.guideFaqs.length).toBeGreaterThanOrEqual(3)
    }
    expect(guidesForTemplate('fg_47_cn_frontend_senior').some(g => g.slug === 'qianduan')).toBe(true)
  })
})

describe('shared/communityPolicy (anti-spam & legacy-domain guardrail)', () => {
  it('allows legitimate external portfolio, GitHub, Notion, and arXiv links', () => {
    expect(
      checkCommunityContentPolicy(
        '这是我的开源作品 https://github.com/cvkit-user/demo 与论文 https://arxiv.org/abs/2501.00001 ，欢迎求诊！',
      ).ok,
    ).toBe(true)
  })

  it('rejects legacy migrated domains and cheating/proxy-writing spam', () => {
    expect(checkCommunityContentPolicy('下载模板 https://www.codecvcv.com/jianlimoban').ok).toBe(false)
    expect(checkCommunityContentPolicy('图片 https://abc.tcb.qcloud.la/foo.png').ok).toBe(false)
    expect(checkCommunityContentPolicy('推荐 OfferStar Ai 面试作弊神器').ok).toBe(false)
    expect(checkCommunityContentPolicy('专业笔试代考，保过包过，加微联系代写简历').ok).toBe(false)
  })
})
