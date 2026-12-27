// 官网 9 板块视觉型多语种文案（简体中文 / 繁體中文 / English / 日本語 / 한국어 / Deutsch / Français）
// 原则：用 UI 画面与互动演示表达功能，文案精炼有说服力，零开发黑话、零冗长说教
import type { Locale } from '../../core/i18n'

export type GalleryCatKey = 'featured' | 'campus' | 'tech' | 'business' | 'academic' | 'global'

export interface LandingCopy {
  heroBadge: string
  heroSub: string
  heroHighlights: ReadonlyArray<string>
  studioStatus: string
  heroStats: ReadonlyArray<{ value: string; label: string }>
  galleryHeading: string
  gallerySub: string
  galleryCats: ReadonlyArray<{ key: GalleryCatKey; label: string }>
  showcase1: {
    eyebrow: string
    title: string
    sub: string
    points: ReadonlyArray<string>
    cta: string
    masterLabel: string
    masterSub: string
    derivedTitle: string
    derivedCards: ReadonlyArray<{ role: string; tag: string; match: string }>
  }
  showcase2: {
    eyebrow: string
    title: string
    sub: string
    points: ReadonlyArray<string>
    cta: string
    beforeLabel: string
    beforeText: string
    afterLabel: string
    afterText: string
    atsTitle: string
    atsScore: string
    atsMatched: ReadonlyArray<string>
  }
  showcase3: {
    eyebrow: string
    title: string
    sub: string
    points: ReadonlyArray<string>
    cta: string
    paperLabel: string
    photoLabel: string
    photoOn: string
    photoOff: string
  }
  stepsHeading: string
  stepsSub: string
  steps: ReadonlyArray<{ num: string; title: string; desc: string }>
  scenariosHeading: string
  scenariosSub: string
  scenarios: ReadonlyArray<{
    id: string
    title: string
    sub: string
    action: 'templates' | 'master' | 'progress'
    templateId?: string
  }>
  agentEyebrow: string
  agentTitle: string
  agentSub: string
  agentCta: string
  faqHeading: string
  faqSub: string
  faqs: ReadonlyArray<{ id: string; title: string; body: string }>
  ctaTitle: string
  ctaSub: string
  ctaPrimary: string
  ctaSecondary: string
  footerCols: {
    product: string
    templates: string
    resources: string
    languages: string
  }
  privacyLabel: string
  termsLabel: string
}

const ZH: LandingCopy = {
  heroBadge: '200+ 套原创专业版式 · 免登录免费导出 PDF / Word',
  heroSub: '把教育、实习、项目统一记在大简历母库，按目标岗位一键派生定制简历，直接导出可复制文本的高清 PDF 与可编辑 Word。',
  heroHighlights: ['免登录即写即导', '原生可选中文字 PDF', '内置 JD 关键词体检', '支持本地 AI 协同'],
  studioStatus: '点击左侧经历分支实时联动 · 一页自动对齐',
  heroStats: [
    { value: '200+', label: '原创专业版式' },
    { value: '6 语种', label: 'A4 / US Letter 切换' },
    { value: '免费导出', label: 'PDF · Word · PNG' },
  ],
  galleryHeading: '挑一套顺眼的版式，立刻开始',
  gallerySub: '按求职场景与行业精心校准，一键换版不跑位',
  galleryCats: [
    { key: 'featured', label: '热门精选' },
    { key: 'campus', label: '校招实习' },
    { key: 'tech', label: '技术研发' },
    { key: 'business', label: '商业职能' },
    { key: 'academic', label: '考研与学术' },
    { key: 'global', label: '海外外企' },
  ],
  showcase1: {
    eyebrow: '大简历母库',
    title: '经历记一次，不同岗位一键派生',
    sub: '不必再维护十几个混乱的 Word 副本。所有教育、实习、项目与科研统一记在大简历母库，投什么岗位，就派生什么版本。',
    points: ['同一段经历可建多个岗位侧重分支', '粘贴岗位 JD，自动挑出最匹配经历', '完整时间线记录每一次迭代'],
    cta: '打开大简历母库',
    masterLabel: '我的大简历母库',
    masterSub: '12 段完整经历 · 4 个岗位分支',
    derivedTitle: '一键派生专属投递版',
    derivedCards: [
      { role: '后端架构师简历', tag: '高并发分支 · 1 页 A4', match: '96% 匹配' },
      { role: '全栈研发简历', tag: '工程效能分支 · 1 页 A4', match: '93% 匹配' },
      { role: '外企英文简历', tag: '英文无照版 · US Letter', match: '95% 匹配' },
    ],
  },
  showcase2: {
    eyebrow: '智能编辑与体检',
    title: '写大白话就行，细节交给 AI 和实时排版',
    sub: '表单填写或直接在简历纸面上点击修改，AI 帮你把零散经历打磨成量化成果，并实时核对岗位关键词覆盖。',
    points: ['口语草稿一键转化为专业 STAR 量化表达', '实时 ATS 机筛体检与 JD 关键词查漏补缺', '智能微调字号与行距，自然贴合标准 1 页'],
    cta: '进入编辑器体验',
    beforeLabel: '随手写的草稿',
    beforeText: '暑假在团队里负责优化推荐接口和缓存，速度快了很多。',
    afterLabel: 'AI 润色成稿',
    afterText: '重构多路召回与两级缓存链路，核心推荐接口 P99 延迟由 82ms 降至 34ms（-58%），平稳支撑日均 2,000 万请求。',
    atsTitle: 'JD 关键词命中雷达',
    atsScore: '92 分',
    atsMatched: ['分布式缓存', '高并发', 'Go / TypeScript', 'P99 延迟优化', '云原生'],
  },
  showcase3: {
    eyebrow: '全球多语种求职',
    title: '中英日韩德法 6 语种，一套内容走向全球',
    sub: '无论是国内校招、欧美外企 ATS 无照投递，还是日本职务经历书与海外申博 CV，纸张与排版规范一键切换。',
    points: ['A4 与 US Letter 双纸幅一键无损切换', '欧美投递一键开启无照片 ATS 模式', '支持中、英、日、韩、德、法 6 语种纯正版式'],
    cta: '浏览多语种模板',
    paperLabel: '纸张规格',
    photoLabel: '照片展示',
    photoOn: '显示证件照',
    photoOff: '无照 ATS 模式',
  },
  stepsHeading: '三步做出一份拿得出手的好简历',
  stepsSub: '没有复杂设置，打开即用',
  steps: [
    { num: '01', title: '选版式或导入旧稿', desc: '从 200 套版式中挑一款，或直接上传旧 PDF / Word 自动整理。' },
    { num: '02', title: '填表、直改或 AI 精修', desc: '像编辑文档一样直观修改，随时切换岗位分支与配色。' },
    { num: '03', title: '体检并免费导出', desc: '核对关键词与一页排版，免费下载高清 PDF、PNG 或可编辑 Word。' },
  ],
  scenariosHeading: '覆盖求职、升学与出国的每一步',
  scenariosSub: '无论你在哪个阶段，都有顺手的版式与工具',
  scenarios: [
    { id: 'campus', title: '应届校招与实习', sub: '一页紧凑排版，突出项目与实习亮点', action: 'templates', templateId: 'fg_25_cn_campus_pro' },
    { id: 'social', title: '社招跳槽与专家', sub: '清晰呈现业务增长、架构与带队成果', action: 'templates', templateId: 'fg_26_cn_tech_senior' },
    { id: 'kaoyan', title: '考研复试与保研', sub: '置顶初试成绩、专业排名与科研竞赛', action: 'templates', templateId: 'fg_40_cn_grad_reexam' },
    { id: 'phd', title: '申博与学术 CV', sub: '论文发表、基金项目与多页学术版式', action: 'templates', templateId: 'fg_13_phd_fellowship' },
    { id: 'global', title: '欧美澳外企求职', sub: 'US Letter / A4 无照纯文本 ATS 版式', action: 'templates', templateId: 'fg_01_ivy_classic' },
    { id: 'jpkr', title: '日韩与欧洲外企', sub: '日语职务经历书、韩德法本土规范版式', action: 'templates', templateId: 'fg_181_ja_shokumu_swe' },
    { id: 'master', title: '大简历母库管理', sub: '一站沉淀全部经历，按岗位随时派生', action: 'master' },
    { id: 'progress', title: '投递进度追踪', sub: '记录网申、笔试、面试与 Offer 全程', action: 'progress' },
  ],
  agentEyebrow: '开放协作生态',
  agentTitle: '不只网页好用，也能连上你的本地 AI 助手',
  agentSub: '支持通过标准 MCP 协议接入 Claude Code、Codex、Cursor 与 Antigravity，边对话改简历边看实时画布变化。',
  agentCta: '查看一键接入',
  faqHeading: '常见问题',
  faqSub: '关于免费导出、排版与使用的直接回答',
  faqs: [
    {
      id: 'free',
      title: '制作和导出 PDF / Word 真的免费吗？',
      body: '是的。打开轻记简历即可免费使用 200 套官方模板，并免费导出可复制文本的矢量 PDF、高清 PNG、可编辑 Word（.docx）与 Markdown，没有任何隐藏续费套路。',
    },
    {
      id: 'master',
      title: '大简历母库和普通做一份简历有什么区别？',
      body: '普通工具每投一个岗位就要复制一份文件反复删改。大简历母库让你把全部经历记在一处，为同一段经历建立多个岗位分支，投递不同职位时按 JD 一键派生定制版本。',
    },
    {
      id: 'ats',
      title: '导出的简历能顺利通过大厂和外企的 ATS 机筛吗？',
      body: '可以。导出的 PDF 与 Word 均保留干净、线性的可选中文字层（绝非截图拼图），支持北美无照 US Letter 与欧洲 A4，并内置 JD 关键词匹配体检。',
    },
    {
      id: 'import',
      title: '我已经有旧的 PDF 或 Word 简历，能直接导入吗？',
      body: '支持。直接点击「导入简历」上传现有 PDF、Word（.docx）或 Markdown 文件，系统会自动拆解为可编辑模块，随时一键套用新模板。',
    },
    {
      id: 'lang',
      title: '支持制作英文、日文、韩文、德语或法语简历吗？',
      body: '支持。网站界面提供 7 种语言自由切换，模板库内置中、英、日、韩、德、法 6 种纯正语种版式，满足海内外各类岗位申请。',
    },
  ],
  ctaTitle: '准备好做出下一份满意的简历了吗？',
  ctaSub: '免登录打开即写，几分钟就能导出干净专业的高清 PDF 与 Word。',
  ctaPrimary: '免费挑选模板',
  ctaSecondary: '打开大简历母库',
  footerCols: {
    product: '产品功能',
    templates: '热门场景',
    resources: '指南与合规',
    languages: '全球语种',
  },
  privacyLabel: '隐私政策',
  termsLabel: '服务条款',
}

