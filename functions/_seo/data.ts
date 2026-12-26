// 职业×简历 SEO 内容数据适配器：单一数据源位于 shared/experienceGuides.ts
// 同时驱动 SPA /community/guides/* 与 SSR /jianli/*，确保 6 大赛道 × 13 篇旗舰指南完全一致。
import {
  EXPERIENCE_CATEGORIES,
  EXPERIENCE_GUIDES,
  type ExperienceFaq,
  type ExperienceGuide,
  type ExperienceRewrite,
  type ExperienceSection,
  getExperienceGuideBySlug,
  guidesForTemplate,
} from '../../shared/experienceGuides'

export type Faq = ExperienceFaq
export type Section = ExperienceSection
export type Rewrite = ExperienceRewrite
export type Occupation = ExperienceGuide

export const OCCUPATIONS: ReadonlyArray<Occupation> = EXPERIENCE_GUIDES
export const bySlug = getExperienceGuideBySlug
export const CATEGORIES = EXPERIENCE_CATEGORIES
export const occupationsForTemplate = guidesForTemplate
