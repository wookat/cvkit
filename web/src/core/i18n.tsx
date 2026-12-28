// 全站 7 语种国际化引擎（简体中文 / 繁體中文 / English / 日本語 / 한국어 / Deutsch / Français）
// 零外部依赖 · 100% 键完备性校验 · localStorage 持久化 · 自动同步 <html lang>
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { localeFromGeoCountry, readEdgeGeoCountry } from '../../../shared/localeRegion'
import { EXTRA_LOCALE_DICTS } from './i18nLocales'

export type Locale = 'zh' | 'zh-TW' | 'en' | 'ja' | 'ko' | 'de' | 'fr'

export interface LocaleMeta {
  code: Locale
  nativeLabel: string
  shortLabel: string
  htmlLang: string
  landingPath: string
  siteTitle: string
}

export const SUPPORTED_LOCALES: ReadonlyArray<LocaleMeta> = [
  { code: 'en', nativeLabel: 'English', shortLabel: 'EN', htmlLang: 'en', landingPath: '/', siteTitle: 'NoteCV — Free Online Resume Builder & Master CV' },
  { code: 'zh', nativeLabel: '简体中文', shortLabel: '简中', htmlLang: 'zh-CN', landingPath: '/zh', siteTitle: '轻记简历 NoteCV — 免费在线简历制作与大简历母库' },
  { code: 'zh-TW', nativeLabel: '繁體中文', shortLabel: '繁中', htmlLang: 'zh-TW', landingPath: '/zh-tw', siteTitle: '輕記履歷 NoteCV — 免費線上履歷製作與大履歷母庫' },
  { code: 'ja', nativeLabel: '日本語', shortLabel: '日本語', htmlLang: 'ja', landingPath: '/ja', siteTitle: 'NoteCV — 無料オンライン履歴書・職務経歴書作成 & マスター経歴' },
  { code: 'ko', nativeLabel: '한국어', shortLabel: '한국어', htmlLang: 'ko', landingPath: '/ko', siteTitle: 'NoteCV — 무료 온라인 이력서 제작 & 마스터 경력 관리' },
  { code: 'de', nativeLabel: 'Deutsch', shortLabel: 'DE', htmlLang: 'de', landingPath: '/de', siteTitle: 'NoteCV — Kostenloser Lebenslauf-Editor & Master-CV' },
  { code: 'fr', nativeLabel: 'Français', shortLabel: 'FR', htmlLang: 'fr', landingPath: '/fr', siteTitle: 'NoteCV — Créateur de CV gratuit & Master CV' },
]

export const LOCALE_META_MAP: Readonly<Record<Locale, LocaleMeta>> = Object.fromEntries(
  SUPPORTED_LOCALES.map(l => [l.code, l]),
) as Record<Locale, LocaleMeta>

export const LOCALE_STORAGE_KEY = 'cvkit:locale'
export const LOCALE_MANUAL_KEY = 'cvkit:locale_manual'
export const LOCALE_SESSION_KEY = 'cvkit:locale_session'
export const LANG_HINT_COOKIE = 'cvkit_lang_hint'

const CRAWLER_UA_RE = /googlebot|bingbot|baiduspider|bytespider|sogou|yisouspider|360spider|yandex|duckduckbot|applebot|gptbot|oai-searchbot|chatgpt-user|perplexitybot|claudebot|claude-searchbot|anthropic-ai|facebookexternalhit|twitterbot|linkedinbot|slackbot/i

export function isSearchCrawlerUa(ua?: string | null): boolean {
  return Boolean(ua && CRAWLER_UA_RE.test(ua))
}

export function isZhLocale(locale: Locale): boolean {
  return locale === 'zh' || locale === 'zh-TW'
}

export function normalizeLocale(raw: string | null | undefined): Locale | null {
  const s = (raw || '').trim().toLowerCase()
  if (!s) return null
  if (s === 'zh-tw' || s === 'zh-hk' || s === 'zh-mo' || s === 'zh-hant' || s.includes('hant')) return 'zh-TW'
  if (s === 'zh' || s === 'zh-cn' || s === 'zh-sg' || s.startsWith('zh')) return 'zh'
  if (s === 'en' || s.startsWith('en-')) return 'en'
  if (s === 'ja' || s.startsWith('ja-')) return 'ja'
  if (s === 'ko' || s.startsWith('ko-')) return 'ko'
  if (s === 'de' || s.startsWith('de-')) return 'de'
  if (s === 'fr' || s.startsWith('fr-')) return 'fr'
  return null
}