const ZH_TW: LandingCopy = {
  ...ZH,
  heroBadge: '200+ 套原創專業版型 · 免登入免費匯出 PDF / Word',
  heroSub: '將學歷、實習與專案集中記在大履歷母庫，依目標職缺一鍵派生專屬履歷，直接匯出可選取文字的高畫質 PDF 與可編輯 Word。',
  heroHighlights: ['免登入即寫即匯出', '原生可選取文字 PDF', '內建 JD 關鍵字比對', '支援本地 AI 協同'],
  studioStatus: '點擊左側經歷分支即時連動 · 單頁自動對齊',
  heroStats: [
    { value: '200+', label: '原創專業版型' },
    { value: '6 語種', label: 'A4 / US Letter 切換' },
    { value: '免費匯出', label: 'PDF · Word · PNG' },
  ],
  galleryHeading: '挑一套順眼的版型，立刻開始',
  gallerySub: '依求職情境與產業精心校準，一鍵換版不跑位',
  galleryCats: [
    { key: 'featured', label: '熱門精選' },
    { key: 'campus', label: '新鮮人實習' },
    { key: 'tech', label: '軟體研發' },
    { key: 'business', label: '商業職能' },
    { key: 'academic', label: '研究所與學術' },
    { key: 'global', label: '海外外商' },
  ],
  showcase1: {
    eyebrow: '大履歷母庫',
    title: '經歷記一次，不同職缺一鍵派生',
    sub: '不必再維護十幾份凌亂的 Word 副本。將所有學經歷、專案與研究集中在母庫，投遞不同職缺時一鍵組合專屬版本。',
    points: ['同一段經歷可建立多種職缺分支', '貼上職缺 JD，自動挑選最契合內容', '完整時間線記錄每一次調整'],
    cta: '開啟大履歷母庫',
    masterLabel: '我的大履歷母庫',
    masterSub: '12 段完整經歷 · 4 個職缺分支',
    derivedTitle: '一鍵派生專屬投遞版',
    derivedCards: [
      { role: '後端架構師履歷', tag: '高併發分支 · 1 頁 A4', match: '96% 契合' },
      { role: '全端研發履歷', tag: '工程效能分支 · 1 頁 A4', match: '93% 契合' },
      { role: '外商英文履歷', tag: '英文無照版 · US Letter', match: '95% 契合' },
    ],
  },
  showcase2: {
    eyebrow: '智慧編輯與檢測',
    title: '寫白話就行，細節交給 AI 與即時排版',
    sub: '表單填寫或直接在紙面點擊編修，AI 協助將零散內容打磨成量化成果，並即時核對職缺關鍵字覆蓋率。',
    points: ['口語草稿一鍵轉為專業 STAR 量化表述', '即時 ATS 關鍵字比對與缺漏提示', '智慧微調字級與行距，自然貼合單頁'],
    cta: '進入編輯器體驗',
    beforeLabel: '隨手寫的草稿',
    beforeText: '實習期間負責優化推薦介面和快取策略，速度提升不少。',
    afterLabel: 'AI 潤飾成稿',
    afterText: '重構多路召回與兩級快取架構，核心推薦介面 P99 延遲由 82ms 降至 34ms（-58%），穩定支撐日均 2,000 萬請求。',
    atsTitle: 'JD 關鍵字比對雷達',
    atsScore: '92 分',
    atsMatched: ['分散式快取', '高併發', 'Go / TypeScript', 'P99 延遲優化', '雲原生'],
  },
  showcase3: {
    eyebrow: '全球多語種求職',
    title: '中英日韓德法 6 語種，一套內容走向全球',
    sub: '無論本地轉職、歐美外商 ATS 無照投遞，或日本職務經歷書與海外申博 CV，紙張與版型一鍵切換。',
    points: ['A4 與 US Letter 雙紙張一鍵切換', '歐美投遞一鍵開啟無照片 ATS 模式', '支援中、英、日、韓、德、法 6 語種純正版型'],
    cta: '瀏覽多語種範本',
    paperLabel: '紙張規格',
    photoLabel: '照片顯示',
    photoOn: '顯示證件照',
    photoOff: '無照 ATS 模式',
  },
  stepsHeading: '三步驟完成一份高質感履歷',
  stepsSub: '沒有繁複設定，打開即用',
  steps: [
    { num: '01', title: '選版型或匯入舊檔', desc: '從 200 套版型中挑選一款，或直接上傳舊 PDF / Word 自動解析。' },
    { num: '02', title: '填表、直改或 AI 潤飾', desc: '像編輯文件一樣直覺修改，隨時切換職缺分支與配色。' },
    { num: '03', title: '檢測並免費匯出', desc: '核對關鍵字與單頁版面，免費下載高畫質 PDF、PNG 或可編輯 Word。' },
  ],
  scenariosHeading: '涵蓋求職、升學與海外申請的每一步',
  scenariosSub: '無論處於哪個階段，都有順手的版型與工具',
  agentEyebrow: '開放協作生態',
  agentTitle: '不只網頁好用，也能接上你的本地 AI 助手',
  agentSub: '支援透過標準 MCP 協議接入 Claude Code、Codex、Cursor 與 Antigravity，邊對話邊即時預覽修改。',
  agentCta: '查看一鍵接入',
  faqHeading: '常見問題',
  faqSub: '關於免費匯出、排版與使用的直接解答',
  ctaTitle: '準備好做出下一份滿意的履歷了嗎？',
  ctaSub: '免登入打開即寫，幾分鐘即可免費匯出乾淨專業的 PDF 與 Word。',
  ctaPrimary: '免費挑選範本',
  ctaSecondary: '開啟大履歷母庫',
  footerCols: {
    product: '產品功能',
    templates: '熱門情境',
    resources: '指南與條款',
    languages: '全球語種',
  },
  privacyLabel: '隱私權政策',
  termsLabel: '服務條款',
}

