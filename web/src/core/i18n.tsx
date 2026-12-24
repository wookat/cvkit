// 全站 EN/ZH 国际化引擎（零外部依赖 · 类型安全词典 · localStorage 持久化 · 自动同步 <html lang>）
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Locale = 'zh' | 'en'

export const LOCALE_STORAGE_KEY = 'cvkit:locale'

const ZH = {
  // Navigation & App Shell
  'nav.templates': '模板社区',
  'nav.templatesShort': '模板',
  'nav.resumes': '我的简历',
  'nav.resumesShort': '简历',
  'nav.master': '大简历母库',
  'nav.masterShort': '母库',
  'nav.progress': '投递进度',
  'nav.progressShort': '投递',
  'nav.discover': '发现',
  'nav.community': '社区讨论与面经',
  'nav.communityShort': '社区与面经',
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
  'nav.homeTitle': '返回 cvkit 官网首页',
  'nav.themeToLight': '切换至浅色画布',
  'nav.themeToDark': '切换至深色画布',
  'nav.langSwitch': '切换语言 (Switch to English)',
  'nav.langBadge': 'EN',
  'nav.syncNow': '一键同步云端',
  'nav.discard': '丢弃',
  'nav.localDraftDetected': '检测到本地草稿：',

  // Landing Page
  'landing.nav.studio': '三态编辑',
  'landing.nav.agent': 'AI Agent & MCP',
  'landing.nav.gallery': '简历广场',
  'landing.nav.account': '账号中心',
  'landing.nav.accountShort': '账号',
  'landing.nav.workspace': '我的工作台',
  'landing.nav.startFree': '免登录开始',
  'landing.hero.badge': '三态自由编辑 · {total} 套原创/精修皮肤 · A4 & US Letter · 27 工具 MCP v3',
  'landing.hero.h1Line1': '像在 Figma 里一样，与 AI 一起打磨',
  'landing.hero.frameTag': 'Frame · A4 / US Letter 像素级排版 · Agent-Native',
  'landing.hero.h1Line2': '每一份精准简历',
  'landing.hero.subtitle':
    '既支持在画布上所见即所得直改、切原始源码或标准 Markdown 精调，内置实时 ATS 体检、JD 匹配与 .docx 导出；也支持把 Antigravity、Codex、Claude Code、Cursor 直连 MCP 实时帮你打磨简历。',
  'landing.hero.ctaNew': '挑选模板新建',
  'landing.hero.ctaStart': '免登录免费开始',
  'landing.hero.ctaResumes': '打开我的简历',
  'landing.hero.ctaAgent': '接入 AI Agent (MCP)',
  'landing.hero.ctaLearnMcp': '了解 MCP & 实时观摩',
  'landing.studio.title': '三态可编辑工作台演练',
  'landing.studio.hint': '· 点击切换视图与下方开关实时体验',
  'landing.studio.enter': '进入完整工作台',
  'landing.studio.props': '实时排版属性',
  'landing.studio.fontSize': '正文字号',
  'landing.studio.lineHeight': '行距倍数',
  'landing.studio.accentHint': '点选切换主题色（实时生效）',
  'landing.studio.fitBadge': '✓ {fillPct}% 满页均衡 · 矢量文字可读',
  'landing.agent.badgeLive': '实时观摩 /live',
  'landing.agent.title': '把你的 AI Agent 接进来，看着它实时为你打磨简历',
  'landing.agent.desc':
    '签发个人密钥即可解锁 Streamable HTTP MCP 与全部业务 REST API；Agent 自动完成选肤、局部 Patch、三栏对齐、PNG 视觉控页自查、PDF/.docx 导出，并推送免登录实时观摩链接。',
  'landing.agent.ctaKey': '生成密钥与一键配置',
  'landing.agent.ctaSkill': '查看 SKILL.md',
  'landing.agent.clientsTitle': '主流 AI 客户端原生直连',
  'landing.agent.liveStatus': '实时监听 Agent 编辑中',
  'landing.agent.stepsHint': '点击轨迹体验画布蓝光定位',
  'landing.cap1.title': '三态统一编辑工作台',
  'landing.cap1.desc':
    '原始源码、标准 Markdown、完整画布直改无缝互通；多栏对齐、A4 / US Letter 规格与头像拖拽实时同步。',
  'landing.cap2.title': 'AI Agent 原生 MCP v3',
  'landing.cap2.desc':
    '27 个 MCP 工具 + 统一 cvk_* API，直连 Antigravity、Codex、Claude Code 与 Cursor，自动改简历并控页。',
  'landing.cap3.title': '本地 ATS 体检与 .docx 导出',
  'landing.cap3.desc':
    '实时查看 ATS 纯文本提取视图与目标 JD 关键词匹配率，免登录导入旧简历，一键导出矢量 PDF 与原生 Word。',
  'landing.cap4.title': '150 套自有皮肤与零闪烁控页',
  'landing.cap4.desc':
    '36 套国际旗舰原创 + 114 套全面升级精修皮肤，100% 原生 SVG 图标，零闪烁预加载，免费导出高清 PDF。',
  'landing.featured.title': '精选排版模板',
  'landing.featured.subtitle': '36 套国际旗舰原创 + 114 套现代精修皮肤，点击即刻进入三态工作台',
  'landing.featured.all': '全部 {total} 套',
  'landing.featured.use': '套用',
  'landing.footer.byRole': '按职业找简历',

  // Template Gallery
  'tpl.title': '模板社区',
  'tpl.subtitle': '国际旗舰原创 + 现代精修皮肤 · 点选预览或一键套用进入高密度工作台',
  'tpl.count': '{shown} / {total} 套',
  'tpl.tierAll': '全部 ({count})',
  'tpl.tierFlagship': '旗舰原创 ({count})',
  'tpl.favorites': '收藏 ({count})',
  'tpl.searchPlaceholder': '搜索岗位、风格或编号…',
  'tpl.clearFilter': '清空筛选',
  'tpl.langLabel': '语言版本',
  'tpl.langAll': '全部语言',
  'tpl.langZh': '中文',
  'tpl.langEn': 'English',
  'tpl.langBilingual': '中英双语',
  'tpl.all': '全部',
  'tpl.emptyTitle': '当前筛选条件下没有匹配的模板',
  'tpl.emptyDesc': '试试放宽岗位方向、切换语言或清空关键词查看全部 {total} 套皮肤。',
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
  'editor.mode.proMaster': '经历复用母库',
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
  'resumes.emptyDesc': '从 160 套全行业中英文模板里挑一套，或直接导入旧简历，打开即填。',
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
  'import.button': '导入旧简历',
  'import.buttonHint': 'PDF / DOCX / MD',
  'import.parsing': '正在解析简历…',
  'import.success': '已将「{title}」导入工作台并自动匹配模板',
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
  'nav.discover': 'Discover',
  'nav.community': 'Community & Guides',
  'nav.communityShort': 'Community',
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
  'nav.homeTitle': 'Back to cvkit home',
  'nav.themeToLight': 'Switch to light canvas',
  'nav.themeToDark': 'Switch to dark canvas',
  'nav.langSwitch': 'Switch language (切换中文)',
  'nav.langBadge': '中',
  'nav.syncNow': 'Sync to Cloud',
  'nav.discard': 'Discard',
  'nav.localDraftDetected': 'Local drafts detected: ',

  // Landing Page
  'landing.nav.studio': 'Tri-Mode Studio',
  'landing.nav.agent': 'AI Agent & MCP',
  'landing.nav.gallery': 'Gallery',
  'landing.nav.account': 'Account',
  'landing.nav.accountShort': 'Account',
  'landing.nav.workspace': 'Workspace',
  'landing.nav.startFree': 'Start Free',
  'landing.hero.badge': 'Tri-Mode Editing · {total} Proprietary Skins · A4 & US Letter · 27 MCP v3 Tools',
  'landing.hero.h1Line1': 'Craft precision resumes with AI,',
  'landing.hero.frameTag': 'Frame · A4 & US Letter Pixel-Accurate · Agent-Native',
  'landing.hero.h1Line2': 'inside a Figma-grade studio',
  'landing.hero.subtitle':
    'Edit directly on the canvas, in structured Markdown, or raw source — with live ATS plain-text radar, JD keyword matching, native .docx export, and 27 MCP v3 tools for Antigravity, Codex, Claude Code & Cursor.',
  'landing.hero.ctaNew': 'Browse Templates',
  'landing.hero.ctaStart': 'Start Without Sign-in',
  'landing.hero.ctaResumes': 'Open My Resumes',
  'landing.hero.ctaAgent': 'Connect AI Agent (MCP)',
  'landing.hero.ctaLearnMcp': 'Explore MCP & Live Watch',
  'landing.studio.title': 'Interactive Tri-Mode Studio Preview',
  'landing.studio.hint': '· Switch views or toggle blocks below to test live',
  'landing.studio.enter': 'Launch Full Studio',
  'landing.studio.props': 'Live Layout Properties',
  'landing.studio.fontSize': 'Font Size',
  'landing.studio.lineHeight': 'Line Height',
  'landing.studio.accentHint': 'Pick accent color (live)',
  'landing.studio.fitBadge': '✓ {fillPct}% balanced · Vector text selectable',
  'landing.agent.badgeLive': 'Live Watch /live',
  'landing.agent.title': 'Plug in your AI Agent and watch it tailor your resume live',
  'landing.agent.desc':
    'Issue a personal token to unlock Streamable HTTP MCP v3 and the full REST API. Your agent picks skins, patches metrics, verifies pagination via PNG, exports PDF/.docx, and shares a zero-login live watch URL.',
  'landing.agent.ctaKey': 'Generate Token & Config',
  'landing.agent.ctaSkill': 'Read SKILL.md',
  'landing.agent.clientsTitle': 'Native AI Client Integrations',
  'landing.agent.liveStatus': 'Streaming Agent edits live',
  'landing.agent.stepsHint': 'Click a step to preview live canvas highlight',
  'landing.cap1.title': 'Unified Tri-Mode Studio',
  'landing.cap1.desc':
    'Switch seamlessly between Raw Source, Structured Markdown, and Direct Canvas editing with A4 & US Letter geometry.',
  'landing.cap2.title': 'Agent-Native MCP v3',
  'landing.cap2.desc':
    '27 MCP tools + REST API for Antigravity, Codex, Claude Code, and Cursor with visual pagination feedback.',
  'landing.cap3.title': 'Live ATS Radar & .docx Export',
  'landing.cap3.desc':
    'Inspect linear ATS plain text, match JD keywords locally with zero credits, import old PDFs, and export native Word .docx.',
  'landing.cap4.title': '150 Proprietary Templates',
  'landing.cap4.desc':
    '36 international flagship designs + 114 modernized classics, 100% crisp inline SVG icons, and zero-FOUC switching.',
  'landing.featured.title': 'Featured Templates',
  'landing.featured.subtitle': '36 original global flagships + 114 modernized skins — click any frame to launch studio',
  'landing.featured.all': 'All {total} Templates',
  'landing.featured.use': 'Use',
  'landing.footer.byRole': 'Browse by Role',

  // Template Gallery
  'tpl.title': 'Templates',
  'tpl.subtitle': 'Original global flagships + modernized classics · Preview instantly or launch straight into Studio',
  'tpl.count': '{shown} / {total} templates',
  'tpl.tierAll': 'All ({count})',
  'tpl.tierFlagship': 'Flagship ({count})',
  'tpl.favorites': 'Saved ({count})',
  'tpl.searchPlaceholder': 'Search role, style, or ID…',
  'tpl.clearFilter': 'Clear filters',
  'tpl.langLabel': 'Language',
  'tpl.langAll': 'All Languages',
  'tpl.langZh': 'Chinese',
  'tpl.langEn': 'English',
  'tpl.langBilingual': 'Bilingual',
  'tpl.all': 'All',
  'tpl.emptyTitle': 'No templates match your filters',
  'tpl.emptyDesc': 'Try widening role/language filters or clearing search to browse all {total} skins.',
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
  'resumes.emptyDesc': 'Pick from 160 all-industry EN/ZH templates or import an existing PDF/DOCX/MD resume to start.',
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
  'import.buttonHint': 'PDF / DOCX / MD',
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

export function detectInitialLocale(stored: string | null | undefined, browserLang: string | null | undefined): Locale {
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
    detectInitialLocale(readStoredLocale(), typeof navigator !== 'undefined' ? navigator.language : ''),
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