const ZH = {
  // Navigation & App Shell
  'nav.templates': '模板中心',
  'nav.templatesShort': '模板',
  'nav.resumes': '我的简历',
  'nav.resumesShort': '简历',
  'nav.master': '大简历母库',
  'nav.masterShort': '大简历',
  'nav.progress': '投递记录',
  'nav.progressShort': '投递',
  'nav.discover': '更多',
  'nav.moreShort': '更多',
  'nav.community': '社区与经验',
  'nav.communityShort': '社区',
  'nav.docs': '使用指南',
  'nav.docsShort': '指南',
  'nav.gallery': '简历广场',
  'nav.admin': '后台',
  'nav.adminFull': '管理后台',
  'nav.account': '账号与会员',
  'nav.builder': 'AI 访谈建库',
  'nav.editor': '工作台',
  'nav.live': '实时观摩',
  'nav.searchPlaceholder': '搜索或跳转',
  'nav.continueEdit': '继续编辑',
  'nav.loginLocal': '登录',
  'nav.login': '登录',
  'nav.logout': '退出登录',
  'nav.homeTitle': '返回 轻记简历 首页',
  'nav.themeToLight': '浅色模式',
  'nav.themeToDark': '深色模式',
  'nav.langSwitch': '切换语言',
  'nav.langBadge': '简中',
  'nav.syncNow': '同步上云',
  'nav.discard': '忽略',
  'nav.localDraftDetected': '发现未同步草稿：',

  // Landing Page (Minimal, Consumer-Calm Copy)
  'landing.nav.gallery': '简历广场',
  'landing.nav.account': '账号',
  'landing.nav.accountShort': '账号',
  'landing.nav.workspace': '进入工作台',
  'landing.nav.startFree': '免费开始',
  'landing.hero.badge': '精选专业版式 · 免费导出 PDF 与 Word',
  'landing.hero.h1': '经历记一次，简历随手出',
  'landing.hero.subtitle': '专业干净版式，免费导出高清 PDF 与可编辑 Word',
  'landing.hero.ctaStart': '挑选模板',
  'landing.hero.ctaResumes': '我的简历',
  'landing.demo.title': '点选切换，纸面实时更新',
  'landing.demo.hint': '试着切换分支、列数或主题色',
  'landing.demo.enter': '开始制作',
  'landing.demo.cardLabel': '编辑卡片',
  'landing.demo.layoutLabel': '排版列数',
  'landing.demo.col2': '2 列',
  'landing.demo.col3': '3 列',
  'landing.demo.entriesLabel': '增减经历',
  'landing.demo.colorLabel': '主题色',
  'landing.demo.fitBadge': '✓ 一页自动对齐',
  'landing.persona.title': '为每一次认真投递而设计',
  'landing.persona1.tag': '大简历母库',
  'landing.persona1.title': '所有经历记在一处',
  'landing.persona1.desc': '平时随手记下项目与成绩，不同岗位一键派生对应版本。',
  'landing.persona2.tag': '精选版式',
  'landing.persona2.title': '一键换版不跑位',
  'landing.persona2.desc': '覆盖校招、社招、考研复试与学术申请，自动贴合标准一页。',
  'landing.persona3.tag': '随手改，直接下',
  'landing.persona3.title': '手动与 AI 都能改',
  'landing.persona3.desc': '填表、画布直改或用 AI 润色，PDF 与 Word 免费导出。',
  'landing.featured.title': '精选模板',
  'landing.featured.subtitle': '点选预览，一键套用',
  'landing.featured.all': '查看全部 {total} 套',
  'landing.featured.use': '使用',
  'landing.devbar.text': '支持连接 Claude Code、Codex、Cursor 与 Antigravity 协作改简历',
  'landing.devbar.cta': '查看接入',
  'landing.footer.byRole': '按职业找简历',

  // Template Gallery
  'tpl.title': '模板中心',
  'tpl.subtitle': '挑一套顺眼的版式，点选预览，一键套用',
  'tpl.count': '{shown} / {total}',
  'tpl.tabOfficial': '官方模板 ({count})',
  'tpl.tabCommunity': '社区原创 ({count})',
  'tpl.tabFavorites': '我的收藏 ({count})',
  'tpl.favorites': '收藏 ({count})',
  'tpl.searchPlaceholder': '搜索岗位、行业或风格…',
  'tpl.clearFilter': '清空筛选',
  'tpl.sortLabel': '排序',
  'tpl.sortRecommended': '推荐',
  'tpl.sortForYou': '猜你喜欢',
  'tpl.sortMostUsed': '使用最多',
  'tpl.sortHottest': '最热门',
  'tpl.langLabel': '简历语言',
  'tpl.langAll': '全部语言',
  'tpl.langZh': '中文',
  'tpl.langEn': 'English',
  'tpl.langJa': '日本語',
  'tpl.langKo': '한국어',
  'tpl.langDe': 'Deutsch',
  'tpl.langFr': 'Français',
  'tpl.axisScenario': '场景',
  'tpl.axisIndustry': '行业',
  'tpl.axisStyle': '风格',
  'tpl.togglePhoto': '带照片',
  'tpl.toggleMultiPage': '2–3 页',
  'tpl.toggleLetter': 'US Letter',
  'tpl.all': '全部',
  'tpl.emptyTitle': '没有匹配的模板',
  'tpl.emptyDesc': '换个筛选条件试试，或查看全部 {total} 套模板。',
  'tpl.emptyAction': '查看全部',
  'tpl.badgeFlagship': '精选',
  'tpl.use': '套用',
  'tpl.useThis': '使用此模板',
  'tpl.favorited': '已收藏',
  'tpl.favorite': '收藏',
  'tpl.currentList': '当前列表（{count}）',
  'tpl.switchingCss': '切换样式中…',

  // Editor Toolbar
  'editor.back': '返回',
  'editor.titlePlaceholder': '未命名简历',
  'editor.savedLocal': '已保存',
  'editor.savedCloud': '已同步',
  'editor.mode.form': '填表',
  'editor.mode.canvas': '画布直改',
  'editor.mode.md': 'Markdown',
  'editor.mode.source': '源码',
  'editor.mode.proMenu': '更多模式',
  'editor.mode.proMaster': '大简历母库',
  'editor.mode.proMasterHint': '按岗组合',
  'editor.mode.formShort': '填表',
  'editor.mode.previewShort': '预览',
  'editor.mode.moreShort': '更多',
  'editor.splitPreview': '分屏预览',
  'editor.insert': '插入',
  'editor.layout': '排版',
  'editor.layoutTools': '排版与体检',
  'editor.aiAssistant': 'AI 助手',
  'editor.history': '历史',
  'editor.loginSync': '登录同步',
  'editor.syncToCloud': '同步',
  'editor.rendering': '导出中',
  'editor.exportPdf': '导出 PDF',
  'editor.exportPrintPdf': '矢量打印 / PDF',
  'editor.exportRecommended': '推荐',
  'editor.exportCloudPdf': '云端高清 PDF',
  'editor.exportDocx': '导出 Word (.docx)',
  'editor.exportDocxHint': '可编辑',
  'editor.exportPng': '导出 PNG',
  'editor.exportMd': '导出 Markdown',
  'editor.pagesUnit': '页',

  // Inspector Panel
  'inspector.tabStyle': '排版外观',
  'inspector.tabAts': '投递体检',
  'inspector.reset': '重置',
  'inspector.templateAndPaper': '模板',
  'inspector.advancedIntl': '纸幅与国际',
  'inspector.paperLabel': '纸张',
  'inspector.changeSkin': '更换模板 →',
  'inspector.paperA4': 'A4',
  'inspector.paperLetter': 'US Letter',
  'inspector.atsBlindTitle': '无照片模式',
  'inspector.atsBlindDesc': '隐藏头像，适配海外 ATS 规范',
  'inspector.typography': '字号与间距',
  'inspector.fontSize': '字号',
  'inspector.lineHeight': '行距',
  'inspector.fontFamily': '字体',
  'inspector.defaultSkin': '默认',
  'inspector.accentColor': '主题色',
  'inspector.customColor': '自选',
  'inspector.avatarSection': '头像与图片',
  'inspector.resetPos': '重置位置',
  'inspector.hidden': '已隐藏',
  'inspector.replacePhoto': '更换照片',
  'inspector.uploadPhoto': '上传照片',
  'inspector.hide': '隐藏',
  'inspector.remove': '移除',
  'inspector.show': '显示',
  'inspector.shapeCircle': '圆形',
  'inspector.shapeRound': '圆角',
  'inspector.shapeSquare': '方形',
  'inspector.avatarWidth': '头像宽度',
  'inspector.insertImage': '插入图片',
  'inspector.targetPages': '页数控制',
  'inspector.overflow': '超页',
  'inspector.auto': '自动',
  'inspector.autoFitBtn': '压至 {pages} 页',
  'inspector.canvasZoom': '缩放',
  'inspector.downloadMd': '下载 .md',
  'inspector.downloadDocx': '导出 .docx',
  'inspector.exportPngShort': '导出 PNG',

  // Resume List
  'resumes.title': '我的简历',
  'resumes.count': '{count} 份',
  'resumes.localBadge': '离线可用',
  'resumes.localDesc': '直接编辑，随时登录同步多端。',
  'resumes.searchPlaceholder': '搜索简历…',
  'resumes.viewList': '列表',
  'resumes.viewGrid': '卡片',
  'resumes.newBtn': '新建简历',
  'resumes.emptyTitle': '还没有简历',
  'resumes.emptyDesc': '挑一套喜欢的模板，或直接导入旧简历开始。',
  'resumes.emptyAction': '挑选模板',
  'resumes.noMatchTitle': '未找到匹配简历',
  'resumes.noMatchDesc': '清空搜索词查看全部。',
  'resumes.clearSearch': '清空搜索',
  'resumes.colName': '名称',
  'resumes.colTemplate': '模板',
  'resumes.colStatus': '状态',
  'resumes.colAction': '操作',
  'resumes.edit': '编辑',
  'resumes.statusLocal': '本地',
  'resumes.statusShared': '已公开',
  'resumes.statusCloud': '云端',

  // Quick Import
  'import.button': '导入简历',
  'import.buttonHint': 'PDF / Word',
  'import.parsing': '正在解析…',
  'import.success': '已导入「{title}」',
  'import.failed': '导入失败：{reason}',

  // Structured Form Editor
  'form.basicInfo': '基本信息',
  'form.nameLabel': '姓名',
  'form.headlineLabel': '求职意向 / 头衔',
  'form.contactsLabel': '联系方式',
  'form.addContact': '添加一项',
  'form.addEntry': '添加一段',
  'form.addBullet': '添加要点',
  'form.addItem': '添加一条',
  'form.aiPolish': 'AI 润色',
  'form.aiPreviewTitle': 'AI 润色建议',
  'form.aiAccept': '采用',
  'form.aiDiscard': '放弃',
  'form.aiApplied': '已应用润色建议',
  'form.addModuleShort': '加模块',
  'form.addModuleTitle': '添加简历模块',
  'form.addModuleHint': '按需添加教育、项目、科研、技能等模块',
  'form.addModuleBtn': '选择模块',

  // ATS Check Panel
  'ats.scoreTitle': 'ATS 体检评分',
  'ats.checksTitle': '检查项',
  'ats.plainTextTitle': '纯文本阅读顺序',
  'ats.plainTextHint': '招聘系统解析出的文本顺序',
  'ats.jdTitle': '岗位 JD 匹配',
  'ats.jdPlaceholder': '粘贴目标岗位 JD，即时查看关键词命中情况…',
  'ats.jdHitRate': '命中率',
  'ats.jdMatched': '已命中 ({count})',
  'ats.jdMissing': '建议补充 ({count})',
  'ats.metricsCount': '量化成果',
  'ats.wordCount': '字数',
} as const