const EN: LandingCopy = {
  heroBadge: '200+ ATS-Clean Templates · Free PDF & Word Export',
  heroSub: 'Keep every role, project, and publication in one Master CV. Branch a tailored resume for each job in seconds and export selectable PDF or editable Word free.',
  heroHighlights: ['No sign-up wall', 'Selectable text PDF & DOCX', 'Built-in JD keyword check', 'MCP AI Agent ready'],
  studioStatus: 'Click any branch on the left to preview live · Auto 1-page fit',
  heroStats: [
    { value: '200+', label: 'ATS-Clean Templates' },
    { value: '6 Languages', label: 'US Letter & A4' },
    { value: 'Free Export', label: 'PDF · Word · PNG' },
  ],
  galleryHeading: 'Start with a clean, recruiter-ready layout',
  gallerySub: 'Switch designs anytime without losing a single word or breaking margins',
  galleryCats: [
    { key: 'featured', label: 'Popular' },
    { key: 'tech', label: 'Tech & Eng' },
    { key: 'business', label: 'Finance & PM' },
    { key: 'campus', label: 'Entry & Intern' },
    { key: 'academic', label: 'PhD & Academic' },
    { key: 'global', label: 'EU / Asia' },
  ],
  showcase1: {
    eyebrow: 'Master CV Archive',
    title: 'Write your history once. Derive tailored resumes in seconds.',
    sub: 'Stop juggling ten messy copies of Resume_Final_v8.docx. Keep every role, project, and publication in one Master CV and branch focused versions for each job.',
    points: [
      'Create role-specific branches for any work experience',
      'Paste a job description to pick your strongest matching blocks',
      'Track every revision in a clean chronological timeline',
    ],
    cta: 'Open Master CV',
    masterLabel: 'My Master CV Archive',
    masterSub: '12 Experiences · 4 Role Branches',
    derivedTitle: 'Derived in 1 Click',
    derivedCards: [
      { role: 'Staff Backend Resume', tag: 'Scale Branch · 1p US Letter', match: '96% Match' },
      { role: 'Full-Stack Lead Resume', tag: 'Product Branch · 1p US Letter', match: '93% Match' },
      { role: 'EU / Global CV', tag: 'International · A4 Clean', match: '95% Match' },
    ],
  },
  showcase2: {
    eyebrow: 'Smart Editing & ATS Check',
    title: 'Jot rough notes. Let AI & live layout handle the polish.',
    sub: 'Edit through clean forms or directly on the resume paper. Turn plain notes into quantified STAR impact bullets and verify JD keyword fit before applying.',
    points: [
      'Transform rough notes into crisp, metric-driven STAR bullets',
      'Instant JD keyword radar highlights matched & missing terms',
      'Auto-fit density keeps your resume cleanly aligned on 1 page',
    ],
    cta: 'Try the Editor Free',
    beforeLabel: 'Rough Note',
    beforeText: 'Helped optimize the recommendation API and caching layer during my internship.',
    afterLabel: 'AI Polished Bullet',
    afterText: 'Re-architected multi-stage retrieval and two-tier caching, cutting recommendation API P99 latency from 82ms to 34ms (-58%) across 20M daily requests.',
    atsTitle: 'Live JD Keyword Match',
    atsScore: '92 / 100',
    atsMatched: ['Distributed Cache', 'High QPS', 'Go / TypeScript', 'P99 Latency', 'Cloud Native'],
  },
  showcase3: {
    eyebrow: 'Built for Global Careers',
    title: '6 languages, US Letter & A4 — ready for any country',
    sub: 'Whether applying to US Fortune 500 firms with photo-free US Letter ATS layouts, European A4 roles, or Japanese & Chinese companies, switch standards in one click.',
    points: [
      '1-click switch between US Letter (8.5×11 in) and A4 (210×297 mm)',
      'Instant Photo-Free ATS Blind toggle for US, UK & Canada',
      'Authentic native layouts in EN, ZH, JA, KO, DE & FR',
    ],
    cta: 'Explore All Languages',
    paperLabel: 'Paper Size',
    photoLabel: 'Headshot',
    photoOn: 'Show Photo',
    photoOff: 'Photo-Free ATS',
  },
  stepsHeading: 'From blank page to interview-ready in 3 steps',
  stepsSub: 'No credit card, no sign-up wall, zero friction',
  steps: [
    { num: '01', title: 'Pick a layout or import', desc: 'Choose from 200 calibrated designs or drop your existing PDF / Word resume.' },
    { num: '02', title: 'Edit, branch & polish', desc: 'Click directly on the page, switch Master CV branches, or polish bullets with AI.' },
    { num: '03', title: 'Check ATS & export free', desc: 'Verify keyword coverage and download selectable PDF, PNG, or editable Word (.docx).' },
  ],
  scenariosHeading: 'Every career milestone covered',
  scenariosSub: 'Purpose-built templates and workflows for every track',
  scenarios: [
    { id: 'campus', title: 'New Grad & Internships', sub: 'Crisp 1-page templates highlighting projects & GPA', action: 'templates', templateId: 'fg_02_silicon_mono' },
    { id: 'social', title: 'Senior & Leadership', sub: 'Structured density for impact metrics & org scale', action: 'templates', templateId: 'fg_09_staff_architect' },
    { id: 'finance', title: 'Finance & Consulting', sub: 'Classic Ivy League & MBB single-column precision', action: 'templates', templateId: 'fg_01_ivy_classic' },
    { id: 'phd', title: 'Academic & PhD CV', sub: 'Publications, ORCID, grants & multi-page academic flow', action: 'templates', templateId: 'fg_13_phd_fellowship' },
    { id: 'eu', title: 'UK, Europe & APAC', sub: 'Clean A4 international standards across DE, FR & EN', action: 'templates', templateId: 'fg_10_singapore_global' },
    { id: 'jpkr', title: 'Japan & Korea Roles', sub: 'Native Shokumu Keirekisho & bilingual tech layouts', action: 'templates', templateId: 'fg_181_ja_shokumu_swe' },
    { id: 'master', title: 'Master CV Archive', sub: 'Maintain one career source of truth and branch per JD', action: 'master' },
    { id: 'progress', title: 'Application Tracker', sub: 'Track applications, interviews, timelines & offers', action: 'progress' },
  ],
  agentEyebrow: 'Open Agent Ecosystem',
  agentTitle: 'Works seamlessly with your favorite local AI coding agents',
  agentSub: 'Connect Claude Code, Codex, Cursor, or Antigravity via standard MCP and watch your resume update live on screen.',
  agentCta: 'View MCP Setup',
  faqHeading: 'Frequently Asked Questions',
  faqSub: 'Straight answers before you start',
  faqs: [
    {
      id: 'free',
      title: 'Are PDF and editable Word (.docx) downloads really free?',
      body: 'Yes. Start editing without signing up and export selectable vector PDF, high-DPI PNG, editable Word (.docx), and Markdown for free — with zero surprise recurring charges.',
    },
    {
      id: 'master',
      title: 'How does the Master CV Archive save time?',
      body: 'Instead of editing ten disconnected Word files, store your entire career once in Master CV, keep role-tailored branches per job, and derive a JD-matched resume in one click.',
    },
    {
      id: 'ats',
      title: 'Will my exported resume pass Greenhouse, Lever, and Workday ATS?',
      body: 'Yes. Every PDF and .docx preserves clean selectable text in strict linear reading order with zero floating text-box traps, plus an integrated JD keyword matcher.',
    },
    {
      id: 'import',
      title: 'Can I import my existing PDF or Word resume?',
      body: 'Yes. Upload any existing PDF, Word (.docx), or Markdown resume to parse it into clean editable blocks and instantly try any of our 200 templates.',
    },
    {
      id: 'lang',
      title: 'Does NoteCV support both US Letter and A4 across multiple languages?',
      body: 'Yes. The interface supports 7 languages and the template library includes 200 templates in English, Chinese, Japanese, Korean, German, and French with 1-click US Letter / A4 switching.',
    },
  ],
  ctaTitle: 'Ready to build your next standout resume?',
  ctaSub: 'Start immediately without an account — export crisp PDF and Word in minutes.',
  ctaPrimary: 'Browse Templates Free',
  ctaSecondary: 'Open Master CV',
  footerCols: {
    product: 'Product',
    templates: 'Guides & Comparisons',
    resources: 'Resources & Legal',
    languages: 'Languages',
  },
  privacyLabel: 'Privacy Policy',
  termsLabel: 'Terms of Service',
}

