// 模板社区正交四轴分类体系（6 纯语种 × 9 场景大类 × 7 纯行业 × 7 纯视觉风格）+ 四态排序引擎
import {
  INDUSTRY_AXES,
  SCENARIO_AXES,
  SCENARIO_AXIS_IDS,
  STYLE_AXES,
  TEMPLATE_LANGUAGES,
  type CatalogEntry,
  type ScenarioAxisId,
  type TemplateLang,
} from '../../../../shared/templateCatalogMeta'
import type { TemplateStatEntry } from '../../../../shared/types'
import { scoreTemplateForYou, type AffinityProfile } from './affinity'

export { INDUSTRY_AXES, SCENARIO_AXES, SCENARIO_AXIS_IDS, STYLE_AXES, TEMPLATE_LANGUAGES }

export type TemplateSortMode = 'recommended' | 'for-you' | 'most-used' | 'hottest'

export type LayoutFamilyId =
  | 'sidebar'
  | 'banner-bento'
  | 'swiss-grid'
  | 'timeline'
  | 'regional-native'
  | 'classic-single'

export const LAYOUT_FAMILY_IDS: readonly LayoutFamilyId[] = [
  'sidebar',
  'banner-bento',
  'swiss-grid',
  'timeline',
  'regional-native',
  'classic-single',
] as const

const ARCHETYPE_LAYOUT_MAP: Readonly<Record<string, LayoutFamilyId>> = {
  'sidebar-dark-left': 'sidebar',
  'sidebar-tint-left': 'sidebar',
  'sidebar-right-rail': 'sidebar',
  'editorial-magazine': 'sidebar',
  'fr-cv-moderne': 'sidebar',
  'dark-right-elegant': 'sidebar',
  'diagonal-accent-eu': 'sidebar',
  'industrial-nameplate': 'sidebar',
  'banner-split-body': 'banner-bento',
  'cn-bento-card': 'banner-bento',
  'qiufeng-banner-split': 'banner-bento',
  'halftone-sand-split': 'banner-bento',
  'swiss-marginalia': 'swiss-grid',
  'de-lebenslauf-grid': 'swiss-grid',
  'authority-framed': 'swiss-grid',
  'timeline-rail': 'timeline',
  'timeline-track': 'timeline',
  'date-left-flow': 'timeline',
  'jp-rirekisho-grid': 'regional-native',
  'jp-shokumu': 'regional-native',
  'kr-profile-table': 'regional-native',
}

export function getLayoutFamily(archetype?: string): LayoutFamilyId {
  return (archetype && ARCHETYPE_LAYOUT_MAP[archetype]) || 'classic-single'
}

export interface TemplateFilterState {
  lang?: 'all' | TemplateLang
  scenarioGroup?: string
  industry?: string
  style?: string
  layout?: LayoutFamilyId
  withPhoto?: boolean
  multiPage?: boolean
  letterOnly?: boolean
}

export interface ScenarioPreset {
  id: string
  labelZh: string
  labelEn: string
  filter: TemplateFilterState
}

export const SCENARIO_PRESETS: ReadonlyArray<ScenarioPreset> = [
  { id: 'sidebar', labelZh: '双栏侧边栏', labelEn: 'Two-Column Sidebar', filter: { layout: 'sidebar' } },
  { id: 'campus', labelZh: '应届校招', labelEn: 'Campus & Intern', filter: { scenarioGroup: 'campus-intern' } },
  { id: 'social', labelZh: '社招跳槽', labelEn: 'Experienced', filter: { scenarioGroup: 'social' } },
  { id: 'grad', labelZh: '考研 / 保研', labelEn: 'Grad Admissions', filter: { scenarioGroup: 'grad-school' } },
  { id: 'phd', labelZh: '申博 / 学术 CV', labelEn: 'PhD & Academic', filter: { scenarioGroup: 'phd-academic' } },
  { id: 'public', labelZh: '公考 / 央国企', labelEn: 'Public & SOE', filter: { scenarioGroup: 'public-sector' } },
  { id: 'global-en', labelZh: '外企 / 海外英文', labelEn: 'English / Global', filter: { lang: 'en' } },
  { id: 'global-ja', labelZh: '日企（日本語）', labelEn: 'Japanese (日本語)', filter: { lang: 'ja' } },
  { id: 'global-ko', labelZh: '韩企（한국어）', labelEn: 'Korean (한국어)', filter: { lang: 'ko' } },
  { id: 'multipage', labelZh: '2–3 页深度履历', labelEn: '2–3 Pages', filter: { multiPage: true } },
]

