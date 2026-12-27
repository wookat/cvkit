// 全球分地区自适应策略单一事实源：按访客语言/地区自动推荐模板排序与默认纸幅（永不硬隐藏其他语种，克制极简文案）
import type { TemplateLang } from './templateCatalogMeta'

export type RegionCode = 'cn' | 'hk-tw-sg' | 'na' | 'uk-au' | 'eu' | 'jp' | 'kr'
export type PhotoNorm = 'standard' | 'optional' | 'avoid'

export interface RegionProfile {
  code: RegionCode
  preferredTemplateLang: TemplateLang
  defaultPaper: 'a4' | 'letter'
  photoNorm: PhotoNorm
  badgeZh: string
  badgeEn: string
  tipZh: string
  tipEn: string
  complianceNoteZh: string
  complianceNoteEn: string
}

export const REGION_PROFILES: Readonly<Record<RegionCode, RegionProfile>> = {
  cn: {
    code: 'cn',
    preferredTemplateLang: 'zh',
    defaultPaper: 'a4',
    photoNorm: 'standard',
    badgeZh: 'A4 · 中文优先',
    badgeEn: 'A4 · Chinese Priority',
    tipZh: '已按中文求职版式优先排序，随时可切换全部 6 种语种。',
    tipEn: 'Chinese A4 layouts prioritized. Switch across all 6 languages anytime.',
    complianceNoteZh: '经历记一次，简历随手出。',
    complianceNoteEn: 'Write once. Tailor to any role.',
  },
  'hk-tw-sg': {
    code: 'hk-tw-sg',
    preferredTemplateLang: 'zh',
    defaultPaper: 'a4',
    photoNorm: 'optional',
    badgeZh: 'A4 · 双语适配',
    badgeEn: 'A4 · Bilingual Ready',
    tipZh: '已优先展示双语 A4 版式，随时可切换英/日/德/法等全部语种。',
    tipEn: 'Bilingual A4 layouts prioritized. Switch to any of the 6 languages anytime.',
    complianceNoteZh: '經歷記一次，履歷隨手出。',
    complianceNoteEn: 'Write once. Tailor to any role.',
  },
  na: {
    code: 'na',
    preferredTemplateLang: 'en',
    defaultPaper: 'letter',
    photoNorm: 'avoid',
    badgeZh: 'US Letter · 无照 ATS',
    badgeEn: 'US Letter · Photo-Free ATS',
    tipZh: '已优先展示北美 US Letter 无照片版式，可一键切换 A4 与其他语种。',
    tipEn: 'US Letter photo-free layouts prioritized. Switch paper or language anytime.',
    complianceNoteZh: '200 套干净版式，免费导出 PDF 与 Word。',
    complianceNoteEn: 'Write once. Tailor to any role.',
  },
  'uk-au': {
    code: 'uk-au',
    preferredTemplateLang: 'en',
    defaultPaper: 'a4',
    photoNorm: 'avoid',
    badgeZh: 'A4 · 无照 ATS',
    badgeEn: 'A4 · Photo-Free ATS',
    tipZh: '已优先展示英澳 A4 无照片版式，随时可切换 6 语种。',
    tipEn: 'A4 photo-free layouts prioritized. Switch across all 6 languages anytime.',
    complianceNoteZh: '200 套干净版式，免费导出 PDF 与 Word。',
    complianceNoteEn: 'Write once. Tailor to any role.',
  },
  eu: {
    code: 'eu',
    preferredTemplateLang: 'de',
    defaultPaper: 'a4',
    photoNorm: 'optional',
    badgeZh: 'A4 · 欧洲版式',
    badgeEn: 'A4 · European Standard',
    tipZh: '已优先展示欧洲 A4 版式，可一键切换德/法/英等全部 6 语种。',
    tipEn: 'European A4 layouts prioritized. Switch between DE, FR, EN & more anytime.',
    complianceNoteZh: '200 套干净版式，免费导出 PDF 与 Word。',
    complianceNoteEn: 'Write once. Tailor to any role.',
  },
  jp: {
    code: 'jp',
    preferredTemplateLang: 'ja',
    defaultPaper: 'a4',
    photoNorm: 'standard',
    badgeZh: 'A4 · 日本語優先',
    badgeEn: 'A4 · Japanese Priority',
    tipZh: '已优先展示日语简历版式，随时可切换中/英等全部 6 语种。',
    tipEn: 'Japanese A4 layouts prioritized. Switch across all 6 languages anytime.',
    complianceNoteZh: '経歴は一度だけ。応募ごとに最適な履歴書を。',
    complianceNoteEn: 'Write once. Tailor to any role.',
  },
  kr: {
    code: 'kr',
    preferredTemplateLang: 'ko',
    defaultPaper: 'a4',
    photoNorm: 'optional',
    badgeZh: 'A4 · 한국어 우선',
    badgeEn: 'A4 · Korean Priority',
    tipZh: '已优先展示韩语与国际科技版式，随时可切换全部 6 语种。',
    tipEn: 'Korean A4 layouts prioritized. Switch across all 6 languages anytime.',
    complianceNoteZh: '경력은 한 번만. 지원마다 딱 맞는 이력서로.',
    complianceNoteEn: 'Write once. Tailor to any role.',
  },
}

export function detectRegionProfile(
  browserLang: string | null | undefined,
  activeUiLocale: string,
): RegionProfile {
  const raw = (browserLang || '').trim().toLowerCase()

  if (activeUiLocale === 'ja') return REGION_PROFILES.jp
  if (activeUiLocale === 'ko') return REGION_PROFILES.kr
  if (activeUiLocale === 'de') return { ...REGION_PROFILES.eu, preferredTemplateLang: 'de' }
  if (activeUiLocale === 'fr') return { ...REGION_PROFILES.eu, preferredTemplateLang: 'fr' }
  if (activeUiLocale === 'zh-TW') return REGION_PROFILES['hk-tw-sg']

  if (activeUiLocale === 'en') {
    if (raw.startsWith('de')) return { ...REGION_PROFILES.eu, preferredTemplateLang: 'de' }
    if (raw.startsWith('fr')) return { ...REGION_PROFILES.eu, preferredTemplateLang: 'fr' }
    if (raw.startsWith('ja')) return REGION_PROFILES.jp
    if (raw.startsWith('ko')) return REGION_PROFILES.kr
    if (raw === 'en-gb' || raw === 'en-au' || raw === 'en-nz' || raw === 'en-ie') return REGION_PROFILES['uk-au']
    if (raw === 'en-sg' || raw === 'en-hk') return { ...REGION_PROFILES['hk-tw-sg'], preferredTemplateLang: 'en' }
    return REGION_PROFILES.na
  }

  // activeUiLocale === 'zh'
  if (raw === 'zh-tw' || raw === 'zh-hk' || raw === 'zh-mo' || raw === 'zh-sg' || raw.includes('hant')) {
    return REGION_PROFILES['hk-tw-sg']
  }
  return REGION_PROFILES.cn
}
