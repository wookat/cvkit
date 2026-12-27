// 官网 7 语种「本地化单一语种」文案（English / 简体中文 / 繁體中文 / 日本語 / 한국어 / Deutsch / Français）
// 核心产品原则：
// 1. 每个地区打开看到的都是纯粹、地道、只属于该地区求职者的单语种产品（绝不炫耀“6 语种”或“纸张切换”）
// 2. 面向广大普通求职者：零开发者协议黑话（不把 MCP / Cursor / 代码引擎放首页），示例内容人人秒懂
// 3. 紧扣真实求职三大痛点：免费无套路导出 PDF/Word · 大简历母库一键派生 · 旧稿导入与一页自动对齐
import type { Locale } from '../../core/i18n'

export type GalleryCatKey = 'featured' | 'tech' | 'business' | 'campus' | 'academic' | 'extra'

export interface HeroDemoBranch {
  key: 'origin' | 'role1' | 'role2' | 'concise'
  label: string
  role: string
  bullets: readonly [string, string]
}

export interface HeroDemoPack {
  matchBadge: string
  personName: string
  personMeta: string
  workLabel: string
  workOrg: string
  workPeriod: string
  eduLabel: string
  eduOrg: string
  eduDetail: string
  eduPeriod: string
  projLabel: string
  projName: string
  projDetail: string
  projBullet: string
  projPeriod: string
  skillsLabel: string
  skillsText: string
  branches: ReadonlyArray<HeroDemoBranch>
  formPersonName: string
  formPersonMeta: string
  formRows: readonly [string, string, string]
  formExpTitle: string
  formRow1Org: string
  formRow1Role: string
  formRow1Desc: string
  formRow2Org: string
  formRow2Role: string
  formRow2Desc: string
  formRow3Title: string
  formRow3Desc: string
}

export interface LandingCopy {
  switchPrompt: string
  switchCta: string
  heroBadge: string
  heroTitleLine1: string
  heroTitleAccent: string
  heroSub: string
  heroHighlights: ReadonlyArray<string>
  studioStatus: string
  heroStats: ReadonlyArray<{ value: string; label: string }>
  heroDemo: HeroDemoPack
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
    importFileLabel: string
    importDoneBadge: string
    fitLabel: string
    fitBalanced: string
    fitCompact: string
    fitResultBalanced: string
    fitResultCompact: string
    exportLabel: string
    exportBadge: string
    exportItems: ReadonlyArray<{ key: 'pdf' | 'docx' | 'png'; title: string; note: string }>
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
  }
  devMcpLink: string
  privacyLabel: string
  termsLabel: string
}

const EN: LandingCopy = {
  switchPrompt: 'Viewing NoteCV in English.',
  switchCta: 'Switch to English',
  heroBadge: 'Free PDF & Editable Word Export · No Paywall at Download',
  heroTitleLine1: 'Write once.',
  heroTitleAccent: 'Tailor to any role.',
  heroSub:
    'Keep your career history in one Master CV, tailor a clean 1-page resume for every job in seconds, and export ATS-safe PDF & editable Word completely free.',
  heroHighlights: [
    'Start free — no sign-up required',
    'Zero watermark or paywall trap',
    'Live JD keyword match check',
    'Import existing PDF or Word in 1 click',
  ],
  studioStatus: 'Click any branch on the left to preview live · Auto 1-page fit',
  heroStats: [
    { value: '100% Free', label: 'PDF · Word · PNG Export' },
    { value: 'ATS-Safe', label: 'Workday & Greenhouse Ready' },
    { value: '1 Master CV', label: 'Tailor to Every Job' },
  ],
  heroDemo: {
    matchBadge: 'ATS 96%',
    personName: 'Alex Morgan',
    personMeta: 'Austin, TX · alex.morgan@email.com · linkedin.com/in/alexmorgan',
    workLabel: 'Experience',
    workOrg: 'Northstar Commerce · Senior PM',
    workPeriod: '2023–Present',
    eduLabel: 'Education',
    eduOrg: 'University of Michigan · B.S. Economics',
    eduDetail: 'GPA 3.88 / 4.0 · Dean’s List',
    eduPeriod: '2016–2020',
    projLabel: 'Key Initiative',
    projName: 'Self-Serve Onboarding Redesign',
    projDetail: 'Lifted activation +24% across 180k users',
    projBullet: 'Streamlined 5-step checkout flow into 2 steps, lifting trial-to-paid conversion by 24%.',
    projPeriod: '2024',
    skillsLabel: 'Core Skills',
    skillsText: 'Product Strategy · Experimentation · SQL · Lifecycle Growth · Cross-Functional Leadership',
    branches: [
      {
        key: 'origin',
        label: 'Original',
        role: 'Senior Product Manager',
        bullets: [
          'Owned consumer checkout & retention roadmap serving 180k monthly active customers.',
          'Partnered with design & engineering to lift 90-day retention by 18% (+$3.2M ARR).',
        ],
      },
      {
        key: 'role1',
        label: 'Growth PM',
        role: 'Growth Product Lead',
        bullets: [
          'Ran 40+ A/B pricing & onboarding experiments, boosting paid conversion by 24%.',
          'Cut customer acquisition payback from 9 months to 5.4 months across paid & organic.',
        ],
      },
      {
        key: 'role2',
        label: 'Strategy',
        role: 'Product Strategy Manager',
        bullets: [
          'Built 3-year monetization model and led enterprise tier launch across 120 accounts.',
          'Presented quarterly KPI reviews to executive team, securing $1.8M expansion budget.',
        ],
      },
      {
        key: 'concise',
        label: '1-Page Brief',
        role: 'Senior PM, Consumer Growth',
        bullets: [
          'Drove +$3.2M ARR via checkout redesign (+24% conversion) and +18% retention.',
          'Led 8-person cross-functional pod delivering enterprise tier to 120+ accounts.',
        ],
      },
    ],
    formPersonName: 'Hannah Brooks',
    formPersonMeta: 'New York, NY · hannah.brooks@email.com',
    formRows: ['Summit Analytics · Strategy', 'Beacon Retail · Marketing', 'Awards & Certifications'],
    formExpTitle: 'Experience',
    formRow1Org: 'Summit Analytics',
    formRow1Role: 'Strategy Lead',
    formRow1Desc: 'Expanded mid-market pipeline by 38% and improved renewal rate to 94%.',
    formRow2Org: 'Beacon Retail',
    formRow2Role: 'Growth Marketing',
    formRow2Desc: 'Managed $1.4M lifecycle campaigns, lowering cost per lead by 27%.',
    formRow3Title: 'Certifications',
    formRow3Desc: 'PMP Certified · Google Analytics Advanced · Wharton Business Analytics',
  },
  galleryHeading: 'Start with a clean, recruiter-ready layout',
  gallerySub: 'Switch designs anytime without breaking margins or losing a single word',
  galleryCats: [
    { key: 'featured', label: 'Popular' },
    { key: 'tech', label: 'Tech & Eng' },
    { key: 'business', label: 'Finance & Consulting' },
    { key: 'campus', label: 'Product & Design' },
    { key: 'academic', label: 'Grad & Academic' },
    { key: 'extra', label: 'Executive' },
  ],
  showcase1: {
    eyebrow: 'Master CV Archive',
    title: 'Write your career once. Tailor every application in seconds.',
    sub: 'Stop juggling ten messy copies of Resume_Final_v8.docx. Keep every role, project, and credential in one Master CV and branch focused 1-page versions for each job.',
    points: [
      'Save multiple role-focused angles for the same job experience',
      'Paste any job description to pick your strongest matching blocks',
      'Track every revision cleanly in one chronological timeline',
    ],
    cta: 'Open Master CV',
    masterLabel: 'My Master CV Archive',
    masterSub: '12 Experiences · 4 Role Branches',
    derivedTitle: 'Tailored in 1 Click',
    derivedCards: [
      { role: 'Senior PM Resume', tag: 'Growth Angle · 1 Page', match: '96% Match' },
      { role: 'Strategy Lead Resume', tag: 'Revenue Angle · 1 Page', match: '94% Match' },
      { role: 'Executive CV', tag: 'Leadership · 2 Pages', match: '95% Match' },
    ],
  },
  showcase2: {
    eyebrow: 'Smart AI Polish & ATS Check',
    title: 'Jot rough notes. Turn them into recruiter-ready impact.',
    sub: 'Edit through clean forms or click directly on the resume page. Let AI sharpen plain notes into quantified outcomes and check your keyword coverage before applying.',
    points: [
      'Turn casual bullet drafts into crisp, metric-driven STAR statements',
      'Instant JD keyword radar spots matched and missing terms',
      'Keep linear, selectable text that Greenhouse and Workday parse cleanly',
    ],
    cta: 'Try the Editor Free',
    beforeLabel: 'Rough Note',
    beforeText: 'Helped redesign the user onboarding flow and worked on improving customer retention.',
    afterLabel: 'AI Polished Bullet',
    afterText:
      'Led cross-functional redesign of the 5-step onboarding flow, lifting trial-to-paid activation by 24% and increasing 90-day retention by 18% (+$3.2M ARR).',
    atsTitle: 'Live JD Keyword Match',
    atsScore: '92 / 100',
    atsMatched: ['Product Strategy', 'A/B Testing', 'Retention Growth', 'Cross-Functional', 'KPI Ownership'],
  },
  showcase3: {
    eyebrow: '1-Click Import & Free Export',
    title: 'Bring your old resume. Auto-fit 1 page. Download truly free.',
    sub: 'No more fighting Word margins or hitting a surprise $29 paywall at checkout. Drop in your existing PDF or Word file, balance spacing cleanly onto one page, and export free.',
    points: [
      'Upload your old PDF or Word resume — parsed into editable blocks in seconds',
      'Smart 1-page spacing balance eliminates awkward 2-line overflow pages',
      'Download selectable PDF, editable Word (.docx), and crisp PNG with zero watermarks',
    ],
    cta: 'Import or Start Free',
    importFileLabel: 'Resume_Old_2025.pdf',
    importDoneBadge: 'Parsed cleanly',
    fitLabel: '1-Page Spacing',
    fitBalanced: 'Balanced',
    fitCompact: 'Compact 1-Page',
    fitResultBalanced: 'Clean 1-page fit · 94% page utilization',
    fitResultCompact: 'Tight 1-page fit · Zero orphan overflow lines',
    exportLabel: 'Free Instant Export',
    exportBadge: '$0 · No Watermark',
    exportItems: [
      { key: 'pdf', title: 'Vector PDF', note: 'Selectable text · ATS-safe' },
      { key: 'docx', title: 'Editable Word (.docx)', note: 'Recruiter & agency ready' },
      { key: 'png', title: 'High-DPI PNG', note: 'Crisp portfolio & preview' },
    ],
  },
  stepsHeading: 'From blank page to interview-ready in 3 steps',
  stepsSub: 'No credit card, no sign-up wall, zero friction',
  steps: [
    { num: '01', title: 'Pick a layout or import', desc: 'Choose a clean ATS-ready design or upload your existing PDF / Word resume.' },
    { num: '02', title: 'Edit, branch & polish', desc: 'Click directly on the page, switch Master CV branches, or sharpen bullets with AI.' },
    { num: '03', title: 'Check ATS & download free', desc: 'Verify keyword coverage and export selectable PDF, PNG, or editable Word (.docx).' },
  ],
  scenariosHeading: 'Built for every stage of your career',
  scenariosSub: 'Recruiter-tested layouts tailored to your field and level',
  scenarios: [
    { id: 'campus', title: 'New Grad & Internships', sub: 'Crisp 1-page layouts highlighting projects & GPA', action: 'templates', templateId: 'fg_02_silicon_mono' },
    { id: 'tech', title: 'Software & Engineering', sub: 'Scannable technical depth with zero text-box traps', action: 'templates', templateId: 'fg_20_metro_clean' },
    { id: 'finance', title: 'Finance & Consulting', sub: 'Classic Ivy League & MBB single-column precision', action: 'templates', templateId: 'fg_01_ivy_classic' },
    { id: 'product', title: 'Product & Marketing', sub: 'Clear hierarchy for launches, revenue & growth KPIs', action: 'templates', templateId: 'fg_05_faang_product' },
    { id: 'phd', title: 'Academic & PhD CV', sub: 'Publications, fellowships, grants & teaching flow', action: 'templates', templateId: 'fg_13_phd_fellowship' },
    { id: 'exec', title: 'Executive & VP', sub: 'Authoritative 2-page leadership & org scale formats', action: 'templates', templateId: 'fg_08_boardroom_vp' },
    { id: 'master', title: 'Master CV Archive', sub: 'Maintain one source of truth and branch per JD', action: 'master' },
    { id: 'progress', title: 'Application Tracker', sub: 'Track applications, interviews, follow-ups & offers', action: 'progress' },
  ],
  faqHeading: 'Frequently Asked Questions',
  faqSub: 'Straight answers before you start',
  faqs: [
    {
      id: 'free',
      title: 'Are PDF and editable Word (.docx) downloads really free?',
      body: 'Yes. Start editing without signing up and export selectable vector PDF, high-DPI PNG, editable Word (.docx), and Markdown completely free — with zero watermarks or hidden recurring charges.',
    },
    {
      id: 'master',
      title: 'How does the Master CV Archive save time?',
      body: 'Instead of editing ten disconnected Word files, store your entire career once in Master CV, keep role-tailored branches for each experience, and generate a JD-matched resume in one click.',
    },
    {
      id: 'ats',
      title: 'Will my exported resume pass Greenhouse, Lever, and Workday ATS?',
      body: 'Yes. Every PDF and .docx preserves clean selectable text in strict linear reading order with zero floating text-box traps, plus an integrated JD keyword matcher.',
    },
    {
      id: 'import',
      title: 'Can I import my existing PDF or Word resume and fit it on 1 page?',
      body: 'Yes. Upload any existing PDF, Word (.docx), or Markdown resume to parse it into editable blocks, switch designs freely, and auto-balance spacing cleanly onto 1 page.',
    },
  ],
  ctaTitle: 'Ready to build your next standout resume?',
  ctaSub: 'Start immediately without an account — export crisp PDF and editable Word free in minutes.',
  ctaPrimary: 'Browse Templates Free',
  ctaSecondary: 'Open Master CV',
  footerCols: {
    product: 'Product',
    templates: 'Guides & Comparisons',
    resources: 'Resources & Legal',
  },
  devMcpLink: 'Developer MCP API',
  privacyLabel: 'Privacy Policy',
  termsLabel: 'Terms of Service',
}

