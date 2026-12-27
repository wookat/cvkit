// 全球分地区自适应策略单一事实源：按访客语言/地区自动推荐模板排序、默认纸幅（A4 / US Letter）、证件照合规提示与本地化卖点（永不硬隐藏其他语种模板）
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
    badgeZh: '中国大陆 · A4 优先',
    badgeEn: 'China · A4 Priority',
    tipZh: '已按中文求职规范优先排序（A4 纸幅 · 支持校招 1 页 / 社招 / 考研 / 学术 CV），随时可切换其他 5 种语种模板。',
    tipEn: 'Prioritizing Chinese A4 templates (Campus, Experienced, Grad & Academic CV); switch to any of the 6 languages anytime.',
    complianceNoteZh: '草稿优先保存于本地浏览器，大简历派生时自动脱敏身份证号与家庭地址。',
    complianceNoteEn: 'Local-first privacy: sensitive ID and address fields are automatically redacted on derived resumes.',
  },
  'hk-tw-sg': {
    code: 'hk-tw-sg',
    preferredTemplateLang: 'zh',
    defaultPaper: 'a4',
    photoNorm: 'optional',
    badgeZh: '港澳台 / 新加坡 · 双语 A4',
    badgeEn: 'HK / TW / SG · Bilingual A4',
    tipZh: '适合跨区投递：大简历母库可一键派生中文 A4 与英文无照 US Letter / A4 双语分支。',
    tipEn: 'Built for cross-border hiring: derive both bilingual A4 and photo-free English ATS branches from one Master CV.',
    complianceNoteZh: '本地优先存储，免登录即可编辑与导出高清 PDF / Word。',
    complianceNoteEn: 'Local-first privacy with zero mandatory sign-up.',
  },
  na: {
    code: 'na',
    preferredTemplateLang: 'en',
    defaultPaper: 'letter',
    photoNorm: 'avoid',
    badgeZh: '北美 · US Letter 无照片 ATS',
    badgeEn: 'US / Canada · US Letter · Photo-Free ATS',
    tipZh: '美加求职规范建议采用 US Letter 纸幅且不放个人照片（防 ATS 解析与合规风险）；已为你优先展示英文 ATS 模板。',
    tipEn: 'US & Canada hiring norms favor US Letter paper and photo-free ATS layouts — English ATS templates are prioritized below.',
    complianceNoteZh: '无隐蔽订阅自动扣费 · 免费导出可选中文本矢量 PDF 与 Word。',
    complianceNoteEn: 'No $29/mo renewal traps · Free ATS-clean selectable PDF & editable DOCX export.',
  },
  'uk-au': {
    code: 'uk-au',
    preferredTemplateLang: 'en',
    defaultPaper: 'a4',
    photoNorm: 'avoid',
    badgeZh: '英澳 · A4 无照片 ATS',
    badgeEn: 'UK / AU · A4 · Photo-Free ATS',
    tipZh: '英国与澳洲职场推荐 A4 纸幅与无照片简洁版式；已优先展示英文旗舰模板，随时可切 6 语种。',
    tipEn: 'UK & Australian employers expect A4 paper and photo-free resumes — flagship English templates are prioritized below.',
    complianceNoteZh: '本地优先存储，尊重 GDPR / 数据隐私规范。',
    complianceNoteEn: 'Local-first privacy · GDPR-friendly with zero mandatory account creation.',
  },
  eu: {
    code: 'eu',
    preferredTemplateLang: 'de',
    defaultPaper: 'a4',
    photoNorm: 'optional',
    badgeZh: '欧洲 · A4 · GDPR 本地优先',
    badgeEn: 'Europe · A4 · GDPR Local-First',
    tipZh: '适配德/法与泛欧 A4 规范（支持 CEFR 语言等级与本地优先隐私保护），可一键切换德/法/英模板。',
    tipEn: 'Tailored for European A4 hiring (DE / FR / EN) with GDPR-friendly local-first storage — a modern ATS-clean upgrade over Europass.',
    complianceNoteZh: 'GDPR 友好：无需注册上传个人敏感信息即可本地制作并导出简历。',
    complianceNoteEn: 'GDPR Local-First: build and export resumes in your browser without mandatory cloud upload.',
  },
  jp: {
    code: 'jp',
    preferredTemplateLang: 'ja',
    defaultPaper: 'a4',
    photoNorm: 'standard',
    badgeZh: '日本 · A4 履歴書 / 職務経歴書',
    badgeEn: 'Japan · A4 Rirekisho & Shokumu',
    tipZh: '已优先展示日语模板（适配職務経歴書与日英/日中双语外资转职），可随时切换英文与中文版式。',
    tipEn: 'Prioritizing Japanese A4 layouts for Shokumu Keirekisho & bilingual Japan/Global roles; switch to EN/ZH anytime.',
    complianceNoteZh: '支持一库双派：同时维护日语与英文/中文双语职业分支。',
    complianceNoteEn: 'Maintain Japanese and English branches in sync inside one Master CV Archive.',
  },
  kr: {
    code: 'kr',
    preferredTemplateLang: 'ko',
    defaultPaper: 'a4',
    photoNorm: 'optional',
    badgeZh: '韩国 · A4 IT / 双语简历',
    badgeEn: 'Korea · A4 Tech & Bilingual CV',
    tipZh: '已优先展示韩语与科技双语模板（适配初创与外企 PDF 投递），随时可切换全部 6 语种。',
    tipEn: 'Prioritizing Korean & global tech A4 templates for startups and international roles; switch languages anytime.',
    complianceNoteZh: '支持韩/英双语分支与清晰 ATS 文本导出。',
    complianceNoteEn: 'Clean ATS-ready export with Korean and English branches in one archive.',
  },
}

export function detectRegionProfile(
  browserLang: string | null | undefined,
  activeUiLocale: 'zh' | 'en',
): RegionProfile {
  const raw = (browserLang || '').trim().toLowerCase()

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