const JA: LandingCopy = {
  ...EN,
  heroBadge: '200種以上の洗練テンプレート · 登録不要でPDF / Word無料出力',
  heroSub: '学歴・職歴・実績をマスター経歴庫に一度まとめ、応募職種に合わせて最適な履歴書・職務経歴書をワンクリック派生。',
  heroHighlights: ['登録不要ですぐ開始', 'テキスト選択可能な PDF', '求人キーワード自動診断', 'ローカル AI 連携対応'],
  studioStatus: '左の経歴バリエーションをクリックしてリアルタイム切替',
  heroStats: [
    { value: '200+', label: '洗練テンプレート' },
    { value: '6言語', label: 'A4 / US Letter 対応' },
    { value: '無料書き出し', label: 'PDF · Word · PNG' },
  ],
  galleryHeading: '好みのデザインを選んで、すぐ作成開始',
  gallerySub: '履歴書・職務経歴書から外資系レジュメまでワンクリックで切替',
  galleryCats: [
    { key: 'featured', label: '人気' },
    { key: 'global', label: '日本語・外資' },
    { key: 'tech', label: 'エンジニア' },
    { key: 'business', label: 'ビジネス・金融' },
    { key: 'campus', label: '新卒・インターン' },
    { key: 'academic', label: '研究・学術' },
  ],
  showcase1: {
    ...EN.showcase1,
    eyebrow: 'マスター経歴庫',
    title: '経歴は一度だけ。応募ごとに最適な一通を派生。',
    sub: 'いくつもの Word ファイルを複製して迷う必要はありません。全経歴をマスター経歴庫にまとめ、応募職種に合わせてワンクリックで最適化できます。',
    points: ['同じ職歴に職種別・言語別のバリエーションを保存', '求人票（JD）に合わせて最も強い実績を自動抽出', '更新履歴を時系列でいつでも振り返り可能'],
    cta: 'マスター経歴庫を開く',
    masterLabel: 'マスター経歴庫',
    masterSub: '12件の経歴 · 4つの職種バリエーション',
    derivedTitle: 'ワンクリックで応募用に派生',
    derivedCards: [
      { role: 'バックエンド職務経歴書', tag: '大規模開発版 · A4', match: '一致率 96%' },
      { role: 'フルスタック経歴書', tag: 'プロダクト開発版 · A4', match: '一致率 93%' },
      { role: '外資系 英文レジュメ', tag: '写真なしATS · Letter', match: '一致率 95%' },
    ],
  },
  showcase2: {
    ...EN.showcase2,
    eyebrow: '直感編集・AI推敲',
    title: 'メモ書きから、プロ品質の実績表現へ',
    sub: 'フォーム入力でも紙面上の直接クリック編集でもOK。AI が口語メモを定量的な実績表現へ整え、求人票のキーワード一致も即座にチェックします。',
    points: ['箇条書きメモを説得力ある STAR 実績へワンクリック推敲', '求人票の必須キーワード一致率をリアルタイム診断', '文字サイズと行間を自動微調整し美しくページ内に収める'],
    cta: 'エディタを無料で試す',
    beforeLabel: 'メモ書き',
    beforeText: '推薦APIとキャッシュの改善を担当し、応答速度を大きく改善した。',
    afterLabel: 'AI 推敲後',
    afterText: '多段リコールと二層キャッシュを再設計し、主要推薦APIのP99遅延を82msから34ms（-58%）へ短縮。日次2,000万リクエストを安定処理。',
    atsTitle: '求人キーワード一致診断',
    atsScore: '92 / 100',
    atsMatched: ['分散キャッシュ', '高トラフィック', 'Go / TypeScript', 'P99最適化', 'クラウドネイティブ'],
  },
  showcase3: {
    ...EN.showcase3,
    eyebrow: 'グローバル6言語対応',
    title: '日・英・中・韓・独・仏、世界基準のレイアウトを一瞬で',
    sub: '国内の職務経歴書、北米向けの写真なし US Letter、欧州向け A4 まで1つのツールで自在に切り替えられます。',
    points: ['A4 と US Letter を崩れずワンクリック切替', '外資系 ATS 向けの写真非表示モードを搭載', '6言語それぞれの書式とフォントに最適化'],
    cta: '多言語テンプレートを見る',
    paperLabel: '用紙サイズ',
    photoLabel: '証明写真',
    photoOn: '写真を表示',
    photoOff: '写真なし ATS',
  },
  stepsHeading: '3ステップで提出できる履歴書が完成',
  stepsSub: '登録不要、ブラウザを開いてすぐ使えます',
  steps: [
    { num: '01', title: 'テンプレート選択・読込', desc: '200種から選ぶか、既存の PDF / Word をアップロードして取り込み。' },
    { num: '02', title: '直接編集・AI推敲', desc: '紙面上で直感的に修正し、職種バリエーションや配色を切替。' },
    { num: '03', title: 'ATS診断・無料出力', desc: 'キーワードと余白を確認し、PDF・PNG・Word（.docx）を無料保存。' },
  ],
  scenariosHeading: 'キャリアのあらゆる転機に対応',
  scenariosSub: '職種・キャリア段階ごとに最適な構成を用意',
  agentEyebrow: 'AI エージェント連携',
  agentTitle: 'Claude Code や Cursor からも直接編集',
  agentSub: '標準 MCP 連携により、ローカルの AI エージェントと対話しながら履歴書をリアルタイムに磨き上げられます。',
  agentCta: 'MCP 設定を見る',
  faqHeading: 'よくある質問',
  faqSub: 'ご利用前の疑問にお答えします',
  faqs: [
    { id: 'free', title: 'PDF や Word の書き出しは本当に無料ですか？', body: 'はい。会員登録不要で200種のテンプレートが使え、テキスト選択可能なPDF・PNG・Word（.docx）を無料で書き出せます。' },
    { id: 'master', title: 'マスター経歴庫とは何ですか？', body: 'すべての職歴・実績を1か所に保存し、応募企業や職種に合わせて最適な経歴だけを選び抜いて1クリックで履歴書を生成できる機能です。' },
    { id: 'ats', title: '外資系企業の ATS 選考にも対応していますか？', body: 'はい。画像ではなく選択可能なテキスト層で出力され、US Letter や写真非表示モード、JD キーワード診断も備えています。' },
    { id: 'import', title: '手元の PDF や Word の履歴書を読み込めますか？', body: 'はい。既存の PDF / Word / Markdown をアップロードするだけで構造化データに変換し、新デザインへ着せ替えられます。' },
  ],
  ctaTitle: '次のキャリアへ、納得の一通を。',
  ctaSub: '登録不要ですぐ作成。PDF も Word も無料で書き出せます。',
  ctaPrimary: 'テンプレートを選ぶ',
  ctaSecondary: 'マスター経歴庫を開く',
  footerCols: {
    product: '機能',
    templates: 'ガイド',
    resources: 'サポート・規約',
    languages: '言語',
  },
  privacyLabel: 'プライバシーポリシー',
  termsLabel: '利用規約',
}