const ZH: LandingCopy = {
  switchPrompt: '当前正在浏览英文国际版，是否切换至简体中文？',
  switchCta: '切换到简体中文（轻记简历）',
  heroBadge: '免费导出高清 PDF 与可编辑 Word · 无水印不套路',
  heroTitleLine1: '经历记一次，',
  heroTitleAccent: '简历随手出',
  heroSub:
    '把教育、实习、工作与项目统一记在大简历母库，投什么岗位一键派生专属版，智能贴合标准一页，免费导出可复制文本的 PDF 与可编辑 Word。',
  heroHighlights: [
    '免登录打开就能写',
    '网申系统秒识别不乱码',
    '对照岗位 JD 智能查漏补缺',
    '旧 PDF / Word 一键导入美化',
  ],
  studioStatus: '点击左侧经历分支实时联动 · 智能贴合标准一页',
  heroStats: [
    { value: '免费导出', label: 'PDF · Word · 无水印' },
    { value: '1 份母库', label: '不同岗位一键派生' },
    { value: '一页排版', label: '一键换版不跑位' },
  ],
  heroDemo: {
    matchBadge: '岗位匹配 96%',
    personName: '陈知行',
    personMeta: '上海 · 138-0571-8826 · chen@example.com',
    workLabel: '工作经历',
    workOrg: '星云互联网 · 高级产品经理',
    workPeriod: '2023–至今',
    eduLabel: '教育背景',
    eduOrg: '浙江大学 · 工商管理与信息系统（硕士）',
    eduDetail: 'GPA 3.92 / 4.0 · 国家奖学金',
    eduPeriod: '2020–2023',
    projLabel: '核心项目',
    projName: '会员增长与转化体系改版',
    projDetail: '覆盖 120 万活跃用户 · 留存提升 18%',
    projBullet: '将 5 步注册下单路径精简至 2 步，核心付费转化率提升 24%，单季新增营收 420 万。',
    projPeriod: '2024',
    skillsLabel: '专业能力',
    skillsText: '产品规划 · 增长实验 · 数据分析（SQL） · 跨团队协作 · 用户调研',
    branches: [
      {
        key: 'origin',
        label: '原始母本',
        role: '高级产品经理',
        bullets: [
          '主导核心会员增长与留存改版，服务 120 万+ 活跃用户，季度留存提升 18%。',
          '协同设计与研发重构下单漏斗，关键转化率提升 24%，单季增收 420 万元。',
        ],
      },
      {
        key: 'role1',
        label: '产品经理版',
        role: '用户增长产品负责人',
        bullets: [
          '搭建全链路转化指标体系，落地 40+ 项 A/B 实验，新客 7 日留存提升 14%。',
          '推动内容推荐与会员权益联动，人均访问时长增长 31%。',
        ],
      },
      {
        key: 'role2',
        label: '运营增长版',
        role: '商业化增长运营',
        bullets: [
          '策划大促裂变与分群召回活动，单月拉新成本降低 29%，复购率提升 21%。',
          '建立精细化分层运营机制，高价值用户年续费率达 86%。',
        ],
      },
      {
        key: 'concise',
        label: '一页精简版',
        role: '高级产品与增长经理',
        bullets: [
          '重构核心转化漏斗，转化率 +24%、留存 +18%，单季新增营收 420 万。',
          '带 8 人跨职能小组完成会员 2.0 升级，高价值用户续费率达 86%。',
        ],
      },
    ],
    formPersonName: '林见微',
    formPersonMeta: '北京 · 产品与运营方向 · lin@example.com',
    formRows: ['字节跳动 · 商业化实习', '小红书 · 增长运营实习', '校园奖项与证书'],
    formExpTitle: '实习经历',
    formRow1Org: '字节跳动',
    formRow1Role: '商业化产品实习',
    formRow1Desc: '参与广告投放后台改版，中小客户投放效率提升 22%，客诉下降 31%。',
    formRow2Org: '小红书',
    formRow2Role: '社区增长运营',
    formRow2Desc: '负责校园垂类创作者冷启动，单月优质笔记投稿量增长 1.8 倍。',
    formRow3Title: '荣誉与证书',
    formRow3Desc: '全国大学生商业创新大赛一等奖 · CET-6 (612) · SQL / Python 数据分析',
  },
  galleryHeading: '挑一套顺眼的版式，立刻开始',
  gallerySub: '按国内求职与升学场景精心校准，一键换版绝不跑位',
  galleryCats: [
    { key: 'featured', label: '热门精选' },
    { key: 'campus', label: '校招实习' },
    { key: 'tech', label: '技术研发' },
    { key: 'business', label: '产品与职能' },
    { key: 'academic', label: '考研与学术' },
    { key: 'extra', label: '外企英文' },
  ],
  showcase1: {
    eyebrow: '大简历母库',
    title: '经历记一次，不同岗位一键派生',
    sub: '不必再在桌面存十几个“最终版_改3.docx”。把全部教育、实习、项目与获奖统一记在大简历母库，投什么岗位，就一键派生对应版本。',
    points: ['同一段经历可建多个岗位侧重分支', '粘贴目标岗位 JD，自动挑出最契合经历', '完整时间线记录每一次更新迭代'],
    cta: '打开大简历母库',
    masterLabel: '我的大简历母库',
    masterSub: '12 段完整经历 · 4 个岗位分支',
    derivedTitle: '一键派生专属投递版',
    derivedCards: [
      { role: '产品经理投递版', tag: '增长成果分支 · 1 页', match: '96% 匹配' },
      { role: '运营增长投递版', tag: '商业化分支 · 1 页', match: '94% 匹配' },
      { role: '校招一页精简版', tag: '亮点前置 · 1 页', match: '95% 匹配' },
    ],
  },
  showcase2: {
    eyebrow: 'AI 润色与岗位体检',
    title: '写大白话就行，AI 帮你变成亮眼成果',
    sub: '支持表单填写或在简历纸面上直接点改。把零散大白话自动打磨成有数据的 STAR 成果，并实时核对目标岗位关键词覆盖率。',
    points: ['口语草稿一键转化为清晰量化成果', '对照招聘 JD 即时提示命中与漏写关键词', '让 HR 扫一眼就能抓住你的核心亮点'],
    cta: '进入编辑器体验',
    beforeLabel: '随手写的草稿',
    beforeText: '负责会员改版和用户留存优化，上线之后转化和收入涨了不少。',
    afterLabel: 'AI 润色成稿',
    afterText: '主导核心会员与下单漏斗改版，将 5 步注册精简至 2 步，付费转化率提升 24%、90 日留存提升 18%，单季新增营收 420 万元。',
    atsTitle: '目标岗位关键词命中',
    atsScore: '92 分',
    atsMatched: ['用户增长', '转化漏斗', 'A/B 实验', '留存提升', '跨团队协同'],
  },
  showcase3: {
    eyebrow: '旧稿导入 · 一页排版 · 免费导出',
    title: '导入旧简历自动整理，智能压回一页，免费下载不套路',
    sub: '不用从零手打，也不必忍受 Word 调边距崩溃或“做好才要充会员”。传一份旧简历进来，自动贴合标准一页，高清 PDF 与可编辑 Word 全部免费无水印导出。',
    points: [
      '支持上传旧 PDF / Word 简历，几秒自动拆解成可编辑模块',
      '智能微调字号与行距，彻底告别“多出两行拖到第二页”的尴尬',
      '免费导出网申可识别的高清 PDF、高清图片与可二次编辑 Word',
    ],
    cta: '导入旧简历或直接开始',
    importFileLabel: '陈知行_旧简历_2025.pdf',
    importDoneBadge: '已自动整理成块',
    fitLabel: '一页智能排版',
    fitBalanced: '标准舒适',
    fitCompact: '紧凑贴合一页',
    fitResultBalanced: '完美单页呈现 · 版面饱满不拥挤',
    fitResultCompact: '已自动消除尾页溢出 · 整洁收进标准 1 页',
    exportLabel: '零套路免费导出',
    exportBadge: '¥0 · 无水印',
    exportItems: [
      { key: 'pdf', title: '高清矢量 PDF', note: '网申系统秒识别不乱码' },
      { key: 'docx', title: '可编辑 Word (.docx)', note: '发猎头/HR 随时再修改' },
      { key: 'png', title: '高清长图 PNG', note: '微信直发清晰不模糊' },
    ],
  },
  stepsHeading: '三步做出一份拿得出手的好简历',
  stepsSub: '没有复杂设置，打开即用',
  steps: [
    { num: '01', title: '选版式或导入旧稿', desc: '挑一套顺眼的专业版式，或直接上传旧 PDF / Word 自动整理。' },
    { num: '02', title: '直改内容与 AI 润色', desc: '像编辑文档一样直观修改，随时切换岗位分支与配色。' },
    { num: '03', title: '体检并免费下载', desc: '核对岗位关键词与一页排版，免费无水印导出 PDF 或 Word。' },
  ],
  scenariosHeading: '覆盖求职与升学的每一个关键阶段',
  scenariosSub: '无论你在哪个阶段，都有顺手的版式与工具',
  scenarios: [
    { id: 'campus', title: '应届校招与实习', sub: '一页紧凑排版，突出实习、项目与获奖亮点', action: 'templates', templateId: 'fg_25_cn_campus_pro' },
    { id: 'social', title: '社招跳槽与进阶', sub: '清晰呈现业务增长、核心项目与带队成果', action: 'templates', templateId: 'fg_26_cn_tech_senior' },
    { id: 'kaoyan', title: '考研复试与保研', sub: '置顶初试成绩、专业排名与科研竞赛经历', action: 'templates', templateId: 'fg_40_cn_grad_reexam' },
    { id: 'finance', title: '财会、国企与职能', sub: '端庄沉稳，贴合财会、法务、人力与国企审美', action: 'templates', templateId: 'fg_42_cn_accounting_cpa' },
    { id: 'phd', title: '申博与学术简历', sub: '论文发表、科研项目与多页学术规范版式', action: 'templates', templateId: 'fg_13_phd_fellowship' },
    { id: 'global', title: '外企与留学英文', sub: '专业规范英文单栏版式，适配外企与留学申请', action: 'templates', templateId: 'fg_01_ivy_classic' },
    { id: 'master', title: '大简历母库管理', sub: '一站沉淀全部经历，投不同岗位一键派生', action: 'master' },
    { id: 'progress', title: '投递进度追踪', sub: '记录网申、笔试、面试与 Offer 全过程', action: 'progress' },
  ],
  faqHeading: '常见问题',
  faqSub: '开始前你可能最关心的几个问题',
  faqs: [
    {
      id: 'free',
      title: '制作和导出 PDF / Word 真的完全免费吗？会做到一半收费吗？',
      body: '完全免费。打开即可直接编辑，导出网申可识别的高清 PDF、PNG 图片与可编辑 Word（.docx）均零水印免费下载，绝无“写完要充会员才能下”的套路。',
    },
    {
      id: 'master',
      title: '大简历母库和普通写一份简历有什么区别？',
      body: '普通工具每投一个岗位就要复制一份文件反复删改。大简历母库让你把全部经历记在一处，为同一段经历建立不同岗位分支，投递时按 JD 一键派生定制版本。',
    },
    {
      id: 'onepage',
      title: '内容写多了多出几行，或者换模板怕排版乱了怎么办？',
      body: '所有版式都经过严格对齐校准，换模板不会错位；如果内容略微超出一页，开启一键紧凑微调即可干净收进标准一页。',
    },
    {
      id: 'import',
      title: '我已经有旧的 PDF 或 Word 简历，能直接导入美化吗？',
      body: '支持。直接点击「导入简历」上传现有 PDF、Word（.docx）或 Markdown 文件，系统会自动拆解为可编辑模块，一键套用新模板。',
    },
  ],
  ctaTitle: '准备好做出下一份满意的简历了吗？',
  ctaSub: '免登录打开即写，几分钟就能免费无水印导出高清 PDF 与可编辑 Word。',
  ctaPrimary: '免费挑选模板',
  ctaSecondary: '打开大简历母库',
  footerCols: {
    product: '产品功能',
    templates: '职业简历指南',
    resources: '指南与条款',
  },
  devMcpLink: '开发者 MCP 接入',
  privacyLabel: '隐私政策',
  termsLabel: '服务条款',
}

