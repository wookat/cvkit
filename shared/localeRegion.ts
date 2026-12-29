// 全球分地区自适应策略单一事实源：按访客语言/地区自动推荐模板排序与默认纸幅（永不硬隐藏其他语种，克制极简文案）
import type { TemplateLang } from './templateCatalogMeta'

export type RegionCode = 'cn' | 'hk-tw-sg' | 'na' | 'uk-au' | 'eu' | 'jp' | 'kr'
export type PhotoNorm = 'standard' | 'optional' | 'avoid'
export type ProfileRegionNorm = 'cn' | 'zh-tw' | 'intl' | 'eu' | 'jp' | 'kr'
export type RegionSortPolicy = 'strict-ats-first' | 'balanced-visual' | 'native-first'

export interface RegionProfile {
  code: RegionCode
  preferredTemplateLang: TemplateLang
  defaultPaper: 'a4' | 'letter'
  photoNorm: PhotoNorm
  profileNorm: ProfileRegionNorm
  regionSortPolicy: RegionSortPolicy
  dateLocale: string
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
    profileNorm: 'cn',
    regionSortPolicy: 'balanced-visual',
    dateLocale: 'zh-CN',
    badgeZh: 'A4 · 中文优先',
    badgeEn: 'A4 · Chinese Priority',
    tipZh: '已按中文求职版式优先展示。',
    tipEn: 'Clean layouts tailored to your region.',
    complianceNoteZh: '经历记一次，简历随手出。',
    complianceNoteEn: 'Write once. Tailor to any role.',
  },
  'hk-tw-sg': {
    code: 'hk-tw-sg',
    preferredTemplateLang: 'zh',
    defaultPaper: 'a4',
    photoNorm: 'optional',
    profileNorm: 'zh-tw',
    regionSortPolicy: 'balanced-visual',
    dateLocale: 'zh-TW',
    badgeZh: 'A4 · 繁體與雙語',
    badgeEn: 'A4 · Bilingual Ready',
    tipZh: '已優先展示繁體與雙語版型。',
    tipEn: 'Bilingual A4 layouts prioritized.',
    complianceNoteZh: '經歷記一次，履歷隨手出。',
    complianceNoteEn: 'Write once. Tailor to any role.',
  },
  na: {
    code: 'na',
    preferredTemplateLang: 'en',
    defaultPaper: 'letter',
    photoNorm: 'avoid',
    profileNorm: 'intl',
    regionSortPolicy: 'strict-ats-first',
    dateLocale: 'en-US',
    badgeZh: 'US Letter · 无照 ATS',
    badgeEn: 'US Letter · Photo-Free ATS',
    tipZh: '已优先展示北美无照片 ATS 版式。',
    tipEn: 'US Letter photo-free ATS layouts prioritized.',
    complianceNoteZh: '干净专业版式，免费导出 PDF 与 Word。',
    complianceNoteEn: 'Write once. Tailor to any role.',
  },
  'uk-au': {
    code: 'uk-au',
    preferredTemplateLang: 'en',
    defaultPaper: 'a4',
    photoNorm: 'avoid',
    profileNorm: 'intl',
    regionSortPolicy: 'strict-ats-first',
    dateLocale: 'en-GB',
    badgeZh: 'A4 · 无照 ATS',
    badgeEn: 'A4 · Photo-Free ATS',
    tipZh: '已优先展示英澳 A4 无照片版式。',
    tipEn: 'A4 photo-free ATS layouts prioritized.',
    complianceNoteZh: '干净专业版式，免费导出 PDF 与 Word。',
    complianceNoteEn: 'Write once. Tailor to any role.',
  },
  eu: {
    code: 'eu',
    preferredTemplateLang: 'de',
    defaultPaper: 'a4',
    photoNorm: 'optional',
    profileNorm: 'eu',
    regionSortPolicy: 'balanced-visual',
    dateLocale: 'de-DE',
    badgeZh: 'A4 · 欧洲版式',
    badgeEn: 'A4 · European Standard',
    tipZh: '已优先展示欧洲 A4 版式。',
    tipEn: 'European A4 layouts prioritized.',
    complianceNoteZh: '干净专业版式，免费导出 PDF 与 Word。',
    complianceNoteEn: 'Write once. Tailor to any role.',
  },
  jp: {
    code: 'jp',
    preferredTemplateLang: 'ja',
    defaultPaper: 'a4',
    photoNorm: 'standard',
    profileNorm: 'jp',
    regionSortPolicy: 'native-first',
    dateLocale: 'ja-JP',
    badgeZh: 'A4 · 日本語優先',
    badgeEn: 'A4 · Japanese Priority',
    tipZh: '已优先展示日语简历版式。',
    tipEn: 'Japanese A4 layouts prioritized.',
    complianceNoteZh: '経歴は一度だけ。応募ごとに最適な履歴書を。',
    complianceNoteEn: 'Write once. Tailor to any role.',
  },
  kr: {
    code: 'kr',
    preferredTemplateLang: 'ko',
    defaultPaper: 'a4',
    photoNorm: 'optional',
    profileNorm: 'kr',
    regionSortPolicy: 'native-first',
    dateLocale: 'ko-KR',
    badgeZh: 'A4 · 한국어 우선',
    badgeEn: 'A4 · Korean Priority',
    tipZh: '已优先展示韩语版式。',
    tipEn: 'Korean A4 layouts prioritized.',
    complianceNoteZh: '경력은 한 번만. 지원마다 딱 맞는 이력서로.',
    complianceNoteEn: 'Write once. Tailor to any role.',
  },
}