const KO: LandingCopy = {
  ...EN,
  heroBadge: '200+ 검증된 템플릿 · 가입 없이 PDF / Word 무료 내보내기',
  heroSub: '학력·경력·프로젝트를 마스터 경력함에 한 번만 정리하고, 지원 직무에 맞는 맞춤형 이력서를 원클릭으로 생성하세요.',
  heroHighlights: ['가입 없이 즉시 작성', '텍스트 선택 가능 PDF', 'JD 키워드 매칭 진단', '로컬 AI 에이전트 연동'],
  studioStatus: '왼쪽 경력 분기를 클릭해 실시간 미리보기 · 1페이지 자동 정렬',
  heroStats: [
    { value: '200+', label: '검증된 템플릿' },
    { value: '6개 언어', label: 'A4 / US Letter 전환' },
    { value: '무료 내보내기', label: 'PDF · Word · PNG' },
  ],
  galleryHeading: '마음에 드는 양식을 골라 바로 시작하세요',
  gallerySub: '직무와 산업에 맞춘 200개 템플릿, 클릭 한 번으로 스타일 전환',
  galleryCats: [
    { key: 'featured', label: '인기' },
    { key: 'global', label: '한국어·글로벌' },
    { key: 'tech', label: '개발·IT' },
    { key: 'business', label: '비즈니스·PM' },
    { key: 'campus', label: '신입·인턴' },
    { key: 'academic', label: '연구·유학' },
  ],
  showcase1: {
    ...EN.showcase1,
    eyebrow: '마스터 경력함',
    title: '경력은 한 번만 정리하고, 지원마다 즉시 맞춤 생성',
    sub: '수십 개의 이력서 파일을 따로 관리할 필요가 없습니다. 모든 프로젝트와 경력을 마스터 경력함에 두고 직무별로 원하는 버전만 뽑아 쓰세요.',
    points: ['하나의 경력에 직무별·언어별 분기 버전 관리', '채용공고(JD)를 붙여넣어 핵심 경력 자동 선별', '수정 이력을 타임라인으로 깔끔하게 보관'],
    cta: '마스터 경력함 열기',
    masterLabel: '내 마스터 경력함',
    masterSub: '경력 12건 · 직무 분기 4개',
    derivedTitle: '원클릭 맞춤 생성',
    derivedCards: [
      { role: '백엔드 개발자 이력서', tag: '대용량 트래픽 · A4', match: '96% 일치' },
      { role: '풀스택 리드 이력서', tag: '프로덕트 중심 · A4', match: '93% 일치' },
      { role: '해외 영문 레주메', tag: '사진 없는 ATS · Letter', match: '95% 일치' },
    ],
  },
  showcase2: {
    ...EN.showcase2,
    eyebrow: '스마트 편집 & ATS 진단',
    title: '편하게 메모하면, AI와 실시간 레이아웃이 완성합니다',
    sub: '폼 입력은 물론 이력서 화면 위에서 바로 클릭해 수정하세요. AI가 메모를 수치 중심 성과로 다듬고 채용공고 키워드 일치율까지 확인합니다.',
    points: ['거친 메모를 임팩트 있는 STAR 문장으로 원클릭 개선', '채용공고 핵심 키워드 매칭과 누락 항목 즉시 표시', '글자 크기와 줄 간격을 자동 조정해 깔끔한 1페이지 완성'],
    cta: '에디터 무료 체험',
    beforeLabel: '초안 메모',
    beforeText: '추천 API와 캐시 구조를 개선해 응답 속도를 크게 높였습니다.',
    afterLabel: 'AI 다듬기 결과',
    afterText: '다단계 추천 조회와 2계층 캐시를 재설계해 핵심 API P99 지연을 82ms에서 34ms(-58%)로 단축하고 일 2,000만 요청을 안정 처리.',
    atsTitle: 'JD 키워드 매칭 점수',
    atsScore: '92점',
    atsMatched: ['분산 캐시', '대용량 트래픽', 'Go / TypeScript', 'P99 최적화', '클라우드 네이티브'],
  },
  showcase3: {
    ...EN.showcase3,
    eyebrow: '글로벌 6개 언어 지원',
    title: '한·영·일·중·독·불, 해외 취업 양식도 원클릭으로',
    sub: '국내 IT 기업부터 북미 사진 없는 US Letter ATS, 유럽 A4 양식까지 한 곳에서 자연스럽게 전환하세요.',
    points: ['A4와 US Letter 용지 비율 원클릭 전환', '북미·영국 표준 사진 숨김 ATS 모드 지원', '6개 언어 각각의 서체와 여백에 맞춘 200종 디자인'],
    cta: '다국어 템플릿 보기',
    paperLabel: '용지 크기',
    photoLabel: '증명사진',
    photoOn: '사진 표시',
    photoOff: '사진 없음 (ATS)',
  },
  stepsHeading: '3단계로 완성하는 합격 이력서',
  stepsSub: '복잡한 가입 없이 바로 시작하세요',
  steps: [
    { num: '01', title: '템플릿 선택 또는 불러오기', desc: '200개 양식 중 고르거나 기존 PDF·Word 파일을 바로 불러오세요.' },
    { num: '02', title: '직접 편집 및 AI 다듬기', desc: '문서처럼 클릭해 수정하고 직무 분기와 강조 색상을 바꿔보세요.' },
    { num: '03', title: 'ATS 점검 후 무료 저장', desc: '키워드와 페이지 구성을 확인하고 PDF, PNG, Word(.docx)를 무료로 저장.' },
  ],
  scenariosHeading: '모든 커리어 단계에 딱 맞게',
  scenariosSub: '신입부터 시니어, 해외 취업과 유학까지',
  agentEyebrow: '오픈 AI 에이전트 연동',
  agentTitle: 'Claude Code, Cursor 등 로컬 AI와 함께 작성하세요',
  agentSub: '표준 MCP 프로토콜로 내 개발 환경의 AI 에이전트를 연결하고 실시간 미리보기로 수정 과정을 바로 확인할 수 있습니다.',
  agentCta: 'MCP 연동 보기',
  faqHeading: '자주 묻는 질문',
  faqSub: '시작 전 궁금한 점을 바로 확인하세요',
  faqs: [
    { id: 'free', title: 'PDF와 편집 가능한 Word(.docx) 저장이 정말 무료인가요?', body: '네. 회원가입 없이 200개 공식 템플릿을 사용하고 텍스트 선택이 가능한 PDF, PNG, Word(.docx)를 무료로 내려받을 수 있습니다.' },
    { id: 'master', title: '마스터 경력함이 일반 이력서 작성과 무엇이 다른가요?', body: '지원할 때마다 파일을 복사해 고치는 대신, 전체 경력을 한곳에 두고 직무별 버전을 분기해 지원마다 1클릭으로 조합할 수 있습니다.' },
    { id: 'ats', title: '해외 기업 ATS 시스템도 문제없이 통과하나요?', body: '네. 이미지가 아닌 선형 텍스트 레이어로 생성되며 US Letter, 사진 숨김 모드, JD 키워드 점검 기능을 기본 제공합니다.' },
  ],
  ctaTitle: '다음 기회를 여는 이력서를 지금 만들어 보세요',
  ctaSub: '로그인 없이 바로 시작하고 몇 분 만에 PDF와 Word를 무료로 내려받으세요.',
  ctaPrimary: '템플릿 둘러보기',
  ctaSecondary: '마스터 경력함 열기',
  footerCols: {
    product: '제품',
    templates: '가이드',
    resources: '지원 및 약관',
    languages: '언어',
  },
  privacyLabel: '개인정보처리방침',
  termsLabel: '이용약관',
}