const ZH_TW: LandingCopy = {
  ...ZH,
  switchPrompt: '目前正在瀏覽英文國際版，是否切換至繁體中文？',
  switchCta: '切換至繁體中文（輕記履歷）',
  heroBadge: '免費匯出高畫質 PDF 與可編輯 Word · 無浮水印不套路',
  heroTitleLine1: '經歷記一次，',
  heroTitleAccent: '履歷隨手出',
  heroSub:
    '將學歷、實習、工作與專案集中記在大履歷母庫，依目標職缺一鍵派生專屬版，智慧貼合單頁，免費匯出可選取文字的高畫質 PDF 與可編輯 Word。',
  heroHighlights: [
    '免登入打開就能寫',
    '招募系統秒識別不亂碼',
    '對照職缺 JD 關鍵字健檢',
    '舊 PDF / Word 一鍵匯入美化',
  ],
  studioStatus: '點擊左側經歷分支即時連動 · 智慧貼合標準單頁',
  heroStats: [
    { value: '免費匯出', label: 'PDF · Word · 無浮水印' },
    { value: '1 份母庫', label: '不同職缺一鍵派生' },
    { value: '單頁排版', label: '一鍵換版不跑版' },
  ],
  heroDemo: {
    ...ZH.heroDemo,
    matchBadge: '職缺契合 96%',
    personMeta: '台北 · 0912-345-678 · chen@example.com',
    workLabel: '工作經歷',
    workOrg: '星雲網路 · 資深產品經理',
    workPeriod: '2023–至今',
    eduLabel: '學歷背景',
    eduOrg: '國立臺灣大學 · 資訊管理研究所',
    eduDetail: 'GPA 3.92 / 4.0 · 書卷獎',
    projLabel: '核心專案',
    projName: '會員成長與轉換漏斗改版',
    projDetail: '服務 120 萬活躍用戶 · 留存提升 18%',
    projBullet: '將 5 步註冊結帳流程精簡為 2 步，核心付費轉換率提升 24%。',
    skillsLabel: '專業能力',
    skillsText: '產品策略 · 成長實驗 · 數據分析（SQL） · 跨團隊協作 · 用戶研究',
    branches: [
      {
        key: 'origin',
        label: '原始母本',
        role: '資深產品經理',
        bullets: [
          '主導核心會員成長與留存改版，服務 120 萬+ 活躍用戶，季留存提升 18%。',
          '協同設計與研發重構結帳流程，關鍵轉換率提升 24%。',
        ],
      },
      {
        key: 'role1',
        label: '產品經理版',
        role: '用戶成長產品負責人',
        bullets: [
          '建立全鏈路轉換指標體系，落地 40+ 項 A/B 實驗，新客 7 日留存提升 14%。',
          '推動內容推薦與會員權益整合，人均停留時長成長 31%。',
        ],
      },
      {
        key: 'role2',
        label: '營運成長版',
        role: '商業化成長營運',
        bullets: [
          '策劃促銷裂變與分眾召回活動，單月獲客成本降低 29%，回購率提升 21%。',
          '建立分層會員維運機制，高價值用戶年續約率達 86%。',
        ],
      },
      {
        key: 'concise',
        label: '單頁精簡版',
        role: '資深產品與成長經理',
        bullets: [
          '重構核心轉換漏斗，轉換率 +24%、留存 +18%。',
          '帶領 8 人跨職能團隊完成會員 2.0 升級，續約率達 86%。',
        ],
      },
    ],
  },
  galleryHeading: '挑一套順眼的版型，立刻開始',
  gallerySub: '依求職與轉職情境精心校準，一鍵換版不跑版',
  galleryCats: [
    { key: 'featured', label: '熱門精選' },
    { key: 'campus', label: '新鮮人實習' },
    { key: 'tech', label: '軟體研發' },
    { key: 'business', label: '商業與產品' },
    { key: 'academic', label: '研究所與學術' },
    { key: 'extra', label: '外商英文' },
  ],
  showcase1: {
    eyebrow: '大履歷母庫',
    title: '經歷記一次，不同職缺一鍵派生',
    sub: '不必再維護十幾份凌亂的 Word 副本。將所有學經歷、專案與成就集中記在大履歷母庫，投遞不同職缺時一鍵組合專屬版本。',
    points: ['同一段經歷可建立多種職缺分支', '貼上職缺 JD，自動挑選最契合內容', '完整時間線記錄每一次更新調整'],
    cta: '開啟大履歷母庫',
    masterLabel: '我的大履歷母庫',
    masterSub: '12 段完整經歷 · 4 個職缺分支',
    derivedTitle: '一鍵派生專屬投遞版',
    derivedCards: [
      { role: '產品經理投遞版', tag: '成長成果分支 · 1 頁', match: '96% 契合' },
      { role: '營運成長投遞版', tag: '商業化分支 · 1 頁', match: '94% 契合' },
      { role: '單頁精簡投遞版', tag: '亮點前置 · 1 頁', match: '95% 契合' },
    ],
  },
  showcase2: {
    eyebrow: 'AI 潤飾與職缺健檢',
    title: '寫白話就行，AI 幫你變成亮眼成果',
    sub: '支援表單填寫或直接在紙面點擊修改。把零散草稿打磨成量化 STAR 成果，並即時核對職缺關鍵字覆蓋率。',
    points: ['口語草稿一鍵轉為清晰量化成果', '對照職缺 JD 即時提示命中與漏寫關鍵字', '讓面試官一眼看清你的核心價值'],
    cta: '進入編輯器體驗',
    beforeLabel: '隨手寫的草稿',
    beforeText: '負責會員改版與用戶留存優化，上線後轉換和營收提升不少。',
    afterLabel: 'AI 潤飾成稿',
    afterText: '主導核心會員與結帳漏斗改版，將 5 步註冊精簡為 2 步，付費轉換率提升 24%、90 日留存提升 18%。',
    atsTitle: '職缺關鍵字比對',
    atsScore: '92 分',
    atsMatched: ['用戶成長', '轉換漏斗', 'A/B 實驗', '留存提升', '跨團隊協作'],
  },
  showcase3: {
    eyebrow: '舊檔匯入 · 單頁排版 · 免費匯出',
    title: '匯入舊履歷自動整理，智慧收進單頁，免費下載無浮水印',
    sub: '不用從零重打，也不必忍受 Word 跑版或下載付費牆。上傳舊 PDF 或 Word 自動整理，智慧貼合單頁並免費匯出。',
    points: [
      '支援上傳舊 PDF / Word 履歷，幾秒自動拆解為可編輯區塊',
      '智慧微調字級與行距，告別多出幾行跨到第二頁的尷尬',
      '免費匯出可選取文字的高畫質 PDF、圖片與可編輯 Word',
    ],
    cta: '匯入舊履歷或直接開始',
    importFileLabel: '陳知行_舊履歷_2025.pdf',
    importDoneBadge: '已自動整理成塊',
    fitLabel: '單頁智慧排版',
    fitBalanced: '標準舒適',
    fitCompact: '緊湊貼合單頁',
    fitResultBalanced: '完美單頁呈現 · 版面飽滿清晰',
    fitResultCompact: '已自動消除跨頁溢出 · 整齊收進標準 1 頁',
    exportLabel: '真正免費匯出',
    exportBadge: '免費 · 無浮水印',
    exportItems: [
      { key: 'pdf', title: '高畫質向量 PDF', note: '文字可選取 · 系統秒讀' },
      { key: 'docx', title: '可編輯 Word (.docx)', note: '交付獵頭或隨時再改' },
      { key: 'png', title: '高畫質圖片 PNG', note: '即時傳送清晰不糊' },
    ],
  },
  stepsHeading: '三步驟完成一份高質感履歷',
  stepsSub: '沒有繁複設定，打開即用',
  steps: [
    { num: '01', title: '選版型或匯入舊檔', desc: '挑選順眼的專業版型，或直接上傳舊 PDF / Word 自動解析。' },
    { num: '02', title: '直改內容與 AI 潤飾', desc: '像編輯文件一樣直覺修改，隨時切換職缺分支與配色。' },
    { num: '03', title: '健檢並免費下載', desc: '核對關鍵字與單頁版面，免費無浮水印下載 PDF 或 Word。' },
  ],
  scenariosHeading: '涵蓋求職與升學的每一個關鍵階段',
  scenariosSub: '無論處於哪個階段，都有順手的版型與工具',
  scenarios: [
    { id: 'campus', title: '新鮮人與實習', sub: '單頁緊湊排版，突顯實習、專案與成績', action: 'templates', templateId: 'fg_25_cn_campus_pro' },
    { id: 'social', title: '轉職與資深專才', sub: '清晰呈現業務成長、關鍵專案與帶隊成果', action: 'templates', templateId: 'fg_26_cn_tech_senior' },
    { id: 'finance', title: '金融與商業職能', sub: '穩重大方，貼合會計、商管與顧問審美', action: 'templates', templateId: 'fg_42_cn_accounting_cpa' },
    { id: 'phd', title: '研究所與學術申請', sub: '論文發表、研究計畫與多頁學術規範版型', action: 'templates', templateId: 'fg_13_phd_fellowship' },
    { id: 'global', title: '外商英文履歷', sub: '專業簡潔英文單欄版型，適配外商投遞', action: 'templates', templateId: 'fg_01_ivy_classic' },
    { id: 'tech', title: '軟體與工程研發', sub: '技術棧與架構量化成果一目了然', action: 'templates', templateId: 'fg_02_silicon_mono' },
    { id: 'master', title: '大履歷母庫管理', sub: '一站沉澱全部經歷，依職缺一鍵派生', action: 'master' },
    { id: 'progress', title: '投遞進度追蹤', sub: '記錄履歷投遞、面試與 Offer 全程', action: 'progress' },
  ],
  faqHeading: '常見問題',
  faqSub: '開始前你可能最關心的幾個問題',
  faqs: [
    {
      id: 'free',
      title: '製作與匯出 PDF / Word 真的免費嗎？',
      body: '是的。免登入打開即可編輯，免費無浮水印匯出可選取文字的高畫質 PDF、PNG 與可編輯 Word（.docx），沒有隱藏訂閱陷阱。',
    },
    {
      id: 'master',
      title: '大履歷母庫和普通寫一份履歷有什麼不同？',
      body: '大履歷母庫讓你把全部經歷記在一處，為同一段經歷建立不同職缺分支，投遞不同職位時按 JD 一鍵派生專屬版本。',
    },
    {
      id: 'onepage',
      title: '內容多出幾行或換版型怕跑版怎麼辦？',
      body: '所有版型皆經過校準，切換版型不會跑位；微調間距即可將內容俐落收進標準單頁。',
    },
    {
      id: 'import',
      title: '手邊已有舊的 PDF 或 Word 履歷，能直接匯入嗎？',
      body: '支援。上傳現有 PDF、Word（.docx）或 Markdown 檔案即可自動整理為可編輯區塊。',
    },
  ],
  ctaTitle: '準備好做出下一份滿意的履歷了嗎？',
  ctaSub: '免登入打開即寫，幾分鐘就能免費無浮水印匯出高畫質 PDF 與可編輯 Word。',
  ctaPrimary: '免費挑選範本',
  ctaSecondary: '開啟大履歷母庫',
  footerCols: {
    product: '產品功能',
    templates: '求職資源',
    resources: '指南與條款',
  },
  devMcpLink: '開發者 MCP 接入',
  privacyLabel: '隱私權政策',
  termsLabel: '服務條款',
}

