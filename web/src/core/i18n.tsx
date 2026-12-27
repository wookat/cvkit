// 全站 EN/ZH 国际化引擎（零外部依赖 · 类型安全词典 · localStorage 持久化 · 自动同步 <html lang>）
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Locale = 'zh' | 'en'

export const LOCALE_STORAGE_KEY = 'cvkit:locale'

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
  'nav.discover': '更多工具',
  'nav.moreShort': '更多',
  'nav.community': '社区与简历经验',
  'nav.communityShort': '社区与经验',
  'nav.docs': '使用指南',
  'nav.docsShort': '指南',
  'nav.gallery': '公开简历广场',
  'nav.admin': '后台',
  'nav.adminFull': '管理后台',
  'nav.account': '账号与会员',
  'nav.builder': 'AI 访谈建库',
  'nav.editor': '工作台',
  'nav.live': '实时观摩',
  'nav.searchPlaceholder': '搜索或跳转',
  'nav.continueEdit': '继续编辑',
  'nav.loginLocal': '本地模式 · 登录',
  'nav.login': '登录',
  'nav.logout': '退出登录',
  'nav.homeTitle': '返回 简记 NoteCV 官网首页',
  'nav.themeToLight': '切换至浅色画布',
  'nav.themeToDark': '切换至深色画布',
  'nav.langSwitch': '切换语言 (Switch to English)',
  'nav.langBadge': 'EN',
  'nav.syncNow': '一键同步云端',
  'nav.discard': '丢弃',
  'nav.localDraftDetected': '检测到本地草稿：',

  // Landing Page (Mainstream All-Industry Positioning)
  'landing.nav.gallery': '简历广场',
  'landing.nav.account': '账号中心',
  'landing.nav.accountShort': '账号',
  'landing.nav.workspace': '我的工作台',
  'landing.nav.startFree': '免费开始制作',
  'landing.hero.badge': '{total} 套全行业官方与社区原创模板 · 公测云端不限量 · 免费领 Pro / Max 会员',
  'landing.hero.h1': '选一套好模板，几分钟写好你的简历',
  'landing.hero.subtitle':
    '像填表一样轻松增删多段教育、实习、项目与科研经历，支持画布直改、Word 级 MD 预览、自定义 CSS 与画布框选指给多模态 AI Agent 精修，免费导出矢量 PDF 与可编辑 Word。',
  'landing.hero.ctaStart': '挑选行业模板开始',
  'landing.hero.ctaResumes': '继续编辑我的简历',
  'landing.demo.title': '左边填表，右边实时成稿',
  'landing.demo.hint': '点选体验增减多段经历、切换 2列/3列 排版与更换配色',
  'landing.demo.enter': '进入工作台免费制作',
  'landing.demo.cardLabel': '体验结构化填表',
  'landing.demo.layoutLabel': '条目排布列数',
  'landing.demo.col2': '2 列',
  'landing.demo.col3': '3 列',
  'landing.demo.entriesLabel': '多段经历自由增减',
  'landing.demo.colorLabel': '一键更换主题色',
  'landing.demo.fitBadge': '✓ 自动对齐 · 一页高清 PDF / Word',
  'landing.persona.title': '无论什么专业与求职阶段，都能顺手好用',
  'landing.persona1.tag': '新手小白与应届生',
  'landing.persona1.title': '像填表一样写简历，口语草稿一键变专业',
  'landing.persona1.desc':
    '多段实习、项目、竞赛一键「+ 添加一段」与 1–6 列对齐；不会提炼亮点直接写大白话，点「AI 润色这段」一键生成 STAR 量化要点，免费导出高清 PDF / Word。',
  'landing.persona2.tag': '全行业职场与考研深造',
  'landing.persona2.title': '覆盖 22 类求职/升学/出海场景与 13 种模块',
  'landing.persona2.desc':
    '校招、社招、考研复试、保研、申博学术 CV、体制国企、持证专技、欧美外企与日企全覆盖；支持导入 PDF / Word / 第三方 Markdown 自动映射换肤。',
  'landing.persona3.tag': '高阶玩家与 AI 极客',
  'landing.persona3.title': '多模态视觉 Agent、自定义 CSS 与一键 MCP 协作',
  'landing.persona3.desc':
    '支持画布框选截图指给 AI、三态 Markdown（MD 预览 / 源码折叠与 Diff / 自定义 CSS）、投稿原创模板上架广场，也可一句话接入 Codex / Claude / Antigravity 协作。',
  'landing.featured.title': '全行业精选模板',
  'landing.featured.subtitle': '覆盖应届校招、技术开发、机械电气、考研复试、财会金融、传媒运营、医护与海外英文，更有创作者社区原创皮肤',
  'landing.featured.all': '查看全部 {total} 套模板',
  'landing.featured.use': '使用',
  'landing.devbar.text': '开发者与 AI 效率玩家？支持一句话全自动接入 Codex、Claude Code、Antigravity、Cursor（39 工具 + 10 份专家 Playbook）',
  'landing.devbar.cta': '前往接入配置',
  'landing.footer.byRole': '按职业找简历',

  // Template Gallery
  'tpl.title': '旗舰模板社区',
  'tpl.subtitle': '200 套官方旗舰原创皮肤（覆盖 22 类场景 · 6 大纯语种 · 满页校准）+ 社区原创自定义 CSS 广场 · 点选预览或一键套用',
  'tpl.count': '{shown} / {total} 套',
  'tpl.tabOfficial': '官方旗舰 ({count})',
  'tpl.tabCommunity': '社区原创 ({count})',
  'tpl.tabFavorites': '我的收藏 ({count})',
  'tpl.favorites': '收藏 ({count})',
  'tpl.searchPlaceholder': '搜索岗位、行业或风格…',
  'tpl.clearFilter': '清空筛选',
  'tpl.sortLabel': '排序',
  'tpl.sortRecommended': '默认推荐',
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
  'tpl.axisScenario': '求职场景',
  'tpl.axisIndustry': '行业方向',
  'tpl.axisStyle': '视觉风格',
  'tpl.togglePhoto': '带证件照',
  'tpl.toggleMultiPage': '2–3 页',
  'tpl.toggleLetter': 'US Letter',
  'tpl.all': '全部',
  'tpl.emptyTitle': '当前筛选条件下没有匹配的模板',
  'tpl.emptyDesc': '试试放宽场景、行业或语种筛选，或清空关键词查看全部 {total} 套旗舰皮肤。',
  'tpl.emptyAction': '查看全部模板',
  'tpl.badgeFlagship': '旗舰',
  'tpl.use': '套用',
  'tpl.useThis': '使用此模板',
  'tpl.favorited': '已收藏',
  'tpl.favorite': '收藏',
  'tpl.currentList': '当前列表（{count}）',
  'tpl.switchingCss': '正在切换样式…',

  // Editor Toolbar
  'editor.back': '返回上一页',
  'editor.titlePlaceholder': '未命名简历',
  'editor.savedLocal': '本地已存',
  'editor.savedCloud': '云端已存',
  'editor.mode.form': '填表编辑',
  'editor.mode.canvas': '画布直改',
  'editor.mode.md': '标准 Markdown',
  'editor.mode.source': '原始源码',
  'editor.mode.proMenu': '专业模式',
  'editor.mode.proMaster': '大简历母库',
  'editor.mode.proMasterHint': '多岗位勾选组合',
  'editor.mode.formShort': '填表',
  'editor.mode.previewShort': '预览',
  'editor.mode.moreShort': '更多',
  'editor.splitPreview': '分屏预览',
  'editor.insert': '插入',
  'editor.layout': '排版',
  'editor.layoutTools': '排版外观与工具',
  'editor.aiAssistant': 'AI 助手',
  'editor.history': '历史',
  'editor.loginSync': '登录同步',
  'editor.syncToCloud': '上云',
  'editor.rendering': '渲染中',
  'editor.exportPdf': '导出 PDF',
  'editor.exportPrintPdf': '矢量打印 / 导出 PDF',
  'editor.exportRecommended': '推荐',
  'editor.exportCloudPdf': '云端高清 PDF',
  'editor.exportDocx': '导出 Word (.docx)',
  'editor.exportDocxHint': '可编辑',
  'editor.exportPng': '导出高清 PNG',
  'editor.exportMd': '下载 Markdown (.md)',
  'editor.pagesUnit': '页',

  // Inspector Panel
  'inspector.tabStyle': '排版外观',
  'inspector.tabAts': '投递体检',
  'inspector.reset': '重置',
  'inspector.templateAndPaper': '版式模板',
  'inspector.advancedIntl': '海外与高级设置',
  'inspector.paperLabel': '纸张规格',
  'inspector.changeSkin': '更换皮肤 →',
  'inspector.paperA4': 'A4 (国际)',
  'inspector.paperLetter': 'US Letter',
  'inspector.atsBlindTitle': '欧美 ATS 无照片模式',
  'inspector.atsBlindDesc': '无损隐藏头像，适配英美加澳合规',
  'inspector.typography': '字号与排版密度',
  'inspector.fontSize': '正文字号',
  'inspector.lineHeight': '行距',
  'inspector.fontFamily': '正文字体',
  'inspector.defaultSkin': '模板默认',
  'inspector.accentColor': '简历点缀色',
  'inspector.customColor': '自选',
  'inspector.avatarSection': '头像与图片',
  'inspector.resetPos': '重置位置',
  'inspector.hidden': '已隐藏',
  'inspector.replacePhoto': '替换照片',
  'inspector.uploadPhoto': '上传照片',
  'inspector.hide': '隐藏',
  'inspector.remove': '移除',
  'inspector.show': '显示',
  'inspector.shapeCircle': '圆形',
  'inspector.shapeRound': '圆角',
  'inspector.shapeSquare': '方形',
  'inspector.avatarWidth': '头像宽度',
  'inspector.insertImage': '插入正文图片',
  'inspector.targetPages': '目标页数与控页',
  'inspector.overflow': '超页',
  'inspector.auto': '自适应',
  'inspector.autoFitBtn': '智能压至 {pages} 页',
  'inspector.canvasZoom': '画布缩放',
  'inspector.downloadMd': '下载 .md',
  'inspector.downloadDocx': '导出 .docx',
  'inspector.exportPngShort': '导出 PNG',

  // Resume List
  'resumes.title': '我的简历',
  'resumes.count': '{count} 份',
  'resumes.localBadge': '本地草稿模式',
  'resumes.localDesc': '免登录状态下草稿保存在当前浏览器，登录账号即可一键多端云同步。',
  'resumes.searchPlaceholder': '搜索简历…',
  'resumes.viewList': '列表',
  'resumes.viewGrid': '缩略',
  'resumes.newBtn': '新建简历',
  'resumes.emptyTitle': '还没有简历草稿',
  'resumes.emptyDesc': '从 200 套全行业多语种官方旗舰模板里挑一套，或直接导入旧简历，打开即填。',
  'resumes.emptyAction': '去模板社区挑选皮肤',
  'resumes.noMatchTitle': '未找到匹配的简历',
  'resumes.noMatchDesc': '试试清空关键词查看全部草稿。',
  'resumes.clearSearch': '清空搜索',
  'resumes.colName': '简历名称',
  'resumes.colTemplate': '排版模板',
  'resumes.colStatus': '状态与关联',
  'resumes.colAction': '操作 / 更新',
  'resumes.edit': '编辑',
  'resumes.statusLocal': '本地',
  'resumes.statusShared': '已公开',
  'resumes.statusCloud': '云端',

  // Quick Import (Task 9)
  'import.button': '导入简历',
  'import.buttonHint': 'PDF / Word',
  'import.parsing': '正在解析并映射为 CVMD 1.0…',
  'import.success': '已导入「{title}」并自动映射为标准 CVMD 1.0',
  'import.failed': '导入失败：{reason}',

  // Structured Form Editor (Universal Resume Studio)
  'form.basicInfo': '基本信息',
  'form.nameLabel': '姓名',
  'form.headlineLabel': '求职意向 / 头衔',
  'form.contactsLabel': '联系方式与链接',
  'form.addContact': '添加一项',
  'form.addEntry': '添加一段',
  'form.addBullet': '添加一条要点',
  'form.addItem': '添加一条',
  'form.aiPolish': 'AI 润色这段',
  'form.aiPreviewTitle': 'AI 润色建议（保留原排版，一键替换正文）',
  'form.aiAccept': '采用建议',
  'form.aiDiscard': '放弃',
  'form.aiApplied': '已应用 AI 润色建议',
  'form.addModuleShort': '加模块',
  'form.addModuleTitle': '添加新简历模块',
  'form.addModuleHint': '覆盖计算机、传统工科、考研复试、金融法务、文科传媒与医护等 13 种常用模块',
  'form.addModuleBtn': '选择模块',

  // ATS Check Panel (Task 10)
  'ats.scoreTitle': 'ATS 合规与可读性评分',
  'ats.checksTitle': '结构与合规检查',
  'ats.plainTextTitle': 'ATS 纯文本提取视图',
  'ats.plainTextHint': '招聘系统实际读取的线性文本顺序',
  'ats.jdTitle': '目标 JD 关键词匹配雷达',
  'ats.jdPlaceholder': '粘贴目标岗位 JD（支持中/英文），零消耗实时计算关键词命中率与缺失技能…',
  'ats.jdHitRate': '关键词命中率',
  'ats.jdMatched': '已命中 ({count})',
  'ats.jdMissing': '建议补充 ({count})',
  'ats.metricsCount': '量化成果',
  'ats.wordCount': '总词/字数',
} as const

