// cvkit 统一旗舰模板元数据契约、6 大纯主体语种与正交三轴分类定义（前后端 / MCP / Agent / 产线单一真源）

export const DEFAULT_TEMPLATE_ID = 'fg_26_cn_tech_senior' as const

export const TEMPLATE_LANG_CODES = ['zh', 'en', 'ja', 'ko', 'de', 'fr'] as const
export type TemplateLang = (typeof TEMPLATE_LANG_CODES)[number]

export interface TemplateLangMeta {
  code: TemplateLang
  label: string
  labelEn: string
  nativeLabel: string
}

export const TEMPLATE_LANGUAGES: readonly TemplateLangMeta[] = [
  { code: 'zh', label: '中文', labelEn: 'Chinese', nativeLabel: '中文' },
  { code: 'en', label: 'English', labelEn: 'English', nativeLabel: 'English' },
  { code: 'ja', label: '日本語', labelEn: 'Japanese', nativeLabel: '日本語' },
  { code: 'ko', label: '한국어', labelEn: 'Korean', nativeLabel: '한국어' },
  { code: 'de', label: 'Deutsch', labelEn: 'German', nativeLabel: 'Deutsch' },
  { code: 'fr', label: 'Français', labelEn: 'French', nativeLabel: 'Français' },
] as const

export const TEMPLATE_REGION_CODES = ['cn', 'global', 'us', 'eu', 'jp', 'kr', 'de', 'fr'] as const
export type TemplateRegion = (typeof TEMPLATE_REGION_CODES)[number]

export type AtsTier = 'strict' | 'compatible' | 'visual'
export type QualityTier = 'S' | 'A' | 'B'

export const SCENARIO_AXIS_IDS = [
  'campus-intern',
  'social',
  'executive',
  'grad-school',
  'phd-academic',
  'public-sector',
  'overseas',
  'licensed-pro',
  'trade-freelance',
] as const
export type ScenarioAxisId = (typeof SCENARIO_AXIS_IDS)[number]

export const INDUSTRY_AXIS_IDS = [
  'tech-ai',
  'product-data',
  'finance-biz',
  'engineering',
  'design-media',
  'medical-edu-law',
  'general-ops',
] as const
export type IndustryAxisId = (typeof INDUSTRY_AXIS_IDS)[number]

export const STYLE_AXIS_IDS = [
  'minimal',
  'ribbon',
  'executive',
  'academic',
  'geek',
  'editorial',
  'structured',
] as const
export type StyleAxisId = (typeof STYLE_AXIS_IDS)[number]

export interface AxisMeta<T extends string> {
  id: T
  label: string
  labelEn: string
}

export const SCENARIO_AXES: readonly AxisMeta<ScenarioAxisId>[] = [
  { id: 'campus-intern', label: '校招 / 实习', labelEn: 'Campus & Intern' },
  { id: 'social', label: '社招跳槽', labelEn: 'Experienced' },
  { id: 'executive', label: '资深 / 高管 / 创业', labelEn: 'Senior & Executive' },
  { id: 'grad-school', label: '考研 / 保研', labelEn: 'Grad Admissions' },
  { id: 'phd-academic', label: '申博 / 学术 CV', labelEn: 'PhD & Academic CV' },
  { id: 'public-sector', label: '体制 / 央国企 / 银行', labelEn: 'Public & SOE' },
  { id: 'overseas', label: '外企 / 出海 / 留学', labelEn: 'Global & Study Abroad' },
  { id: 'licensed-pro', label: '持证专技（医护/律师/CPA）', labelEn: 'Licensed Pros (MD/JD/CPA)' },
  { id: 'trade-freelance', label: '技工制造 / 自由顾问', labelEn: 'Trades & Freelance' },
] as const

export const INDUSTRY_AXES: readonly AxisMeta<IndustryAxisId>[] = [
  { id: 'tech-ai', label: '互联网 / AI / 研发', labelEn: 'Tech, AI & Engineering' },
  { id: 'product-data', label: '产品 / 数据 / 运营', labelEn: 'Product, Data & Ops' },
  { id: 'finance-biz', label: '金融 / 财会 / 咨询', labelEn: 'Finance, Accounting & Consulting' },
  { id: 'engineering', label: '传统工科 / 制造 / 硬件', labelEn: 'Hardware & Manufacturing' },
  { id: 'design-media', label: '设计 / 传媒 / 市场', labelEn: 'Design, Media & Marketing' },
  { id: 'medical-edu-law', label: '医疗 / 教育 / 法务', labelEn: 'Medical, Education & Legal' },
  { id: 'general-ops', label: '人力 / 行政 / 销售 / 通用', labelEn: 'HR, Admin, Sales & General' },
] as const