const JA: LandingCopy = {
  ...EN,
  switchPrompt: '現在英語ページを表示しています。日本語に切り替えますか？',
  switchCta: '日本語に切り替え',
  heroBadge: '登録不要 · PDF / Word を完全無料で書き出し',
  heroTitleLine1: '経歴は一度だけ。',
  heroTitleAccent: '応募ごとに最適な一通を。',
  heroSub:
    '学歴・職歴・実績をマスター経歴庫に一度まとめ、応募企業に合わせて最適な履歴書・職務経歴書をワンクリック作成。余白崩れゼロで PDF・Word を無料出力できます。',
  heroHighlights: [
    '登録不要ですぐ作成開始',
    '透かしなし・追加課金なし',
    '求人票キーワード一致チェック',
    '既存の PDF / Word を自動読込',
  ],
  studioStatus: '左の経歴バリエーションをクリックしてリアルタイム切替',
  heroStats: [
    { value: '完全無料', label: 'PDF · Word · 透かしなし' },
    { value: 'マスター経歴庫', label: '応募先ごとに1クリック派生' },
    { value: '自動レイアウト', label: 'デザイン切替でも崩れない' },
  ],
  heroDemo: {
    matchBadge: '求人一致 96%',
    personName: '佐藤 健太',
    personMeta: '東京都渋谷区 · kenta.sato@email.jp',
    workLabel: '職務経歴',
    workOrg: '株式会社ネクストコマース · プロダクトマネージャー',
    workPeriod: '2022–現在',
    eduLabel: '学歴',
    eduOrg: '早稲田大学 商学部 卒業',
    eduDetail: '経営戦略ゼミ所属',
    eduPeriod: '2016–2020',
    projLabel: '主な実績',
    projName: '会員オンボーディング改善プロジェクト',
    projDetail: '月間18万人の登録導線を刷新 · CVR +24%',
    projBullet: '5段階の登録導線を2段階へ短縮し、有料転換率を24%改善。',
    projPeriod: '2024',
    skillsLabel: 'スキル・資格',
    skillsText: 'プロダクト企画 · 効果検証（A/Bテスト） · SQL · 部門横断マネジメント',
    branches: [
      {
        key: 'origin',
        label: '基本版',
        role: 'プロダクトマネージャー',
        bullets: [
          '会員向けサービスのグロース施策を主導し、90日継続率を18%向上。',
          'デザイン・開発と連携して購入導線を刷新し、CVRを24%改善。',
        ],
      },
      {
        key: 'role1',
        label: '企画・PM向け',
        role: 'グロースPM',
        bullets: [
          '年間40件以上のA/Bテストを設計・実行し、課金転換率を24%向上。',
          'KPIダッシュボードを整備し、意思決定スピードを大幅に改善。',
        ],
      },
      {
        key: 'role2',
        label: '事業推進向け',
        role: '事業企画リーダー',
        bullets: [
          '法人プランの料金設計と立ち上げを主導し、導入120社を達成。',
          '経営会議向け四半期レポートを担当し、年間予算の拡充を獲得。',
        ],
      },
      {
        key: 'concise',
        label: '要点版',
        role: 'シニアPM',
        bullets: [
          '登録導線刷新でCVR+24%、継続率+18%を実現。',
          '8名のクロスファンクショナルチームを率い法人プラン120社導入。',
        ],
      },
    ],
    formPersonName: '高橋 美咲',
    formPersonMeta: '東京都港区 · misaki.takahashi@email.jp',
    formRows: ['A社 · 事業企画', 'B社 · マーケティング', '資格・語学'],
    formExpTitle: '職務経歴',
    formRow1Org: '株式会社アルファー',
    formRow1Role: '事業企画',
    formRow1Desc: '新規顧客の商談化率を32%向上させ、年間継続率94%を達成。',
    formRow2Org: '株式会社ベータ',
    formRow2Role: 'マーケティング',
    formRow2Desc: 'デジタル広告の運用改善によりリード獲得単価を27%削減。',
    formRow3Title: '保有資格',
    formRow3Desc: 'TOEIC 885点 · 簿記2級 · Googleアナリティクス認定',
  },
  galleryHeading: '好みのデザインを選んで、すぐ作成開始',
  gallerySub: '日本の職務経歴書・履歴書から外資向けまで崩れずワンクリック切替',
  galleryCats: [
    { key: 'featured', label: '人気' },
    { key: 'tech', label: 'エンジニア' },
    { key: 'business', label: 'ビジネス・企画' },
    { key: 'campus', label: '新卒・第二新卒' },
    { key: 'academic', label: '研究・専門職' },
    { key: 'extra', label: '外資系英文' },
  ],
  showcase1: {
    ...EN.showcase1,
    eyebrow: 'マスター経歴庫',
    title: '経歴は一度だけ。応募ごとに最適な一通を派生。',
    sub: 'いくつもの Word ファイルを複製して迷う必要はありません。全経歴をマスター経歴庫にまとめ、応募職種に合わせてワンクリックで最適化できます。',
    points: ['同じ職歴に職種別のアピール表現を保存', '求人票に合わせて最も強い実績を自動抽出', '更新履歴を時系列でいつでも振り返り可能'],
    cta: 'マスター経歴庫を開く',
    masterLabel: 'マスター経歴庫',
    masterSub: '12件の経歴 · 4つの職種バリエーション',
    derivedTitle: 'ワンクリックで応募用に派生',
    derivedCards: [
      { role: 'PM・企画向け職務経歴書', tag: '成果重視 · 1〜2ページ', match: '一致率 96%' },
      { role: '事業推進向け職務経歴書', tag: '売上貢献 · 1〜2ページ', match: '一致率 94%' },
      { role: '要点まとめ簡易版', tag: '1ページ完結', match: '一致率 95%' },
    ],
  },
  showcase2: {
    ...EN.showcase2,
    eyebrow: 'AI推敲・求人マッチング',
    title: '箇条書きメモから、説得力ある職務経歴へ',
    sub: 'フォーム入力でも紙面上の直接編集でもOK。AI がメモを数値ベースの実績表現へ整え、求人票のキーワード一致も即座に確認できます。',
    points: ['簡単なメモを説得力ある実績文へワンクリック推敲', '求人票の必須キーワード一致と不足をリアルタイム表示', '採用担当者が一目で強みを掴める読みやすい構成'],
    cta: 'エディタを無料で試す',
    beforeLabel: 'メモ書き',
    beforeText: '会員登録の流れと継続率の改善を担当して、成果が出た。',
    afterLabel: 'AI 推敲後',
    afterText: '5段階の登録導線を2段階へ刷新するプロジェクトを主導。有料転換率を24%、90日継続率を18%向上させ、四半期売上拡大に貢献。',
    atsTitle: '求人キーワード一致診断',
    atsScore: '92 / 100',
    atsMatched: ['プロダクト企画', 'A/Bテスト', '継続率改善', '部門横断推進', 'KPI設計'],
  },
  showcase3: {
    ...EN.showcase3,
    eyebrow: '既存データ読込 · 自動レイアウト · 無料出力',
    title: '手元の履歴書を取り込み、美しく整えて無料ダウンロード',
    sub: '一から打ち直す手間も、書き出し直前の有料課金もありません。既存の PDF や Word を取り込んで体裁を整え、そのまま無料で保存できます。',
    points: [
      '既存の PDF / Word をアップロードするだけで編集可能なブロックへ変換',
      '余白と行間を自動微調整し、中途半端なページはみ出しを解消',
      'PDF・編集可能な Word（.docx）・高解像度 PNG を透かしなしで無料保存',
    ],
    cta: '取り込む・またはすぐ作成',
    importFileLabel: '職務経歴書_2025.pdf',
    importDoneBadge: '自動変換完了',
    fitLabel: '余白バランス調整',
    fitBalanced: '標準',
    fitCompact: 'コンパクト収まり',
    fitResultBalanced: '見やすい余白バランスで整列',
    fitResultCompact: '数行のはみ出しを解消しスッキリ収まり',
    exportLabel: '完全無料書き出し',
    exportBadge: '¥0 · 透かしなし',
    exportItems: [
      { key: 'pdf', title: '高画質 PDF', note: 'テキスト選択対応・そのまま提出' },
      { key: 'docx', title: 'Word (.docx)', note: 'エージェント提出や再編集に' },
      { key: 'png', title: '高解像度 PNG', note: 'プレビューや共有に最適' },
    ],
  },
  stepsHeading: '3ステップで提出できる履歴書が完成',
  stepsSub: '登録不要、ブラウザを開いてすぐ使えます',
  steps: [
    { num: '01', title: 'テンプレート選択・読込', desc: '好みのデザインを選ぶか、既存の PDF / Word を取り込み。' },
    { num: '02', title: '直接編集・AI推敲', desc: '紙面上で直感的に修正し、職種バリエーションや配色を切替。' },
    { num: '03', title: '確認して無料ダウンロード', desc: 'キーワードと余白を確認し、PDF・PNG・Word（.docx）を無料保存。' },
  ],
  scenariosHeading: '転職・就活のあらゆるシーンに対応',
  scenariosSub: 'キャリア段階や職種に合わせて最適なテンプレートを用意',
  scenarios: [
    { id: 'campus', title: '新卒・インターン', sub: '学業やガクチカを見やすく整理', action: 'templates', templateId: 'fg_182_ja_shokumu_pm' },
    { id: 'tech', title: 'エンジニア・IT', sub: '技術スタックと開発実績を明確に提示', action: 'templates', templateId: 'fg_181_ja_shokumu_swe' },
    { id: 'finance', title: '商社・コンサル・金融', sub: '端正で信頼感のある職務経歴書フォーマット', action: 'templates', templateId: 'fg_183_ja_shokumu_shosha' },
    { id: 'product', title: 'メーカー・営業・企画', sub: '売上・改善実績が伝わる実践レイアウト', action: 'templates', templateId: 'fg_184_ja_shokumu_mfg' },
    { id: 'phd', title: '研究職・アカデミック', sub: '論文・学会発表・研究テーマを体系化', action: 'templates', templateId: 'fg_13_phd_fellowship' },
    { id: 'global', title: '外資系 英文レジュメ', sub: '外資選考に適したクリーンな英文書式', action: 'templates', templateId: 'fg_01_ivy_classic' },
    { id: 'master', title: 'マスター経歴庫', sub: '全経歴を一元管理し応募ごとに派生', action: 'master' },
    { id: 'progress', title: '応募・選考管理', sub: '書類選考・面接日程・内定まで一括記録', action: 'progress' },
  ],
  faqHeading: 'よくある質問',
  faqSub: 'ご利用前の疑問にお答えします',
  faqs: [
    { id: 'free', title: 'PDF や Word の書き出しは本当に無料ですか？', body: 'はい。会員登録不要で、テキスト選択可能なPDF・PNG・Word（.docx）を透かしなしで無料書き出しできます。' },
    { id: 'master', title: 'マスター経歴庫とは何ですか？', body: 'すべての職歴・実績を1か所に保存し、応募企業や職種に合わせて最適な経歴だけを選び抜いて1クリックで生成できる機能です。' },
    { id: 'onepage', title: 'ページが少しだけはみ出すときは調整できますか？', body: 'はい。ワンクリックの余白バランス調整により、文字の読みやすさを保ったまま綺麗にページ内へ収められます。' },
    { id: 'import', title: '手元の PDF や Word の職務経歴書を読み込めますか？', body: 'はい。既存の PDF / Word / Markdown をアップロードするだけで編集可能なデータに変換できます。' },
  ],
  ctaTitle: '次のキャリアへ、納得の一通を。',
  ctaSub: '登録不要ですぐ作成。PDF も Word も完全無料で書き出せます。',
  ctaPrimary: 'テンプレートを選ぶ',
  ctaSecondary: 'マスター経歴庫を開く',
  footerCols: {
    product: '機能',
    templates: 'ガイド',
    resources: 'サポート・規約',
  },
  devMcpLink: '開発者向け MCP 連携',
  privacyLabel: 'プライバシーポリシー',
  termsLabel: '利用規約',
}