export type I18nKey = keyof typeof ZH

const EN: Record<I18nKey, string> = {
  // Navigation & App Shell
  'nav.templates': 'Templates',
  'nav.templatesShort': 'Templates',
  'nav.resumes': 'My Resumes',
  'nav.resumesShort': 'Resumes',
  'nav.master': 'Master Library',
  'nav.masterShort': 'Master',
  'nav.progress': 'Applications',
  'nav.progressShort': 'Jobs',
  'nav.discover': 'More Tools',
  'nav.moreShort': 'More',
  'nav.community': 'Community & Guides',
  'nav.communityShort': 'Community',
  'nav.docs': 'User Guide',
  'nav.docsShort': 'Docs',
  'nav.gallery': 'Public Gallery',
  'nav.admin': 'Admin',
  'nav.adminFull': 'Admin Console',
  'nav.account': 'Account & Plan',
  'nav.builder': 'AI Interview Builder',
  'nav.editor': 'Studio',
  'nav.live': 'Live Watch',
  'nav.searchPlaceholder': 'Search or jump',
  'nav.continueEdit': 'Resume Editing',
  'nav.loginLocal': 'Local · Sign in',
  'nav.login': 'Sign in',
  'nav.logout': 'Sign out',
  'nav.homeTitle': 'Back to NoteCV home',
  'nav.themeToLight': 'Switch to light canvas',
  'nav.themeToDark': 'Switch to dark canvas',
  'nav.langSwitch': 'Switch language (切换中文)',
  'nav.langBadge': '中',
  'nav.syncNow': 'Sync to Cloud',
  'nav.discard': 'Discard',
  'nav.localDraftDetected': 'Local drafts detected: ',

  // Landing Page (Mainstream All-Industry Positioning)
  'landing.nav.gallery': 'Gallery',
  'landing.nav.account': 'Account',
  'landing.nav.accountShort': 'Account',
  'landing.nav.workspace': 'Workspace',
  'landing.nav.startFree': 'Start Free',
  'landing.hero.badge': '{total} Official & Community Templates · Unlimited Beta Cloud Sync · Free Pro / Max',
  'landing.hero.h1': 'Pick a clean template. Build a standout resume in minutes.',
  'landing.hero.subtitle':
    'Add, reorder, and polish multi-entry education, internships, and research with live canvas editing, Word-like Markdown preview, custom CSS, and visual box-select AI Agent — export crisp PDF & editable Word free.',
  'landing.hero.ctaStart': 'Browse Industry Templates',
  'landing.hero.ctaResumes': 'Continue My Resumes',
  'landing.demo.title': 'Fill simple cards on the left. Live resume on the right.',
  'landing.demo.hint': 'Try toggling entries, switching 2/3 columns, or picking an accent color',
  'landing.demo.enter': 'Launch Studio Free',
  'landing.demo.cardLabel': 'Interactive Form Card',
  'landing.demo.layoutLabel': 'Header Columns',
  'landing.demo.col2': '2 Col',
  'landing.demo.col3': '3 Col',
  'landing.demo.entriesLabel': 'Multi-Entry Toggle',
  'landing.demo.colorLabel': 'Accent Color',
  'landing.demo.fitBadge': '✓ Auto-aligned · Crisp PDF & Editable Word',
  'landing.persona.title': 'Designed for every major, industry, and career stage',
  'landing.persona1.tag': 'Students & First-Timers',
  'landing.persona1.title': 'Fill cards like a form — turn rough notes into STAR bullets',
  'landing.persona1.desc':
    'Add or reorder entries with 1–6 column alignment. Jot down plain notes and let AI turn them into quantified STAR achievements. Export crisp PDF & Word free.',
  'landing.persona2.tag': 'All Industries & Academia',
  'landing.persona2.title': '22 career, grad-school & global tracks · 13 specialized modules',
  'landing.persona2.desc':
    'Covers campus, experienced, grad school, PhD/academic CV, public sector, licensed pros, and global US/EU/JP resumes. Import PDF, Word, or third-party Markdown with automatic CVMD 1.0 mapping.',
  'landing.persona3.tag': 'Power Users & AI Builders',
  'landing.persona3.title': 'Multimodal visual AI Agent, Custom CSS & one-sentence MCP setup',
  'landing.persona3.desc':
    'Box-select any canvas region for visual AI review, use Word-like MD Preview, folded Source Diff & Custom CSS, publish community templates, or connect Codex / Claude Code / Antigravity via MCP.',
  'landing.featured.title': 'Featured Cross-Industry Templates',
  'landing.featured.subtitle': 'Campus recruiting, tech, mechanical & EE, grad school, finance, media, healthcare, English & community originals',
  'landing.featured.all': 'Browse All {total} Templates',
  'landing.featured.use': 'Use',
  'landing.devbar.text': 'Developer or AI power user? One-sentence setup for Codex, Claude Code, Antigravity & Cursor (39 MCP tools + 10 Playbooks)',
  'landing.devbar.cta': 'Setup AI Assistant',
  'landing.footer.byRole': 'Browse by Role',

  // Template Gallery
  'tpl.title': 'Flagship Templates',
  'tpl.subtitle': '200 original flagship templates (22 career tracks · 6 pure languages · full-page calibrated) + community custom-CSS skins',
  'tpl.count': '{shown} / {total} templates',
  'tpl.tabOfficial': 'Official Flagship ({count})',
  'tpl.tabCommunity': 'Community ({count})',
  'tpl.tabFavorites': 'Saved ({count})',
  'tpl.favorites': 'Saved ({count})',
  'tpl.searchPlaceholder': 'Search role, industry, style…',
  'tpl.clearFilter': 'Clear filters',
  'tpl.sortLabel': 'Sort',
  'tpl.sortRecommended': 'Recommended',
  'tpl.sortForYou': 'For You',
  'tpl.sortMostUsed': 'Most Used',
  'tpl.sortHottest': 'Hottest',
  'tpl.langLabel': 'Language',
  'tpl.langAll': 'All Languages',
  'tpl.langZh': '中文',
  'tpl.langEn': 'English',
  'tpl.langJa': '日本語',
  'tpl.langKo': '한국어',
  'tpl.langDe': 'Deutsch',
  'tpl.langFr': 'Français',
  'tpl.axisScenario': 'Scenario',
  'tpl.axisIndustry': 'Industry',
  'tpl.axisStyle': 'Visual Style',
  'tpl.togglePhoto': 'With Photo',
  'tpl.toggleMultiPage': '2–3 Pages',
  'tpl.toggleLetter': 'US Letter',
  'tpl.all': 'All',
  'tpl.emptyTitle': 'No templates match your filters',
  'tpl.emptyDesc': 'Try widening scenario, industry, or language filters, or clear search to browse all {total} flagship skins.',
  'tpl.emptyAction': 'Show all templates',
  'tpl.badgeFlagship': 'Flagship',
  'tpl.use': 'Use',
  'tpl.useThis': 'Use Template',
  'tpl.favorited': 'Saved',
  'tpl.favorite': 'Save',
  'tpl.currentList': 'Filtered ({count})',
  'tpl.switchingCss': 'Switching skin…',

  // Editor Toolbar
  'editor.back': 'Back',
  'editor.titlePlaceholder': 'Untitled Resume',
  'editor.savedLocal': 'Saved locally',
  'editor.savedCloud': 'Saved to cloud',
  'editor.mode.form': 'Form',
  'editor.mode.canvas': 'Canvas',
  'editor.mode.md': 'Markdown',
  'editor.mode.source': 'Source',
  'editor.mode.proMenu': 'Pro Mode',
  'editor.mode.proMaster': 'Master Library',
  'editor.mode.proMasterHint': 'Reuse blocks',
  'editor.mode.formShort': 'Form',
  'editor.mode.previewShort': 'Preview',
  'editor.mode.moreShort': 'More',
  'editor.splitPreview': 'Split View',
  'editor.insert': 'Insert',
  'editor.layout': 'Layout',
  'editor.layoutTools': 'Layout & ATS Tools',
  'editor.aiAssistant': 'AI Assist',
  'editor.history': 'History',
  'editor.loginSync': 'Sign in to Sync',
  'editor.syncToCloud': 'Sync',
  'editor.rendering': 'Rendering',
  'editor.exportPdf': 'Export PDF',
  'editor.exportPrintPdf': 'Vector Print / PDF',
  'editor.exportRecommended': 'Best',
  'editor.exportCloudPdf': 'Cloud HD PDF',
  'editor.exportDocx': 'Export Word (.docx)',
  'editor.exportDocxHint': 'Editable',
  'editor.exportPng': 'Export HD PNG',
  'editor.exportMd': 'Download Markdown (.md)',
  'editor.pagesUnit': 'P',

  // Inspector Panel
  'inspector.tabStyle': 'Layout',
  'inspector.tabAts': 'ATS Check',
  'inspector.reset': 'Reset',
  'inspector.templateAndPaper': 'Template',
  'inspector.advancedIntl': 'International & Advanced',
  'inspector.paperLabel': 'Paper Size',
  'inspector.changeSkin': 'Change skin →',
  'inspector.paperA4': 'A4 (Intl)',
  'inspector.paperLetter': 'US Letter',
  'inspector.atsBlindTitle': 'ATS Blind (No-Photo) Mode',
  'inspector.atsBlindDesc': 'Hides avatar cleanly for US/UK/EU compliance',
  'inspector.typography': 'Typography & Density',
  'inspector.fontSize': 'Font Size',
  'inspector.lineHeight': 'Line Height',
  'inspector.fontFamily': 'Font Family',
  'inspector.defaultSkin': 'Skin Default',
  'inspector.accentColor': 'Accent Color',
  'inspector.customColor': 'Custom',
  'inspector.avatarSection': 'Avatar & Images',
  'inspector.resetPos': 'Reset pos',
  'inspector.hidden': 'Hidden',
  'inspector.replacePhoto': 'Replace Photo',
  'inspector.uploadPhoto': 'Upload Photo',
  'inspector.hide': 'Hide',
  'inspector.remove': 'Remove',
  'inspector.show': 'Show',
  'inspector.shapeCircle': 'Circle',
  'inspector.shapeRound': 'Rounded',
  'inspector.shapeSquare': 'Square',
  'inspector.avatarWidth': 'Avatar Width',
  'inspector.insertImage': 'Insert Inline Image',
  'inspector.targetPages': 'Target Pages & Fit',
  'inspector.overflow': 'Overflow',
  'inspector.auto': 'Auto',
  'inspector.autoFitBtn': 'Auto-fit to {pages} page(s)',
  'inspector.canvasZoom': 'Canvas Zoom',
  'inspector.downloadMd': 'Download .md',
  'inspector.downloadDocx': 'Export .docx',
  'inspector.exportPngShort': 'Export PNG',

  // Resume List
  'resumes.title': 'My Resumes',
  'resumes.count': '{count} files',
  'resumes.localBadge': 'Local Draft Mode',
  'resumes.localDesc': 'Drafts are saved in your browser without sign-in. Sign in anytime to sync across devices.',
  'resumes.searchPlaceholder': 'Search resumes…',
  'resumes.viewList': 'List',
  'resumes.viewGrid': 'Grid',
  'resumes.newBtn': 'New Resume',
  'resumes.emptyTitle': 'No resume drafts yet',
  'resumes.emptyDesc': 'Pick from 200 original flagship multi-language templates or import an existing PDF/DOCX/MD resume to start.',
  'resumes.emptyAction': 'Browse Templates',
  'resumes.noMatchTitle': 'No matching resumes',
  'resumes.noMatchDesc': 'Clear the search term to view all drafts.',
  'resumes.clearSearch': 'Clear search',
  'resumes.colName': 'Resume Title',
  'resumes.colTemplate': 'Template',
  'resumes.colStatus': 'Status',
  'resumes.colAction': 'Actions / Updated',
  'resumes.edit': 'Edit',
  'resumes.statusLocal': 'Local',
  'resumes.statusShared': 'Public',
  'resumes.statusCloud': 'Cloud',

  // Quick Import (Task 9)
  'import.button': 'Import Resume',
  'import.buttonHint': 'PDF / Word',
  'import.parsing': 'Parsing resume…',
  'import.success': 'Imported "{title}" into Studio with matched template',
  'import.failed': 'Import failed: {reason}',

  // Structured Form Editor (Universal Resume Studio)
  'form.basicInfo': 'Basic Info',
  'form.nameLabel': 'Full Name',
  'form.headlineLabel': 'Target Role / Headline',
  'form.contactsLabel': 'Contact & Links',
  'form.addContact': 'Add Contact',
  'form.addEntry': 'Add Entry',
  'form.addBullet': 'Add Bullet',
  'form.addItem': 'Add Item',
  'form.aiPolish': 'AI Polish',
  'form.aiPreviewTitle': 'AI Polish Suggestion (preserves layout & columns)',
  'form.aiAccept': 'Apply',
  'form.aiDiscard': 'Discard',
  'form.aiApplied': 'AI polish applied',
  'form.addModuleShort': 'Module',
  'form.addModuleTitle': 'Add Resume Section',
  'form.addModuleHint': '13 all-industry presets across tech, engineering, academia, finance, law, media & healthcare',
  'form.addModuleBtn': 'Choose Section',

  // ATS Check Panel (Task 10)
  'ats.scoreTitle': 'ATS Readability & Compliance',
  'ats.checksTitle': 'Structure & Compliance Checks',
  'ats.plainTextTitle': 'ATS Plain-Text View',
  'ats.plainTextHint': 'Exact linear reading order parsed by ATS bots',
  'ats.jdTitle': 'JD Keyword Match Radar',
  'ats.jdPlaceholder': 'Paste target job description (EN or ZH) for instant zero-credit keyword match scoring…',
  'ats.jdHitRate': 'Keyword Match',
  'ats.jdMatched': 'Matched ({count})',
  'ats.jdMissing': 'Missing ({count})',
  'ats.metricsCount': 'Quantified Metrics',
  'ats.wordCount': 'Word / Char Count',
}