export type I18nKey = keyof typeof ZH

const EN: Record<I18nKey, string> = {
  // Navigation & App Shell
  'nav.templates': 'Templates',
  'nav.templatesShort': 'Templates',
  'nav.resumes': 'Resumes',
  'nav.resumesShort': 'Resumes',
  'nav.master': 'Master CV',
  'nav.masterShort': 'Master',
  'nav.progress': 'Applications',
  'nav.progressShort': 'Jobs',
  'nav.discover': 'More',
  'nav.moreShort': 'More',
  'nav.community': 'Community',
  'nav.communityShort': 'Community',
  'nav.docs': 'Guide',
  'nav.docsShort': 'Guide',
  'nav.gallery': 'Gallery',
  'nav.admin': 'Admin',
  'nav.adminFull': 'Admin Console',
  'nav.account': 'Account',
  'nav.builder': 'AI Builder',
  'nav.editor': 'Studio',
  'nav.live': 'Live Watch',
  'nav.searchPlaceholder': 'Search or jump',
  'nav.continueEdit': 'Resume Editing',
  'nav.loginLocal': 'Sign in',
  'nav.login': 'Sign in',
  'nav.logout': 'Sign out',
  'nav.homeTitle': 'NoteCV Home',
  'nav.themeToLight': 'Light mode',
  'nav.themeToDark': 'Dark mode',
  'nav.langSwitch': 'Language',
  'nav.langBadge': 'EN',
  'nav.syncNow': 'Sync',
  'nav.discard': 'Dismiss',
  'nav.localDraftDetected': 'Unsynced drafts: ',

  // Landing Page (Minimal, Consumer-Calm Copy)
  'landing.nav.gallery': 'Gallery',
  'landing.nav.account': 'Account',
  'landing.nav.accountShort': 'Account',
  'landing.nav.workspace': 'Workspace',
  'landing.nav.startFree': 'Start Free',
  'landing.hero.badge': 'Free PDF & Word Export · No Paywall',
  'landing.hero.h1': 'Write once. Tailor to any role.',
  'landing.hero.subtitle': 'Clean ATS-ready templates. Free PDF & Word export.',
  'landing.hero.ctaStart': 'Browse Templates',
  'landing.hero.ctaResumes': 'My Resumes',
  'landing.demo.title': 'Click to preview live changes',
  'landing.demo.hint': 'Switch branches, columns, or accent colors',
  'landing.demo.enter': 'Start Editing',
  'landing.demo.cardLabel': 'Edit Card',
  'landing.demo.layoutLabel': 'Columns',
  'landing.demo.col2': '2 Col',
  'landing.demo.col3': '3 Col',
  'landing.demo.entriesLabel': 'Entries',
  'landing.demo.colorLabel': 'Accent',
  'landing.demo.fitBadge': '✓ Fits cleanly on 1 page',
  'landing.persona.title': 'Built for every application',
  'landing.persona1.tag': 'Master CV',
  'landing.persona1.title': 'Keep every experience in one place',
  'landing.persona1.desc': 'Save projects once and branch tailored resumes for each role.',
  'landing.persona2.tag': 'Clean Layouts',
  'landing.persona2.title': 'Switch styles without losing alignment',
  'landing.persona2.desc': 'ATS-safe layouts calibrated to fit cleanly on 1 page.',
  'landing.persona3.tag': 'Edit & Export',
  'landing.persona3.title': 'Manual or AI, export free',
  'landing.persona3.desc': 'Edit directly on the page or with AI, then download PDF or Word.',
  'landing.featured.title': 'Featured Templates',
  'landing.featured.subtitle': 'Click to preview and start editing',
  'landing.featured.all': 'View all {total} templates',
  'landing.featured.use': 'Use',
  'landing.devbar.text': 'Works with Claude Code, Codex, Cursor & Antigravity via MCP',
  'landing.devbar.cta': 'Setup Guide',
  'landing.footer.byRole': 'Browse by Role',

  // Template Gallery
  'tpl.title': 'Templates',
  'tpl.subtitle': 'Pick a clean, recruiter-ready layout — preview and start free.',
  'tpl.count': '{shown} / {total}',
  'tpl.tabOfficial': 'Official ({count})',
  'tpl.tabCommunity': 'Community ({count})',
  'tpl.tabFavorites': 'Saved ({count})',
  'tpl.favorites': 'Saved ({count})',
  'tpl.searchPlaceholder': 'Search role, industry, or style…',
  'tpl.clearFilter': 'Clear',
  'tpl.sortLabel': 'Sort',
  'tpl.sortRecommended': 'Recommended',
  'tpl.sortForYou': 'For You',
  'tpl.sortMostUsed': 'Most Used',
  'tpl.sortHottest': 'Popular',
  'tpl.langLabel': 'Language',
  'tpl.langAll': 'All Languages',
  'tpl.langZh': '中文',
  'tpl.langEn': 'English',
  'tpl.langJa': '日本語',
  'tpl.langKo': '한국어',
  'tpl.langDe': 'Deutsch',
  'tpl.langFr': 'Français',
  'tpl.axisScenario': 'Role',
  'tpl.axisIndustry': 'Industry',
  'tpl.axisStyle': 'Style',
  'tpl.togglePhoto': 'Photo',
  'tpl.toggleMultiPage': '2–3 Pages',
  'tpl.toggleLetter': 'US Letter',
  'tpl.all': 'All',
  'tpl.emptyTitle': 'No matching templates',
  'tpl.emptyDesc': 'Adjust filters or view all {total} templates.',
  'tpl.emptyAction': 'Show all',
  'tpl.badgeFlagship': 'Featured',
  'tpl.use': 'Use',
  'tpl.useThis': 'Use Template',
  'tpl.favorited': 'Saved',
  'tpl.favorite': 'Save',
  'tpl.currentList': 'List ({count})',
  'tpl.switchingCss': 'Switching…',

  // Editor Toolbar
  'editor.back': 'Back',
  'editor.titlePlaceholder': 'Untitled Resume',
  'editor.savedLocal': 'Saved',
  'editor.savedCloud': 'Synced',
  'editor.mode.form': 'Form',
  'editor.mode.canvas': 'Canvas',
  'editor.mode.md': 'Markdown',
  'editor.mode.source': 'Source',
  'editor.mode.proMenu': 'More',
  'editor.mode.proMaster': 'Master CV',
  'editor.mode.proMasterHint': 'Reuse blocks',
  'editor.mode.formShort': 'Form',
  'editor.mode.previewShort': 'Preview',
  'editor.mode.moreShort': 'More',
  'editor.splitPreview': 'Split View',
  'editor.insert': 'Insert',
  'editor.layout': 'Layout',
  'editor.layoutTools': 'Layout & ATS',
  'editor.aiAssistant': 'AI Assist',
  'editor.history': 'History',
  'editor.loginSync': 'Sign in',
  'editor.syncToCloud': 'Sync',
  'editor.rendering': 'Exporting',
  'editor.exportPdf': 'Export PDF',
  'editor.exportPrintPdf': 'Print / Vector PDF',
  'editor.exportRecommended': 'Best',
  'editor.exportCloudPdf': 'Cloud HD PDF',
  'editor.exportDocx': 'Export Word (.docx)',
  'editor.exportDocxHint': 'Editable',
  'editor.exportPng': 'Export PNG',
  'editor.exportMd': 'Download Markdown',
  'editor.pagesUnit': 'P',

  // Inspector Panel
  'inspector.tabStyle': 'Layout',
  'inspector.tabAts': 'ATS Check',
  'inspector.reset': 'Reset',
  'inspector.templateAndPaper': 'Template',
  'inspector.advancedIntl': 'Paper & Region',
  'inspector.paperLabel': 'Paper',
  'inspector.changeSkin': 'Change →',
  'inspector.paperA4': 'A4',
  'inspector.paperLetter': 'US Letter',
  'inspector.atsBlindTitle': 'Photo-free mode',
  'inspector.atsBlindDesc': 'Hide avatar for US/UK/EU standards',
  'inspector.typography': 'Typography',
  'inspector.fontSize': 'Font Size',
  'inspector.lineHeight': 'Line Height',
  'inspector.fontFamily': 'Font',
  'inspector.defaultSkin': 'Default',
  'inspector.accentColor': 'Accent Color',
  'inspector.customColor': 'Custom',
  'inspector.avatarSection': 'Photo & Media',
  'inspector.resetPos': 'Reset',
  'inspector.hidden': 'Hidden',
  'inspector.replacePhoto': 'Replace',
  'inspector.uploadPhoto': 'Upload Photo',
  'inspector.hide': 'Hide',
  'inspector.remove': 'Remove',
  'inspector.show': 'Show',
  'inspector.shapeCircle': 'Circle',
  'inspector.shapeRound': 'Rounded',
  'inspector.shapeSquare': 'Square',
  'inspector.avatarWidth': 'Width',
  'inspector.insertImage': 'Insert Image',
  'inspector.targetPages': 'Page Fit',
  'inspector.overflow': 'Overflow',
  'inspector.auto': 'Auto',
  'inspector.autoFitBtn': 'Fit to {pages}p',
  'inspector.canvasZoom': 'Zoom',
  'inspector.downloadMd': '.md',
  'inspector.downloadDocx': '.docx',
  'inspector.exportPngShort': 'PNG',

  // Resume List
  'resumes.title': 'My Resumes',
  'resumes.count': '{count}',
  'resumes.localBadge': 'Offline Ready',
  'resumes.localDesc': 'Edit right away. Sign in anytime to sync.',
  'resumes.searchPlaceholder': 'Search resumes…',
  'resumes.viewList': 'List',
  'resumes.viewGrid': 'Grid',
  'resumes.newBtn': 'New Resume',
  'resumes.emptyTitle': 'No resumes yet',
  'resumes.emptyDesc': 'Pick a template or import an existing resume to begin.',
  'resumes.emptyAction': 'Browse Templates',
  'resumes.noMatchTitle': 'No matches found',
  'resumes.noMatchDesc': 'Clear search to view all resumes.',
  'resumes.clearSearch': 'Clear',
  'resumes.colName': 'Title',
  'resumes.colTemplate': 'Template',
  'resumes.colStatus': 'Status',
  'resumes.colAction': 'Actions',
  'resumes.edit': 'Edit',
  'resumes.statusLocal': 'Local',
  'resumes.statusShared': 'Public',
  'resumes.statusCloud': 'Cloud',

  // Quick Import
  'import.button': 'Import',
  'import.buttonHint': 'PDF / Word',
  'import.parsing': 'Parsing…',
  'import.success': 'Imported "{title}"',
  'import.failed': 'Import failed: {reason}',

  // Structured Form Editor
  'form.basicInfo': 'Basics',
  'form.nameLabel': 'Full Name',
  'form.headlineLabel': 'Target Role',
  'form.contactsLabel': 'Contact & Links',
  'form.addContact': 'Add Contact',
  'form.addEntry': 'Add Entry',
  'form.addBullet': 'Add Bullet',
  'form.addItem': 'Add Item',
  'form.aiPolish': 'AI Polish',
  'form.aiPreviewTitle': 'AI Suggestion',
  'form.aiAccept': 'Apply',
  'form.aiDiscard': 'Discard',
  'form.aiApplied': 'Applied',
  'form.addModuleShort': 'Section',
  'form.addModuleTitle': 'Add Section',
  'form.addModuleHint': 'Choose a section to add to your resume',
  'form.addModuleBtn': 'Choose',

  // ATS Check Panel
  'ats.scoreTitle': 'ATS Score',
  'ats.checksTitle': 'Checks',
  'ats.plainTextTitle': 'Plain-Text Order',
  'ats.plainTextHint': 'Linear reading order seen by ATS',
  'ats.jdTitle': 'JD Keyword Match',
  'ats.jdPlaceholder': 'Paste a job description to check keyword coverage…',
  'ats.jdHitRate': 'Match',
  'ats.jdMatched': 'Matched ({count})',
  'ats.jdMissing': 'Missing ({count})',
  'ats.metricsCount': 'Metrics',
  'ats.wordCount': 'Words',
}

