// 职业×简历 SEO 内容数据适配器：单一数据源位于 shared/experienceGuides.ts
// /jianli/* 为中文职业简历 SEO 集群，仅暴露中文指南（lang === 'zh' 或默认缺省），
// 非中文原生攻略通过 shared/experienceGuides.ts 的 getExperienceGuidesByLang(locale) 驱动多语社区 Track Hub。
import {
  EXPERIENCE_CATEGORIES,
  EXPERIENCE_GUIDES,
  type ExperienceFaq,
  type ExperienceGuide,
  type ExperienceRewrite,
  type ExperienceSection,
} from '../../shared/experienceGuides'

export type Faq = ExperienceFaq
export type Section = ExperienceSection
export type Rewrite = ExperienceRewrite
export type Occupation = ExperienceGuide

export const OCCUPATIONS: ReadonlyArray<Occupation> = EXPERIENCE_GUIDES.filter(g => !g.lang || g.lang === 'zh')
export const bySlug = (slug: string): Occupation | undefined => OCCUPATIONS.find(g => g.slug === slug)
export const CATEGORIES = EXPERIENCE_CATEGORIES
export const occupationsForTemplate = (tplId: string): Occupation[] =>
  OCCUPATIONS.filter(g => g.templates.includes(tplId))