const KO: LandingCopy = {
  ...EN,
  switchPrompt: '현재 영어 페이지를 보고 계십니다. 한국어로 전환할까요?',
  switchCta: '한국어로 전환',
  heroBadge: '가입 없이 PDF · Word 무료 저장 · 워터마크 없음',
  heroTitleLine1: '경력은 한 번만.',
  heroTitleAccent: '지원마다 딱 맞게.',
  heroSub:
    '학력·경력·프로젝트를 마스터 경력함에 한 번만 정리해 두고, 지원 직무에 맞춘 깔끔한 이력서를 원클릭으로 생성해 PDF·Word로 무료 저장하세요.',
  heroHighlights: [
    '회원가입 없이 바로 시작',
    '워터마크·결제 유도 없음',
    '채용공고 키워드 자동 진단',
    '기존 PDF / Word 원클릭 불러오기',
  ],
  studioStatus: '왼쪽 경력 분기를 클릭해 실시간 미리보기 · 깔끔한 1페이지 정렬',
  heroStats: [
    { value: '무료 저장', label: 'PDF · Word · 워터마크 없음' },
    { value: '마스터 경력함', label: '지원 직무별 원클릭 생성' },
    { value: '자동 레이아웃', label: '양식 변경해도 깨짐 없음' },
  ],
  heroDemo: {
    matchBadge: '직무 일치 96%',
    personName: '김민수',
    personMeta: '서울 · minsu.kim@email.kr',
    workLabel: '경력 사항',
    workOrg: '넥스트커머스 · 프로덕트 매니저',
    workPeriod: '2022–현재',
    eduLabel: '학력',
    eduOrg: '연세대학교 · 경영학과 졸업',
    eduDetail: '학점 4.15 / 4.5',
    eduPeriod: '2016–2020',
    projLabel: '핵심 성과',
    projName: '멤버십 가입 및 결제 전환 개선',
    projDetail: '월 활성 사용자 18만명 대상 · 전환율 +24%',
    projBullet: '5단계 가입 절차를 2단계로 단축해 유료 전환율 24% 상승.',
    projPeriod: '2024',
    skillsLabel: '핵심 역량',
    skillsText: '프로덕트 전략 · A/B 테스트 · SQL · 그로스 분석 · 협업 리딩',
    branches: [
      {
        key: 'origin',
        label: '기본 버전',
        role: '시니어 PM',
        bullets: [
          '멤버십 리텐션 개편을 주도해 90일 유지율 18% 개선.',
          '결제 퍼널 최적화로 유료 전환율 24% 상승 달성.',
        ],
      },
      {
        key: 'role1',
        label: '그로스 PM',
        role: '그로스 프로덕트 리드',
        bullets: [
          '연간 40건 이상의 A/B 실험을 설계·실행해 핵심 전환율 24% 개선.',
          '신규 유입 온보딩 개편으로 첫 주 재방문율 14% 상승.',
        ],
      },
      {
        key: 'role2',
        label: '사업 전략',
        role: '비즈니스 전략 매니저',
        bullets: [
          '기업용 요금제 출시를 리딩해 B2B 고객사 120곳 확보.',
          '분기별 KPI 분석 체계 구축으로 운영 효율 대폭 개선.',
        ],
      },
      {
        key: 'concise',
        label: '1페이지 요약',
        role: '시니어 PM',
        bullets: [
          '온보딩 개편 전환율 +24%, 리텐션 +18% 달성.',
          '8인 크로스펑셔널 팀 리딩 및 B2B 120개 고객사 도입.',
        ],
      },
    ],
    formPersonName: '이지은',
    formPersonMeta: '서울 · jieun.lee@email.kr',
    formRows: ['알파테크 · 서비스 기획', '베타커머스 · 그로스 마케팅', '수상 및 자격'],
    formExpTitle: '경력 사항',
    formRow1Org: '알파테크',
    formRow1Role: '서비스 기획',
    formRow1Desc: '핵심 결제 이탈률을 28% 낮추고 고객 만족도를 크게 개선.',
    formRow2Org: '베타커머스',
    formRow2Role: '그로스 마케팅',
    formRow2Desc: '캠페인 타겟팅 최적화로 리드 확보 단가 27% 절감.',
    formRow3Title: '자격 및 어학',
    formRow3Desc: 'SQLD · Google Analytics · TOEIC 910',
  },
  galleryHeading: '마음에 드는 양식을 골라 바로 시작하세요',
  gallerySub: '클릭 한 번으로 레이아웃을 바꿔도 줄간격과 정렬이 무너지지 않습니다',
  galleryCats: [
    { key: 'featured', label: '인기' },
    { key: 'tech', label: '개발·IT' },
    { key: 'business', label: '기획·비즈니스' },
    { key: 'campus', label: '신입·인턴' },
    { key: 'academic', label: '연구·유학' },
    { key: 'extra', label: '외국계 영문' },
  ],
  showcase1: {
    ...EN.showcase1,
    eyebrow: '마스터 경력함',
    title: '경력은 한 번만 정리하고, 지원마다 즉시 맞춤 생성',
    sub: '수십 개의 이력서 파일을 따로 관리할 필요가 없습니다. 모든 프로젝트와 경력을 마스터 경력함에 두고 직무별로 원하는 버전만 뽑아 쓰세요.',
    points: ['하나의 경력에 직무별 맞춤 분기 버전 관리', '채용공고(JD)를 붙여넣어 핵심 경력 자동 선별', '수정 이력을 타임라인으로 깔끔하게 보관'],
    cta: '마스터 경력함 열기',
    masterLabel: '내 마스터 경력함',
    masterSub: '경력 12건 · 직무 분기 4개',
    derivedTitle: '원클릭 맞춤 생성',
    derivedCards: [
      { role: '프로덕트 매니저 이력서', tag: '그로스 중심 · 1페이지', match: '96% 일치' },
      { role: '사업 전략 이력서', tag: '매출 성과 · 1페이지', match: '94% 일치' },
      { role: '핵심 요약본', tag: '1페이지 압축', match: '95% 일치' },
    ],
  },
  showcase2: {
    ...EN.showcase2,
    eyebrow: 'AI 다듬기 & JD 매칭',
    title: '편하게 메모하면, 면접관이 주목하는 성과 문장으로',
    sub: '폼 입력은 물론 화면 위에서 바로 클릭해 수정하세요. AI가 메모를 수치 중심 성과로 다듬고 채용공고 키워드 일치율까지 확인합니다.',
    points: ['거친 메모를 임팩트 있는 STAR 문장으로 원클릭 개선', '채용공고 핵심 키워드 매칭과 누락 항목 즉시 표시', '핵심 역량이 한눈에 들어오는 깔끔한 정보 구조'],
    cta: '에디터 무료 체험',
    beforeLabel: '초안 메모',
    beforeText: '회원 가입 과정과 리텐션 개선 프로젝트를 진행해 성과를 냈습니다.',
    afterLabel: 'AI 다듬기 결과',
    afterText: '5단계 온보딩을 2단계로 단축하는 개편을 주도해 유료 전환율 24%, 90일 유지율 18%를 끌어올렸습니다.',
    atsTitle: '채용공고 키워드 매칭',
    atsScore: '92점',
    atsMatched: ['프로덕트 전략', 'A/B 테스트', '리텐션 개선', '협업 리딩', 'KPI 관리'],
  },
  showcase3: {
    ...EN.showcase3,
    eyebrow: '기존 파일 불러오기 · 자동 1페이지 · 무료 저장',
    title: '기존 이력서를 그대로 불러와 깔끔하게 정리하고 무료로 저장하세요',
    sub: '처음부터 다시 입력할 필요도, 저장 직전 결제 화면에 막힐 걱정도 없습니다. 기존 PDF나 Word를 불러와 깔끔하게 다듬어 무료로 내려받으세요.',
    points: [
      '기존 PDF / Word 파일을 올리면 몇 초 만에 편집 가능한 블록으로 변환',
      '애매하게 몇 줄 넘어가는 페이지를 자동 간격 조정으로 깔끔하게 정리',
      'PDF, 편집 가능한 Word(.docx), 고해상도 PNG 워터마크 없이 무료 저장',
    ],
    cta: '불러오기 또는 바로 시작',
    importFileLabel: '김민수_기존이력서_2025.pdf',
    importDoneBadge: '자동 정리 완료',
    fitLabel: '페이지 간격 맞춤',
    fitBalanced: '기본 간격',
    fitCompact: '컴팩트 1페이지',
    fitResultBalanced: '균형 잡힌 1페이지 완성',
    fitResultCompact: '넘친 줄 자동 정리 · 깔끔한 1페이지',
    exportLabel: '무료 즉시 저장',
    exportBadge: '₩0 · 워터마크 없음',
    exportItems: [
      { key: 'pdf', title: '벡터 PDF', note: '텍스트 선택 가능 · 즉시 제출' },
      { key: 'docx', title: 'Word (.docx)', note: '수정·공유에 최적화' },
      { key: 'png', title: '고해상도 PNG', note: '선명한 포트폴리오 공유' },
    ],
  },
  stepsHeading: '3단계로 완성하는 합격 이력서',
  stepsSub: '복잡한 가입 없이 바로 시작하세요',
  steps: [
    { num: '01', title: '양식 선택 또는 불러오기', desc: '깔끔한 템플릿을 고르거나 기존 PDF·Word 파일을 바로 불러오세요.' },
    { num: '02', title: '직접 편집 및 AI 다듬기', desc: '문서처럼 클릭해 수정하고 직무 분기와 강조 색상을 바꿔보세요.' },
    { num: '03', title: '점검 후 무료 저장', desc: '키워드와 레이아웃을 확인하고 PDF, PNG, Word(.docx)를 무료로 저장하세요.' },
  ],
  scenariosHeading: '모든 커리어 단계에 딱 맞게',
  scenariosSub: '신입부터 시니어, 이직과 유학까지',
  scenarios: [
    { id: 'campus', title: '신입·인턴', sub: '프로젝트와 핵심 역량을 한 페이지에 깔끔하게', action: 'templates', templateId: 'fg_189_ko_backend_swe' },
    { id: 'tech', title: '개발·엔지니어링', sub: '기술 스택과 정량적 성과를 명확하게 강조', action: 'templates', templateId: 'fg_190_ko_game_client' },
    { id: 'finance', title: '기획·그로스·PM', sub: '지표 개선과 협업 성과가 돋보이는 구성', action: 'templates', templateId: 'fg_192_ko_product_growth' },
    { id: 'product', title: '반도체·하드웨어', sub: '전문 연구·공정 경험을 체계적으로 정리', action: 'templates', templateId: 'fg_191_ko_semiconductor' },
    { id: 'phd', title: '대학원·연구 CV', sub: '논문, 특허, 연구 프로젝트를 깔끔하게 수록', action: 'templates', templateId: 'fg_13_phd_fellowship' },
    { id: 'global', title: '외국계 영문 레주메', sub: '글로벌 ATS 기준에 맞춘 사진 없는 영문 양식', action: 'templates', templateId: 'fg_01_ivy_classic' },
    { id: 'master', title: '마스터 경력함', sub: '전체 경력을 한곳에 두고 직무별 맞춤 생성', action: 'master' },
    { id: 'progress', title: '지원 현황 관리', sub: '서류, 면접 일정, 오퍼까지 한눈에 기록', action: 'progress' },
  ],
  faqHeading: '자주 묻는 질문',
  faqSub: '시작 전 궁금한 점을 바로 확인하세요',
  faqs: [
    { id: 'free', title: 'PDF와 편집 가능한 Word(.docx) 저장이 정말 무료인가요?', body: '네. 회원가입 없이 텍스트 선택이 가능한 PDF, PNG, Word(.docx)를 워터마크 없이 무료로 내려받을 수 있습니다.' },
    { id: 'master', title: '마스터 경력함이 일반 이력서 작성과 무엇이 다른가요?', body: '지원할 때마다 파일을 복사해 고치는 대신, 전체 경력을 한곳에 두고 직무별 버전을 분기해 지원마다 1클릭으로 조합할 수 있습니다.' },
    { id: 'onepage', title: '내용이 몇 줄 넘어가면 쉽게 1페이지로 맞출 수 있나요?', body: '네. 자동 간격 조절을 켜면 가독성을 해치지 않으면서 깔끔하게 1페이지에 맞출 수 있습니다.' },
    { id: 'import', title: '기존 PDF나 Word 이력서를 바로 불러올 수 있나요?', body: '네. 기존 파일을 올리면 자동으로 편집 가능한 항목으로 분리해 새 양식에 바로 적용할 수 있습니다.' },
  ],
  ctaTitle: '다음 기회를 여는 이력서를 지금 만들어 보세요',
  ctaSub: '로그인 없이 바로 시작하고 몇 분 만에 PDF와 Word를 무료로 내려받으세요.',
  ctaPrimary: '템플릿 둘러보기',
  ctaSecondary: '마스터 경력함 열기',
  footerCols: {
    product: '제품',
    templates: '가이드',
    resources: '지원 및 약관',
  },
  devMcpLink: '개발자 MCP 연동',
  privacyLabel: '개인정보처리방침',
  termsLabel: '이용약관',
}