const COUNTRY_TO_UI_LOCALE: Readonly<Record<string, 'zh' | 'zh-TW' | 'ja' | 'ko' | 'de' | 'fr'>> = {
  CN: 'zh',
  TW: 'zh-TW',
  HK: 'zh-TW',
  MO: 'zh-TW',
  JP: 'ja',
  KR: 'ko',
  DE: 'de',
  AT: 'de',
  LI: 'de',
  CH: 'de',
  FR: 'fr',
  MC: 'fr',
  LU: 'fr',
}

const EU_ENGLISH_COUNTRIES: ReadonlySet<string> = new Set([
  'NL',
  'BE',
  'SE',
  'NO',
  'DK',
  'ES',
  'IT',
  'PL',
  'PT',
  'FI',
  'CZ',
])

export function localeFromGeoCountry(
  cfCountry: string | null | undefined,
  browserLang?: string | null,
): 'en' | 'zh' | 'zh-TW' | 'ja' | 'ko' | 'de' | 'fr' | null {
  const code = (cfCountry || '').trim().toUpperCase()
  if (!/^[A-Z]{2}$/.test(code) || code === 'XX' || code === 'T1') return null
  const lang = (browserLang || '').trim().toLowerCase()
  if (code === 'CH') {
    if (lang.startsWith('fr')) return 'fr'
    if (lang.startsWith('it')) return 'en'
    return 'de'
  }
  if (code === 'BE') {
    if (lang.startsWith('fr')) return 'fr'
    if (lang.startsWith('de')) return 'de'
    return 'en'
  }
  if (code === 'LU') {
    if (lang.startsWith('de')) return 'de'
    if (lang.startsWith('fr') || !lang) return 'fr'
    return 'en'
  }
  return COUNTRY_TO_UI_LOCALE[code] ?? 'en'
}

export function readEdgeGeoCountry(): string {
  try {
    if (typeof document === 'undefined') return ''
    const el = document.querySelector('meta[name="cvkit-country"]')
    const val = (el?.getAttribute('content') || '').trim().toUpperCase()
    return /^[A-Z]{2}$/.test(val) && val !== 'XX' && val !== 'T1' ? val : ''
  } catch {
    return ''
  }
}