const DE: LandingCopy = {
  ...EN,
  heroBadge: '200+ ATS-klare Vorlagen · Gratis PDF- & Word-Export',
  heroSub: 'Pflegen Sie alle Stationen einmal im Master-CV, leiten Sie pro Stelle die passende Version ab und laden Sie durchsuchbares PDF & Word kostenlos herunter.',
  heroHighlights: ['Ohne Konto starten', 'Durchsuchbares PDF & DOCX', 'Integrierter Keyword-Check', 'Bereit für lokale KI-Agents'],
  studioStatus: 'Variante links anklicken für Live-Vorschau · Automatische 1-Seiten-Passung',
  heroStats: [
    { value: '200+', label: 'ATS-klare Vorlagen' },
    { value: '6 Sprachen', label: 'DIN A4 & US Letter' },
    { value: 'Gratis Export', label: 'PDF · Word · PNG' },
  ],
  galleryHeading: 'Wähle ein klares Layout und starte sofort',
  gallerySub: 'Wechsle das Design jederzeit mit einem Klick ohne Formatierungsfehler',
  galleryCats: [
    { key: 'featured', label: 'Beliebt' },
    { key: 'global', label: 'Deutsch & EU' },
    { key: 'tech', label: 'IT & Engineering' },
    { key: 'business', label: 'Finance & PM' },
    { key: 'campus', label: 'Studium & Einstieg' },
    { key: 'academic', label: 'Forschung & PhD' },
  ],
  showcase1: {
    ...EN.showcase1,
    eyebrow: 'Master-CV-Archiv',
    title: 'Einmal erfassen. Für jede Stelle in Sekunden ableiten.',
    sub: 'Schluss mit zehn veralteten Word-Dateien. Pflegen Sie alle Stationen und Projekte zentral im Master-CV und leiten Sie pro Bewerbung die passende Variante ab.',
    points: [
      'Rollenspezifische Varianten pro Berufserfahrung anlegen',
      'Stellenanzeige einfügen und passende Bausteine auswählen',
      'Jede Änderung übersichtlich im zeitlichen Verlauf verfolgen',
    ],
    cta: 'Master-CV öffnen',
    masterLabel: 'Mein Master-CV',
    masterSub: '12 Stationen · 4 Rollen-Varianten',
    derivedTitle: 'Mit 1 Klick abgeleitet',
    derivedCards: [
      { role: 'Backend-Architekt CV', tag: 'Skalierung · 1 S. A4', match: '96% Match' },
      { role: 'Full-Stack Lead CV', tag: 'Produktfokus · 1 S. A4', match: '93% Match' },
      { role: 'US / Global Resume', tag: 'Ohne Foto · US Letter', match: '95% Match' },
    ],
  },
  showcase2: {
    ...EN.showcase2,
    eyebrow: 'Smartes Bearbeiten & ATS-Check',
    title: 'Stichpunkte reichen – KI & Live-Layout übernehmen den Feinschliff',
    sub: 'Bearbeiten Sie per Formular oder direkt auf der Seite. Verwandeln Sie Notizen in messbare Erfolge und prüfen Sie Keywords direkt gegen die Stelle.',
    points: [
      'Grobe Notizen mit einem Klick in präzise STAR-Erfolge umschreiben',
      'Sofortiger Abgleich mit Schlüsselwörtern aus der Stellenanzeige',
      'Automatische Seitenanpassung für ein harmonisches 1-Seiten-Layout',
    ],
    cta: 'Editor kostenlos testen',
    beforeLabel: 'Notiz',
    beforeText: 'Im Praktikum Empfehlungs-API und Caching optimiert und deutlich beschleunigt.',
    afterLabel: 'KI-Feinschliff',
    afterText: 'Mehrstufiges Retrieval und zweistufiges Caching neu aufgebaut; P99-Latenz von 82 ms auf 34 ms (-58 %) bei 20 Mio. täglichen Anfragen gesenkt.',
    atsTitle: 'Keyword-Abgleich',
    atsScore: '92 / 100',
    atsMatched: ['Distributed Cache', 'High QPS', 'Go / TypeScript', 'P99-Latenz', 'Cloud Native'],
  },
  showcase3: {
    ...EN.showcase3,
    eyebrow: 'Internationale Bewerbungen',
    title: '6 Sprachen, DIN A4 & US Letter – bereit für jedes Land',
    sub: 'Von deutschen A4-Lebensläufen über US-amerikanische ATS-Resumes ohne Foto bis hin zu internationalen akademischen CVs.',
    points: [
      'Sofortiger Wechsel zwischen DIN A4 und US Letter',
      'Ohne-Foto-Modus für US-, UK- und Kanada-Bewerbungen',
      'Typografisch abgestimmt auf DE, EN, FR, ZH, JA & KO',
    ],
    cta: 'Alle Sprachen ansehen',
    paperLabel: 'Papierformat',
    photoLabel: 'Bewerbungsfoto',
    photoOn: 'Mit Foto',
    photoOff: 'Ohne Foto (ATS)',
  },
  stepsHeading: 'In 3 Schritten zum fertigen Lebenslauf',
  stepsSub: 'Ohne Anmeldung, direkt im Browser',
  steps: [
    { num: '01', title: 'Vorlage wählen oder importieren', desc: 'Aus 200 Designs wählen oder bestehendes PDF / Word direkt hochladen.' },
    { num: '02', title: 'Anpassen & verfeinern', desc: 'Direkt auf der Seite tippen, Varianten wechseln oder KI nutzen.' },
    { num: '03', title: 'Prüfen & gratis laden', desc: 'ATS-Check prüfen und als Vektor-PDF, PNG oder Word (.docx) speichern.' },
  ],
  scenariosHeading: 'Für jeden Karriereabschnitt',
  scenariosSub: 'Passende Layouts vom Berufseinstieg bis zur Führungskraft',
  agentEyebrow: 'Offenes Agent-Ökosystem',
  agentTitle: 'Kompatibel mit Claude Code, Codex & Cursor',
  agentSub: 'Verbinden Sie Ihren lokalen KI-Assistenten per MCP und verfolgen Sie jede Überarbeitung live im Browser.',
  agentCta: 'MCP einrichten',
  faqHeading: 'Häufige Fragen',
  faqSub: 'Klare Antworten vor dem Start',
  faqs: [
    { id: 'free', title: 'Sind PDF- und Word-Exporte wirklich kostenlos?', body: 'Ja. Starten Sie ohne Konto und laden Sie durchsuchbares Vektor-PDF, PNG, bearbeitbares Word (.docx) und Markdown kostenlos ohne Abofalle herunter.' },
    { id: 'master', title: 'Wie hilft das Master-CV bei mehreren Bewerbungen?', body: 'Sie pflegen alle Erfahrungen einmal zentral, erstellen Varianten pro Zielrolle und erzeugen mit einem Klick einen exakt passenden Lebenslauf.' },
    { id: 'ats', title: 'Sind die Exporte mit modernen ATS-Systemen kompatibel?', body: 'Ja. Alle PDF- und Word-Dateien nutzen eine saubere lineare Textstruktur mit integriertem Keyword-Check.' },
  ],
  ctaTitle: 'Bereit für deinen nächsten Lebenslauf?',
  ctaSub: 'Direkt im Browser starten und in wenigen Minuten kostenlos als PDF & Word exportieren.',
  ctaPrimary: 'Vorlagen entdecken',
  ctaSecondary: 'Master-CV öffnen',
  footerCols: {
    product: 'Produkt',
    templates: 'Ratgeber',
    resources: 'Ressourcen & Recht',
    languages: 'Sprachen',
  },
  privacyLabel: 'Datenschutz',
  termsLabel: 'Nutzungsbedingungen',
}