export function resolveScenarioGroup(
  meta: Pick<CatalogEntry, 'scenarioGroup' | 'scenarioId'>,
): ScenarioAxisId | undefined {
  if (meta.scenarioGroup === 'licensed-pro') return 'licensed-pro'
  if (meta.scenarioId === 'public-licensed' && (!meta.scenarioGroup || meta.scenarioGroup === 'trade-freelance')) {
    return 'licensed-pro'
  }
  return meta.scenarioGroup
}

export function matchCatalogEntry(meta: CatalogEntry, filter: TemplateFilterState): boolean {
  if (filter.lang && filter.lang !== 'all' && meta.lang !== filter.lang) return false
  if (filter.scenarioGroup && resolveScenarioGroup(meta) !== filter.scenarioGroup) return false
  if (filter.industry && meta.industry !== filter.industry) return false
  if (filter.style && meta.style !== filter.style) return false
  if (filter.layout && getLayoutFamily(meta.archetype) !== filter.layout) return false
  if (filter.withPhoto && !meta.hasPhoto) return false
  if (filter.multiPage && !((meta.pages ?? 1) >= 2)) return false
  if (filter.letterOnly && meta.defaultPaper !== 'letter') return false
  return true
}

export function sortTemplates<T extends readonly [string, CatalogEntry]>(
  entries: ReadonlyArray<T>,
  sortMode: TemplateSortMode,
  stats: Readonly<Record<string, TemplateStatEntry>> = {},
  affinity?: AffinityProfile,
  browserLang?: TemplateLang,
): T[] {
  const list = [...entries]
  if (sortMode === 'most-used') {
    list.sort((a, b) => {
      const ua = stats[a[0]]?.uses ?? 0
      const ub = stats[b[0]]?.uses ?? 0
      if (ub !== ua) return ub - ua
      const wa = a[1].recommendWeight ?? 80
      const wb = b[1].recommendWeight ?? 80
      if (wb !== wa) return wb - wa
      return a[0].localeCompare(b[0])
    })
    return list
  }
  if (sortMode === 'hottest') {
    list.sort((a, b) => {
      const ha = stats[a[0]]?.hot ?? 0
      const hb = stats[b[0]]?.hot ?? 0
      if (hb !== ha) return hb - ha
      const wa = a[1].recommendWeight ?? 80
      const wb = b[1].recommendWeight ?? 80
      if (wb !== wa) return wb - wa
      return a[0].localeCompare(b[0])
    })
    return list
  }
  if (sortMode === 'for-you') {
    const prof: AffinityProfile = affinity ?? {
      scenarioGroup: {},
      industry: {},
      style: {},
      lang: {},
      totalWeight: 0,
    }
    list.sort((a, b) => {
      const sa = scoreTemplateForYou(a[1], prof, browserLang)
      const sb = scoreTemplateForYou(b[1], prof, browserLang)
      if (Math.abs(sb - sa) > 1e-6) return sb - sa
      const wa = a[1].recommendWeight ?? 80
      const wb = b[1].recommendWeight ?? 80
      if (wb !== wa) return wb - wa
      return a[0].localeCompare(b[0])
    })
    return list
  }
  // 默认推荐（recommended）：官方精选权重优先，叠加真实使用热度微调
  list.sort((a, b) => {
    const wa = (a[1].recommendWeight ?? 80) + Math.min(8, Math.log1p(stats[a[0]]?.uses ?? 0))
    const wb = (b[1].recommendWeight ?? 80) + Math.min(8, Math.log1p(stats[b[0]]?.uses ?? 0))
    if (Math.abs(wb - wa) > 1e-6) return wb - wa
    return a[0].localeCompare(b[0])
  })
  return list
}

const SYNONYM_MAP: Readonly<Record<string, string>> = {
  应届: '校招/应届',
  应届生: '校招/应届',
  '2026届校招': '校招/应届',
  校招: '校招/应届',
  大学生: '校招/应届',
  简洁: '极简',
  简约: '极简',
  简约风: '极简',
  简洁直观: '极简',
  Ai: 'AI',
  可拖拽证件照: '证件照',
  研究生复试: '考研复试',
  复试: '考研复试',
}

export function normalizeTemplateTag(raw: string): string {
  const trimmed = raw.trim()
  return SYNONYM_MAP[trimmed] ?? trimmed
}

export function cleanCardTags(tags: ReadonlyArray<string>, max = 3): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  for (const raw of tags) {
    const t = normalizeTemplateTag(raw)
    if (!t || seen.has(t)) continue
    seen.add(t)
    out.push(t)
    if (out.length >= max) break
  }
  return out
}