export function detectRegionProfile(
  browserLang: string | null | undefined,
  activeUiLocale: string,
  cfCountry?: string | null,
): RegionProfile {
  const raw = (browserLang || '').trim().toLowerCase()
  const cc = (cfCountry || '').trim().toUpperCase()

  if (activeUiLocale === 'ja') return REGION_PROFILES.jp
  if (activeUiLocale === 'ko') return REGION_PROFILES.kr
  if (activeUiLocale === 'de') return { ...REGION_PROFILES.eu, preferredTemplateLang: 'de', dateLocale: 'de-DE' }
  if (activeUiLocale === 'fr') return { ...REGION_PROFILES.eu, preferredTemplateLang: 'fr', dateLocale: 'fr-FR' }
  if (activeUiLocale === 'zh-TW') return REGION_PROFILES['hk-tw-sg']

  if (activeUiLocale === 'en') {
    if (cc === 'GB' || cc === 'AU' || cc === 'NZ' || cc === 'IE') return REGION_PROFILES['uk-au']
    if (cc === 'US' || cc === 'CA') return REGION_PROFILES.na
    if (cc === 'FR' || cc === 'MC') return { ...REGION_PROFILES.eu, preferredTemplateLang: 'fr', dateLocale: 'fr-FR' }
    if (cc === 'DE' || cc === 'AT' || cc === 'LI') {
      return { ...REGION_PROFILES.eu, preferredTemplateLang: 'de', dateLocale: 'de-DE' }
    }
    if (cc === 'CH') {
      if (raw.startsWith('fr')) return { ...REGION_PROFILES.eu, preferredTemplateLang: 'fr', dateLocale: 'fr-CH' }
      if (raw.startsWith('de')) return { ...REGION_PROFILES.eu, preferredTemplateLang: 'de', dateLocale: 'de-CH' }
      return { ...REGION_PROFILES.eu, preferredTemplateLang: 'en', dateLocale: 'en-GB' }
    }
    if (cc === 'BE') {
      if (raw.startsWith('fr')) return { ...REGION_PROFILES.eu, preferredTemplateLang: 'fr', dateLocale: 'fr-BE' }
      return { ...REGION_PROFILES.eu, preferredTemplateLang: 'en', dateLocale: 'en-GB' }
    }
    if (cc === 'LU') {
      if (raw.startsWith('fr')) return { ...REGION_PROFILES.eu, preferredTemplateLang: 'fr', dateLocale: 'fr-LU' }
      if (raw.startsWith('de')) return { ...REGION_PROFILES.eu, preferredTemplateLang: 'de', dateLocale: 'de-LU' }
      return { ...REGION_PROFILES.eu, preferredTemplateLang: 'en', dateLocale: 'en-GB' }
    }
    if (EU_ENGLISH_COUNTRIES.has(cc)) {
      return { ...REGION_PROFILES.eu, preferredTemplateLang: 'en', dateLocale: 'en-GB' }
    }
    if (cc === 'SG' || cc === 'HK' || cc === 'TW' || cc === 'MO') {
      return { ...REGION_PROFILES['hk-tw-sg'], preferredTemplateLang: 'en', dateLocale: 'en-SG' }
    }
    if (cc === 'JP') return REGION_PROFILES.jp
    if (cc === 'KR') return REGION_PROFILES.kr
    if (cc === 'CN') return { ...REGION_PROFILES.cn, preferredTemplateLang: 'en' }

    if (raw.startsWith('de')) return { ...REGION_PROFILES.eu, preferredTemplateLang: 'de', dateLocale: 'de-DE' }
    if (raw.startsWith('fr')) return { ...REGION_PROFILES.eu, preferredTemplateLang: 'fr', dateLocale: 'fr-FR' }
    if (raw.startsWith('ja')) return REGION_PROFILES.jp
    if (raw.startsWith('ko')) return REGION_PROFILES.kr
    if (raw === 'en-gb' || raw === 'en-au' || raw === 'en-nz' || raw === 'en-ie') return REGION_PROFILES['uk-au']
    if (raw === 'en-sg' || raw === 'en-hk') return { ...REGION_PROFILES['hk-tw-sg'], preferredTemplateLang: 'en', dateLocale: 'en-SG' }
    return REGION_PROFILES.na
  }

  // activeUiLocale === 'zh'
  if (cc === 'TW' || cc === 'HK' || cc === 'MO' || cc === 'SG') {
    return REGION_PROFILES['hk-tw-sg']
  }
  if (raw === 'zh-tw' || raw === 'zh-hk' || raw === 'zh-mo' || raw === 'zh-sg' || raw.includes('hant')) {
    return REGION_PROFILES['hk-tw-sg']
  }
  return REGION_PROFILES.cn
}

const LOCALE_DATE_TAG: Readonly<Record<string, string>> = {
  en: 'en-US',
  zh: 'zh-CN',
  'zh-TW': 'zh-TW',
  ja: 'ja-JP',
  ko: 'ko-KR',
  de: 'de-DE',
  fr: 'fr-FR',
}

export function getProfileNormForLocale(locale: string): ProfileRegionNorm {
  if (locale === 'zh') return 'cn'
  if (locale === 'zh-TW') return 'zh-tw'
  if (locale === 'ja') return 'jp'
  if (locale === 'ko') return 'kr'
  if (locale === 'de' || locale === 'fr') return 'eu'
  return 'intl'
}