export const STYLE_AXES: readonly AxisMeta<StyleAxisId>[] = [
  { id: 'minimal', label: '极简经典', labelEn: 'Minimal Classic' },
  { id: 'ribbon', label: '现代色带', labelEn: 'Modern Ribbon' },
  { id: 'executive', label: '商务精英', labelEn: 'Executive' },
  { id: 'academic', label: '学术衬线', labelEn: 'Academic Serif' },
  { id: 'geek', label: '极客科技', labelEn: 'Tech & Geek' },
  { id: 'editorial', label: '创意编辑', labelEn: 'Editorial & Creative' },
  { id: 'structured', label: '分栏 / 时间轴 / 表单', labelEn: 'Structured & Timeline' },
] as const

const LANG_SET: ReadonlySet<string> = new Set(TEMPLATE_LANG_CODES)

export function isTemplateLang(raw: unknown): raw is TemplateLang {
  return typeof raw === 'string' && LANG_SET.has(raw)
}

export function normalizeTemplateLang(raw: unknown): TemplateLang {
  return isTemplateLang(raw) ? raw : 'zh'
}

export interface CatalogEntry {
  name: string
  nameEn?: string
  nameLocal?: string
  slug: string
  archetype?: string
  tier: 'flagship'
  lang: TemplateLang
  region?: TemplateRegion
  scenarioId?: string
  scenarioGroup?: ScenarioAxisId
  industry?: IndustryAxisId
  style?: StyleAxisId
  hasPhoto?: boolean
  pages?: 1 | 2 | 3
  ats?: boolean
  atsTier?: AtsTier
  qualityTier?: QualityTier
  defaultPaper?: 'a4' | 'letter'
  primaryColor?: string
  primaryBgColor?: string
  font?: string
  lineHeight?: number
  recommendWeight?: number
  tags?: string[]
  tagsLocal?: string[]
  desc?: string
  descEn?: string
}

const VISUAL_ATS_ARCHETYPES: ReadonlySet<string> = new Set([
  'sidebar-dark-left',
  'sidebar-tint-left',
  'sidebar-right-rail',
  'editorial-magazine',
  'fr-cv-moderne',
  'dark-right-elegant',
  'diagonal-accent-eu',
  'industrial-nameplate',
  'banner-split-body',
  'cn-bento-card',
  'qiufeng-banner-split',
  'halftone-sand-split',
  'jp-rirekisho-grid',
  'kr-profile-table',
  'cn-official-table',
])

const STRICT_ATS_ARCHETYPES: ReadonlySet<string> = new Set([
  'ivy-classic',
  'swiss-minimal',
  'dense-pro',
  'academic-latex',
  'scholar-clean',
  'medical-clinical',
  'corporate-double-rule',
  'silicon-mono',
  'readcv-editorial',
])

export function getLocalizedTemplateName(
  entry: Pick<CatalogEntry, 'name' | 'nameEn' | 'nameLocal'>,
  locale: string,
): string {
  const loc = (locale || 'en').trim().toLowerCase()
  if (loc === 'zh' || loc.startsWith('zh-')) return entry.name
  if (
    loc === 'ja' || loc.startsWith('ja-') ||
    loc === 'ko' || loc.startsWith('ko-') ||
    loc === 'de' || loc.startsWith('de-') ||
    loc === 'fr' || loc.startsWith('fr-')
  ) {
    return entry.nameLocal?.trim() || entry.nameEn?.trim() || entry.name
  }
  return entry.nameEn?.trim() || entry.name
}

export function getTemplateAtsTier(entry: Pick<CatalogEntry, 'atsTier' | 'ats' | 'archetype'>): AtsTier {
  if (entry.atsTier === 'strict' || entry.atsTier === 'compatible' || entry.atsTier === 'visual') {
    return entry.atsTier
  }
  if (entry.ats === false) return 'visual'
  const arch = (entry.archetype || '').trim()
  if (arch) {
    if (VISUAL_ATS_ARCHETYPES.has(arch)) return 'visual'
    if (STRICT_ATS_ARCHETYPES.has(arch)) return 'strict'
    return 'compatible'
  }
  return entry.ats === true ? 'strict' : 'compatible'
}