const FR: LandingCopy = {
  ...EN,
  heroBadge: '200+ modèles ATS épurés · Export PDF & Word gratuit',
  heroSub: 'Centralisez tout votre parcours dans un seul Master CV, générez une version ciblée par offre en un clic et exportez gratuitement en PDF et Word.',
  heroHighlights: ['Sans inscription', 'PDF texte & Word (.docx)', 'Audit mots-clés intégré', 'Compatible agents IA MCP'],
  studioStatus: 'Cliquez sur une variante à gauche pour prévisualiser · Ajustement 1 page',
  heroStats: [
    { value: '200+', label: 'Modèles ATS épurés' },
    { value: '6 langues', label: 'A4 & US Letter' },
    { value: 'Export gratuit', label: 'PDF · Word · PNG' },
  ],
  galleryHeading: 'Choisissez un modèle soigné et démarrez aussitôt',
  gallerySub: 'Changez de style en un clic sans jamais casser votre mise en page',
  galleryCats: [
    { key: 'featured', label: 'Populaires' },
    { key: 'global', label: 'Français & Europe' },
    { key: 'tech', label: 'Tech & Data' },
    { key: 'business', label: 'Finance & Produit' },
    { key: 'campus', label: 'Stage & Junior' },
    { key: 'academic', label: 'Recherche & PhD' },
  ],
  showcase1: {
    ...EN.showcase1,
    eyebrow: 'Master CV',
    title: 'Notez votre parcours une fois. Adaptez-le à chaque offre.',
    sub: 'Fini les dix fichiers Word désynchronisés. Rassemblez toutes vos expériences dans votre Master CV et générez la version idéale pour chaque candidature.',
    points: [
      'Déclinez plusieurs variantes par poste pour une même expérience',
      'Collez une offre pour sélectionner les blocs les plus pertinents',
      'Suivez chaque évolution dans un historique chronologique clair',
    ],
    cta: 'Ouvrir le Master CV',
    masterLabel: 'Mon Master CV',
    masterSub: '12 expériences · 4 variantes métier',
    derivedTitle: 'Généré en 1 clic',
    derivedCards: [
      { role: 'CV Architecte Backend', tag: 'Variante Perf · 1 p. A4', match: '96 %' },
      { role: 'CV Lead Full-Stack', tag: 'Variante Produit · 1 p. A4', match: '93 %' },
      { role: 'Resume US / Global', tag: 'Sans photo · US Letter', match: '95 %' },
    ],
  },
  showcase2: {
    ...EN.showcase2,
    eyebrow: 'Édition intelligente & ATS',
    title: 'Écrivez simplement. L’IA et la mise en page font le reste.',
    sub: 'Modifiez via formulaire ou directement sur la page. Transformez vos notes brutes en réalisations chiffrées et vérifiez la correspondance avec l’offre.',
    points: [
      'Reformule vos notes en points STAR clairs et chiffrés',
      'Audit instantané des mots-clés présents et manquants',
      'Ajustement automatique pour tenir proprement sur 1 page',
    ],
    cta: 'Essayer l’éditeur gratuitement',
    beforeLabel: 'Note rapide',
    beforeText: 'Optimisé l’API de recommandation et le cache pendant mon stage.',
    afterLabel: 'Version améliorée par l’IA',
    afterText: 'Refonte du moteur de rappel et du cache à deux niveaux, réduisant la latence P99 de 82 ms à 34 ms (-58 %) sur 20 M de requêtes/jour.',
    atsTitle: 'Correspondance mots-clés',
    atsScore: '92 / 100',
    atsMatched: ['Cache distribué', 'Haut trafic', 'Go / TypeScript', 'Latence P99', 'Cloud Native'],
  },
  showcase3: {
    ...EN.showcase3,
    eyebrow: 'Carrières internationales',
    title: '6 langues, A4 & US Letter — prêt pour chaque pays',
    sub: 'Passez en un clic d’un CV français A4 à un resume américain sans photo au format US Letter ou à un CV académique international.',
    points: [
      'Bascule instantanée entre format A4 et US Letter',
      'Mode sans photo ATS en un clic pour l’Amérique du Nord et le Royaume-Uni',
      '200 mises en page natives en FR, EN, DE, ZH, JA et KO',
    ],
    cta: 'Explorer toutes les langues',
    paperLabel: 'Format papier',
    photoLabel: 'Photo',
    photoOn: 'Avec photo',
    photoOff: 'Sans photo (ATS)',
  },
  stepsHeading: 'Votre CV prêt en 3 étapes simples',
  stepsSub: 'Sans inscription, directement dans votre navigateur',
  steps: [
    { num: '01', title: 'Choisir ou importer', desc: 'Sélectionnez parmi 200 modèles ou importez un CV PDF / Word existant.' },
    { num: '02', title: 'Éditer et adapter', desc: 'Modifiez directement sur la page, changez de variante ou utilisez l’IA.' },
    { num: '03', title: 'Vérifier et exporter', desc: 'Contrôlez les mots-clés et téléchargez PDF, PNG ou Word (.docx) gratuitement.' },
  ],
  scenariosHeading: 'Pensé pour chaque étape de votre carrière',
  scenariosSub: 'Du premier stage aux postes de direction et candidatures à l’étranger',
  agentEyebrow: 'Écosystème IA ouvert',
  agentTitle: 'Connectez vos agents IA locaux en une ligne',
  agentSub: 'Compatible avec Claude Code, Codex, Cursor et Antigravity via MCP pour éditer votre CV en temps réel.',
  agentCta: 'Configurer MCP',
  faqHeading: 'Questions fréquentes',
  faqSub: 'Des réponses claires avant de commencer',
  faqs: [
    { id: 'free', title: 'L’export PDF et Word (.docx) est-il vraiment gratuit ?', body: 'Oui. Commencez sans compte et téléchargez gratuitement vos CV en PDF vectoriel, PNG, Word modifiable (.docx) et Markdown sans abonnement caché.' },
    { id: 'master', title: 'Comment le Master CV fait-il gagner du temps ?', body: 'Centralisez toutes vos expériences une seule fois, conservez des variantes par poste et générez un CV ciblé en un clic pour chaque offre.' },
    { id: 'ats', title: 'Les CV exportés sont-ils compatibles ATS ?', body: 'Oui. Le texte reste sélectionnable dans un ordre de lecture linéaire propre, accompagné d’un outil de vérification des mots-clés.' },
  ],
  ctaTitle: 'Prêt à créer votre prochain CV ?',
  ctaSub: 'Commencez tout de suite sans inscription et exportez gratuitement en PDF et Word.',
  ctaPrimary: 'Voir les modèles',
  ctaSecondary: 'Ouvrir le Master CV',
  footerCols: {
    product: 'Produit',
    templates: 'Guides',
    resources: 'Ressources & Légal',
    languages: 'Langues',
  },
  privacyLabel: 'Confidentialité',
  termsLabel: 'Conditions',
}

export const LANDING_COPY: Readonly<Record<Locale, LandingCopy>> = {
  zh: ZH,
  'zh-TW': ZH_TW,
  en: EN,
  ja: JA,
  ko: KO,
  de: DE,
  fr: FR,
}