const DE: LandingCopy = {
  ...EN,
  switchPrompt: 'Sie sehen die englische Version. Zu Deutsch wechseln?',
  switchCta: 'Zu Deutsch wechseln',
  heroBadge: 'Gratis PDF- & Word-Export · Ohne Abofalle',
  heroTitleLine1: 'Einmal erfassen.',
  heroTitleAccent: 'Für jede Stelle passend.',
  heroSub:
    'Pflegen Sie Ihren gesamten Werdegang einmal zentral im Master-CV, leiten Sie pro Bewerbung die passende Version ab und laden Sie durchsuchbares PDF & Word kostenlos herunter.',
  heroHighlights: [
    'Sofort starten ohne Konto',
    'Kein Wasserzeichen, keine Abofalle',
    'Live-Abgleich mit Stellenanzeige',
    'Bestehendes PDF / Word in 1 Klick laden',
  ],
  studioStatus: 'Variante links anklicken für Live-Vorschau · Automatische Seitenpassung',
  heroStats: [
    { value: '100% Gratis', label: 'PDF · Word · Ohne Abo' },
    { value: 'Master-CV', label: 'Pro Stelle mit 1 Klick' },
    { value: 'Sauberes Layout', label: 'Kein Verrutschen mehr' },
  ],
  heroDemo: {
    matchBadge: 'ATS 96%',
    personName: 'Lukas Weber',
    personMeta: 'München · lukas.weber@email.de',
    workLabel: 'Berufserfahrung',
    workOrg: 'Nordstern Commerce · Senior Produktmanager',
    workPeriod: '2022–Heute',
    eduLabel: 'Ausbildung',
    eduOrg: 'TU München · M.Sc. Wirtschaftsinformatik',
    eduDetail: 'Abschlussnote 1,3',
    eduPeriod: '2017–2020',
    projLabel: 'Schlüsselprojekt',
    projName: 'Neugestaltung Kunden-Onboarding',
    projDetail: 'Conversion +24 % bei 180 Tsd. Nutzern',
    projBullet: 'Verkürzte den 5-stufigen Registrierungsprozess auf 2 Schritte (+24 % Abschlussrate).',
    projPeriod: '2024',
    skillsLabel: 'Kernkompetenzen',
    skillsText: 'Produktstrategie · A/B-Testing · SQL · KPI-Steuerung · Projektführung',
    branches: [
      {
        key: 'origin',
        label: 'Basisversion',
        role: 'Senior Produktmanager',
        bullets: [
          'Verantwortete Checkout- & Bindungs-Roadmap für 180 Tsd. monatlich aktive Kunden.',
          'Steigerte die 90-Tage-Kundenbindung bereichsübergreifend um 18 %.',
        ],
      },
      {
        key: 'role1',
        label: 'Wachstum',
        role: 'Lead Growth Product',
        bullets: [
          'Leitete über 40 A/B-Tests und erhöhte die bezahlte Conversion um 24 %.',
          'Senkte die Kundenakquisitionskosten über alle Kanäle um 27 %.',
        ],
      },
      {
        key: 'role2',
        label: 'Strategie',
        role: 'Produktstrategie-Manager',
        bullets: [
          'Entwickelte neues B2B-Preismodell und gewann 120 Unternehmenskunden.',
          'Verantwortete Quartals-Reviews vor der Geschäftsführung.',
        ],
      },
      {
        key: 'concise',
        label: 'Kurzprofil',
        role: 'Senior Produktmanager',
        bullets: [
          'Steigerte Conversion (+24 %) und Kundenbindung (+18 %) durch Onboarding-Redesign.',
          'Führte 8-köpfiges Team beim erfolgreichen B2B-Marktstart (120 Kunden).',
        ],
      },
    ],
    formPersonName: 'Anna Hoffmann',
    formPersonMeta: 'Berlin · anna.hoffmann@email.de',
    formRows: ['Summit Analytics · Strategie', 'Beacon Retail · Marketing', 'Zertifikate'],
    formExpTitle: 'Berufserfahrung',
    formRow1Org: 'Summit Analytics',
    formRow1Role: 'Strategie-Lead',
    formRow1Desc: 'Baute die Vertriebspipeline um 38 % aus und sicherte 94 % Verlängerungsquote.',
    formRow2Org: 'Beacon Retail',
    formRow2Role: 'Growth Marketing',
    formRow2Desc: 'Senkte die Kosten pro Lead durch gezielte Kampagnen um 27 %.',
    formRow3Title: 'Zertifikate',
    formRow3Desc: 'PMP-Zertifizierung · Google Analytics · Verhandlungssicheres Englisch (C1)',
  },
  galleryHeading: 'Wähle ein klares Layout und starte sofort',
  gallerySub: 'Wechsle das Design jederzeit mit einem Klick ohne Formatierungsfehler',
  galleryCats: [
    { key: 'featured', label: 'Beliebt' },
    { key: 'tech', label: 'IT & Engineering' },
    { key: 'business', label: 'Finance & Beratung' },
    { key: 'campus', label: 'Studium & Einstieg' },
    { key: 'academic', label: 'Forschung & PhD' },
    { key: 'extra', label: 'Management' },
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
      { role: 'Produktmanager CV', tag: 'Wachstumsfokus · 1 S.', match: '96% Match' },
      { role: 'Strategie-Lead CV', tag: 'Umsatzfokus · 1 S.', match: '94% Match' },
      { role: 'Executive CV', tag: 'Führung · 2 Seiten', match: '95% Match' },
    ],
  },
  showcase2: {
    ...EN.showcase2,
    eyebrow: 'KI-Feinschliff & ATS-Check',
    title: 'Stichpunkte reichen – KI macht daraus überzeugende Erfolge',
    sub: 'Bearbeiten Sie per Formular oder direkt auf der Seite. Verwandeln Sie Notizen in messbare Erfolge und prüfen Sie Keywords direkt gegen die Stelle.',
    points: [
      'Grobe Notizen mit einem Klick in präzise STAR-Erfolge umschreiben',
      'Sofortiger Abgleich mit Schlüsselwörtern aus der Stellenanzeige',
      'Saubere Textstruktur für moderne Bewerbermanagementsysteme',
    ],
    cta: 'Editor kostenlos testen',
    beforeLabel: 'Notiz',
    beforeText: 'Habe das Onboarding überarbeitet und die Kundenbindung deutlich verbessert.',
    afterLabel: 'KI-Feinschliff',
    afterText: 'Leitete die Neugestaltung des 5-stufigen Onboardings; steigerte die Abschlussrate um 24 % und die 90-Tage-Kundenbindung um 18 %.',
    atsTitle: 'Keyword-Abgleich',
    atsScore: '92 / 100',
    atsMatched: ['Produktstrategie', 'A/B-Testing', 'Kundenbindung', 'Projektführung', 'KPI-Steuerung'],
  },
  showcase3: {
    ...EN.showcase3,
    eyebrow: 'Import · Perfekte Seitenpassung · Gratis Export',
    title: 'Bestehenden Lebenslauf laden, sauber ausrichten & gratis exportieren',
    sub: 'Kein mühsames Nachformatieren in Word und keine Überraschungskosten beim Download. Bestehendes PDF oder Word hochladen, perfekt einpassen und gratis speichern.',
    points: [
      'Vorhandenes PDF oder Word hochladen — in Sekunden sauber gegliedert',
      'Automatische Abstandsanpassung verhindert einzelne Überlaufzeilen',
      'Durchsuchbares PDF, bearbeitbares Word (.docx) und PNG ohne Wasserzeichen',
    ],
    cta: 'Importieren oder direkt starten',
    importFileLabel: 'Lebenslauf_Alt_2025.pdf',
    importDoneBadge: 'Sauber erkannt',
    fitLabel: 'Seitenabstand',
    fitBalanced: 'Ausgewogen',
    fitCompact: 'Kompakt (1 Seite)',
    fitResultBalanced: 'Harmonisches 1-Seiten-Layout',
    fitResultCompact: 'Kein Seitenüberlauf · Sauber auf 1 Seite',
    exportLabel: 'Sofort gratis laden',
    exportBadge: '0 € · Ohne Wasserzeichen',
    exportItems: [
      { key: 'pdf', title: 'Vektor-PDF', note: 'Durchsuchbar · ATS-konform' },
      { key: 'docx', title: 'Word (.docx)', note: 'Jederzeit nachbearbeitbar' },
      { key: 'png', title: 'Hochauflösendes PNG', note: 'Scharfe Vorschau & Teilen' },
    ],
  },
  stepsHeading: 'In 3 Schritten zum fertigen Lebenslauf',
  stepsSub: 'Ohne Anmeldung, direkt im Browser',
  steps: [
    { num: '01', title: 'Vorlage wählen oder laden', desc: 'Klares Design wählen oder bestehendes PDF / Word direkt hochladen.' },
    { num: '02', title: 'Anpassen & verfeinern', desc: 'Direkt auf der Seite tippen, Varianten wechseln oder KI nutzen.' },
    { num: '03', title: 'Prüfen & gratis laden', desc: 'Keyword-Check prüfen und als Vektor-PDF, PNG oder Word (.docx) speichern.' },
  ],
  scenariosHeading: 'Für jeden Karriereabschnitt',
  scenariosSub: 'Passende Layouts vom Berufseinstieg bis zur Führungskraft',
  scenarios: [
    { id: 'campus', title: 'Studium & Berufseinstieg', sub: 'Übersichtliches 1-Seiten-Layout für Praktika & Abschluss', action: 'templates', templateId: 'fg_197_de_master_study' },
    { id: 'tech', title: 'IT & Engineering', sub: 'Klare Struktur für Tech-Stack und Projekterfolge', action: 'templates', templateId: 'fg_196_de_software_eng' },
    { id: 'finance', title: 'Ingenieurwesen & Industrie', sub: 'Präzise Darstellung für Automotive & Technik', action: 'templates', templateId: 'fg_195_de_automotive_eng' },
    { id: 'product', title: 'Finance & Beratung', sub: 'Klassisch-seriös für Consulting und Wirtschaft', action: 'templates', templateId: 'fg_04_mbb_consulting' },
    { id: 'phd', title: 'Forschung & Promotion', sub: 'Publikationen, Stipendien und Lehrerfahrung geordnet', action: 'templates', templateId: 'fg_13_phd_fellowship' },
    { id: 'exec', title: 'Management & Führung', sub: 'Souveräne 2-Seiten-Struktur für Führungspositionen', action: 'templates', templateId: 'fg_08_boardroom_vp' },
    { id: 'master', title: 'Master-CV-Archiv', sub: 'Alle Stationen zentral pflegen und gezielt ableiten', action: 'master' },
    { id: 'progress', title: 'Bewerbungs-Tracker', sub: 'Bewerbungen, Gespräche und Zusagen im Blick', action: 'progress' },
  ],
  faqHeading: 'Häufige Fragen',
  faqSub: 'Klare Antworten vor dem Start',
  faqs: [
    { id: 'free', title: 'Sind PDF- und Word-Exporte wirklich kostenlos?', body: 'Ja. Starten Sie ohne Konto und laden Sie durchsuchbares Vektor-PDF, PNG und bearbeitbares Word (.docx) kostenlos ohne Wasserzeichen oder Abofalle herunter.' },
    { id: 'master', title: 'Wie hilft das Master-CV bei mehreren Bewerbungen?', body: 'Sie pflegen alle Erfahrungen einmal zentral, erstellen Varianten pro Zielrolle und erzeugen mit einem Klick einen exakt passenden Lebenslauf.' },
    { id: 'onepage', title: 'Was tun, wenn der Lebenslauf ein paar Zeilen zu lang ist?', body: 'Die automatische Abstandsanpassung bringt Ihren Lebenslauf sauber auf eine Seite, ohne die Lesbarkeit zu beeinträchtigen.' },
    { id: 'import', title: 'Kann ich meinen bestehenden PDF- oder Word-Lebenslauf importieren?', body: 'Ja. Laden Sie einfach Ihre bestehende Datei hoch, um sie automatisch in bearbeitbare Abschnitte umzuwandeln.' },
  ],
  ctaTitle: 'Bereit für deinen nächsten Lebenslauf?',
  ctaSub: 'Direkt im Browser starten und in wenigen Minuten kostenlos als PDF & Word exportieren.',
  ctaPrimary: 'Vorlagen entdecken',
  ctaSecondary: 'Master-CV öffnen',
  footerCols: {
    product: 'Produkt',
    templates: 'Ratgeber',
    resources: 'Ressourcen & Recht',
  },
  devMcpLink: 'Entwickler MCP-API',
  privacyLabel: 'Datenschutz',
  termsLabel: 'Nutzungsbedingungen',
}