export const I18N_DICT: Readonly<Record<Locale, Readonly<Record<I18nKey, string>>>> = {
  zh: ZH,
  en: EN,
  'zh-TW': EXTRA_LOCALE_DICTS['zh-TW'],
  ja: EXTRA_LOCALE_DICTS.ja,
  ko: EXTRA_LOCALE_DICTS.ko,
  de: EXTRA_LOCALE_DICTS.de,
  fr: EXTRA_LOCALE_DICTS.fr,
}

const PATH_LOCALE_MAP: Readonly<Record<string, Locale>> = {
  '/zh': 'zh',
  '/zh-tw': 'zh-TW',
  '/en': 'en',
  '/ja': 'ja',
  '/ko': 'ko',
  '/de': 'de',
  '/fr': 'fr',
}

function detectBrowserLocale(browserLang: string | null | undefined, browserLangs?: readonly string[]): Locale | null {
  const candidates = browserLangs?.length ? [...browserLangs, ...(browserLang ? [browserLang] : [])] : browserLang ? [browserLang] : []
  let firstSupported: Locale | null = null
  for (const tag of candidates) {
    const loc = normalizeLocale(tag)
    if (!loc) continue
    if (!firstSupported) firstSupported = loc
    // 首选列表里若带明确非英语母语，直接采用
    if (loc !== 'en') return loc
  }
  return firstSupported
}