export function defaultTemplateIdForLocale(locale: string): string {
  if (locale === 'ja') return 'fg_181_ja_shokumu_swe'
  if (locale === 'ko') return 'fg_189_ko_backend_swe'
  if (locale === 'de') return 'fg_196_de_software_eng'
  if (locale === 'fr') return 'fg_200_fr_ingenieur_data'
  if (locale === 'zh' || locale === 'zh-TW') return 'fg_26_cn_tech_senior'
  return 'fg_01_ivy_classic'
}

export function buildRegionNormDirective(locale: string, regionCode?: string | null): string {
  const loc = (locale || 'en').trim()
  const reg = (regionCode || '').trim().toLowerCase()
  const langName: Record<string, string> = {
    en: 'English',
    zh: 'Simplified Chinese (简体中文)',
    'zh-TW': 'Traditional Chinese (繁體中文)',
    ja: 'Japanese (日本語)',
    ko: 'Korean (한국어)',
    de: 'German (Deutsch)',
    fr: 'French (Français)',
  }
  const targetLang = langName[loc] ?? 'English'

  if (loc === 'zh') {
    return `Language & Regional Standard: Respond in ${targetLang}. Default to A4 paper, concise STAR/XYZ quantified bullets, and Mainland China recruiting norms (or HK/TW/SG A4 bilingual style when region=${reg || 'cn'}).`
  }
  if (loc === 'zh-TW') {
    return `Language & Regional Standard: Respond in ${targetLang} (use Taiwanese/HK terminology such as 履歷, 專案, 績效). Default to A4 paper, photo optional, do NOT add Mainland-specific fields like 政治面貌 or 考研/保研 unless the user explicitly asks.`
  }
  if (loc === 'ja') {
    return `Language & Regional Standard: Respond in ${targetLang} using polite business Japanese (敬語・職務経歴書/履歴書 tone). Default to A4 paper, chronological/reverse-chronological 職務要約・職務経歴・活かせる経験・自己PR conventions. Never introduce Chinese recruiting jargon.`
  }
  if (loc === 'ko') {
    return `Language & Regional Standard: Respond in ${targetLang}. Default to A4 paper following Korean 이력서 / 경력기술서 conventions (핵심 역량, 경력 사항, 프로젝트 성과 with clear KPIs). Never introduce Chinese recruiting jargon.`
  }
  if (loc === 'de') {
    return `Language & Regional Standard: Respond in ${targetLang}. Default to DIN A4 paper following German Lebenslauf & EU GDPR norms (clear reverse-chronological dates MM/YYYY, concise factual achievements, photo optional, avoid unnecessary sensitive personal data).`
  }
  if (loc === 'fr') {
    return `Language & Regional Standard: Respond in ${targetLang}. Default to A4 paper following French CV & EU RGPD norms (Profil, Expériences Professionnelles, Formation, Compétences, Langues with CEFR levels, concise quantified impact).`
  }
  // English (NA vs UK/AU vs EU/SG)
  if (reg === 'uk-au') {
    return `Language & Regional Standard: Respond in English (UK/AU conventions). Default to A4 paper, strictly photo-free ATS layout (atsBlind: true, NO headshot, age, DOB, gender, marital status, or political affiliation), strong action verbs and Google XYZ quantified impact.`
  }
  if (reg === 'eu' || reg === 'hk-tw-sg') {
    return `Language & Regional Standard: Respond in English (International A4 conventions). Default to A4 paper, clean ATS single-column readability, concise quantified XYZ bullets, avoid China-specific domestic terms.`
  }
  return `Language & Regional Standard: Respond in English (North America ATS conventions). Default to US Letter paper, strictly photo-free EEOC-compliant layout (atsBlind: true, NEVER add photo, age, DOB, gender, marital status, or political affiliation), strong past-tense action verbs with Google XYZ metrics.`
}

export function formatRegionalDate(value: string | number | Date | null | undefined, locale: string): string {
  if (!value) return '—'
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  const tag = LOCALE_DATE_TAG[locale] ?? 'en-US'
  try {
    return new Intl.DateTimeFormat(tag, { year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
  } catch {
    return d.toISOString().slice(0, 10)
  }
}