export const I18N_DICT: Readonly<Record<Locale, Readonly<Record<I18nKey, string>>>> = {
  zh: ZH,
  en: EN,
}

export function detectInitialLocale(
  stored: string | null | undefined,
  browserLang: string | null | undefined,
  pathname?: string,
  search?: string,
): Locale {
  const cleanPath = (pathname || '').replace(/\/+$/, '')
  if (cleanPath === '/en' || cleanPath.startsWith('/en/')) return 'en'
  if (cleanPath === '/zh' || cleanPath.startsWith('/zh/')) return 'zh'
  if (search) {
    const qLang = new URLSearchParams(search).get('lang')?.trim().toLowerCase()
    if (qLang === 'en' || qLang === 'zh') return qLang
  }
  if (stored === 'zh' || stored === 'en') return stored
  const lang = (browserLang || '').trim().toLowerCase()
  if (!lang) return 'zh'
  return lang.startsWith('zh') ? 'zh' : 'en'
}

export function translate(locale: Locale, key: I18nKey, vars?: Record<string, string | number>): string {
  const template = I18N_DICT[locale][key] ?? I18N_DICT.zh[key] ?? key
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`))
}

interface I18nContextValue {
  locale: Locale
  setLocale: (next: Locale) => void
  toggleLocale: () => void
  t: (key: I18nKey, vars?: Record<string, string | number>) => string
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'zh',
  setLocale: () => {},
  toggleLocale: () => {},
  t: (key, vars) => translate('zh', key, vars),
})

function readStoredLocale(): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(LOCALE_STORAGE_KEY) : null
  } catch {
    return null
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() =>
    detectInitialLocale(
      readStoredLocale(),
      typeof navigator !== 'undefined' ? navigator.language : '',
      typeof location !== 'undefined' ? location.pathname : '',
      typeof location !== 'undefined' ? location.search : '',
    ),
  )

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN'
    }
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale)
    } catch {
      // ignore storage quota errors
    }
  }, [locale])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
  }, [])

  const toggleLocale = useCallback(() => {
    setLocaleState(prev => (prev === 'zh' ? 'en' : 'zh'))
  }, [])

  const t = useCallback(
    (key: I18nKey, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale],
  )

  const value = useMemo(() => ({ locale, setLocale, toggleLocale, t }), [locale, setLocale, toggleLocale, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext)
}