export function detectInitialLocale(
  stored: string | null | undefined,
  browserLang: string | null | undefined,
  pathname?: string,
  search?: string,
  cfCountry?: string | null,
  opts?: { isBot?: boolean; browserLangs?: readonly string[] },
): Locale {
  const rawPath = (pathname || '').trim()
  const cleanPath = rawPath.replace(/\/+$/, '').toLowerCase()
  for (const [prefix, loc] of Object.entries(PATH_LOCALE_MAP)) {
    if (cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)) return loc
  }
  if (search) {
    const qLang = normalizeLocale(new URLSearchParams(search).get('lang'))
    if (qLang) return qLang
  }
  // 搜索引擎与 AI 爬虫访问规范英文根路径 `/` 时始终保持纯英文，避免干扰 Googlebot/GEO 收录
  if (opts?.isBot && rawPath === '/') return 'en'

  // 用户此前手动切换并保存过的语种优先（即使访问 / 也不再强行跳走）
  const storedLoc = normalizeLocale(stored)
  if (storedLoc) return storedLoc

  // 自动识别访客语言 + Cloudflare 边缘地区（浏览器非英语母语优先；浏览器为英文/未知时结合所在国家地区自动切换）
  const browserLoc = detectBrowserLocale(browserLang, opts?.browserLangs)
  const geoLoc = localeFromGeoCountry(cfCountry)
  if (browserLoc && browserLoc !== 'en') return browserLoc
  if (geoLoc && geoLoc !== 'en') return geoLoc
  if (browserLoc) return browserLoc
  if (geoLoc) return geoLoc
  return 'en'
}