const FR: LandingCopy = {
  ...EN,
  switchPrompt: 'Vous consultez la version anglaise. Passer en français ?',
  switchCta: 'Passer en français',
  heroBadge: 'Export PDF & Word gratuit · Sans abonnement caché',
  heroTitleLine1: 'Notez une fois.',
  heroTitleAccent: 'Adaptez à chaque poste.',
  heroSub:
    'Centralisez tout votre parcours dans un seul Master CV, générez un CV d’une page ciblé par offre en quelques secondes et téléchargez PDF & Word gratuitement.',
  heroHighlights: [
    'Démarrez sans créer de compte',
    'Sans filigrane ni paiement caché',
    'Audit des mots-clés de l’offre',
    'Import PDF ou Word en 1 clic',
  ],
  studioStatus: 'Cliquez sur une variante à gauche pour prévisualiser · Ajustement 1 page',
  heroStats: [
    { value: '100% Gratuit', label: 'PDF · Word · Sans filigrane' },
    { value: 'Master CV', label: 'Ciblé par offre en 1 clic' },
    { value: 'Mise en page auto', label: 'Zéro décalage au changement' },
  ],
  heroDemo: {
    matchBadge: 'ATS 96%',
    personName: 'Camille Laurent',
    personMeta: 'Paris · camille.laurent@email.fr',
    workLabel: 'Expérience',
    workOrg: 'Étoile Commerce · Product Manager Senior',
    workPeriod: '2022–Aujourd’hui',
    eduLabel: 'Formation',
    eduOrg: 'HEC Paris · Master Management & Digital',
    eduDetail: 'Mention Très Bien',
    eduPeriod: '2017–2020',
    projLabel: 'Projet clé',
    projName: 'Refonte du parcours d’inscription',
    projDetail: 'Conversion +24 % sur 180k utilisateurs',
    projBullet: 'Simplification du tunnel de 5 à 2 étapes, haussant la conversion payante de 24 %.',
    projPeriod: '2024',
    skillsLabel: 'Compétences',
    skillsText: 'Stratégie Produit · A/B Testing · SQL · Croissance · Coordination transverse',
    branches: [
      {
        key: 'origin',
        label: 'Version complète',
        role: 'Product Manager Senior',
        bullets: [
          'Pilotage de la feuille de route rétention pour 180k clients actifs mensuels.',
          'Hausse de 18 % de la rétention à 90 jours en collaboration design & tech.',
        ],
      },
      {
        key: 'role1',
        label: 'Produit & Growth',
        role: 'Lead Growth Product',
        bullets: [
          'Lancement de 40+ tests A/B augmentant la conversion payante de 24 %.',
          'Réduction de 27 % du coût d’acquisition sur les canaux organiques et payants.',
        ],
      },
      {
        key: 'role2',
        label: 'Stratégie',
        role: 'Responsable Stratégie Produit',
        bullets: [
          'Lancement de l’offre entreprise adoptée par 120 comptes grands clients.',
          'Animation des revues KPI trimestrielles auprès du comité de direction.',
        ],
      },
      {
        key: 'concise',
        label: 'Format 1 page',
        role: 'Product Manager Senior',
        bullets: [
          'Refonte tunnel : conversion +24 % et rétention +18 %.',
          'Pilotage d’une équipe de 8 personnes et déploiement B2B (120 comptes).',
        ],
      },
    ],
    formPersonName: 'Claire Moreau',
    formPersonMeta: 'Lyon · claire.moreau@email.fr',
    formRows: ['Summit Analytics · Stratégie', 'Beacon Retail · Marketing', 'Certifications'],
    formExpTitle: 'Expérience',
    formRow1Org: 'Summit Analytics',
    formRow1Role: 'Responsable Stratégie',
    formRow1Desc: 'Croissance de 38 % du pipeline commercial et taux de renouvellement de 94 %.',
    formRow2Org: 'Beacon Retail',
    formRow2Role: 'Marketing Digital',
    formRow2Desc: 'Réduction de 27 % du coût par lead sur les campagnes d’acquisition.',
    formRow3Title: 'Certifications',
    formRow3Desc: 'Certification PMP · Google Analytics · Anglais courant (C1)',
  },
  galleryHeading: 'Choisissez un modèle soigné et démarrez aussitôt',
  gallerySub: 'Changez de style en un clic sans jamais casser votre mise en page',
  galleryCats: [
    { key: 'featured', label: 'Populaires' },
    { key: 'tech', label: 'Tech & Data' },
    { key: 'business', label: 'Finance & Conseil' },
    { key: 'campus', label: 'Stage & Junior' },
    { key: 'academic', label: 'Recherche & PhD' },
    { key: 'extra', label: 'Direction' },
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
      { role: 'CV Product Manager', tag: 'Variante Growth · 1 p.', match: '96 %' },
      { role: 'CV Stratégie', tag: 'Variante Business · 1 p.', match: '94 %' },
      { role: 'CV Direction', tag: 'Leadership · 2 pages', match: '95 %' },
    ],
  },
  showcase2: {
    ...EN.showcase2,
    eyebrow: 'Édition IA & Audit ATS',
    title: 'Écrivez simplement. L’IA valorise vos résultats.',
    sub: 'Modifiez via formulaire ou directement sur la page. Transformez vos notes brutes en réalisations chiffrées et vérifiez la correspondance avec l’offre.',
    points: [
      'Reformule vos notes en réalisations STAR claires et chiffrées',
      'Audit instantané des mots-clés présents et manquants',
      'Structure linéaire propre et parfaitement lisible par les ATS',
    ],
    cta: 'Essayer l’éditeur gratuitement',
    beforeLabel: 'Note rapide',
    beforeText: 'Participé à la refonte de l’inscription et amélioré la rétention client.',
    afterLabel: 'Version améliorée par l’IA',
    afterText: 'Piloté la refonte du parcours d’inscription de 5 à 2 étapes, augmentant la conversion payante de 24 % et la rétention à 90 jours de 18 %.',
    atsTitle: 'Correspondance mots-clés',
    atsScore: '92 / 100',
    atsMatched: ['Stratégie Produit', 'A/B Testing', 'Rétention', 'Coordination', 'Pilotage KPI'],
  },
  showcase3: {
    ...EN.showcase3,
    eyebrow: 'Import · Ajustement 1 page · Export gratuit',
    title: 'Importez votre ancien CV, ajustez sur 1 page et téléchargez gratuitement',
    sub: 'Fini les marges Word capricieuses et les mauvaises surprises au téléchargement. Importez votre PDF ou Word existant, équilibrez la page et exportez sans frais.',
    points: [
      'Importez votre ancien CV PDF ou Word — structuré automatiquement en quelques secondes',
      'Ajustement intelligent des espacements pour supprimer les lignes qui débordent',
      'Export gratuit en PDF vectoriel, Word modifiable (.docx) et PNG sans filigrane',
    ],
    cta: 'Importer ou démarrer gratuitement',
    importFileLabel: 'CV_Actuel_2025.pdf',
    importDoneBadge: 'Structuré proprement',
    fitLabel: 'Densité 1 page',
    fitBalanced: 'Équilibré',
    fitCompact: 'Compact 1 page',
    fitResultBalanced: 'Mise en page 1 page harmonieuse',
    fitResultCompact: 'Aucun débordement · Proprement ajusté sur 1 page',
    exportLabel: 'Export gratuit immédiat',
    exportBadge: '0 € · Sans filigrane',
    exportItems: [
      { key: 'pdf', title: 'PDF vectoriel', note: 'Texte sélectionnable · Compatible ATS' },
      { key: 'docx', title: 'Word (.docx)', note: 'Modifiable librement' },
      { key: 'png', title: 'PNG haute définition', note: 'Aperçu net et partageable' },
    ],
  },
  stepsHeading: 'Votre CV prêt en 3 étapes simples',
  stepsSub: 'Sans inscription, directement dans votre navigateur',
  steps: [
    { num: '01', title: 'Choisir ou importer', desc: 'Sélectionnez un modèle épuré ou importez un CV PDF / Word existant.' },
    { num: '02', title: 'Éditer et adapter', desc: 'Modifiez directement sur la page, changez de variante ou utilisez l’IA.' },
    { num: '03', title: 'Vérifier et exporter', desc: 'Contrôlez les mots-clés et téléchargez PDF, PNG ou Word (.docx) gratuitement.' },
  ],
  scenariosHeading: 'Pensé pour chaque étape de votre carrière',
  scenariosSub: 'Du premier stage aux postes de direction',
  scenarios: [
    { id: 'campus', title: 'Stage & Jeune diplômé', sub: 'Format 1 page clair valorisant projets et formation', action: 'templates', templateId: 'fg_200_fr_ingenieur_data' },
    { id: 'finance', title: 'Finance & Audit', sub: 'Présentation sobre et rigoureuse pour banque & conseil', action: 'templates', templateId: 'fg_199_fr_finance_audit' },
    { id: 'product', title: 'Luxe, Marque & Marketing', sub: 'Élégance éditoriale et résultats business mis en avant', action: 'templates', templateId: 'fg_198_fr_luxury_brand' },
    { id: 'tech', title: 'Tech & Ingénierie', sub: 'Structure lisible pour compétences techniques et réalisations', action: 'templates', templateId: 'fg_20_metro_clean' },
    { id: 'phd', title: 'Recherche & Doctorat', sub: 'Publications, bourses et enseignement bien organisés', action: 'templates', templateId: 'fg_13_phd_fellowship' },
    { id: 'exec', title: 'Direction & Executive', sub: 'Format 2 pages affirmé pour postes de direction', action: 'templates', templateId: 'fg_08_boardroom_vp' },
    { id: 'master', title: 'Master CV', sub: 'Centralisez votre parcours et adaptez chaque candidature', action: 'master' },
    { id: 'progress', title: 'Suivi candidatures', sub: 'Organisez candidatures, entretiens et offres en un lieu', action: 'progress' },
  ],
  faqHeading: 'Questions fréquentes',
  faqSub: 'Des réponses claires avant de commencer',
  faqs: [
    { id: 'free', title: 'L’export PDF et Word (.docx) est-il vraiment gratuit ?', body: 'Oui. Commencez sans compte et téléchargez gratuitement vos CV en PDF vectoriel, PNG et Word modifiable (.docx) sans filigrane ni abonnement caché.' },
    { id: 'master', title: 'Comment le Master CV fait-il gagner du temps ?', body: 'Centralisez toutes vos expériences une seule fois, conservez des variantes par poste et générez un CV ciblé en un clic pour chaque offre.' },
    { id: 'onepage', title: 'Comment faire tenir mon CV proprement sur une page ?', body: 'L’ajustement intelligent d’espacement resserre harmonieusement les marges pour supprimer les quelques lignes qui débordent.' },
    { id: 'import', title: 'Puis-je importer mon ancien CV PDF ou Word ?', body: 'Oui. Importez votre fichier existant pour le convertir automatiquement en blocs modifiables.' },
  ],
  ctaTitle: 'Prêt à créer votre prochain CV ?',
  ctaSub: 'Commencez tout de suite sans inscription et exportez gratuitement en PDF et Word.',
  ctaPrimary: 'Voir les modèles',
  ctaSecondary: 'Ouvrir le Master CV',
  footerCols: {
    product: 'Produit',
    templates: 'Guides',
    resources: 'Ressources & Légal',
  },
  devMcpLink: 'API MCP développeurs',
  privacyLabel: 'Confidentialité',
  termsLabel: 'Conditions',
}

export const LANDING_COPY: Readonly<Record<Locale, LandingCopy>> = {
  en: EN,
  zh: ZH,
  'zh-TW': ZH_TW,
  ja: JA,
  ko: KO,
  de: DE,
  fr: FR,
}