export function translate(locale: Locale, key: I18nKey, vars?: Record<string, string | number>): string {
  const template = I18N_DICT[locale]?.[key] ?? I18N_DICT.en[key] ?? I18N_DICT.zh[key] ?? key
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`))
}

interface I18nContextValue {
  locale: Locale
  isZh: boolean
  setLocale: (next: Locale) => void
  toggleLocale: () => void
  t: (key: I18nKey, vars?: Record<string, string | number>) => string
}

const I18N_LANDING_PATHS = new Set(['', '/', '/zh', '/zh-tw', '/en', '/ja', '/ko', '/de', '/fr'])

const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  isZh: false,
  setLocale: () => {},
  toggleLocale: () => {},
  t: (key, vars) => translate('en', key, vars),
})

export function detectPathPrefixLocale(pathname?: string): Locale | null {
  const cleanPath = (pathname || '').trim().replace(/\/+$/, '').toLowerCase()
  for (const [prefix, loc] of Object.entries(PATH_LOCALE_MAP)) {
    if (cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)) return loc
  }
  return null
}

function consumeLangHintCookie(): Locale | null {
  try {
    if (typeof document === 'undefined' || !document.cookie) return null
    const m = document.cookie.match(/(?:^|;\s*)cvkit_lang_hint=([^;]+)/)
    if (!m) return null
    const loc = normalizeLocale(decodeURIComponent(m[1]))
    document.cookie = `${LANG_HINT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`
    return loc
  } catch {
    return null
  }
}

function readStoredManualLocale(pathname?: string): string | null {
  try {
    const clean = (pathname || '').trim().replace(/\/+$/, '').toLowerCase()
    const isRootLanding = clean === '' || clean === '/'
    // On app routes (e.g. /templates, /resumes, /master), honor active tab session locale first
    // so visiting /zh or /ja and navigating to /resumes never silently drops the chosen locale.
    if (!isRootLanding && typeof sessionStorage !== 'undefined') {
      const sess = normalizeLocale(sessionStorage.getItem(LOCALE_SESSION_KEY))
      if (sess) return sess
    }
    if (typeof localStorage === 'undefined') return null
    // 仅当用户曾手动选择过语言（或旧版明确存过非默认语种）才视为显式偏好，避免此前 `/` 自动写入的 'en' 锁死自动切换
    const val = localStorage.getItem(LOCALE_STORAGE_KEY)
    const manual = localStorage.getItem(LOCALE_MANUAL_KEY)
    if (manual === '1') return val
    if (val && val !== 'en') return val
    return null
  } catch {
    return null
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const pathname = typeof location !== 'undefined' ? location.pathname : ''
    const search = typeof location !== 'undefined' ? location.search : ''
    const pathLoc = detectPathPrefixLocale(pathname)
    const queryLoc = search ? normalizeLocale(new URLSearchParams(search).get('lang')) : null
    const hintLoc = consumeLangHintCookie()

    // Explicit `/en` 301 redirect hint cookie locks English so visitors are not bounced back to `/zh`.
    if (!pathLoc && !queryLoc && hintLoc) {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(LOCALE_STORAGE_KEY, hintLoc)
          localStorage.setItem(LOCALE_MANUAL_KEY, '1')
        }
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem(LOCALE_SESSION_KEY, hintLoc)
        }
      } catch {
        // ignore storage errors
      }
      return hintLoc
    }

    const resolved = detectInitialLocale(
      readStoredManualLocale(pathname),
      typeof navigator !== 'undefined' ? navigator.language : '',
      pathname,
      search,
      readEdgeGeoCountry(),
      {
        isBot: typeof navigator !== 'undefined' && isSearchCrawlerUa(navigator.userAgent),
        browserLangs: typeof navigator !== 'undefined' && Array.isArray(navigator.languages) ? navigator.languages : undefined,
      },
    )

    // Persist explicit locale landing visits (/zh, /ja, /de, /fr, ?lang=...) into tab sessionStorage
    // so subsequent navigation to /templates, /resumes, /master stays in that language.
    if (pathLoc || queryLoc) {
      try {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem(LOCALE_SESSION_KEY, resolved)
        }
        if ((pathLoc === 'en' || queryLoc === 'en') && typeof localStorage !== 'undefined') {
          localStorage.setItem(LOCALE_STORAGE_KEY, 'en')
          localStorage.setItem(LOCALE_MANUAL_KEY, '1')
        }
      } catch {
        // ignore storage errors
      }
    }

    return resolved
  })

  useEffect(() => {
    const clean =
      typeof location !== 'undefined' ? location.pathname.replace(/\/+$/, '').toLowerCase() : ''
    if (typeof document !== 'undefined') {
      document.documentElement.lang = LOCALE_META_MAP[locale].htmlLang
      if (I18N_LANDING_PATHS.has(clean)) {
        document.title = LOCALE_META_MAP[locale].siteTitle
      }
    }
    // 真人访问根路径 `/` 自动切至母语时，无刷新同步地址栏至 /zh /ja /ko /de /fr /zh-tw；
    // 若通过 `/?lang=en`（如 `/en` 跳转）进入并已锁定语种，则无刷新清理 `?lang=` 参数保持地址栏干净
    try {
      if (typeof window !== 'undefined' && typeof location !== 'undefined') {
        if (I18N_LANDING_PATHS.has(clean) && location.search) {
          const params = new URLSearchParams(location.search)
          if (params.has('lang')) {
            params.delete('lang')
            const rest = params.toString()
            const targetPath = LOCALE_META_MAP[locale].landingPath
            window.history.replaceState({}, '', `${targetPath}${rest ? `?${rest}` : ''}${location.hash}`)
          }
        } else if (clean === '' && locale !== 'en' && !isSearchCrawlerUa(navigator.userAgent)) {
          const targetPath = LOCALE_META_MAP[locale].landingPath
          window.history.replaceState({}, '', `${targetPath}${location.search}${location.hash}`)
        }
      }
    } catch {
      // ignore history errors
    }
  }, [locale])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LOCALE_STORAGE_KEY, next)
        localStorage.setItem(LOCALE_MANUAL_KEY, '1')
      }
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(LOCALE_SESSION_KEY, next)
      }
    } catch {
      // ignore storage quota errors
    }
    try {
      if (typeof window !== 'undefined' && typeof location !== 'undefined') {
        const clean = location.pathname.replace(/\/+$/, '').toLowerCase()
        if (I18N_LANDING_PATHS.has(clean)) {
          const targetPath = LOCALE_META_MAP[next].landingPath
          if (location.pathname !== targetPath) {
            window.history.replaceState({}, '', `${targetPath}${location.search}${location.hash}`)
          }
        }
      }
    } catch {
      // ignore history errors
    }
  }, [])

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'zh' ? 'en' : 'zh')
  }, [locale, setLocale])

  const t = useCallback(
    (key: I18nKey, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale],
  )

  const value = useMemo(
    () => ({ locale, isZh: isZhLocale(locale), setLocale, toggleLocale, t }),
    [locale, setLocale, toggleLocale, t],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext)
}
