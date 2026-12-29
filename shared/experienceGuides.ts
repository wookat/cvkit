// 轻记简历 · NoteCV 原生「简历经验宝典」唯一数据源（6 大赛道 × 33 篇多语旗舰专题，驱动 SPA /community Track Hub 与 SSR /jianli/*）
export type ExperienceTrackId = 'campus' | 'tech' | 'public' | 'academic' | 'ops-pivot' | 'global'
export type ExperienceGuideLang = 'zh' | 'en' | 'ja' | 'ko' | 'de' | 'fr'

export interface ExperienceTrackMeta {
  id: ExperienceTrackId
  labelZh: string
  labelEn: string
  descZh: string
  descEn: string
}

export interface ExperienceFaq {
  q: string
  a: string
}

export interface ExperienceSection {
  h: string
  p?: string[]
  bullets?: string[]
}

export interface ExperienceRewrite {
  bad: string
  good: string
  why: string
  formula: string
}

export interface ExperienceGuide {
  slug: string
  lang?: ExperienceGuideLang
  track: ExperienceTrackId
  name: string
  nameEn: string
  category: string
  kw: string[]
  intro: string
  introEn: string
  audience: string
  templates: string[]
  example: {
    src: 'tpl' | 'ex'
    seed: string
    tpl: string
    title: string
    note: string
    points: string[]
  }
  sixSecondChecklist: string[]
  mandatoryFields: string[]
  bannedFields: string[]
  highlights: string[]
  sections: ExperienceSection[]
  rewrites: ExperienceRewrite[]
  tplFaqs: ExperienceFaq[]
  guideFaqs: ExperienceFaq[]
  exampleFaqs: ExperienceFaq[]
  related: string[]
  updated: string
}

export const EXPERIENCE_TRACKS: ReadonlyArray<ExperienceTrackMeta> = [
  {
    id: 'campus',
    labelZh: '校招与实习',
    labelEn: 'Campus & Intern',
    descZh: '零实习破冰、暑期实习、秋招管培与应届生一页高密度写法',
    descEn: 'Zero-experience internships, campus recruiting & 1-page high-density blueprints',
  },
  {
    id: 'tech',
    labelZh: '技术、数据与产品',
    labelEn: 'Tech, Data & PM',
    descZh: '前端、后端、AI 大模型、数据分析与产品经理的硬核量化叙事',
    descEn: 'Engineering, AI/ML, analytics & product management impact playbooks',
  },
  {
    id: 'public',
    labelZh: '体制、国企与持证',
    labelEn: 'Public & Licensed',
    descZh: '选调生、公考、央国企、三甲临床护理与持证专技规范格式',
    descEn: 'Civil service, SOEs, healthcare & licensed professionals standards',
  },
  {
    id: 'academic',
    labelZh: '考研、保研与申博',
    labelEn: 'Academic & PhD',
    descZh: '考研复试、保研夏令营、国内申博与海外 PhD / Academic CV 写法',
    descEn: 'Grad school interviews, summer camps, domestic & global PhD CVs',
  },
  {
    id: 'ops-pivot',
    labelZh: '运营、转行与高管',
    labelEn: 'Ops, Pivot & Exec',
    descZh: '新媒体增长数据叙事、跨行可迁移能力翻译、高管双页战略履历',
    descEn: 'Growth ops metrics, career-switch translation & executive strategy CVs',
  },
  {
    id: 'global',
    labelZh: '出海与海外求职',
    labelEn: 'Global & Overseas',
    descZh: '欧美 US Letter 无照片 ATS 英文简历、日企履历书/职务经历书、德法外企规范',
    descEn: 'US/UK blind-ATS resumes, Japanese Shokumu/Rirekisho & EU standards',
  },
]

export const EXPERIENCE_GUIDES: ReadonlyArray<ExperienceGuide> = [
  // ---- Track 1: 校招与实习 ----
  {
    slug: 'xiaozhao-shixi',
    track: 'campus',
    name: '大学生实习与应届校招',
    nameEn: 'Campus Recruiting & Internships',
    category: '校招与实习',
    kw: ['大学生实习简历怎么写', '应届生简历模板', '零经验实习简历', '秋招校招简历'],
    intro: '没有大厂实习并不等于没东西写：校招 HR 看重的是「基础扎实 + 潜力可验证 + 能快速上手」。把课程项目、科研竞赛、社团实践写成带结果的业务案例，一页纸即可跑赢 80% 同届简历。',
    introEn: 'Turn coursework, competitions, and student projects into verifiable business impact on one crisp page.',
    audience: '适合大二/大三找日常及暑期实习、以及 2026/2027 届本硕应届校招求职者。',
    templates: ['fg_25_cn_campus_pro', 'fg_87_cn_campus_backend_intern', 'fg_89_cn_campus_pm_intern', 'fg_135_cn_campus_mgmt_soe', 'fg_48_cn_frontend_campus'],
    example: {
      src: 'tpl',
      seed: 'fg_25_cn_campus_pro',
      tpl: 'fg_25_cn_campus_pro',
      title: '应届校招通用简历范文（一页高密度版）',
      note: '来自 轻记简历「清朗校招秋招通用 Pro」官方旗舰模板真实示例稿，教育背景置顶、一页满页校准，免登录可直接套用替换。',
      points: ['教育背景紧跟姓名，清晰标注学校、专业、毕业时间、GPA/排名与核心专业课', '即使缺少实习，也通过「项目/科研 + 校园实践」两块完整呈现执行力与量化产出', '全篇严格控制在一页 A4，杜绝空洞形容词与自我夸赞'],
    },
    sixSecondChecklist: [
      '毕业时间（如 2026.06）与学历层次在第一屏一眼可见',
      '到岗时间与可实习时长（日常实习必写：如「可立即到岗，每周 4 天，持续 3 个月+」）',
      '至少 2 段用「场景 + 动作 + 量化结果」展开的实战项目或实习',
      '全篇严格压在 1 页 A4，留白均衡、无多余大段自我评价',
    ],
    mandatoryFields: ['毕业年份与专业排名/GPA', '到岗时间与每周出勤天数（实习岗）', '核心技能工具与掌握程度', '可点击作品/GitHub/报告链接'],
    bannedFields: ['整段复制的课程名称清单（超 6 门）', '「吃苦耐劳、学习能力强」空话', '小学/中学经历或无关兼职发传单', '跨页仅多出 3–4 行的尴尬第二页'],
    highlights: ['教育背景置顶，突出 GPA 前 20%、奖学金、英语四六级/雅思成绩', '零实习时用课程设计、学科竞赛、开源贡献或个人作品按 STAR 补位', '社团经历去行政化，只保留拉赞助金额、活动参与人数、转化率等结果', '严格 1 页，导出真文本 PDF 保障网申系统精准解析'],
    sections: [
      { h: '一、校招一页纸的黄金排序', p: ['推荐顺序：个人信息（含求职意向与到岗时间）→ 教育背景 → 实习经历（无则跳过）→ 项目/竞赛经历 → 校园实践 → 技能与证书。', '应届生切忌硬凑两页，HR 初筛平均停留 15–30 秒，满页紧凑的一页简历比松散的两页通过率高得多。'] },
      { h: '二、零实习怎么挖出高含金量项目', bullets: ['课程大作业/毕业设计：隐去「课程作业」弱标签，直接写系统名或课题名，补全性能压测、用户反馈或对比实验数据', '学科竞赛（挑战杯/数学建模/ACM/大广赛）：写清队伍分工、你的核心建模/策略/代码贡献与最终获奖层级', '个人实战：技术岗做 1 个有真实部署和 README 的小工具；产品/运营岗输出一份 2000 字竞品拆解或真实运营的小红书账号数据'] },
      { h: '三、校园经历如何写出「职场感」', p: ['不要写「担任学生会外联部副部长，负责拉赞助和筹办晚会」，改成「负责 2025 迎新晚会商业赞助洽谈，梳理 35 家本地品牌资源库，落地 4 家赞助共 2.8 万元，活动覆盖 1,800+ 名学生」。'] },
      { h: '四、校招投递避坑清单', bullets: ['PDF 文件命名规范：「姓名-应聘岗位-学校-可实习时长.pdf」', '同一份底稿不要海投不同方向：先在 轻记简历 大简历母库沉淀全部经历，再按目标岗位 JD 一键派生对应版本', '切勿把网申系统里的照片裁歪或使用生活自拍，证件照干净端正即可'] },
    ],
    rewrites: [
      { bad: '在校期间参加过多个社团活动，组织能力强，曾负责学院公众号运营。', good: '独立负责学院公众号（粉丝 4,200→7,600），搭建「考研/保研经验」专栏并制定周三固定排期，单篇最高阅读 1.4 万，推文平均打开率提升 42%。', why: '去掉不可验证的「组织能力强」，用粉丝增长、栏目动作与打开率建立职场可信度。', formula: '职责范围 + 体系动作（SOP/专栏） + 核心增量数据' },
      { bad: '大三做过一个校园二手交易小程序课程设计，实现了登录和发布功能。', good: '独立研发校园二手交易小程序（Vue 3 + Node.js + MySQL），实现基于关键词与价格区间的联合索引检索与图片压缩上传，校内试运行 2 周注册 380 人、促成交易 94 笔。', why: '从「实现了什么按钮」升级为「技术方案 + 真实落地验证数据」。', formula: '技术栈 + 核心难点/方案 + 真实使用规模或压测指标' },
      { bad: '熟悉 Office、Python、数据分析，学习能力强，能快速融入团队。', good: '技能工具：SQL（多表关联/窗口函数）、Python（pandas 清洗与 matplotlib 可视化）、Excel（数据透视与 VLOOKUP）；英语 CET-6（586），可流畅阅读英文文档。', why: '具体到函数/库与英语分数，立刻和空泛模板拉开差距。', formula: '工具名（具体应用场景/熟练点） + 可量化语言/证书分数' },
    ],
    tplFaqs: [
      { q: '大学生找实习一定要用 1 页模板吗？', a: '是的，除非有丰富顶会论文发表，否则实习和校招一律建议 1 页 A4。轻记简历 校招旗舰模板均已按 1 页满页密度校准，编辑器支持实时监控是否超页。' },
      { q: '实习简历要不要放证件照？', a: '国内校招/国企/管培通常建议放清晰素雅的证件照；互联网研发岗放不放均可，海外实习申请则建议开启「无照片模式」。' },
      { q: '没有实习怎么选模板？', a: '推荐「清朗校招秋招通用 Pro」(fg_25_cn_campus_pro)，将「项目与竞赛经历」紧接教育背景，结构天然适配零实习同学。' },
    ],
    guideFaqs: [
      { q: 'GPA 不高要不要写在简历上？', a: '排名前 30% 或 GPA ≥ 3.4/4.0 建议写；如果总绩点一般但核心专业课高，可改写为「核心专业课均分 89/100」或「大三学年排名提升至前 15%」。' },
      { q: '可以同时投递产品和运营两个方向吗？', a: '可以，但绝不要用同一份简历海投。建议把全部校园和项目经历存入 轻记简历「大简历母库」，分别为产品岗和运营岗派生不同侧重的版本。' },
      { q: '零经验怎么写求职简历开头？', a: '不需要写长段「自我评价」，直接把「目标岗位 + 可到岗时间 + 实习周期」放在头部信息栏，把宝贵的第一屏留给教育和项目成果。' },
    ],
    exampleFaqs: [
      { q: '这份应届校招范文可以直接改吗？', a: '可以，点击「用此模板编辑」即可载入编辑器逐项替换为你自己的学校、项目与成果。' },
      { q: '导出 PDF 会乱码吗？', a: '不会，轻记简历 导出的是标准真文本矢量 PDF，牛客、Boss、北森等网申系统均可准确抽取字段。' },
    ],
    related: ['qianduan', 'chanpin-jingli', 'kaoyan-baoyan'],
    updated: '2026-12-26',
  },

  // ---- Track 2: 技术、数据与产品 ----
  {
    slug: 'qianduan',
    track: 'tech',
    name: '前端工程师',
    nameEn: 'Frontend Engineer',
    category: '技术、数据与产品',
    kw: ['前端工程师简历模板', '前端简历怎么写', '前端开发简历范文', 'Web前端简历'],
    intro: '前端工程师简历的核心是「技术栈深度 + 复杂项目产出」：面试官先看你用什么框架做过什么规模的系统、解决了哪些性能或工程化难题，其次才看学历与奖项。',
    introEn: 'Showcase layered web tech stacks, rendering performance wins, and architecture ownership.',
    audience: '适合 Web 前端 / H5 / 小程序 / 跨端研发方向的校招与 1–6 年社招工程师。',
    templates: ['fg_47_cn_frontend_senior', 'fg_48_cn_frontend_campus', 'fg_49_cn_frontend_geek', 'fg_26_cn_tech_senior', 'fg_02_silicon_mono'],
    example: {
      src: 'tpl',
      seed: 'fg_47_cn_frontend_senior',
      tpl: 'fg_47_cn_frontend_senior',
      title: 'Web 前端工程师简历范文（React / TypeScript 资深版）',
      note: '来自 轻记简历「资深 Web 前端工程化专家」旗舰模板的完整示例稿，单栏 ATS 友好，可一键套用后替换为你的经历。',
      points: ['技能按「语言基础 → 框架原理 → 工程化 → 性能质量」分层，拒绝一长串关键词堆砌', '每段项目清晰呈现「业务规模 → 我的方案 → 量化指标（LCP / 包体积 / 报错率）」', '开源仓库 / 组件库 / 技术博客单独成块，自带可验证技术背书'],
    },
    sixSecondChecklist: [
      '主力框架（React / Vue 3 / TypeScript）与年限在第一屏明确标出',
      '首段工作/项目含硬指标：首屏 LCP、包体积、帧率 FPS、Lighthouse 或报错率',
      '展示工程化/架构抽象能力（组件库、构建提速、低代码、监控 SDK）',
      '附可访问的 GitHub、个人博客或线上 Demo 链接',
    ],
    mandatoryFields: ['分层技术栈（语言/框架/构建/质量）', '线上项目规模与核心性能指标', '复杂交互/工程化难点取舍', 'GitHub 或线上作品链接'],
    bannedFields: ['把 HTML/CSS/jQuery/Vue/React/Angular 全写「精通」', '「负责页面开发和接口联调」流水账', '双栏花哨色块或纯图片简历（ATS 解析失败）', '没有任何性能或效率数字'],
    highlights: ['技术栈分层清晰，诚实区分「精通 / 熟练 / 了解」', '项目突出性能、稳定性与研发提效指标', '开源与组件库沉淀最具差异化辨识度', '1–3 年经验严格一页，5 年+ 不超过两页'],
    sections: [
      { h: '一、前端简历的整体结构怎么排', p: ['推荐顺序：基本信息（含 GitHub/博客）→ 技能清单 → 工作/实习经历 → 项目经历 → 教育背景 → 开源与技术沉淀。社招工作置前，校招教育置前。'] },
      { h: '二、技能清单：分层写，不堆关键词', bullets: ['语言基础：TypeScript / ES6+，理解事件循环、微任务调度、浏览器渲染管线', '主力框架：React 19（Hooks、并发渲染、状态管理）或 Vue 3（组合式 API、Pinia）', '工程化与构建：Vite / Webpack 构建优化、Monorepo、CI/CD、微前端', '性能与质量：Core Web Vitals（LCP/INP/CLS）、虚拟滚动、错误监控、Vitest/Playwright'] },
      { h: '三、项目经历：用 STAR 写出难点与取舍', bullets: ['背景：日活 2 万的 B 端 BI 数据看板，10 万行表格拖动严重掉帧', '职责：独立负责前端渲染内核重构与性能优化', '方案：引入虚拟滚动 + Canvas 离屏计算 + Web Worker 排序过滤 + 按需分包', '结果：首屏渲染 4.2s → 0.6s，滚动稳定 60fps，主包体积下降 38%，Lighthouse 62 → 94'] },
      { h: '四、常见扣分项', bullets: ['技能写「精通 React 源码」却讲不清 Fiber 调度与双缓存', '项目只罗列业务模块名，看不出技术复杂度和个人边界', '没有链接、没有数字、简历文件名写成「新建文档.pdf」'] },
    ],
    rewrites: [
      { bad: '负责公司官网前端开发，使用 Vue 实现页面和动画。', good: '主导公司官网重构（Vue 3 + Vite + SSG 预渲染），沉淀 36 个可复用基础组件，LCP 首屏加载 3.1s → 1.1s，自然搜索收录页数增长 2.4 倍。', why: '补充技术选型（SSG）与可验证的性能及业务结果（LCP + SEO 收录）。', formula: '动作 + 技术方案 + 组件复用/性能指标 + 业务结果' },
      { bad: '熟悉前端性能优化，解决了页面卡顿问题。', good: '主导大促 H5 性能专项：路由级分包 + WebP/AVIF 自适应 + 关键接口预请求，Lighthouse 性能分 58 → 92，移动端跳出率下降 14%，活动转化率提升 11%。', why: '把抽象的「优化」拆成具体手段与端到端业务转化收益。', formula: '专项场景 + 2-3 个具体技术手段 + 性能分数 + 业务转化' },
      { bad: '参与过很多后台项目，有丰富的开发经验。', good: '2 年内交付 7 个中后台系统，抽象出公司级 ProTable/SchemaForm 组件库（覆盖 5 条业务线，周下载 1.2k），新页面交付人日缩短 45%。', why: '将零散业务开发提炼为跨团队复用的工程杠杆与研发提效数字。', formula: '交付规模 + 公共基建沉淀 + 接入范围 + 效率提升' },
    ],
    tplFaqs: [
      { q: '前端简历选单栏还是双栏？', a: '优先单栏。轻记简历 全套前端旗舰模板均采用单栏真文本排版，保证招聘系统 ATS 解析率与面试官扫读效率。' },
      { q: '校招前端用哪套模板？', a: '推荐「应届校招 Web 前端开发」(fg_48_cn_frontend_campus)，教育与开源模块比例专为校招设计。' },
      { q: '支持直接导出可点击链接的 PDF 吗？', a: '支持。写在信息栏中的 GitHub 与作品链接在矢量 PDF 导出后均可直接点击跳转。' },
    ],
    guideFaqs: [
      { q: '前端技能栏写多少条合适？', a: '控制在 4–6 行、8–12 个核心技术点，只写能在面试中展开聊 5 分钟以上的项目。' },
      { q: '业务以 CRUD 为主怎么写出亮点？', a: '从表单联动性能、权限颗粒度封装、表格大数据渲染、请求缓存竞态处理、错误监控与自动化测试 5 个角度深挖工程价值。' },
      { q: '不同公司 JD 差异大怎么改简历？', a: '把全部项目写入 轻记简历 大简历母库，分别为 React 岗、工程化岗、可视化岗派生表达分支，投递时按 JD 一键拼装。' },
    ],
    exampleFaqs: [
      { q: '这份前端范文可以直接套用吗？', a: '可以，点「用此模板编辑」即可载入完整结构，将指标与项目替换为你的真实经历即可。' },
      { q: '可以一键切换其他极客或大厂皮肤吗？', a: '可以，编辑器右侧支持在 265 套官方旗舰皮肤间无损实时切换。' },
    ],
    related: ['java-houduan', 'ai-agent', 'xiaozhao-shixi'],
    updated: '2026-12-26',
  },

  {
    slug: 'java-houduan',
    track: 'tech',
    name: 'Java 后端开发工程师',
    nameEn: 'Java Backend Engineer',
    category: '技术、数据与产品',
    kw: ['Java简历模板', 'Java后端简历怎么写', '后端开发简历范文', '高并发后端简历'],
    intro: 'Java 后端简历看三件事：底层技术深度（JVM/并发/数据库/中间件）、系统复杂度（QPS、数据量、一致性与高可用）、以及你亲手排查与主导的关键技术决策。',
    introEn: 'Demonstrate JVM/concurrency depth, distributed system metrics (QPS/P99/SLA), and production ownership.',
    audience: '适合 Java / Spring Cloud / 分布式后端方向的校招与 1–8 年社招工程师。',
    templates: ['fg_50_cn_java_senior', 'fg_51_cn_java_campus', 'fg_26_cn_tech_senior', 'fg_27_cn_architect', 'fg_52_cn_go_distributed'],
    example: {
      src: 'tpl',
      seed: 'fg_50_cn_java_senior',
      tpl: 'fg_50_cn_java_senior',
      title: 'Java 后端开发工程师简历范文（高并发架构版）',
      note: '来自 轻记简历「资深 Java 后端高并发架构」旗舰模板完整示例稿，极简大厂风，可直接套用修改。',
      points: ['专业技能逐条点明底层原理与调优场景，避免空泛罗列名词', '核心项目明确给出 QPS、P99 延迟、数据量级与零超卖/高可用方案', '包含线上故障排查与治理案例，直接拉开与 CRUD 简历的差距'],
    },
    sixSecondChecklist: [
      'Java / Spring 生态 + MySQL / Redis / MQ 中间件掌握深度清晰可见',
      '至少 1 个带真实量级（QPS / 日单量 / 千万级表）与 P99/可用性结果的核心系统',
      '体现并发一致性、缓存治理、慢 SQL 或 JVM 线上排障能力',
      '极简单栏黑白或低饱和配色，信息密度克制清晰',
    ],
    mandatoryFields: ['核心技术栈与底层掌握点', '业务量级（QPS/TPS/数据行数）', '高并发/一致性/容灾具体方案', '量化延迟/SLA/成本收益'],
    bannedFields: ['原封不动照抄培训班商城/苍穹外卖模板描述', '「负责订单模块增删改查」无难度描述', '堆砌 15 个中间件名词却无使用场景', '未说明个人职责边界的「参与开发」'],
    highlights: ['展示 JVM、线程池、MySQL 索引事务与 Redis/MQ 实战深度', '用系统硬指标（QPS、P99、SLA、机器成本）说话', '线上故障排查（Full GC、死锁、缓存击穿）是社招王牌加分项', '校招补充算法竞赛、基础课成绩与自研中间件/开源项目'],
    sections: [
      { h: '一、后端专业技能怎么写才有深度', bullets: ['Java 并发与 JVM：熟悉 AQS、线程池参数治理、JVM 内存结构与 G1/ZGC 调优排查', '框架与微服务：Spring Boot / Spring Cloud（Nacos、Gateway、Sentinel），理解 Bean 生命周期与事务传播', '数据库：MySQL 索引设计、MVCC 事务隔离、执行计划分析与千万级大表慢 SQL 治理', '缓存与消息：Redis 缓存穿透/击穿/雪崩与分布式锁；Kafka/RocketMQ 顺序消费与幂等去重'] },
      { h: '二、项目经历：写系统架构而非功能列表', bullets: ['背景：电商大促交易链路，日订单 50 万，峰值 QPS 8k', '方案：Redis + Lua 原子预扣库存防超卖；RocketMQ 异步削峰落库；本地消息表保障支付回调最终一致', '结果：大促期间零超卖，下单接口 P99 480ms → 115ms，服务可用性达 99.98%'] },
      { h: '三、线上排障与稳定性治理（社招必杀技）', p: ['挑 1–2 个真实排障案例浓缩成 2 行：如「通过 Arthas + 火焰图定位慢查询导致连接池耗尽引发的 Full GC，拆分热点 SQL 并加覆盖索引，高峰期 CPU 使用率 88% → 34%」。'] },
      { h: '四、校招怎么避开「培训班简历」雷区', p: ['如果做过常见秒杀/点评类练手项目，务必加入你的差异化改造：补充真实 JMeter/wrk 压测报告、对比不同锁方案的吞吐曲线、加上 Prometheus 监控大盘，写出你自己的架构取舍。'] },
    ],
    rewrites: [
      { bad: '负责订单模块开发与维护，使用 Redis 提高查询性能。', good: '负责核心交易下单与支付回调链路，设计「Caffeine 本地 + Redis + 布隆过滤器」三级防穿透缓存，商品查询峰值承载 1.2k → 9k QPS，MySQL 读负载下降 70%。', why: '把笼统的「用 Redis」具体到三级缓存架构、并发承载与数据库减负结果。', formula: '核心链路 + 架构/并发方案 + QPS/P99/资源降幅' },
      { bad: '参与系统微服务拆分与日常需求迭代。', good: '主导交易与履约域单体拆分（6 个 Spring Cloud 服务），制定统一幂等网关与灰度发布规范，迭代发布频率由双周提升至日均 2 次，故障回滚时间缩短至 < 3 分钟。', why: '凸显主导权、工程规范治理与可量化交付稳定性收益。', formula: '架构改造范围 + 关键治理机制 + 发布效率/MTTR 指标' },
      { bad: '排查过线上慢 SQL 问题，优化了接口速度。', good: '治理千万级订单流水表慢查：通过 EXPLAIN 发现回表与隐式类型转换，重构联合覆盖索引并引入游标分页，核心对账接口 P99 由 2.8s 降至 95ms。', why: '展示真实的数据库诊断路径（EXPLAIN → 覆盖索引 → 游标分页），面试官一眼认出真功底。', formula: '问题规模 + 诊断定位手段 + 索引/SQL 改造 + P99 降幅' },
    ],
    tplFaqs: [
      { q: 'Java 后端简历用什么风格模板最稳？', a: '推荐极简单栏黑白/深蓝风：「资深 Java 后端高并发架构」(fg_50_cn_java_senior) 或「校招应届 Java 后端开发」(fg_51_cn_java_campus)。' },
      { q: '5 年以上架构师写两页合适吗？', a: '合适，推荐「大厂技术架构师双页 Pro」(fg_27_cn_architect)，首页放近 3 年核心架构，次页放早期经历与专利/开源。' },
      { q: '导出 PDF 能被各大厂网申系统解析吗？', a: '可以，全部为可选中真文本矢量 PDF，杜绝图片化简历被 ATS 误拒。' },
    ],
    guideFaqs: [
      { q: '没有高并发经历的小厂后端怎么写？', a: '诚实写实际数据规模，把重心放在正确性、可维护性与降本增效：幂等设计、对账核销零差错、单测覆盖率、服务器降配省钱等同样极具含金量。' },
      { q: '后端简历写几个项目最合适？', a: '精写 2–3 个最有技术深度的核心系统，每个 5–7 行；宁可写透 2 个，不要浅尝辄止列 6 个。' },
      { q: '怎么针对 Go / Java 混合 JD 调整简历？', a: '在 轻记简历 大简历母库为同一段高并发经历派生「Java Spring 版」和「分布式架构通用版」两个分支，按 JD 自动匹配。' },
    ],
    exampleFaqs: [
      { q: '范文里的 QPS 数字可以直接留着用吗？', a: '绝对不行，范文数据仅演示表达结构，务必替换为真实项目数据或压测结果。' },
      { q: '校招可以直接套用这份范文结构吗？', a: '可以，在编辑器中将「教育背景」上移至第一板块，补充基础课、算法竞赛与实习经历即可。' },
    ],
    related: ['qianduan', 'ai-agent', 'shuju-fenxi'],
    updated: '2026-12-26',
  },

  {
    slug: 'ai-agent',
    track: 'tech',
    name: 'AI 大模型与算法工程师',
    nameEn: 'AI / LLM & Agent Engineer',
    category: '技术、数据与产品',
    kw: ['AI大模型简历模板', 'Agent工程师简历怎么写', '算法工程师简历范文', 'RAG微调简历'],
    intro: 'AI 大模型与算法岗已经彻底告别「调了个 OpenAI API 就算做过 AI」的阶段：面试官关注的是评测集构建、Badcase 归因、RAG 召回/重排精度、Agent 工具调用稳定性以及推理延迟与 Token 成本控制。',
    introEn: 'Go beyond API wrappers: highlight eval benchmarks, RAG recall/rerank gains, Agent reliability, and inference latency/cost.',
    audience: '适合 LLM 应用/Agent 工程师、RAG 架构师、模型微调/推理优化与算法实习/社招求职者。',
    templates: ['fg_28_cn_ai_agent', 'fg_88_cn_campus_algo_intern', 'fg_141_cn_senior_ai_2p', 'fg_12_ai_researcher', 'fg_26_cn_tech_senior'],
    example: {
      src: 'tpl',
      seed: 'fg_28_cn_ai_agent',
      tpl: 'fg_28_cn_ai_agent',
      title: 'AI 大模型与 Agent 工程师简历范文',
      note: '来自 轻记简历「AI 大模型与 Agent 工程师 Pro」官方旗舰模板，完整覆盖 Agent 编排、RAG 评测与推理降本指标。',
      points: ['每个 AI 项目均给出评测集规模（Eval Set）、准确率/幻觉率改善与 TTFT/成本数据', '明确区分模型训练微调（SFT/GRPO）与工程编排（MCP/RAG/vLLM）个人职责', '论文、开源权重、HuggingFace / GitHub 链接置顶展示'],
    },
    sixSecondChecklist: [
      '清晰界定方向：大模型应用/Agent、RAG 搜索、Post-Training 微调还是推理加速',
      '项目包含量化评测指标（Recall@K、准确率、工具调用成功率、幻觉率、TTFT 延迟）',
      '有 Badcase 分析与迭代闭环，而非一次性 Prompt 演示',
      '附论文（ACL/NeurIPS/CVPR）、GitHub 开源或 HuggingFace 链接',
    ],
    mandatoryFields: ['AI 细分方向与主力框架（PyTorch/vLLM/MCP）', '离线评测基准与线上业务收益', '延迟（TTFT/TPOT）与 Token 成本控制', '开源项目或发表论文清单'],
    bannedFields: ['「调用大模型 API 实现了智能客服」无评测无优化', '堆砌所有流行模型名却没说明微调或推理细节', '只给主观感受「效果明显提升」而无评测集样本量', '把开源 Demo 包装成线上万级并发系统'],
    highlights: ['用 Eval-Driven（评测驱动）思维写清基线 → 优化 → 指标跃升', 'RAG 写透分块、混合检索、Rerank 与幻觉护栏', 'Agent 写透多工具规划、状态机容错、上下文压缩与安全边界', '推理/微调写透吞吐（tokens/s）、显存占用与数据配比'],
    sections: [
      { h: '一、大模型应用 / Agent 工程师核心写法', bullets: ['架构与工具编排：写清 Tool Calling 协议（MCP/Function Calling）、失败重试、人类确认闭环与上下文裁剪策略', '评测体系：构建了多少条黄金评测集（Golden Dataset）、用什么自动裁判指标（LLM-as-a-Judge / 精确匹配）', '成本与延迟：提示词缓存（Prompt Caching）、大小模型路由分流、流式首字延迟（TTFT）与单次请求成本降幅'] },
      { h: '二、RAG 系统怎样写才显专业', p: ['拆解「文档解析（表格/公式/版面）→ 切分策略 → 向量+BM25 混合召回 → Rerank 重排 → 溯源引用防幻觉」全链路，给出 Recall@5、MRR 及人工抽检忠实度提升数据。'] },
      { h: '三、算法与微调 / 推理优化方向', bullets: ['数据工程：清洗/去重/合成数据规模与配比策略（往往比改 Loss 更受面试官关注）', '训练与对齐：LoRA / Full-SFT / DPO / GRPO 在具体垂直任务上相对基座模型的指标提升', '推理部署：vLLM / SGLang / TensorRT-LLM、KV Cache 量化、吞吐与 GPU 成本降幅'] },
      { h: '四、校招算法实习生怎么脱颖而出', p: ['顶会论文（哪怕在投 arXiv 预印本）、Kaggle/天池奖牌、高 Star 开源复现仓库三者至少占其一；明确标注一作/共一与代码开源状态。'] },
    ],
    rewrites: [
      { bad: '基于 LangChain 和大模型搭建了企业知识库问答系统。', good: '主导企业级 RAG 问答平台重构：引入版面感知 PDF 解析 + BM25/BGE-M3 混合检索 + Cross-Encoder 重排，基于 1,200 条业务评测集将 Recall@5 由 68% 提升至 91%，幻觉率由 14% 降至 2.3%。', why: '用解析/混合召回/重排架构 + 1,200 条评测集真实指标，彻底摆脱 Demo 感。', formula: '全链路技术改造 + 评测集样本量 + Recall/幻觉率基线到目标' },
      { bad: '开发了多 Agent 协作系统，帮助用户自动化处理任务。', good: '设计金融研报分析 Multi-Agent 工作流（规划/检索/核验三节点状态机 + MCP 工具协议），引入上下文摘要压缩与结构化 Schema 校验，端到端任务成功率 64% → 89%，单次成本降低 48%。', why: '面试官最怕不可控的 Agent，突出状态机约束、校验护栏、成功率与成本控制。', formula: '编排架构 + 稳定性/护栏设计 + 任务成功率 + Token 成本降幅' },
      { bad: '使用 LoRA 微调了开源大模型并部署上线。', good: '构建 4.5 万条垂域 SFT + 8k 偏好对 DPO 数据集微调 Qwen2.5-14B，结合 vLLM AWQ-INT4 量化部署：垂域评测 F1 超越 GPT-4o-mini 4.6pt，单卡吞吐提升 2.7×，月推理成本节省 62%。', why: '交代数据构造、基线对比模型、量化部署与实打实的算力成本收益。', formula: '数据规模与对齐方法 + 对比基线增益 + 推理吞吐/成本收益' },
    ],
    tplFaqs: [
      { q: 'AI 工程师简历适合什么模板？', a: '社招推荐「AI 大模型与 Agent 工程师 Pro」(fg_28_cn_ai_agent)；资深专家可选双页版 (fg_141_cn_senior_ai_2p)；算法实习推荐「AI 算法实习生（顶会/竞赛向）」(fg_88_cn_campus_algo_intern)。' },
      { q: '有论文但偏工程岗，论文该怎么放？', a: '精简放在「论文与开源」区块（每篇 1–2 行：题目 + 会议/年份 + 作者顺位 + 代码链接），把主体篇幅留给工程落地与评测数据。' },
      { q: '支持 LaTeX 风格学术排版吗？', a: '支持，研究型岗位可直接选用「海外 AI 实验室研究员」(fg_12_ai_researcher) 或「LaTeX 经典海外学术 CV」(fg_11_latex_academic)。' },
    ],
    guideFaqs: [
      { q: '没有顶会论文能投大模型应用/Agent 岗吗？', a: '完全可以。大模型应用与 Agent 工程岗更看重评测闭环、系统稳定性、RAG 精度优化和真实上线项目，不一定要求发论文。' },
      { q: '自己用个人项目做的 Agent 怎么显得有说服力？', a: '把开源仓库、可体验链接、自建评测脚本与 Badcase 对比表附在项目说明里，胜过空谈技术名词。' },
      { q: '简历里应该写哪些 AI 指标？', a: '优先写 Recall@K、准确率/F1、幻觉率、工具调用成功率、TTFT 首字延迟、吞吐 tokens/s 以及单次请求 Token 成本。' },
    ],
    exampleFaqs: [
      { q: '这份 AI 工程师范文如何修改为自己的经历？', a: '点击「用此模板编辑」后，保留「背景 → 架构方案 → 评测集与指标」四段骨架，替换为你的真实模型与业务评测数据。' },
      { q: '能否按某个大厂 AI 岗位 JD 自动裁剪？', a: '可以，将你的模型训练、RAG 与工程经历全部存入大简历母库，使用「按 JD 派生简历」即可一键匹配。' },
    ],
    related: ['java-houduan', 'shuju-fenxi', 'shenbo-xueshu'],
    updated: '2026-12-26',
  },

  {
    slug: 'shuju-fenxi',
    track: 'tech',
    name: '数据分析师',
    nameEn: 'Data & Business Analyst',
    category: '技术、数据与产品',
    kw: ['数据分析师简历模板', '数据分析简历怎么写', '数据分析师简历范文', '商业分析简历'],
    intro: '数据分析师简历的说服力来自「业务问题 → 指标拆解与方法 → 推动落地动作 → 业务结果」的完整闭环，SQL / Python / BI 只是入场券。',
    introEn: 'Prove end-to-end analytical impact: business problem, methodology, stakeholder action, and measurable uplift.',
    audience: '适合互联网 / 零售 / 金融方向的数据分析、商业分析、数据运营校招与 1–6 年社招求职者。',
    templates: ['fg_30_cn_data_growth', 'fg_72_cn_data_bi', 'fg_73_cn_data_ops', 'fg_90_cn_campus_data_intern', 'fg_138_cn_pivot_ops_to_data'],
    example: {
      src: 'tpl',
      seed: 'fg_30_cn_data_growth',
      tpl: 'fg_30_cn_data_growth',
      title: '数据分析师简历范文（增长与商业分析版）',
      note: '来自 轻记简历「商业与数据分析师 Pro」旗舰模板示例稿，完整展示分析闭环与 A/B 实验量化写法。',
      points: ['技能按「数据处理 / 统计建模 / BI 可视化 / 业务指标」分层并写明场景', '每段项目呈现完整分析闭环，而非只写「跑了数、做了报表」', '结合 AARRR / RFM / 同期群与具体业务增量数据'],
    },
    sixSecondChecklist: [
      'SQL（窗口函数/千万级表）+ Python/BI 工具链在首屏清晰呈现',
      '至少 2 个「发现异常 → 归因分析 → 推动动作 → 指标回升」的闭环案例',
      '具备 A/B 测试、指标体系搭建或自动化看板提效证据',
      '指标口径专业一致（不混淆 PV/UV、留存/复购、GMV/收入）',
    ],
    mandatoryFields: ['SQL/Python/BI 工具及数据量级', '业务问题与分析方法（漏斗/同期群/AB）', '推动跨团队落地的具体策略', '可量化业务增量或节省工时'],
    bannedFields: ['只写「负责日常取数与制作 10 张报表」', '只列工具名不写用途与数据规模', '无业务背景生硬堆砌机器学习算法', '在简历正文塞入模糊截图破坏 ATS 解析'],
    highlights: ['工具链与业务指标双驱动', '强调洞察如何转化为产品/运营动作与真实收益', '自动化看板写清覆盖指标数、使用团队与节省人日', '附在线看板/分析报告/Kaggle 链接更易过筛'],
    sections: [
      { h: '一、技能栏：写工具 + 真实用途', bullets: ['SQL：熟练编写多表关联、窗口函数、CTE，日常处理千万级 Hive / ClickHouse 日志表', 'Python：pandas / numpy 清洗建模、matplotlib 可视化、sklearn（逻辑回归/聚类/树模型）', 'BI 与看板：Tableau / Power BI / FineBI 搭建自动化经营看板；Excel Power Query', '统计与实验：A/B 测试样本量计算、分流校验与显著性检验，RFM 分层与漏斗归因'] },
      { h: '二、分析项目闭环模板（问题 → 方法 → 动作 → 结果）', bullets: ['问题：新客 7 日留存连续 2 个月下滑 6pp', '方法：同期群拆解 + 路径漏斗定位引导第 3 步流失率高达 42%', '发现：低端 Android 机型第三方授权超时导致中断', '动作与结果：推动产品上线跳过入口并做双组 2 万样本 A/B 实验（p<0.01），全量后 7 日留存回升 5.2pp'] },
      { h: '三、转行 / 校招如何补充高质量案例', p: ['使用公开数据集完成一份完整的业务分析报告（附清晰假设、图表与可执行业务建议），托管到在线文档或 GitHub 并放在简历信息栏，比空洞的课程项目更有说服力。'] },
      { h: '四、常见扣分项', bullets: ['产出物导向（「输出周报 50 份」）而非结果导向', '实验结论无样本量或显著性校验', '行业指标口径与目标岗位不匹配（电商看 GMV/复购，内容看 DAU/时长，金融看逾期率）'] },
    ],
    rewrites: [
      { bad: '负责日常数据提取与周报制作，支持业务团队看数。', good: '搭建经营日报自动化看板（ClickHouse SQL + Tableau），沉淀 23 项统一口径指标，替代人工重复取数 6 人日/周，覆盖 4 个核心业务团队日常决策。', why: '从被动「表哥表姐」转为指标口径建设与组织级提效资产。', formula: '技术工具 + 指标口径资产 + 节省人日 + 服务团队范围' },
      { bad: '对用户数据进行分析，提出运营优化建议。', good: '基于 RFM 模型对 180 万会员分层，识别高价值沉默流失预警群体并推动精细化触达券包，30 日复购率提升 8.4%，券核销 ROI 达 4.2。', why: '给出样本规模、模型方法、落地触达动作与复购/ROI 双指标。', formula: '分析模型 + 数据体量 + 落地动作 + 转化/ROI 结果' },
      { bad: '熟悉 A/B 测试，协助产品评估上线效果。', good: '独立设计并复盘 12 场核心漏斗 A/B 实验（含 SRM 分流校验与 CUPED 方差缩减），推动 7 项正向策略全量，累计提升下单转化率 3.1pp。', why: '点出 SRM/CUPED 等实验专业功底，直接印证资深分析能力。', formula: '实验数量 + 统计学严谨方法 + 全量采纳数 + 业务提升' },
    ],
    tplFaqs: [
      { q: '数据分析师模板选哪个？', a: '社招推荐「商业与数据分析师 Pro」(fg_30_cn_data_growth) 或「BI 数据开发与商业智能分析」(fg_72_cn_data_bi)；校招推荐「数据分析暑期实习生」(fg_90_cn_campus_data_intern)。' },
      { q: '业务运营转数据分析用什么模板？', a: '推荐专属转岗模板「跨行转岗：业务运营转数据分析」(fg_138_cn_pivot_ops_to_data)，内置可迁移能力表达骨架。' },
      { q: '简历里可以贴图表截图吗？', a: '不建议把复杂图表直接嵌进一页简历里，容易挤占空间且影响 ATS；建议放一个可点击的在线分析报告或 Tableau Public 链接。' },
    ],
    guideFaqs: [
      { q: '业务分析岗一定要会 Python 建模吗？', a: '多数业务分析岗 SQL + BI + 商业归因是核心，Python 是加分项；偏策略/风控/算法分析岗则需重点突出 Python 建模。' },
      { q: '不同行业投递需要改简历吗？', a: '需要。提前把各段分析经历存入大简历母库，投电商时突出 GMV/复购，投内容社区时突出留存/时长，投金融时突出风控/收益。' },
      { q: '分析简历写几个案例合适？', a: '2–3 个深度闭环案例足够，务必保证每个案例都能回答「如果不做你这次分析，业务会损失什么」。' },
    ],
    exampleFaqs: [
      { q: '范文可以直接在浏览器里改吗？', a: '可以，免登录一键套用，支持表单填表、Markdown 和 AI 助手三种改稿方式。' },
      { q: '导出的 PDF 支持中英文混排吗？', a: '支持，内建高质量中英文字体配对，SQL/指标术语与中文排版齐整清晰。' },
    ],
    related: ['chanpin-jingli', 'ai-agent', 'xinmeiti-yunying'],
    updated: '2026-12-26',
  },

  {
    slug: 'chanpin-jingli',
    track: 'tech',
    name: '产品经理',
    nameEn: 'Product Manager',
    category: '技术、数据与产品',
    kw: ['产品经理简历模板', '产品经理简历怎么写', 'PM简历范文', 'AI产品经理简历'],
    intro: '产品经理简历最忌写成「画原型、写 PRD、跟进排期」的岗位说明书。面试官真正想看的是：你发现了什么真问题、做了什么关键取舍、如何驱动跨团队落地、最终改变了哪个核心北极星指标。',
    introEn: 'Replace PRD/wireframe chores with product discovery, trade-offs, cross-functional shipping, and North Star metrics.',
    audience: '适合 C 端/B 端/商业化/AI 产品经理的校招、转岗与 1–8 年社招求职者。',
    templates: ['fg_29_cn_product_metrics', 'fg_89_cn_campus_pm_intern', 'fg_142_cn_senior_product_2p', 'fg_05_faang_product', 'fg_137_cn_pivot_edu_to_pm'],
    example: {
      src: 'tpl',
      seed: 'fg_29_cn_product_metrics',
      tpl: 'fg_29_cn_product_metrics',
      title: '高级产品经理简历范文（指标叙事版）',
      note: '来自 轻记简历「高级产品经理指标叙事 Pro」旗舰模板示例稿，凸显商业闭环、需求取舍与北极星指标增长。',
      points: ['开头 2 行直接亮出负责产品线体量、用户/ARR 规模与核心战绩', '每段经历严格按「用户痛点/商业机会 → 方案取舍 → 上线成果」展开', '明确区分 B 端提效/成交与 C 端留存/变现两类指标语言'],
    },
    sixSecondChecklist: [
      '负责过的产品形态（C 端 / B 端 SaaS / 商业化 / AI）与业务规模首屏可见',
      '每段经历都有北极星指标（留存、转化、GMV、ARR、NPS 或客户续费率）',
      '体现从 0 到 1 破局或复杂流程重构中的方案取舍，而非「按老板要求画图」',
      '文字极度凝练无废话（简历本身就是产品经理的第一个信息架构作品）',
    ],
    mandatoryFields: ['负责产品线定位与用户/营收规模', '核心痛点洞察与关键产品决策', '跨研发/设计/运营推进交付范围', '上线后可归因的业务指标变化'],
    bannedFields: ['「负责需求调研、撰写 PRD、跟进测试上线」万能套话', '只有功能上线清单没有上线后数据复盘', '自我评价堆砌「同理心强、逻辑清晰、抗压」', '长达 3 页啰嗦堆叠的流水账'],
    highlights: ['用结果倒推过程：先抛核心指标成果，再写关键策略', 'B 端 PM 突出角色权限建模、行业通用化抽象与交付/续费指标', 'AI PM 突出场景选型、评测标准制定与商业化 ROI', '校招/转行可附高水准产品体验报告或 0→1 小工具作品链接'],
    sections: [
      { h: '一、B 端 / C 端 / AI 产品经理指标语言对照', bullets: ['C 端增长/社区：DAU/MAU、次留/7 留、核心路径转化率、内容消费时长、付费率', 'B 端 SaaS/中台：签约客单价/ARR、大客户续费率 NRR、实施周期缩短、工单/人力成本降幅', 'AI 产品经理：任务一次性完成率、采纳率（Accept Rate）、单任务推理成本、人工替代率'] },
      { h: '二、如何写出「产品思考深度」', p: ['在每段重点项目里保留一句「为什么这么做」：例如面对两个冲突方案为什么优先做轻量版 MVP 验证、如何平衡体验与变现、上线后第一版没达预期如何通过数据分析二次迭代。'] },
      { h: '三、校招与跨行转产品怎么写', p: ['如果没有正式 PM 实习，可以把「从 0 做出一个解决身边痛点的小程序/工作流」+「1 份带指标推演的竞品深度拆解」放到项目区；跨行同学要突出你在原行业积累的真实业务场景理解（如教培/供应链/医疗领域知识）。'] },
      { h: '四、常见扣分项', bullets: ['把整个公司或部门的营收写成自己一个人的功劳（没有清晰边界）', '简历排版拥挤杂乱，直接暴露缺乏设计审美与信息分层能力', '满篇术语黑话（赋能、抓手、闭环、组合拳）却说不清具体改了什么功能'] },
    ],
    rewrites: [
      { bad: '负责公司 SaaS 审批流产品，撰写 PRD 文档，跟进研发测试按时上线。', good: '主导 SaaS 审批引擎重构（服务 420 家付费企业）：通过 18 家头部客户访谈抽象出可配置条件分支与会签节点，替代定制开发需求 70%，客户实施上线周期由 21 天压缩至 5 天，年度续费率提升至 94%。', why: '从工具人执行转为「客户洞察 → 通用抽象 → 减少定制成本 → 提升续费率」。', formula: '负责范围与客户量级 + 洞察/抽象方案 + 效率/商业收益' },
      { bad: '负责 App 新手引导优化，提升了用户体验。', good: '重构新客首屏注册与引导漏斗：基于埋点发现 38% 用户卡在实名绑定步骤，改为「先体验核心功能再延迟绑定」并做 A/B 验证，新客首日核心动作完成率 41% → 63%，次日留存提升 7.4pp。', why: '交代埋点归因、交互取舍与可验证的漏斗+留存收益。', formula: '数据定位瓶颈 + 方案取舍 + 漏斗转化与留存提升' },
      { bad: '参与 AI 客服机器人规划，效果不错。', good: '从 0 规划售后 AI 客服工单助手：定义 12 类高频意图边界与「低置信自动转人工」降级策略，上线 2 个月独立解决率达 58%，单均客服人力成本下降 39%，CSAT 满意度保持 93%+。', why: '体现 AI 产品经理定义场景边界、兜底体验与算账 ROI 的核心能力。', formula: '场景边界与兜底策略 + 独立解决率 + 成本与满意度平衡' },
    ],
    tplFaqs: [
      { q: '产品经理简历用哪套模板最出彩？', a: '1–5 年推荐「高级产品经理指标叙事 Pro」(fg_29_cn_product_metrics)；校招推荐「互联网产品实习生（实战拆解）」(fg_89_cn_campus_pm_intern)；资深总监推荐双页版 (fg_142_cn_senior_product_2p)。' },
      { q: '跨行转产品有专门模板吗？', a: '有，推荐使用「跨行转岗：教培转互联网产品」(fg_137_cn_pivot_edu_to_pm)，天然突出业务洞察与可迁移项目。' },
      { q: '简历里需要放原型图吗？', a: '不要直接塞进简历正文，把精选原型/PRD/产品拆解整理到在线作品集链接放在头部信息栏即可。' },
    ],
    guideFaqs: [
      { q: '产品简历里业务数据不归我一个人，怎么写不显得吹牛？', a: '写清「主导负责 XX 模块」以及该模块直接影响的局部指标（如某环节转化率），如果是团队协作成果注明「协同 6 人研发与运营团队」。' },
      { q: 'B 端产品没有 C 端那种百万 DAU，怎么量化？', a: '量化服务企业数、日均处理单据量、流程耗时缩短百分比、人工替代工时、定制开发减少比例、客户续费率与客单价。' },
      { q: '怎么针对不同细分方向（AI / 商业化 / B 端）快速改简历？', a: '在大简历母库为同一段产品经历生成不同侧重的表达分支，投递前按 JD 一键挑选拼装。' },
    ],
    exampleFaqs: [
      { q: '范文可以直接替换内容使用吗？', a: '可以，一键载入编辑器即可逐段改写，并可召唤右侧 AI Agent 按目标 JD 做深度精修。' },
      { q: '范文是单页还是双页？', a: '主推「指标叙事 Pro」为高密度单页版；5 年以上产研负责人可一键切换双页旗舰模板。' },
    ],
    related: ['shuju-fenxi', 'ai-agent', 'zhuanhang-gaoguan'],
    updated: '2026-12-26',
  },

  // ---- Track 3: 体制、国企与持证专技 ----
  {
    slug: 'gongwuyuan-guoqi',
    track: 'public',
    name: '选调公考与央国企',
    nameEn: 'Civil Service & SOE Recruiting',
    category: '体制、国企与持证',
    kw: ['央国企简历模板', '选调生简历怎么写', '公务员面试简历', '事业单位简历范文'],
    intro: '央国企、选调生与事业单位招聘的审阅逻辑和互联网完全不同：版式必须端庄规整、基础身份信息完整规范（政治面貌、籍贯、出生年月、学历与证件照），内容突出组织纪律性、文字综合能力、学生干部/党务实践与扎实专业背景。',
    introEn: 'Formal, disciplined layouts with required identity metadata, leadership credentials, and policy/execution clarity.',
    audience: '适合定向/非定向选调生、国家电网/航天军工/五大发电/银行等央国企以及事业单位求职者。',
    templates: ['fg_34_cn_public_classic', 'fg_167_cn_civil_xuandiao', 'fg_168_cn_civil_gov', 'fg_169_cn_civil_institution', 'fg_171_cn_soe_grid_energy'],
    example: {
      src: 'tpl',
      seed: 'fg_34_cn_public_classic',
      tpl: 'fg_34_cn_public_classic',
      title: '央国企与银行管培标准简历范文',
      note: '来自 轻记简历「央国企与银行管培标准版」旗舰模板，端庄稳重深蓝/素黑配色，支持蓝白底证件照自动排版。',
      points: ['头部信息完整规范：政治面貌、籍贯、出生年月、学历、联系电话与证件照齐全', '教育背景与奖学金/荣誉称号清晰靠前，符合体制内初筛习惯', '党团/学生工作与实习实践突出公文写作、大型活动统筹与基层调研成果'],
    },
    sixSecondChecklist: [
      '政治面貌（中共党员/预备党员/共青团员）、毕业院校与专业准确醒目',
      '近期规范蓝底或白底证件照，端正无美颜失真',
      '时间线连贯无断档，荣誉奖项注明颁发层级（国家级/省级/校级）',
      '配色端庄（藏蓝/纯黑/深灰），无花哨渐变或卡通图标',
    ],
    mandatoryFields: ['政治面貌与入党时间（党员）', '出生年月、籍贯与生源地', '完整本硕学历与奖学金/三好/优干荣誉', '规范证件照与执业/英语/计算机证书'],
    bannedFields: ['生活照、艺术照、自拍照', '高饱和霓虹配色或花哨艺术字体', '夸大不实的互联网「颠覆/赋能」黑话', '时间线前后矛盾或漏写本科第一学历'],
    highlights: ['严格遵守体制内「庄重、规范、准确、克制」四原则', '学生干部与党务经历突出统筹规模、文字材料产出与服务群众实效', '国企工程/能源/金融岗注重专业对口、核心课程、实践安全零事故与证书资质', '一页标准简历（应届）或两页详表（有多年体制/国企履历）'],
    sections: [
      { h: '一、体制与央国企简历必含信息清单', p: ['与欧美和互联网不同，选调生、国企与事业单位明确需要核对个人规范基础信息：姓名、性别、出生年月、民族、政治面貌、籍贯/生源地、联系方式、学历学位与证件照。可在 轻记简历「大简历母库」的通用个人档案中一次性维护好，派生不同简历时自动按场景取舍。'] },
      { h: '二、学生工作、党务与基层实践怎么写', bullets: ['写清职务级别与任职起止时间（如「院研究生党支部书记，2024.09–2025.09」）', '量化组织覆盖面与文字材料产出（如「组织三会一课与主题党日 18 场，撰写调研报告与新闻稿 26 篇，3 篇获校级官网刊发」）', '基层挂职/三下乡/政务实习优先置顶，体现吃苦耐劳与一线沟通协调能力'] },
      { h: '三、央国企技术/工程/金融岗位侧重', bullets: ['电网/能源/制造/航天：突出主修专业课、实验项目、专利软著、安全规范意识与可接受一线轮岗/调剂态度', '银行/金融国企：突出财会/金融证书（CPA/CFA/证券/银行从业）、实习业绩合规记录与客户服务经验'] },
      { h: '四、排版与细节红线', p: ['体制内审阅极度重视文书严谨度：全角/半角标点统一、时间格式统一（如 `2023.09 - 2026.06`）、零错别字；导出 PDF 后务必打印一份自查页边距与照片清晰度。'] },
    ],
    rewrites: [
      { bad: '担任班级团支书，积极组织同学参加学校各项活动，工作认真负责。', good: '任学院 2023 级团总支副书记（覆盖 6 个班 210 名同学），策划组织「青年基层调研」等主题团日 14 场，统筹撰写申报材料助支部获评「省级五四红旗团支部」。', why: '把空泛表态转化为覆盖人数、活动频次与省级荣誉实绩。', formula: '职务与覆盖范围 + 统筹活动/材料产出 + 权威级别荣誉' },
      { bad: '在某区政府办公室实习，帮忙整理文件和写材料。', good: '某市发改委综合科政务实习生：协助起草季度经济运行汇报与会议纪要 22 份（累计 3.5 万字），整理归档重点项目台账 68 项，零差错保障 4 场全区工作推进会。', why: '精准呈现公文写作字数、台账管理规模与零差错纪律性。', formula: '单位与科室 + 公文/台账量化产出 + 会议/专项保障成果' },
      { bad: '获得过多次奖学金，成绩优秀，英语较好。', good: '连续 3 年获校级一等奖学金、2025 届「省级优秀毕业生」；英语 CET-6（572）、全国计算机二级（优秀），熟练使用公文排版与 SPSS/Excel 统计分析。', why: '给出明确荣誉级别与考试分数，让政审与初筛一眼核验。', formula: '荣誉级别与频次 + 权威证书分数 + 办公/业务工具' },
    ],
    tplFaqs: [
      { q: '选调生、国考、电网央企分别用哪套模板？', a: '选调生推荐「名校选调生定向报考专版」(fg_167_cn_civil_xuandiao)；公考/事业编推荐 (fg_168_cn_civil_gov / fg_169_cn_civil_institution)；电网与能源央企推荐 (fg_171_cn_soe_grid_energy)。' },
      { q: '大简历母库里存的政治面貌和籍贯，投外企时会自动隐藏吗？', a: '是的，在母库完整存放个人档案，按目标岗位派生或开启「欧美无照片模式」时可灵活裁剪。' },
      { q: '打印纸质面试简历会不会偏移？', a: '不会，轻记简历 严格按 210×297mm 标准 A4 尺寸排版，支持矢量浏览器打印与高清云端 PDF 导出。' },
    ],
    guideFaqs: [
      { q: '本硕双学历都要写吗？', a: '必须都写，按时间倒序（硕士在前、本科在后），并写明全日制学历学位与起止年月。' },
      { q: '党员身份还没转正怎么写？', a: '如实规范写「中共预备党员」或「入党积极分子」，切勿提前简写为「中共党员」以免政审环节出现瑕疵。' },
      { q: '体制内简历需要写自我评价吗？', a: '可以保留 2–3 行简短克制的总结，重点呼应岗位所需的政治素养、文字统筹、专业基础与服从安排意愿。' },
    ],
    exampleFaqs: [
      { q: '范文可以直接换成自己的蓝底证件照吗？', a: '可以，进入编辑器后在右侧「头像与图片」面板上传即可自动对齐裁剪并支持微调尺寸与边框。' },
      { q: '支持同时导出 Word (.docx) 给单位汇总表吗？', a: '支持，编辑器右上角支持一键导出可编辑 `.docx` 与标准矢量 PDF。' },
    ],
    related: ['xiaozhao-shixi', 'hushi', 'kaoyan-baoyan'],
    updated: '2026-12-26',
  },

  {
    slug: 'hushi',
    track: 'public',
    name: '临床护理与医疗健康',
    nameEn: 'Clinical Nursing & Healthcare',
    category: '体制、国企与持证',
    kw: ['护士简历模板', '护士简历怎么写', '护士简历范文', '护理专业简历'],
    intro: '医院护理部与医疗机构审阅简历重点看三件事：执业资格与证书、临床科室操作与抢救配合能力、以及质量控制/零差错与患者沟通的具体证据。',
    introEn: 'Lead with nursing credentials, department rotations, clinical procedures, patient safety, and quality improvements.',
    audience: '适合护理专业应届生、三甲/民营医院临床护士、ICU/急诊专科护士及药学/医疗岗位求职者。',
    templates: ['fg_118_cn_icu_nurse', 'fg_45_cn_medical_nurse', 'fg_117_cn_clinical_physician', 'fg_119_cn_pharmacist_cra', 'fg_34_cn_public_classic'],
    example: {
      src: 'tpl',
      seed: 'fg_118_cn_icu_nurse',
      tpl: 'fg_118_cn_icu_nurse',
      title: '护士简历范文（三甲医院临床责任护士）',
      note: '轻记简历为临床护理岗位编写的官方旗舰范文（三甲医院重症与临床护理师），版式干净正式、执业资格醒目，支持一键套用修改。',
      points: ['执业资格与 BLS/专科证紧跟教育背景，满足医院 HR 第一眼核验', '工作经历按「分管床位 / 操作与零差错 / 抢救配合 / PDCA 质控 / 满意度」拆解', '应届实习按轮转科室写明独立掌握的操作与出科成绩'],
    },
    sixSecondChecklist: [
      '护士执业资格证（注册状态/已过考）在第一屏醒目列出',
      '明确写清所在医院级别（三甲/二甲）、科室、分管床位数与操作零差错记录',
      '具备急危重症抢救配合、PDCA/品管圈或患者满意度数据',
      '证件照端庄素雅、零错别字（医疗文书岗位高度敏感）',
    ],
    mandatoryFields: ['护士执业资格证与专科培训证', '医院级别、轮转/任职科室与床位数', '独立掌握的临床操作与仪器清单', '规范证件照与身高/年龄等医院常规项（按需）'],
    bannedFields: ['把执业证书藏在最底端小字里', '「负责病人日常护理，认真负责」空洞概括', '花哨彩色营销风排版或生活自拍', '错别字或写错医学操作术语'],
    highlights: ['执业资格与专科证单列模块，一目了然', '临床经历突出床位数、操作量、抢救例数与零差错', '质控改进（PDCA/品管圈）与带教经历显著拉高三甲录用率', '一页清爽正式版式，适合电子网申与纸质面试打印'],
    sections: [
      { h: '一、护士简历推荐结构', p: ['推荐顺序：基本信息（含执业状态与证件照）→ 教育背景 → 执业资格与证书 → 临床工作/实习经历 → 专科操作技能 → 自我评价。严格控制一页。'] },
      { h: '二、执业资格与证书规范写法', bullets: ['已持证：护士执业资格证（2024 年取得，已注册）；BLS 基础生命支持证 / ICU 专科护士证', '应届未注册：已通过 2026 年全国护士执业资格考试（待注册）或备考中（注明考试时间）'] },
      { h: '三、临床经历量化拆解（照着填）', bullets: ['床位与操作：独立分管心内科 8–10 张床位，日均完成静脉穿刺/采血/心电监护等操作 60+ 项，全年零护理差错', '抢救配合：累计参与 30+ 例急性心梗、心衰患者抢救配合，2 次夜班及时识别室速预警并协助化险', '质控与宣教：参与科室 PDCA「降低跌倒发生率」项目，季度跌倒事件 4 例 → 1 例，患者满意度连续 3 季度 ≥ 96%'] },
      { h: '四、护理应届生实习怎么写', p: ['不要只写「在某医院实习 8 个月」，拆分成重点轮转科室（急诊、ICU、内外科），写明掌握的操作项目、出科考核均分与优秀实习护生评优结果。'] },
    ],
    rewrites: [
      { bad: '在医院内科从事护理工作 2 年，认真负责，照顾病人细心。', good: '三甲医院心内科责任护士（2 年）：独立分管 8–10 张床位，日均完成输液/动脉采血/心电监护 60+ 项，保持 0 差错 0 投诉；累计配合 30+ 例急性心梗抢救。', why: '用三甲科室、床位数、操作量、零差错与抢救例数替代主观自评。', formula: '医院科室年限 + 分管床位与操作量 + 零差错/抢救数据' },
      { bad: '参与过科室质量改进活动，提升了护理质量。', good: '作为 PDCA 品管圈核心成员推动「降低住院患者跌倒率」专项，设计床旁风险标识卡并落地宣教核查表，科室季度跌倒事件由 4 例降至 1 例。', why: '给出 PDCA 动作落地细节与前后的可核查事件降幅。', formula: '质控方法（PDCA/品管圈） + 改进举措 + 风险事件降幅' },
      { bad: '大学期间在三甲医院实习，轮转了多个科室，表现良好。', good: '某三甲医院临床实习（10 个月），轮转急诊、ICU、普外等 9 科，各科出科考核均分 92 分获评「优秀实习护生」；熟练配合 CPR/除颤与呼吸机气道管理。', why: '凸显轮转广度、出科硬分数、评优与急危重症实操能力。', formula: '实习时长与重点科室 + 考核分数/评优 + 掌握的关键操作' },
    ],
    tplFaqs: [
      { q: '三甲医院应聘选哪套模板？', a: '推荐「临床医疗与护理药学专版」(fg_45_cn_medical_nurse) 或「三甲医院重症与临床护理师」(fg_118_cn_icu_nurse)，简洁正式且预留规范证件照位。' },
      { q: '医生、药师或 CRA 岗位有对应模板吗？', a: '有，可直接使用「三甲医院临床主治医师（双页）」(fg_117_cn_clinical_physician) 与「医院药师与临床监查 CRA」(fg_119_cn_pharmacist_cra)。' },
      { q: '支持一键打印纸质简历去医院现场面试吗？', a: '支持，标准 A4 矢量打印清晰锐利，边距与证件照位置完全所见即所得。' },
    ],
    guideFaqs: [
      { q: '还没拿证的护理应届生能投简历吗？', a: '完全可以。醒目标明「已过护资考试待注册」或预计考试时间，重点写实轮转科室考核成绩与操作熟练度。' },
      { q: '民营医院转三甲怎么突出竞争力？', a: '重点写急危重症观察、规范电子病历/PDA 护理文书、质控参与、患者满意度及新考取的专科培训证书。' },
      { q: '自我评价要不要写能适应夜班？', a: '可以在自我评价末尾用一句话客观注明「适应三班倒临床节奏、沟通沉稳」，简洁务实即可。' },
    ],
    exampleFaqs: [
      { q: '应届护理生怎么改这份范文？', a: '套用后删除「工作经历」板块，把「实习经历」上移并按轮转科室展开即可。' },
      { q: '头像照片可以换成白底或蓝底证件照吗？', a: '可以，在右侧面板一键上传替换，支持圆角矩形与细边框微调。' },
    ],
    related: ['gongwuyuan-guoqi', 'xiaozhao-shixi', 'kaoyan-baoyan'],
    updated: '2026-12-26',
  },

  // ---- Track 4: 考研、保研与申博学术 ----
  {
    slug: 'kaoyan-baoyan',
    track: 'academic',
    name: '考研复试与保研夏令营',
    nameEn: 'Grad School & Summer Camp',
    category: '考研、保研与申博',
    kw: ['考研复试简历模板', '保研夏令营简历怎么写', '推免套磁简历范文', '研究生复试简历'],
    intro: '导师每天看几十份复试/夏令营简历，只花 20 秒判断三件事：本科背景与初试/绩点硬实力、有没有科研潜力（论文/毕设/竞赛/代码）、英语文献阅读与写作过不过关。',
    introEn: 'Built for faculty reviewers: surface scores/ranking, research readiness, English proficiency, and graduation thesis clarity.',
    audience: '适合 2026/2027 考研复试面试、保研夏令营、预推免套磁以及跨考复试同学。',
    templates: ['fg_40_cn_grad_reexam', 'fg_157_cn_baoyan_cs_ai', 'fg_154_cn_kaoyan_ee_comm', 'fg_155_cn_kaoyan_econ_fin', 'fg_156_cn_kaoyan_med_hum'],
    example: {
      src: 'tpl',
      seed: 'fg_40_cn_grad_reexam',
      tpl: 'fg_40_cn_grad_reexam',
      title: '考研复试导师面试学术简历范文',
      note: '来自 轻记简历「考研复试导师面试学术版」旗舰模板，专为导师审阅优化：初试分/专业排名、科研/毕设、英语与读研规划一目了然。',
      points: ['头部直接亮出初试总分与各科明细（考研）或 GPA 与专业排名（保研）', '即使没有发表论文，也用「毕业设计 + 课程实验 + 学科竞赛」体现科研动手能力', '文末附 3 行具体可落地的「研究生阶段规划」，直接引导面试官追问你的准备区'],
    },
    sixSecondChecklist: [
      '考研复试：初试总分 + 政治/英语/数学/专业课明细首屏可见；保研：GPA 与排名百分比醒目',
      '英语硬成绩（CET-6、雅思/托福、考研英语分）清晰标注',
      '至少 1 段写透「问题 → 方法 → 实验结果」的科研训练、大创或毕业设计',
      '全篇 1 页庄重学术排版（深蓝/墨黑），绝不出现求职类「期望薪资」字眼',
    ],
    mandatoryFields: ['初试各科成绩（考研）或 GPA/排名（保研）', '核心专业课高分列表', '科研/大创/毕业设计与竞赛成果', '英语成绩与简明读研规划'],
    bannedFields: ['把企业求职的「求职意向/期望薪资」照搬进复试简历', '只罗列 20 门无关通识课', '吹嘘自己「主导发表 SCI」却答不出实验细节', '花哨商业风配色与冗余社团杂务'],
    highlights: ['严格「学术潜力导向」：导师招的是能一起做课题、发论文的学生', '用毕设与课程实验补足零论文短板，写清文献调研与复现结论', '引导面试提问：简历上写的每个方法与模型都要提前备好 3 个深挖问答', '跨考同学重点展示自学专业课深度与原专业方法论迁移价值'],
    sections: [
      { h: '一、考研复试 vs 保研夏令营写法差异', bullets: ['考研复试：首屏醒目放初试成绩（总分及四科明细）、本科核心课成绩、毕业设计/实训、英语水平与 3 行读研规划', '保研夏令营/套磁：首屏放本科排名（如 `3/126, Top 2.4%`）、已发表/在投论文、高含金量学科竞赛（美赛/挑战杯/国创）与科研工具栈'] },
      { h: '二、本科没发过论文怎么写科研经历？', p: ['把国家级/校级大创、课程研究报告、毕业设计按学术逻辑写成「研究问题 → 采用方法/模型 → 实验对比与结果 → 个人贡献」。导师在意的不是本科就发顶刊，而是你是否懂基本的文献检索、实验复现和数据分析逻辑。'] },
      { h: '三、如何用简历「埋钩子」引导导师提问', p: ['在毕业设计或科研经历中精确写出你最熟悉的 2 个算法/实验方法或读过的经典论文方向，并在读研规划里点出目标课题组的具体方向，面试时导师大概率顺着你的节奏追问。'] },
      { h: '四、常见扣分项', bullets: ['社团晚会占了半页，科研与专业学习只有 3 行', '英语六级没写分数或只写「良好」', '简历塞成两页且字体忽大忽小，线下打印发给 5 位复试老师观感极差'] },
    ],
    rewrites: [
      { bad: '大四毕业设计是关于图像识别的研究，目前正在做实验。', good: '本科毕业设计《低光照场景下轻量化目标检测优化》：基于 YOLOv8 引入注意力模块并在 ExDark 数据集完成消融实验，mAP@0.5 较基线提升 3.4%，参数量压缩 22%（已开源复现代码）。', why: '哪怕尚未答辩，写出具体题目、数据集、消融实验对比，立刻具备研究生科研气质。', formula: '课题名称 + 方法改进 + 数据集与基线对比结果' },
      { bad: '参加过大学生创新创业训练项目，负责查阅资料和写报告。', good: '国家级大创项目（核心成员，结题优秀）：围绕新能源并网波动预测，独立完成 35 篇中英文核心文献综述与 LSTM-Attention 时序基线复现，RMSE 降低 11.8%，撰写 1.2 万字结题报告。', why: '明确项目级别、文献阅读量、代码复现贡献与量化误差下降。', formula: '项目级别与结果 + 文献/实验具体贡献 + 误差/指标提升' },
      { bad: '希望考上贵校研究生后努力学习，按时毕业。', good: '读研规划：研一上学期夯实专业核心课并系统精读课题组近 3 年顶会论文；研一下至研二围绕高效推理方向完成实验创新并冲刺 CCF-B/A 类会议投稿。', why: '具体、可执行、贴合课题组节奏的规划远胜客套表态。', formula: '分阶段时间节点 + 课程/文献/实验/论文产出目标' },
    ],
    tplFaqs: [
      { q: '不同学科有专属考研/保研模板吗？', a: '有！轻记简历 提供电子通信 (fg_154)、经管金融 (fg_155)、医学人文 (fg_156) 考研专版，以及 CS/AI (fg_157)、数统量化 (fg_158)、工科材料 (fg_159)、法学经管 (fg_160) 保研夏令营专版。' },
      { q: '套磁发邮件和线下复试打印用同一份吗？', a: '是的，标准 1 页 A4 矢量 PDF 体积小（<200KB）适合套磁邮件附件，直接双面/单面打印给复试专家组也清晰挺括。' },
      { q: '跨专业考研怎么在模板里突出优势？', a: '在教育背景列出高分专业课或慕课/竞赛，并增加一段「跨学科研究潜力」说明原专业工具（如数学/编程/实验）对目标方向的增益。' },
    ],
    guideFaqs: [
      { q: '考研初试分数不高（擦线进复试），简历上还要写明细吗？', a: '如果单科有高分（如专业课 130+ 或英语 75+）重点标出高分项；如果总分擦线，把初试信息放紧凑，把最大篇幅留给毕设、实践项目与强相关性技能翻盘。' },
      { q: '保研套磁不同导师需要改简历吗？', a: '务必微调最后 3 行的「研究兴趣/读研规划」与项目排序，贴合该导师的研究方向。用大简历母库可 30 秒生成针对不同课题组的专属版本。' },
      { q: '复试简历需要放照片吗？', a: '需要，放一张简洁端正的证件照便于复试考官把人和材料对上号。' },
    ],
    exampleFaqs: [
      { q: '范文里的初试成绩模块可以改成保研绩点吗？', a: '可以，或者直接选用「保研夏令营」专属模板系列，开箱即带排名/论文/竞赛结构。' },
      { q: '能否导出中英双语版本？', a: '可以，在编辑器借助 AI 助手可一键翻译润色为地道英文学术版用于全英文复试。' },
    ],
    related: ['shenbo-xueshu', 'xiaozhao-shixi', 'ai-agent'],
    updated: '2026-12-26',
  },

  {
    slug: 'shenbo-xueshu',
    track: 'academic',
    name: '国内申博与海外 PhD CV',
    nameEn: 'Domestic & Global PhD / Academic CV',
    category: '考研、保研与申博',
    kw: ['申博简历模板', 'PhD CV怎么写', '学术CV范文', 'LaTeX风格学术简历'],
    intro: '申博与教职 Academic CV 遵循「学术证据至上」原则：不再限制 1 页（通常 2–3 页），重点围绕 Education、Publications（区分一作/共一/在投）、Research Experience、Awards/Grants 与 References 构建可独立核验的学术履历。',
    introEn: 'Multi-page academic CVs structured around publications, research impact, fellowships, teaching, and references.',
    audience: '适合国内「申请-考核」制申博、海外 PhD/Postdoc 申请、RA 套磁以及高校青椒教职评定。',
    templates: ['fg_161_cn_phd_cs_2p', 'fg_11_latex_academic', 'fg_13_phd_fellowship', 'fg_162_cn_phd_biomed_2p', 'fg_164_cn_academic_faculty_3p'],
    example: {
      src: 'tpl',
      seed: 'fg_11_latex_academic',
      tpl: 'fg_11_latex_academic',
      title: 'LaTeX 经典学术 CV 范文（PhD / 研究员版）',
      note: '来自 轻记简历「LaTeX 经典海外学术 CV」旗舰模板，无需折腾本地 TeX 编译环境，浏览器直出经典学术衬线排版。',
      points: ['Education + Publications 置于最前，作者名加粗高亮并标注 CCF/JCR 分区与影响因子', 'Research Experience 按课题拆分，清晰写出研究问题、核心创新点与实验验证', '规范列出 Academic Service（审稿人）、Teaching、Grants 与 2–3 位推荐人'],
    },
    sixSecondChecklist: [
      'Publications 规范引用（加粗本人姓名，明确区分 Published / Accepted / Under Review）',
      'Research Interests 精确到 2–3 个细分前沿子方向（与目标 PI 高度对齐）',
      '附 Google Scholar / ORCID / arXiv / 个人学术主页可点击链接',
      '海外英文 PhD CV 严格无照片、无出生日期/性别/婚姻状况',
    ],
    mandatoryFields: ['Education（含导师名与论文题目）', 'Publications（按发表状态分组 + 标注一作/分区）', 'Research Experience（含课题与实验贡献）', 'Google Scholar / GitHub / 推荐人信息'],
    bannedFields: ['把在投或准备中的手稿混入已发表列表', '海外英文 CV 放证件照、年龄或籍贯', '使用互联网营销风大色块模板', '论文引用格式不统一（作者/年份/会议乱序）'],
    highlights: ['浏览器免配置输出地道 LaTeX 学术衬线质感', '2–3 页多页自然分页，配合编辑器目标页数精准控页', '国内申博（申请-考核）与海外全英文 PhD 双套标准兼备', '配套 轻记简历「投递进度追踪」已原生支持「海外·申博学术」模式（套磁 → 材料初审 → PI 面试 → Funding/Offer）'],
    sections: [
      { h: '一、Academic CV 的标准板块顺序', bullets: ['1. Header（姓名、学术邮箱、Google Scholar、GitHub、ORCID、个人主页）', '2. Research Interests（1–2 行精准子方向）', '3. Education（硕博/本科、GPA、导师姓名、学位论文题目）', '4. Publications & Preprints（分 Published / Under Review，加粗本人姓名，注明共一 `*` 或通讯）', '5. Research Experience（实验室、时间、PI、研究问题 → 方法创新 → 核心结果）', '6. Honors & Grants / Teaching & Reviewing Service / Technical Skills / References'] },
      { h: '二、国内「申请-考核」制 vs 海外 PhD 差异', p: ['国内申博常需在头部注明政治面貌、本科/硕士院校层次、外语免试达标情况（如雅思 6.5 / 托福 90 / 六级 550+）及省级以上科研项目参与编号；海外 PhD CV 则严守学术盲审规范，删去一切个人敏感属性，聚焦独立研究潜力。'] },
      { h: '三、在投论文与科研产出如何合规标注', p: ['Under Review / Submitted 论文单独建小节，注明投递期刊/会议简称与 arXiv 链接（如允许公开）；不要把仅有想法未成稿的课题写进 Publications，放入 Research Experience 标注 `Ongoing` 即可。'] },
      { h: '四、学术套磁配套工作流', p: ['在 轻记简历「投递记录」切到「海外·申博学术」模式，逐条记录目标 PI、套磁状态、PI 面试与 Funding 进度，并直接绑定对应版本的学术 CV，告别混乱文件夹。'] },
    ],
    rewrites: [
      { bad: 'Research Assistant in AI Lab, worked on multimodal LLM reasoning and wrote a paper.', good: 'Research Assistant, Multimodal Intelligence Lab (Advisor: Prof. X) — Proposed a token-pruning visual encoder for long-video MLLMs; improved Video-MME accuracy by +4.8% while cutting FLOPs by 37% (1st author, accepted at CVPR 2026).', why: 'Replace generic duties with exact method, benchmark name, quantitative gain, and venue acceptance.', formula: 'Role & Advisor + Specific Method + Benchmark Uplift & Efficiency + Publication Status' },
      { bad: '发表了 2 篇 SCI 论文，参与导师国家自然科学基金项目。', good: '独立负责国家自然科学基金面上项目（No. 6237XXXX）核心子课题，提出跨尺度特征融合框架，在 3 个公开基准上 SOTA 提升 2.1%–3.8%；以第一作者在 IEEE TPAMI（JCR Q1, IF 20.8）发表论文 1 篇。', why: '补齐基金类型/编号、技术贡献、实验基准与期刊分区/影响因子，学术可信度拉满。', formula: '基金/课题归属 + 核心创新 + 公开基准指标 + 作者位次与期刊分区' },
    ],
    tplFaqs: [
      { q: '不懂 LaTeX 也能做出 LaTeX 风格的学术 CV 吗？', a: '可以！「LaTeX 经典海外学术 CV」(fg_11_latex_academic) 与「海外博士与奖学金申请」(fg_13_phd_fellowship) 在浏览器用纯 Markdown 或表单即可直接渲染经典衬线学术排版，零编译报错。' },
      { q: '国内申博有按学科分的双页模板吗？', a: '有，已覆盖 CS/AI (fg_161)、生物医学 (fg_162)、经管社科 (fg_163) 国内申博双页版，以及高校教职/博后三页版 (fg_164 / fg_165)。' },
      { q: '海外 PhD CV 怎么切换 US Letter 纸张？', a: '在编辑器右侧「纸张规格」一键切换 US Letter (216×279mm)，并开启「欧美无照片模式」。' },
    ],
    guideFaqs: [
      { q: '申博 CV 写 2 页还是 3 页更好？', a: '硕士申博通常 2 页最饱满得体；若论文/基金/教学经历超过 8 项，自然延展至 3 页即可，切忌为了塞进 1 页把字号缩到 9px。' },
      { q: '推荐人（References）一定要在 CV 里写全邮箱吗？', a: '提前征得推荐人同意后列出 2–3 位教授的姓名、职称、单位与官方机构邮箱；暂未确认时可写 `Available upon request`。' },
      { q: '如何同时准备国内申博和海外 PhD 两份 CV？', a: '在 轻记简历 大简历母库维护全量论文与课题，分别派生「国内中文申博 2 页版」和「海外全英文 LaTeX 版」，新增一篇论文两处同步复用。' },
    ],
    exampleFaqs: [
      { q: '英文学术 CV 的论文列表怎么加粗自己的名字？', a: '在 Markdown 中用 `**Your Name**` 包裹即可自动加粗，导出矢量 PDF 完整保留。' },
      { q: '能直接导出高清无水印 PDF 提交网申系统吗？', a: '可以，浏览器矢量打印与云端高清 PDF 均支持标准可选文本与可点击超链接。' },
    ],
    related: ['kaoyan-baoyan', 'ai-agent', 'haiwai-qiuzhi'],
    updated: '2026-12-26',
  },

  // ---- Track 5: 运营、转行与高管 ----
  {
    slug: 'xinmeiti-yunying',
    track: 'ops-pivot',
    name: '新媒体与增长运营',
    nameEn: 'Social Media & Growth Operations',
    category: '运营、转行与高管',
    kw: ['新媒体运营简历模板', '新媒体运营简历怎么写', '运营简历范文', '小红书抖音运营简历'],
    intro: '新媒体与增长运营简历要用硬数据讲清可复制的方法论：平台体量、涨粉速度、互动率、获客成本（CAC）、留存与转化 ROI。同样写运营账号，有数据闭环和没数据是两个档次。',
    introEn: 'Prove repeatable growth systems with audience scale, engagement uplift, acquisition cost, and conversion ROI.',
    audience: '适合公众号、小红书、抖音、B 站、视频号的内容运营、用户增长、私域及电商运营求职者。',
    templates: ['fg_110_cn_social_media_ops', 'fg_33_cn_ops_marketing', 'fg_44_cn_media_pr', 'fg_111_cn_ecommerce_ops', 'fg_112_cn_private_domain_ops'],
    example: {
      src: 'tpl',
      seed: 'fg_110_cn_social_media_ops',
      tpl: 'fg_110_cn_social_media_ops',
      title: '新媒体内容与爆款运营简历范文',
      note: '来自 轻记简历「小红书 / 抖音新媒体内容运营」旗舰模板，单栏高清晰视觉层次，可直接套用修改。',
      points: ['每段经历标明平台、粉丝体量前后对比与代表作数据', '将 1–2 个爆款或大型活动单独写成方法论复盘案例', '头部附上在线作品集链接，让面试官直达爆款笔记/视频'],
    },
    sixSecondChecklist: [
      '主攻平台（小红书/抖音/公众号/私域）与操盘账号体量首屏可见',
      '每段经历至少 2 个硬指标：涨粉、阅读/播放、互动率、线索数或 GMV/ROI',
      '体现可复用 SOP（选题库、A/B 封面测试、投放优化）而非撞大运',
      '附在线作品集链接（飞书/Notion/主页），且简历自身排版审美在线',
    ],
    mandatoryFields: ['主攻平台与账号规模（前→后）', '内容/活动/投放可复用动作', '流量转化与 ROI 商业指标', '在线作品集或代表账号链接'],
    bannedFields: ['「负责日常发文与社群维护」零数据描述', '「网感极强、脑洞大、热爱新媒体」空洞形容', '混淆曝光量、阅读量与成交口径', '没有作品集链接且排版粗糙凌乱'],
    highlights: ['把核心数据亮点前置，前 10 秒抓住运营总监眼球', '同时写「流量数据」与「商业转化数据（线索/成交/成本）」', '工具链覆盖内容制作（剪映/PS）+ 数据工具（新榜/蝉妈妈/千川）', '个人自媒体或校园号有增长方法论同样值得写'],
    sections: [
      { h: '一、经历拆解公式：平台体量 + 策略 SOP + 流量与商业结果', bullets: ['平台与体量：品牌小红书企业号（粉丝 1.2 万 → 6.5 万）+ 3 个垂类矩阵号', '策略 SOP：搭建 4 类爆文选题库、周更 5 篇节奏、封面标题 A/B 测试与 KOC 铺量机制', '流量结果：4 个月产出 10 篇万赞笔记，单篇最高互动 2.1 万，自然流量占比达 74%', '商业结果：通过评论区置顶与店铺承接，导流天猫旗舰店成交占比达 18%，ROI 3.8'] },
      { h: '二、没有 10w+ 爆款怎么写才不露怯？', p: ['用「相对增长率」和「成本效率」证明方法论：如「单篇平均阅读提升 2.6 倍」「单粉获取成本压低至 0.9 元（行业均值 3 元）」「私域社群 30 日复购率提高 9pp」，面试官非常认可懂算账的运营。'] },
      { h: '三、作品集怎么挂最加分', p: ['把 5–8 个代表作按「背景 → 选题切入 → 数据截图 → 复盘」整理成在线飞书/Notion 文档，用短链接写在简历信息栏（PDF 导出后可直接点击）。'] },
      { h: '四、常见扣分项与口径核查', bullets: ['混淆阅读量、曝光量与点击率，面试一追问口径立刻露馅', '只写「涨粉 5 万」不交代账号起点、周期与投放预算', '运营简历自身排版粗糙、字体错乱或漏掉线上主页链接'] },
    ],
    rewrites: [
      { bad: '负责公司公众号日常运营，定时排版发文，维护粉丝互动。', good: '独立操盘公司公众号（粉丝 6 万 → 11 万）：搭建热点选题库与周更 SOP，平均打开率 4.2% → 9.8%，产出 10w+ 爆文 2 篇，累计带来 B 端表单线索 1,400+ 条。', why: '补充粉丝净增、打开率翻倍与最终线索转化，体现商业价值。', formula: '账号规模变化 + SOP 方法 + 流量指标 + 商业线索/营收' },
      { bad: '策划过多次线上促销活动，反响很好。', good: '主导「开学季打卡」UGC 增长活动：联动 12 位中腰部 KOC 冷启动 + 裂变海报机制，总曝光 860 万、收集 UGC 3,200 条，涨粉成本 0.9 元/粉（较历史投放降低 64%）。', why: '交代冷启动手段、参与规模与显著低于均值的获客成本。', formula: '活动机制与资源联动 + 曝光/UGC 规模 + 成本降幅' },
      { bad: '熟悉小红书运营，会用剪映和秀米。', good: '全链路运营工具：新榜/蝉妈妈/灰豚竞品监测、巨量千川/聚光投放调优、剪映/PS 视觉剪辑，具备从 0 起号到千川放量的完整复盘经验。', why: '把零散软件名升级为「监测 + 投放 + 制作 + 复盘」闭环能力。', formula: '监测/投放/制作工具分组 + 完整业务闭环经验' },
    ],
    tplFaqs: [
      { q: '新媒体运营简历可以用带适度点缀色的模板吗？', a: '可以，推荐「小红书 / 抖音新媒体内容运营」(fg_110_cn_social_media_ops) 与「用户增长与全域运营 Pro」(fg_33_cn_ops_marketing)，在保持单栏 ATS 可解析的前提下拥有出色视觉节奏。' },
      { q: '电商运营和私域运营有专门模板吗？', a: '有，已内置「电商/直播运营」(fg_111_cn_ecommerce_ops) 与「私域与会员增长运营」(fg_112_cn_private_domain_ops)。' },
      { q: '简历里的在线作品集链接导出后能点吗？', a: '能，使用 Markdown 链接或直接填入信息栏，矢量 PDF 保留完整超链接。' },
    ],
    guideFaqs: [
      { q: '个人运营的小号只有 3,000 粉值得写吗？', a: '非常值得，前提是写出起号定位、变现/互动数据和复盘迭代过程，说明你能跑通 0→1。' },
      { q: '运营简历要放照片吗？', a: '视岗位而定：品牌/出镜主播/公关建议放形象照，纯数据增长/策略运营可不放。' },
      { q: '图文运营和短视频运营简历怎么区分？', a: '分别在大简历母库派生分支：图文突出选题/阅读/留资，短视频突出脚本/完播率/播放量与千川 ROI。' },
    ],
    exampleFaqs: [
      { q: '范文可以直接改配色吗？', a: '可以，编辑器右侧提供精选高级色板与自定义 2D 色盘，一键更换主题点缀色。' },
      { q: '有没有免费 AI 帮忙润色运营数据表达？', a: '有，在编辑器右侧 AI 助手或大简历母库输入口语经历即可一键转成 STAR 专业表达。' },
    ],
    related: ['shuju-fenxi', 'chanpin-jingli', 'zhuanhang-gaoguan'],
    updated: '2026-12-26',
  },

  {
    slug: 'zhuanhang-gaoguan',
    track: 'ops-pivot',
    name: '跨行转岗与高管 / 独立自由职业',
    nameEn: 'Career Switch, Executive & Freelance',
    category: '运营、转行与高管',
    kw: ['跨行转岗简历怎么写', '高管VP简历模板', '自由职业简历范文', '空窗期简历写法'],
    intro: '非标准履历（跨行转岗、空窗期回归、8 年+ 管理者/高管、自由职业与创业者）切忌套用普通螺丝钉模板：核心是重构叙事主轴——转行者翻译「可迁移能力 + 转型实证」，管理者/高管聚焦「P&L 营收、组织梯队与战略破局」。',
    introEn: 'Reframe non-linear careers: translate transferable skills & proof for pivots; showcase P&L, org scale, and strategy for executives.',
    audience: '适合跨行业转岗、职业空窗重返职场、总监/VP/CTO 高管以及独立顾问/自由职业/联合创始人。',
    templates: ['fg_137_cn_pivot_edu_to_pm', 'fg_139_cn_pivot_eng_to_swe', 'fg_36_cn_executive_onepage', 'fg_143_cn_exec_cto_2p', 'fg_150_cn_founder_saas_bp'],
    example: {
      src: 'tpl',
      seed: 'fg_36_cn_executive_onepage',
      tpl: 'fg_36_cn_executive_onepage',
      title: '企业高管与总监精华简历范文（战略叙事版）',
      note: '来自 轻记简历「企业高管与总监双页精华 Pro」旗舰模板，顶部设「核心管理战绩摘要」，直观展现营收与组织掌舵力。',
      points: ['顶部 3 行 Executive Summary 直击 P&L 体量、团队规模与代表性破局战绩', '按战略结果（营收/利润/人效/关键客户）而非日常琐事展开每段履历', '跨行转岗版则把「转型实战作品 + 目标技能」前置，化被动为主动'],
    },
    sixSecondChecklist: [
      '跨行转岗：首屏顶部直接呈现目标岗位技能 + 1–2 个已落地的转型实战项目/作品',
      '高管/总监：首屏呈现管辖人数、业务营收/利润体量（P&L）与行业级成果',
      '空窗/自由职业：按「独立咨询 / 项目制交付」坦诚结构化呈现客户与成果，不留神秘黑洞',
      '彻底剔除早期 8–10 年前的执行细节，把版面留给近 5 年高杠杆战绩',
    ],
    mandatoryFields: ['清晰的职业定位标题（目标方向）', '高管：团队规模 / 营收利润 / 组织建设', '转行：可迁移业务能力 + 新赛道实战实证', '自由职业：代表客户类型与可验收交付物'],
    bannedFields: ['转行者把旧行业术语原封不动照搬、让目标 HR 看不懂', '高管简历写满底层执行细节（如「写周报、画低保真原型」）', '用造假时间线掩盖空窗期（背调一查即挂）', '超过 2 页仍写满十几年前的初级工作'],
    highlights: ['转行三步翻译法：删掉旧行业黑话 → 抽象通用底层能力 → 补上新方向真实项目实证', '高管双页格局：第一页战略摘要与近 5 年核心战绩，第二页早期晋升路径、董事/行业荣誉与教育', '独立/自由职业用「咨询/工作室主体 + 精选 3 个商业项目」呈现专业契约感', '结合 轻记简历 8 类特殊人群 Playbook（空窗/转行/大龄/创业回归），AI 助手可按策略定向重构'],
    sections: [
      { h: '一、跨行转岗的「能力翻译」法则', bullets: ['教培转产品/运营：把「讲课/续班」翻译为「用户需求拆解、课程产品化设计、家长社群转化与续费率管理」', '传统工科转研发/数据：把「仿真/实验数据处理」翻译为「Python/C++ 工程实现、算法建模与系统稳定性验证」', '销售转客户成功/SaaS 运营：突出「大客户生命周期管理、痛点诊断、续费增购 NRR 与跨部门资源协调」'] },
      { h: '二、总监 / VP / 高管简历的「战略降维」', p: ['减少「我亲手做了什么」，聚焦「我定义了什么战略、搭建了什么组织、拿到了什么商业结果」。每段任期用 1 行标明汇报线（如「向 CEO 汇报，管理 65 人产研团队，负责 1.8 亿 ARR 产品线」），下挂 3–4 条战略级战役。'] },
      { h: '三、空窗期、创业回归与自由职业怎么写得坦荡专业', p: ['千万不要伪造在职时间！若空窗期进行了进修、照护后重返或独立接单，用简短客观的 1 行归类（如「独立产品顾问 / 自由开发者（2024.06 – 2025.10）」），下面只列最硬的 2 个真实交付项目或开源产出。'] },
      { h: '四、常见扣分项与背调红线', bullets: ['时间线随意拉长或隐去关键离职月份，背景调查直接一票否决', '10 年以上高管仍把 2014 年的初级执行工作写满半页', '转行者在简历里只谈情怀与「愿意从零学起」，却拿不出一个新方向的实操案例'] },
    ],
    rewrites: [
      { bad: '之前做 K12 教培班主任 3 年，现在想转行做互联网产品/用户运营，学习能力强。', good: '3 年高客单教育产品服务与用户增长经验：主导 600+ 付费学员生命周期分层运营，搭建试听→转化→续费 SOP 推动续费率由 68% 提升至 86%；自主输出 2 份 SaaS 用户增长拆解报告并落地 1 个独立工具小程序。', why: '彻底剥离「班主任」标签，用生命周期运营、SOP、续费率与新赛道实战作品证明即战力。', formula: '可迁移商业能力 + 旧赛道通用数据 + 新赛道实战作品实证' },
      { bad: '担任技术总监，负责公司研发团队管理、项目排期和系统稳定性。', good: '技术总监（向 CTO 汇报，统管 48 人研发/测试/运维）：重构核心中台与效能度量体系，支持公司年营收 8,000 万 → 2.4 亿 3 倍扩张期间团队零扩张，核心链路 SLA 由 99.85% 升至 99.99%，云成本占比下降 28%。', why: '交代管理规模与汇报线，直接把技术管理锚定在公司营收扩张与利润率上。', formula: '汇报线与管理规模 + 组织/架构战略动作 + 营收承载/SLA/成本收益' },
      { bad: '2024 年离职创业做独立开发，后来项目没做成。', good: '联合创始人 / 独立全栈产品（某效率 SaaS，2024.03–2025.08）：独立完成市场验证、核心架构研发与海外 Stripe 商业化闭环，累计获取自然注册用户 1.4 万、付费转化率 4.2%，沉淀出完整的冷启动与全栈交付经验。', why: '创业结果不等于能力否定，重点展示 0→1 商业闭环、用户规模与复合扛事能力。', formula: '角色与产品范围 + 0→1 端到端闭环 + 真实用户/付费验证数据' },
    ],
    tplFaqs: [
      { q: '跨行转岗有针对性的模板吗？', a: '有，内置「教培转产品」(fg_137)、「运营转数据」(fg_138)、「传统工科转研发」(fg_139)、「销售转客户成功」(fg_140) 等多套专属转岗旗舰模板。' },
      { q: 'VP / CTO / 事业部总经理用单页还是双页？', a: '8 年以上管理者推荐双页模板：「技术副总裁 VP / CTO」(fg_143_cn_exec_cto_2p)、「事业部总经理 / COO」(fg_144_cn_exec_coo_2p) 或「企业高管与总监双页精华 Pro」(fg_36_cn_executive_onepage)。' },
      { q: '在编辑器 AI 助手里可以叠加「空窗/转行/创业回归」策略吗？', a: '可以！打开编辑器 AI 助手顶部的「场景 + 特殊人群」标签，一键勾选即可让 AI 按专业翻译法则改写。' },
    ],
    guideFaqs: [
      { q: '35 岁+ 或 10 年以上经验，简历要不要隐去出生年份？', a: '非体制/国企岗位完全无需写出生年份与年龄，把 10 年前的初级经历合并为一句话，聚焦近 5–7 年核心战绩即可。' },
      { q: '创业失败后回归大厂，面试官最担心什么？', a: '最担心「不服管、心态浮躁、脱离一线」。简历中突出你亲手攻坚的技术/业务硬成果，同时体现团队协作与流程共建意识。' },
      { q: '自由职业接过十几个小单怎么整理？', a: '不要按月流水账罗列，合并为一个主体抬头，精选 3 个最贴合目标岗位的商业项目按 STAR 展开。' },
    ],
    exampleFaqs: [
      { q: '高管双页模板支持自动控页防止溢出到第 3 页吗？', a: '支持，新建时自动绑定目标 2 页，编辑器顶部实时显示页高与溢出毫米数，支持一键微调压回 2 页。' },
      { q: '跨行版式可以一键套用在大简历母库上吗？', a: '可以，在母库「按 JD 派生简历」弹窗中任选上述转岗模板即可自动挑选最相关经历。' },
    ],
    related: ['chanpin-jingli', 'xinmeiti-yunying', 'haiwai-qiuzhi'],
    updated: '2026-12-26',
  },

  // ---- Track 6: 出海与海外求职 ----
  {
    slug: 'haiwai-qiuzhi',
    track: 'global',
    name: '欧美英文 ATS 与日德法海外求职',
    nameEn: 'Global US/UK ATS, Japan & Europe Resumes',
    category: '出海与海外求职',
    kw: ['英文简历模板', '欧美ATS简历怎么写', '日企职务经历书模板', '海外求职简历范文'],
    intro: '出海求职最容易踩「文化规范红线」：欧美（US/UK/CA/AU）严守反歧视盲审（无照片、无年龄/性别/婚姻，US Letter 纸张，强动词 XYZ 公式）；日本区分「履历书（1 页规范表）」与「职务经历书（2 页详述）」；德法外企看重精准语言等级（CEFR）与结构化专业履历。',
    introEn: 'Master regional hiring rules: blind-ATS US Letter English resumes, Japanese Rirekisho/Shokumu-keirekisho, and EU formats.',
    audience: '适合北美/英国/澳洲/新加坡英文求职、国内出海企业英文岗、赴日 IT/商社/制造求职以及德法欧企申请者。',
    templates: ['fg_02_silicon_mono', 'fg_01_ivy_classic', 'fg_06_london_minimal', 'fg_181_ja_shokumu_swe', 'fg_187_ja_rirekisho_shinsotsu', 'fg_196_de_software_eng', 'fg_198_fr_luxury_brand'],
    example: {
      src: 'tpl',
      seed: 'fg_02_silicon_mono',
      tpl: 'fg_02_silicon_mono',
      title: 'Silicon Valley Engineering Resume Sample (ATS US Letter)',
      note: '来自 轻记简历「硅谷极简研发工程师」纯英文旗舰模板，默认 US Letter 无照片单栏结构，100% 适配 Greenhouse / Lever / Workday ATS 解析。',
      points: ['Zero photo, zero age/gender/nationality — 100% compliant with US/UK anti-discrimination screening', 'Every bullet opens with a strong past-tense action verb following Google XYZ formula', 'Strict single-column clean typography that passes Workday / Greenhouse automated parsing'],
    },
    sixSecondChecklist: [
      'US/UK/CA/AU：绝对无照片、无出生日期/性别/婚育/身份证，纸张选 US Letter（英澳欧选 A4）',
      '每条 Bullet 以强动词开头（Architected / Reduced / Scaled / Shipped），绝不写第一人称 `I / My / Responsible for`',
      '严格套用 Google XYZ 公式：`Accomplished [X] as measured by [Y], by doing [Z]`',
      '日企/德企/法企选用对应纯母语旗舰模板（轻记简历已内置纯英/日/韩/德/法 6 语种共 105+ 套海外模板）',
    ],
    mandatoryFields: ['目标国家规范纸张（US Letter vs A4）', '强动词开头 + 量化结果（XYZ 公式）', '工作签证/合法工作状态（海外本地投递按需一行注明）', '纯目标语种专业术语（避免中式直译）'],
    bannedFields: ['欧美简历放个人照片、出生年月、性别、国籍、政治面貌', '英文 Bullet 出现 `I` / `Responsible for` / `Helped with`', '在英文模板里混杂中文标点（，。、）或中文字体', '把国内职位头衔中式直译（如把研发写成 `Code Writer`）'],
    highlights: ['105+ 套纯外语官方旗舰模板（英/日/韩/德/法），字体与间距均按目标语种原生校准', '一键开启「欧美无照片模式」与 US Letter 纸张，从源头杜绝文化踩雷', '日企全套覆盖新卒/中途标准履历书（1 页）与 IT/PM/商社/制造/BrSE 职务经历书（2 页纯日语）', '德企/法企模板内置 CEFR 语言等级与欧洲规范排版'],
    sections: [
      { h: '一、北美 / 英国 / 新加坡英文 ATS 简历铁律', bullets: ['盲审红线：严禁放照片、年龄、性别、婚姻状况、详细家庭住址（只留 `City, State/Country` 即可）', '纸张规格：美国/加拿大用 `US Letter`（8.5×11 in）；英国/欧盟/新加坡/澳洲用 `A4`', '动词与时态：当前在职用一般现在时（`Architect`），过往经历一律过去时（`Architected`），禁用 `I / We / Responsible for`', 'ATS 关键词：把目标 JD 里的核心技术名词与职级词汇自然嵌入 Skills 与 Experience 首行'] },
      { h: '二、赴日求职：履历书（履歴書）vs 职务经历书（職務経歴書）', bullets: ['履歴書（1 页规范表）：固定个人基本项、学历职历年表、资格证书、志望动机，需贴规范西装证件照（推荐模板 `fg_187` / `fg_188`）', '職務経歴書（2 页详述）：突出「職務要約 → 活かせる経験・知識 → 職務経歴（项目背景/担当/成果）→ 自己PR」，技术/商社/BrSE 可直接套用 `fg_181`–`fg_186` 纯日语模板'] },
      { h: '三、德法与欧洲外企简历特点', p: ['德企注重严谨时间线、工程资质与明确语言水平（如 `Deutsch: C1, Englisch: C2`）；法企商科/奢侈品/数据岗重视院校体系（Grande École/Master）、跨文化项目与简洁优雅的版面层级（推荐 `fg_195`–`fg_200`）。'] },
      { h: '四、跨语种投递与 ATS 排雷清单', bullets: ['英文 PDF 文件名严禁出现中文与空格，使用 `FirstName_LastName_Role_Resume.pdf`', '彻底清除中式标点（，。；（））与中文字体回退，确保纯目标语种版面渲染', '使用 轻记简历 大简历母库维护中文母本，派生海外英文/日文分支时自动切换 US Letter 与无照片规则'] },
    ],
    rewrites: [
      { bad: 'I was responsible for backend API development and helped improve database performance.', good: 'Re-architected high-traffic checkout APIs in Go and PostgreSQL, cutting P99 latency by 62% (410ms → 155ms) and supporting $18M peak holiday GMV with 99.99% uptime.', why: 'Drops passive "I was responsible for", opens with a strong action verb, and applies Google XYZ quantification.', formula: 'Strong Action Verb + Technical Scope + Quantified Uplift (Before → After) + Business Scale' },
      { bad: 'Responsible for managing social media accounts and increasing followers.', good: 'Scaled B2B LinkedIn & YouTube organic pipeline from 8K to 42K subscribers in 9 months, generating 640+ SQLs at 54% lower CAC than paid search.', why: 'Translates vanity follower work into Western B2B pipeline metrics (SQLs & CAC).', formula: 'Verb + Channel Growth (Before → After + Timeframe) + Pipeline / CAC Metric' },
      { bad: '在日企项目里做过对日开发和沟通协调，日语 N1。', good: '日系金融基幹システム刷新案件にて BrSE を担当（日本語 JLPT N1）：要件定義から結合テストまでオフショア 12 名を牽引し、重大障害ゼロ・納期遵守率 100% で本番移行を完遂。', why: '符合日本职务经历书书面敬语体与工程交付零重大故障的审阅偏好。', formula: '案件背景・役割（資格） + 担当工程・体制規模 + 品質/納期成果' },
    ],
    tplFaqs: [
      { q: '欧美简历一键怎么切 US Letter 和无照片？', a: '所有北美模板（如 fg_01 / fg_02 / fg_05）默认即为 US Letter 且隐藏头像；任何其他模板也可在编辑器右侧 1 秒切换纸张并开启「欧美无照片模式」。' },
      { q: '日企、韩企、德企、法企都有纯外语示例模板吗？', a: '全部都有！模板中心按语言筛选「日本語 / 한국어 / Deutsch / Français / English」即可看到全套 105+ 海外纯外语旗舰模板。' },
      { q: '导出英文 PDF 能通过 Greenhouse / Workday 解析吗？', a: '可以，全部采用标准单栏真文本矢量 PDF，实测主流海外 ATS 抽取准确无乱码。' },
    ],
    guideFaqs: [
      { q: '国内同学把中文经历直接机翻成英文投外企行不行？', a: '不行，中式直译和缺少动词量化很容易秒拒。建议先存入中文大简历母库，再在「派生分支」中让 AI 按 Google XYZ 英文专业表达重构。' },
      { q: '海外英文简历 1 页还是 2 页？', a: '北美行业界 0–8 年经验严格 1 页 US Letter；Staff+/VP 高管或学术 PhD CV 可自然写 2 页。' },
      { q: '投海外岗位需要写签证状态吗？', a: '如果你已具备目标国合法工作许可（如 US Citizen / OPT / UK Skilled Worker / 日本技人国），在头部用 3–5 个词简短注明能显著提升 HR 约面率。' },
    ],
    exampleFaqs: [
      { q: 'Can I edit this Silicon Valley template directly in English?', a: 'Yes! Switch NoteCV UI to EN on the top bar and click "Use Template" to edit in full English workspace mode.' },
      { q: 'Are Japanese Rirekisho and Shokumu-keirekisho both included?', a: 'Yes — fg_187/188 provide 1-page Rirekisho and fg_181–186 provide 2-page Shokumu-keirekisho in pure Japanese.' },
    ],
    related: ['shenbo-xueshu', 'qianduan', 'zhuanhang-gaoguan'],
    updated: '2026-12-26',
  },

  // ---- 6 New CN Flagship Guides ----
  {
    slug: 'jinrong-cpa',
    lang: 'zh',
    track: 'public',
    name: '金融投行与财会 CPA',
    nameEn: 'Investment Banking, Finance & CPA Audit',
    category: '体制、国企与持证',
    kw: ['投行简历模板', 'CPA财会简历怎么写', '四大审计简历范文', '财务BP简历'],
    intro: '金融投行、券商行研、四大审计与企业财务 BP 的简历铁律是「极致克制的黑白/深蓝单栏 + 交易/审计项目清单 + 硬核持证进度」。审阅者用 6 秒扫两样东西：参与过什么体量的项目（Deal Size / 营收规模）以及 CPA / CFA / 司考通过科目。',
    introEn: 'Lead with deal size, audit/FP&A ownership, DCF/LBO modeling skills, and exact CPA/CFA exam progress.',
    audience: '适合券商投行/行研、PE/VC、四大审计/税务咨询、企业财务 BP 与总账/合并报表方向求职者。',
    templates: ['fg_31_cn_finance_ib', 'fg_42_cn_accounting_cpa', 'fg_131_cn_cpa_manager', 'fg_97_cn_corp_finance', 'fg_98_cn_tax_advisory', 'fg_249_cn_double_rule_finance'],
    example: {
      src: 'tpl',
      seed: 'fg_31_cn_finance_ib',
      tpl: 'fg_31_cn_finance_ib',
      title: '金融投行与 CPA 财会简历范文（Deal List 标准版）',
      note: '来自轻记简历「投行金融与并购分析专版」官方旗舰模板，严格遵循单页极简金融格式，突出项目交易规模与 CPA 持证科目。',
      points: ['资质证书精确写明 CPA 通过科目（如「CPA 专业阶段 5/6：会计、审计、财管、税法、经济法」）与 CFA Level', '投行/PE/行研按 Selected Transaction / Research 写法列出标的行业、交易规模与个人底稿/估值贡献', '四大审计与企业财务突出合并报表主体数、审计调整金额、税负优化与资金周转效率'],
    },
    sixSecondChecklist: [
      'CPA / CFA / ACCA / 法律职业资格通过状态与科目精确到具体科目名，首屏一眼可见',
      '每段项目写明标的/客户行业、营收或交易规模（如 12 亿 IPO / 45 亿并购 / 30 家子公司合并）',
      '明确列示金融与财务工具：Wind / Choice / Bloomberg、三表估值 DCF / Comps、SAP / Oracle / 用友',
      '严格单栏黑白或经典深蓝细线排版，100% 禁绝花哨图标、技能进度条与大块彩色背景',
    ],
    mandatoryFields: ['CPA/CFA/中级/税务师精确通过科目', '交易规模或服务企业营收/主体体量', '核心底稿、估值建模或内控/税务成果', 'Wind/Bloomberg/SAP/Excel 建模熟练度'],
    bannedFields: ['只写「正在备考 CPA」却不敢注明已通过科目数', '「协助团队整理底稿与做 PPT」零项目量级描述', '在未脱敏情况下泄露未公开上市/并购客户真实名称', '使用双栏彩色创意模板破坏金融行业专业信任感'],
    highlights: ['未公开项目采用规范行业脱敏称谓（如「某头部新能源电池科创板 IPO，募资 18 亿元」）', '投行/行研突出独立估值模型、行研深度报告篇数与路演反馈', '四大/企业财务突出关键科目审计风险识别、月结提速天数与税务筹划节税额', '1–5 年经验严守 1 页紧凑满页密度，数字对齐使用等宽数字排版'],
    sections: [
      { h: '一、金融投行 vs 四大审计 vs 企业财务 BP 指标语言', bullets: ['券商投行 / PE / 行研：项目交易规模（Deal Size）、估值倍数（P/E、EV/EBITDA）、独立覆盖标的数、深度报告字数与核心底稿模块', '四大审计 / 税务：客户行业与营收规模、负责的核心循环（收入/存货/长期股权投资）、识别错报与审计调整金额、带队助理人数', '企业财务 BP / FP&A：支持业务线营收体量、月结周期缩短天数、预算偏差率收窄、税筹/资金成本节省金额'] },
      { h: '二、未公开交易与客户信息的合规脱敏写法', p: ['严禁在简历中披露保密协议（NDA）内的未公告客户全称。规范写法为「某华东汽车零部件龙头主板 IPO（年营收 24 亿元）」「某医疗器械跨境并购项目（交易对价 8.5 亿元）」，既守住职业底线，又完整展示项目含金量。'] },
      { h: '三、CPA / CFA / 英语证书的精准表达', p: ['不要笼统写「熟悉财税准则」，直接写成「CPA 专业阶段通过 5 科（会计、财管、审计、税法、经济法，预计 2026 年全科通过）；CFA Level II Candidate；英语雅思 7.5，可独立审阅英文年报与 IFRS 准则」。'] },
      { h: '四、常见扣分项与数字细节红线', bullets: ['全篇金额单位混用（前文写「5000万」，后文写「0.5亿」），金融面试官极度在意数字口径统一', '只罗列「负责凭证录入、开票、报税」基层流水账，未体现业财分析或风险控制意识', '标点与日期对齐粗糙，小数位不统一，直接暴露财务严谨度不足'] },
    ],
    rewrites: [
      { bad: '在券商投行部实习，参与了 IPO 项目，帮忙整理底稿和查资料。', good: '某科创板半导体材料 IPO 项目（拟募资 15 亿元）：独立核查前五大客户收入穿行测试与 3 年毛利率波动，搭建可比公司 Comps 与 DCF 敏感性模型，撰写招股书「业务与技术」章节 2.8 万字并通过内核初审。', why: '交代项目体量、具体核查底稿（收入穿行/毛利）、估值模型与招股书过审节点。', formula: '脱敏项目体量 + 核心底稿/建模职责 + 可核验交付与里程碑' },
      { bad: '在四大做审计，负责多个项目的年报审计工作，认真负责。', good: 'A 股制造业及 TMT 集团年审（覆盖 14 家合并主体、总资产 68 亿元）：主导收入确认与应收账款预期信用损失（ECL）循环，识别跨期收入调整 1,420 万元，带队 3 名新员提前 4 天完成底稿归档。', why: '明确合并主体数、资产规模、关键高风险循环、审计调整金额与带队效率。', formula: '合并体量 + 核心审计循环 + 风险识别/调整金额 + 团队交付' },
      { bad: '负责公司费用审核和月度财务分析，支持业务部门降本。', good: '华东区零售业务财务 BP（支撑年营收 6.2 亿元）：搭建门店单店 UE 盈利模型与周度库存周转预警，推动 11 家亏损门店租金重谈与 SKU 淘汰，年度综合毛利率提升 2.3pp，月结出表周期由 T+8 压缩至 T+4。', why: '从记账会计跃升为懂 UE 模型、能推动业务改善毛利的现代财务 BP。', formula: '支撑业务体量 + 财务模型/机制 + 毛利/降本与结账效率结果' },
    ],
    tplFaqs: [
      { q: '券商投行、四大审计与企业财务分别推荐哪套模板？', a: '券商投行/PE 推荐「投行金融与并购分析专版」(fg_31_cn_finance_ib) 或「双细线经典象牙白金融法务」(fg_249_cn_double_rule_finance)；四大与 CPA 审计推荐 (fg_42_cn_accounting_cpa / fg_131_cn_cpa_manager)。' },
      { q: '金融简历要不要放证件照？', a: '内资券商、银行与央企财务通常放素雅正装证件照；外资投行（BB/EB）与美元基金英文简历严格不放照片，可在轻记简历一键切至「无照片模式」。' },
      { q: '支持同时准备中英文两份投行简历吗？', a: '支持，在轻记简历「大简历母库」维护全量 Deal List，分别派生中文单页版与英文 WSO 风格 US Letter 版。' },
    ],
    guideFaqs: [
      { q: 'CPA 只过了 2–3 科要不要写进简历？', a: '一定要写！尤其通过了《会计》《审计》或《财管》硬核科目时，明确写出已过科目名比只写「在考」通过率高得多。' },
      { q: '传统总账会计想转财务 BP 怎么改简历？', a: '弱化日常做账开票，重点提炼你做过的成本归集、预算差异分析、合同税务评审与 ERP 自动化提效案例。' },
      { q: '金融实习经历很多，1 页装不下怎么办？', a: '严格保留最贴合目标方向的 3–4 段经历，早期水实习压缩为 1 行或删除，切忌为了塞进所有实习把字号压到难以阅读。' },
    ],
    exampleFaqs: [
      { q: '范文里的交易规模可以直接留着用吗？', a: '不可以，务必替换为你真实参与过的脱敏项目体量与个人底稿职责。' },
      { q: '导出 PDF 时数字和表格线会错位吗？', a: '不会，轻记简历输出标准矢量 PDF，等宽数字与细线边框在打印和电脑审阅时都清晰齐整。' },
    ],
    related: ['gongwuyuan-guoqi', 'lvshi-fawu', 'shuju-fenxi'],
    updated: '2026-12-28',
  },

  {
    slug: 'xinpian-gongke',
    lang: 'zh',
    track: 'tech',
    name: '芯片硬件与新能源制造工科',
    nameEn: 'Semiconductor IC, Hardware & EV Manufacturing',
    category: '技术、数据与产品',
    kw: ['芯片IC简历模板', '硬件工程师简历怎么写', '新能源三电简历范文', '嵌入式FPGA简历'],
    intro: '芯片半导体（数字 IC/模拟/验证/封装）、嵌入式硬件与新能源智能制造简历最忌互联网空泛话术：技术负责人看的是工艺节点（nm）、EDA/仿真工具链、流片/量产验证指标（PPA、良率、EMC/安规通过率）与实打实的故障根因闭环。',
    introEn: 'Focus on process nodes, EDA/CAD toolchains, PPA/yield targets, tape-out/SOP milestones, and root-cause debug.',
    audience: '适合数字/模拟 IC 设计与验证、FPGA/嵌入式硬件、新能源三电/智驾、机械自动化与精益制造工程师。',
    templates: ['fg_67_cn_digital_ic', 'fg_38_cn_electrical_ic', 'fg_68_cn_analog_fpga', 'fg_75_cn_ev_automotive', 'fg_37_cn_mechanical_eng', 'fg_92_cn_campus_ic_grad'],
    example: {
      src: 'tpl',
      seed: 'fg_67_cn_digital_ic',
      tpl: 'fg_67_cn_digital_ic',
      title: '芯片半导体与硬件研发工程师简历范文',
      note: '来自轻记简历「数字 IC 设计与验证工程师」旗舰模板，专为硬核工科校准：EDA 工具链、工艺节点、PPA 指标与流片里程碑一目了然。',
      points: ['技能清单严格按「HDL/语言 → EDA/仿真工具 → 协议与总线 → 测试仪器」分组', '每段项目明确交代工艺节点/芯片平台、主频/功耗/面积（PPA）或量产良率与成本结果', '专利、流片经历与实验室测试台架（示波器/逻辑分析仪/EMC）完整呈现'],
    },
    sixSecondChecklist: [
      '细分工种（数字前端/验证/模拟/PCB 硬件/三电 BMS/结构）与核心工具链首屏可见',
      '项目包含硬核工程参数：工艺节点（如 28nm/7nm）、主频、功耗、覆盖率、EMC/ESD 或量产良率',
      '明确项目交付阶段：仿真验证、FPGA 原型、MPW 流片成功还是量产 SOP 交付',
      '展示真实硬件/硅后排障或降本（BOM 成本降幅、单板良率提升）案例',
    ],
    mandatoryFields: ['EDA/CAD/嵌入式工具链与总线协议', '工艺节点/主控平台与硬核 PPA/电气指标', '流片、认证（AEC-Q/CE/EMC）或量产节点', '发明专利或代表工程项目实测数据'],
    bannedFields: ['把课程实验照搬写得像量产芯片却说不清时序收敛细节', '只列 15 个协议缩写（PCIe/AXI/SPI/CAN）却无应用场景', '缺乏具体频率、功耗、温升、BOM 成本等工程参数', '使用装饰感过重的设计师花哨排版'],
    highlights: ['芯片岗聚焦 PPA（Performance / Power / Area）、UVM 覆盖率、时序违例修复与流片回片调试', '硬件/PCB 岗聚焦原理图/高速 Layout 层数、SI/PI 仿真、EMC 摸底整改与 BOM 降本', '新能源/制造岗聚焦车规级标准（ISO 26262 / IATF 16949）、DFMEA、良率与产线节拍提升', '应届硕博把实验室流片、FPGA 原型验证、全国电赛/集创赛实测波形结果写实'],
    sections: [
      { h: '一、硬科技工科技能清单怎么写才内行', bullets: ['数字 IC / FPGA：SystemVerilog / Verilog、UVM 验证方法学、VCS / Verdi / DC / PT / Innovus、AXI4 / PCIe / DDR 协议', '嵌入式与硬件：STM32 / ARM / FreeRTOS / Linux 驱动、Cadence Allegro / Altium 12 层高速 PCB、示波器 / 频谱仪 / 热成像调试', '新能源与机械制造：BMS / 电机电控、CANoe / Simulink、SolidWorks / ANSYS 热力学仿真、IATF 16949 / 8D 质量闭环'] },
      { h: '二、用「工程规格 + 约束难题 + 实测闭环」写项目', p: ['工科面试官最怕「纸上谈兵」。每段核心项目务必交代：① 设计规格（如 12nm 工艺、主频 1.2GHz、工作温度 -40~125℃）；② 遇到的真实瓶颈（跨时钟域 CDC、时序 setup 违例、辐射发射 300MHz 超标）；③ 整改方案与回片/量产实测达标数据。'] },
      { h: '三、量产经验、专利与认证如何加分', bullets: ['写明量产规模：如「支持年出货 40 万台车载域控制器量产，产线直通率 FPY 由 94.2% 提升至 98.7%」', '发明专利注明状态（已授权 / 实审中）与第一/第二发明人顺位，不夸大', '车规/工规认证（AEC-Q100、ISO 26262 ASIL-B/D、3C/CE/FCC）单独标出'] },
      { h: '四、常见扣分项', bullets: ['把团队整颗 SoC 的指标当成个人全部产出，没有划清自己负责的 Sub-system 模块边界', '只写「熟悉示波器、万用表」基础操作，不写具体定位过什么电源纹波或信号完整性缺陷', '简历动辄 3 页贴满软件列表和课程表，核心工程项目反而一笔带过'] },
    ],
    rewrites: [
      { bad: '负责芯片数字前端 RTL 设计，配合验证和后端完成流片。', good: '负责 12nm 车规 SoC 视频 ISP 缩放与 DMA 子模块 RTL 设计（SystemVerilog）：通过流水线重定时与乒乓 SRAM 架构优化，在 800MHz 频率下完成零 Setup/Hold 违例收敛，面积缩减 14%，MPW 一次流片点亮。', why: '补齐工艺节点、具体子模块、微架构优化手法、PPA 收益与一次流片结果。', formula: '工艺与负责子模块 + 微架构/时序方案 + PPA 量化收益 + 流片节点' },
      { bad: '负责新能源车载控制器硬件电路设计和 EMC 测试整改。', good: '主导 800V 平台车载 OBC 10 层高速控制板硬件设计（Allegro）：通过电源平面分割、共模电感选型与回流路径优化，EMC 辐射发射一次性通过 CISPR 25 Class 3，同时完成国产主控替代使单板 BOM 成本降低 18%。', why: '给出电压平台、层数、具体 EMC 整改手段、通过标准等级与 BOM 降本数据。', formula: '硬件平台规格 + 关键电路/EMC 整改 + 认证标准 + BOM 降本' },
      { bad: '研究生期间用 FPGA 做过加速卡实验，性能提升明显。', good: '基于 Xilinx ZCU102 FPGA 实现稀疏矩阵乘法加速器（Verilog + AXI-Stream）：采用片上 BRAM 分块缓存与 16 路并行脉动阵列，在 200MHz 时钟下吞吐达 6.4 GOPS，能效较嵌入式 CPU 提升 11.5×，获全国集创赛国家一等奖。', why: '具体到芯片型号、架构设计、时钟与实测算力能效比，校招瞬间脱颖而出。', formula: '硬件平台 + 架构并行策略 + 实测吞吐/能效对比 + 权威奖项' },
    ],
    tplFaqs: [
      { q: '数字 IC、模拟/FPGA、新能源汽车和机械制造分别选哪套模板？', a: '数字 IC 推荐 (fg_67_cn_digital_ic)，模拟/FPGA 推荐 (fg_68_cn_analog_fpga)，硬件电路推荐 (fg_38_cn_electrical_ic)，新能源三电推荐 (fg_75_cn_ev_automotive)，机械智造推荐 (fg_37_cn_mechanical_eng)。' },
      { q: '工科硕士校招没有大厂实习，选哪套模板？', a: '推荐「校招芯片微电子硕士」(fg_92_cn_campus_ic_grad) 或「校招机械/新能源工科」(fg_93_cn_campus_mech_grad)，把课题流片与工程实验置于第一屏。' },
      { q: '简历里需要贴示波器波形或 PCB 截图吗？', a: '不需要塞进简历正文，把实测截图、架构框图与波形对比整理成 PDF 作品附件或在线文档链接放在头部即可。' },
    ],
    guideFaqs: [
      { q: '传统制造业/汽车零部件工程师想转新能源大厂怎么突出优势？', a: '重点强调你在车规级质量体系（APQP/PPAP/DFMEA/8D）、量产导入与 BOM 降本上的硬经验，这是新势力极度稀缺的落地能力。' },
      { q: '芯片岗简历写 1 页还是 2 页？', a: '校招与 1–3 年研发严守 1 页；5 年以上负责过多颗流片芯片与专利的资深专家可用 2 页。' },
      { q: '项目涉及公司保密参数（如内部代号或未发布芯片）怎么写？', a: '隐藏具体商业代号与敏感工艺细节，用「某 7nm 端侧 AI SoC」「某 800V SiC 电驱平台」等通用行业描述加相对降幅百分比（如功耗降低 19%）即可。' },
    ],
    exampleFaqs: [
      { q: '范文里的 EDA 工具列表怎么根据自己方向修改？', a: '进入编辑器后只保留你真实跑过完整流程的工具，并按「设计 / 验证 / 物理实现 / 仪器」4 行分组，避免堆砌未用过的软件。' },
      { q: '支持同时导出英文版投递外资半导体（TI/NVIDIA/Infineon）吗？', a: '支持，在轻记简历大简历母库维护中文底稿，派生英文分支并套用纯英文无照片 ATS 模板即可。' },
    ],
    related: ['java-houduan', 'ai-agent', 'xiaozhao-shixi'],
    updated: '2026-12-28',
  },

  {
    slug: 'ui-sheji',
    lang: 'zh',
    track: 'ops-pivot',
    name: 'UI/UX 与创意视觉设计',
    nameEn: 'UI/UX & Creative Visual Design',
    category: '运营、转行与高管',
    kw: ['UI设计师简历模板', 'UX交互设计简历怎么写', '视觉设计简历范文', '设计师作品集简历'],
    intro: '设计师简历本身就是你的第一份排版作品，但千万别把简历做成「难以解析的海报」。设计总监用 6 秒先看两点：作品集链接是否一键直达、以及简历自身的栅格留白、字级克制与业务转化意识（而不只是「把界面画好看」）。',
    introEn: 'Treat your resume as a disciplined typography artifact: prominent portfolio link, design systems, and measurable UX uplift.',
    audience: '适合 UI/UX 交互设计师、体验设计专家、设计系统负责人、品牌视觉与电商/三维设计师。',
    templates: ['fg_32_cn_design_studio', 'fg_204_cn_sidebar_tint_design', 'fg_247_cn_diagonal_modern_ux', 'fg_102_cn_brand_visual', 'fg_103_cn_graphic_design'],
    example: {
      src: 'tpl',
      seed: 'fg_32_cn_design_studio',
      tpl: 'fg_32_cn_design_studio',
      title: 'UI/UX 与体验设计师简历范文（设计系统与增长版）',
      note: '来自轻记简历「UI/UX 体验设计工作室 Pro」旗舰模板，保留极佳留白节奏与可选中真文本层，兼顾审美与大厂网申解析。',
      points: ['头部醒目放置在线作品集链接（站酷 / Behance / Figma / 个人域名）并标注访问密码（如有）', '经历围绕「用户体验问题 → 设计系统/交互重构 → 可验证转化/研发提效指标」展开', '严禁放「Figma 90% / PS 85%」无意义进度条，用具体交付能力（Token 体系/动效/可用性测试）替代'],
    },
    sixSecondChecklist: [
      '在线作品集短链接放在姓名下方最显眼位置，且导出 PDF 后可直接点击跳转',
      '版面留白均衡、最多 1 个主点缀色、字号层级不超过 3 级（简历即排版功底证明）',
      '每段设计经历绑定至少 1 项业务/体验指标（任务完成率、点击转化、NPS 或走查还原效率）',
      '无技能进度条/五角星打分，无把整份简历导出成一张 20MB 模糊大图的行为',
    ],
    mandatoryFields: ['可点击在线作品集链接（含访问密码提示）', '负责产品形态与设计系统/Token 建设', '用户研究与改版后的体验/商业指标', 'Figma/设计工程化/AIGC 辅助工作流'],
    bannedFields: ['用「PS 85%、Figma 90%」百分比条或圆点打分', '把整页简历导成纯图片导致网申系统完全抽不出文字', '堆砌 4 种以上高饱和配色或艺术花体字', '只写「完成 30 个页面视觉稿」却不提改版解决了什么问题'],
    highlights: ['区分「执行美工」与「体验设计师」的关键：写出用户调研洞察、方案对比取舍与上线数据验证', '设计系统（Design System）写清组件数、Token 规范、覆盖产品线与研发走查提效', '合理展示 AIGC 设计提效（如 ComfyUI / Midjourney 落地电商/营销出图周期缩短），切忌空谈概念', '大厂网申建议同步准备一份单栏 ATS 版 + 精美作品集 PDF，双轨投递更稳妥'],
    sections: [
      { h: '一、设计师简历的排版铁律（少即是多）', bullets: ['克制配色：纯白纸底 + 深灰正文 + 最多 1 个低饱和品牌点缀色，绝不喧宾夺主', '拒绝技能圆点与进度条：90% 的 Figma 毫无参照基准，改为「Figma（Auto Layout / Variables Token / 组件库治理）」', '真文本矢量 PDF：轻记简历导出的高审美皮肤全部保留可选文本与可点击链接，彻底告别 PS/Figma 导出乱码或超大体积'] },
      { h: '二、如何写出让总监眼前一亮的 UX / 视觉项目', p: ['按「业务/体验卡点 → 研究与设计策略 → 跨团队落地 → 体验与业务指标」四步浓缩成 3–4 行。例如：B 端复杂表单改版写「表单提交错误率下降 43%、单次录入耗时缩短 35 秒」；C 端改版写「核心漏斗点击率 +12%、客诉率 -28%」。'] },
      { h: '三、作品集链接与简历的黄金配合', p: ['简历负责 10 秒建立「专业信任 + 核心战绩」，作品集负责展示深度案例过程。务必确保简历上重点写的 2 个项目与作品集前两个 Case Study 一一对应，且链接无需注册即可 3 秒打开。'] },
      { h: '四、常见扣分项', bullets: ['作品集链接打不开、过期或百度网盘限速（极其致命，80% 设计师因此被直接跳过）', '简历正文密密麻麻不留白，行距挤在一起', '把整个团队的改版说成自己一人完成，却讲不出交互原型里的状态机与异常态设计'] },
    ],
    rewrites: [
      { bad: '负责公司 App 改版 UI 设计，输出规范文档并配合前端切图走查。', good: '主导旗舰 App 5.0 全链路体验重构（DAU 120 万）：基于 24 场可用性测试收敛底部导航与交易确认流，建立 48 个 Figma Variables 多主题组件，下单路径流失率下降 16%，研发 UI 还原走查工时减少 40%。', why: '交代用户体量、用研方法、设计系统工程化产出与业务+效能双结果。', formula: '产品体量 + 用研/设计系统方案 + 漏斗转化 + 研发提效' },
      { bad: '负责品牌主视觉和电商大促页面设计，懂 AI 绘画工具。', good: '主导双十一品牌 KV 与 180+ 落地页视觉体系升级：搭建 ComfyUI + LoRA 品牌材质控图工作流，大促素材单套出图周期由 3 天压缩至 4 小时，主会场首屏点击率提升 21%。', why: '把空泛的「懂 AI 绘画」落地为可复用工作流、出图效率倍数与点击率验证。', formula: '视觉交付规模 + 可复用工作流（含 AIGC） + 效率与点击转化提升' },
      { bad: '熟练使用 Figma、Sketch、PS、AI、AE、C4D。', good: '设计工具与工程协同：Figma（Design Tokens / 交互原型）、AE + Lottie 轻量化动效交付、基础 HTML/CSS 与前端组件规范走查，具备 0→1 设计系统建设经验。', why: '点明每个工具对应的实际交付形态和产研协作深度，而非软件菜单抄写。', formula: '核心工具（交付物/协同能力） + 体系化建设经验' },
    ],
    tplFaqs: [
      { q: 'UI/UX 和品牌视觉设计师分别选哪套模板？', a: '体验/交互设计推荐「UI/UX 体验设计工作室 Pro」(fg_32_cn_design_studio) 或「轻色侧栏体验设计师」(fg_204_cn_sidebar_tint_design)；品牌与平面视觉推荐 (fg_102_cn_brand_visual / fg_103_cn_graphic_design)。' },
      { q: '轻记简历导出 PDF 后，作品集超链接可以直接点开吗？', a: '可以！写在头部信息栏或正文里的作品集网址在导出矢量 PDF 后均保留可点击超链接，且文件体积轻巧（通常 <300KB）。' },
      { q: '大厂网申系统会误判设计师双栏简历吗？', a: '若投递严格 ATS 招聘门户，建议直接选用单栏版 (fg_32_cn_design_studio) 或用轻记简历一键切换单栏皮肤同步导出，一源双用零排版成本。' },
    ],
    guideFaqs: [
      { q: '作品集放在哪里加载最快？', a: '优先独立个人域名、Figma Prototype（设公开可读）、Behance/站酷或飞书/Notion 公开页；尽量避免必须下载客户端才能看的加密网盘。' },
      { q: '没有上线数据的外包或概念设计项目怎么写？', a: '写清设计目标、用户访谈/竞品洞察、关键交互权衡以及可用性测试中 5–8 名真实用户的任务完成时间改善，依然非常专业。' },
      { q: '设计师简历要不要放个人头像？', a: '非必须；如放头像请选择风格利落、背景干净的职业肖像，切忌杂乱生活照破坏整体审美。' },
    ],
    exampleFaqs: [
      { q: '可以直接更换范文的点缀色匹配我作品集的品牌色吗？', a: '可以，编辑器右侧提供精选色板与自定义 HEX 拾色器，可秒级同步你的个人品牌主色。' },
      { q: '支持同时导出 PNG 发给猎头微信预览吗？', a: '支持，一键导出高清 PNG 与标准矢量 PDF，手机端打开同样清晰锐利。' },
    ],
    related: ['chanpin-jingli', 'xinmeiti-yunying', 'qianduan'],
    updated: '2026-12-28',
  },

  {
    slug: 'shuangfei-tuwei',
    lang: 'zh',
    track: 'campus',
    name: '双非 / 普通本科 / 零实习突围',
    nameEn: 'Non-Target School & Zero-Internship Breakthrough',
    category: '校招与实习',
    kw: ['双非简历怎么写', '普通本科零实习简历', '大专生简历模板', '无实习经历简历范文'],
    intro: '出身非 985/211 或暂时没有大厂实习，绝不是简历空洞的理由。简历筛选不是选「完美学霸」，而是选「马上能干活、性价比高、有实证作品的靠谱人」。用真实上线作品、垂直小厂/远程实操、清晰到岗优势与零废话 1 页结构，同样能高频拿面。',
    introEn: 'Beat pedigree bias with verifiable shipped projects, domain proof, immediate availability, and zero-fluff impact.',
    audience: '适合双非本科、民办/专升本、大专应届生以及暂无正式企业实习经历的求职同学。',
    templates: ['fg_136_cn_intern_zero_exp', 'fg_94_cn_campus_general_grad', 'fg_25_cn_campus_pro', 'fg_211_cn_bento_card_campus', 'fg_248_cn_date_left_campus'],
    example: {
      src: 'tpl',
      seed: 'fg_136_cn_intern_zero_exp',
      tpl: 'fg_136_cn_intern_zero_exp',
      title: '双非 / 零实习应届生突围简历范文（实战作品前置版）',
      note: '来自轻记简历「零实习应届生实战作品突围」旗舰模板，主动把「个人实战项目 / 业务实操成果」提至核心视觉区，弱化学校标签。',
      points: ['教育背景简洁精炼（占 2–3 行），不堆砌 15 门无关必修课凑字数', '用 2–3 个真实可验证的实战项目/开源工具/真实账号运营/本地商户兼职成果撑起整页骨架', '醒目标注「可立即到岗 / 全勤 5 天 / 稳定实习 6 个月」，放大中小厂与大厂日常实习最看重的稳定性优势'],
    },
    sixSecondChecklist: [
      '头部清晰标注目标单一岗位 + 「随时到岗 · 可全勤实习 4–6 个月」核心竞争力',
      '首屏紧接简短教育信息的就是带真实数据/在线链接的「核心实战项目」（而非学生会干事）',
      '技能清单与目标岗位 JD 高度吻合（先看 20 份真实 JD 高频词再写技能）',
      '零错别字、零「本人吃苦耐劳」空话、严格 1 页满页不松散',
    ],
    mandatoryFields: ['单一明确的目标岗位与可到岗周期', '2–3 个可点击核验的实战作品或项目', '与目标 JD 对齐的硬技能工具清单', '实事求是的量化结果（用户数/效率/营收）'],
    bannedFields: ['把「期望岗位」写成「行政/运营/产品/前端均可」', '为了遮掩没实习把 20 门基础课和军训标兵写满半页', '假造从未去过的大厂实习经历（背调与面试追问必挂）', '自我评价里出现「虽然我是双非/虽然没有经验，但我愿意从头学」卑微措辞'],
    highlights: ['先拿「垂直小厂/初创/远程实操」当第一块跳板，把简历从 0→1 跑通再冲刺大厂', '技术岗：2 周内做出 1 个带真实部署链接 + 压测数据的工程项目，远胜抄来的烂大街管理系统', '非技术岗：用 1 份深度竞品/行业分析报告 + 1 个真实跑通流量的小红书/闲鱼/校园微店案例证明商业嗅觉', '彻底删除自我贬低话术，用「我做过什么 + 我能立刻接手什么」平等对话'],
    sections: [
      { h: '一、反杀学历筛选的「作品前置」版面结构', p: ['985 同学可以把教育背景放得很大，而双非/普通本科同学的最优顺序是：个人信息（含明确单一岗位 + 稳定到岗时间）→ 精简教育背景（2 行搞定，若 GPA 前 15% 或获国奖则保留）→ 核心实战项目/作品（占整页 55% 篇幅）→ 实践/兼职/竞赛 → 岗位技能清单。'] },
      { h: '二、7 天内无中生有做出「可验证实战经历」的 4 条路径', bullets: ['开发/测试岗：选一个真实小痛点（如校内课表工具、自动化脚本、接口压测平台），部署上线、写好带架构图的 README 并放上 GitHub 与体验地址', '运营/市场岗：真实运营 1 个垂直细分小红书/抖音账号，跑通 15 篇笔记测试封面与转化，把起号定位、数据漏斗和复盘写进简历', '产品/数据岗：拉取公开数据集写 1 份带 SQL/Python 代码和业务建议的分析报告，或拆解目标公司核心功能输出可落地的 3 页优化方案', '销售/商务/客服：把真实的校园代理、兼职导购、展会推广按「日均触达 → 成交转化率 → 复购/客单价」写成商业结果'] },
      { h: '三、把「时间稳定性」变成你的核心王牌', p: ['很多名校同学只能暑期来 2 个月，而业务团队最头疼刚教会就离职。如果你能稳定实习 4–6 个月、每周出勤 4–5 天、可接受立刻到岗，请务必放在简历第一行！这在日常实习与中小厂招聘中具有极强加分效果。'] },
      { h: '四、海投改稿与心理红线', bullets: ['不要用一份简历同时投 5 个无关岗位，先在轻记简历「大简历母库」分别维护 2 个精准方向的分支', '永远不要在简历或打招呼里说「我没有经验，希望给个机会」，改成「已独立完成 XX 实战并附在线链接，可直接上手贵司 XX 工作」', '大专或专升本同学如实写清最高学历与起止时间，严禁模糊造假'] },
    ],
    rewrites: [
      { bad: '虽然我是普通本科且没有大厂实习经验，但我学习能力强、踏实肯干，希望能给我一次实习机会。', good: '求职意向：新媒体运营实习生（可立即到岗，每周出勤 5 天，稳定实习 6 个月）｜独立运营小红书校园资料号 45 天涨粉 2,400，单篇最高点赞 1,800，跑通笔记引流至私域成交 130 单。', why: '彻底删掉卑微空话，用稳定到岗承诺 + 真实 0→1 小号闭环直接证明即战力。', formula: '单一岗位 + 到岗稳定性 + 真实 0→1 实战闭环数据' },
      { bad: '在校期间做过兼职发传单和手机促销，锻炼了沟通能力。', good: '某数码品牌校园促销推广（暑期 6 周）：负责 2 个商圈门店客流引导与核心卖点讲解，梳理 3 套针对学生群体的分期话术，个人累计成交 42 台（客单价 3,600 元），位列当期 12 名兼职销售第 2 名。', why: '把普通兼职升级为「客群洞察 + 话术方法 + 成交额与团队排名」商业证据。', formula: '业务场景 + 可复制方法动作 + 成交规模与同组排名' },
      { bad: '大三课程设计做了一个图书管理系统，熟悉 Java 和 MySQL。', good: '个人全栈项目：开源轻量级工单与排班协作系统（Spring Boot 3 + Vue 3 + MySQL + Docker 部署），设计基于 RBAC 的细粒度权限与 Redis 缓存热点查询，JMeter 压测 500 并发下平均响应 48ms（附线上 Demo 与源码）。', why: '摆脱烂大街的「图书/学生管理系统」模板，用真实部署、并发压测与源码链接建立技术说服力。', formula: '贴近真实业务的系统名 + 核心技术实现 + 压测数据与可访问链接' },
    ],
    tplFaqs: [
      { q: '没有实习经历用哪套模板不会显得空荡？', a: '强烈推荐「零实习应届生实战作品突围」(fg_136_cn_intern_zero_exp) 或「应届校招通用版」(fg_94_cn_campus_general_grad)，版面权重天然偏向实战项目与可验证作品。' },
      { q: '专升本或大专同学教育背景怎么排最合适？', a: '专升本按时间倒序写明本科（标注全日制统招本科或对应学历层次）与专科，重点压缩教育行数，把视觉焦点放在技能与实操成果上。' },
      { q: '简历做完怎么知道缺哪些岗位关键词？', a: '打开轻记简历编辑器内置的「ATS 岗位关键词体检」，贴入目标职位 JD 即可秒级标出缺失高频技能词。' },
    ],
    guideFaqs: [
      { q: '双非简历投大厂经常已读不回怎么办？', a: '先用 2–3 个月通过中小厂/垂直独角兽/日常实习拿到第一段真实企业背书，同时把个人作品打磨到有真实线上链接，再投中大厂秋招或春招补录，通过率会成倍提升。' },
      { q: '项目是跟着 B 站教程做的能写进简历吗？', a: '原封不动照抄极易被面试官识破。务必做至少 2 项自己的二次改造（改业务场景、加新模块、写单测、做性能压测并部署上线），让它真正变成你的项目。' },
      { q: '简历里要不要写高中经历或高考分数？', a: '不需要，大学及以后的实践与作品才是招聘方判断依据。' },
    ],
    exampleFaqs: [
      { q: '这份零实习范文怎么改成我自己的方向？', a: '点击「用此模板编辑」，保留「精简教育 + 2–3 个实战项目 + 技能与稳定性」的骨架，替换成你的专业作品即可。' },
      { q: '全部功能和导出都是免费的吗？', a: '是的，免登录即可编辑并免费无水印导出真文本矢量 PDF、PNG 与可编辑 Word。' },
    ],
    related: ['xiaozhao-shixi', 'qianduan', 'xinmeiti-yunying'],
    updated: '2026-12-28',
  },

  {
    slug: 'yishi-guipei',
    lang: 'zh',
    track: 'public',
    name: '三甲临床医师与规培',
    nameEn: 'Clinical Physician & Residency Training',
    category: '体制、国企与持证',
    kw: ['临床医生简历模板', '规培医师简历怎么写', '三甲医院医师招聘简历范文', '医学博士简历'],
    intro: '三甲医院人事科与科主任审阅临床医师简历，核心核验四维硬指标：执业医师资格与规培结业状态（四证合一）、独立管床与主刀/一助手术例数、SCI/核心期刊论文及课题基金、以及医患零纠纷与专科技术特长。',
    introEn: 'Present medical licensure, standardized residency completion, surgical/bed volume, SCI publications, and grants cleanly.',
    audience: '适合临床医学本硕博应届生（四证合一）、规培医师、住院医师、主治/副主任医师及医学科研临床双轨求职者。',
    templates: ['fg_117_cn_clinical_physician', 'fg_166_cn_academic_med_prof_3p', 'fg_119_cn_pharmacist_cra', 'fg_162_cn_phd_biomed_2p'],
    example: {
      src: 'tpl',
      seed: 'fg_117_cn_clinical_physician',
      tpl: 'fg_117_cn_clinical_physician',
      title: '三甲医院临床主治医师 / 规培医师简历范文',
      note: '来自轻记简历「三甲医院临床主治医师（双页）」旗舰模板，完整涵盖执业资格、规培轮转、手术量统计与 SCI 科研成果。',
      points: ['头部直接写明「四证合一（毕业证/学位证/执业医师资格证/规培合格证）」状态与注册执业范围', '临床经历按「科室、管床数、主刀/一助手术量、危重症抢救与零医疗差错」清晰量化', '科研论文单独成块，标明第一/通讯作者、SCI 分区（JCR/中科院）与影响因子（IF）'],
    },
    sixSecondChecklist: [
      '执业医师资格证、规培合格证（四证合一）与职称晋升状态在第一屏醒目可见',
      '临床工作量清晰量化：日均/年管床数、门诊量、常见及三四级手术主刀/一助例数',
      '科研成果规范列示：SCI/中文核心篇数、一作/共一、JCR/中科院分区、IF 及国自然/省自然课题',
      '版式端庄严谨（纯黑/医用深蓝），1 页（规培/住院医）或 2 页（主治/硕博科研临床双轨）',
    ],
    mandatoryFields: ['执业医师资格证与规培结业/在培状态', '临床科室、管床规模与手术/操作例数', '科研论文（一作/IF/分区）与课题编号', '本硕博完整医学学历与规范证件照'],
    bannedFields: ['漏写执业注册类别（临床/口腔/中医）或规培结业年份', '把所有轮转科室泛泛写成「熟悉常见病诊治」而无操作量', '论文不写作者位次与发表状态，或夸大在投文章', '在简历里夹杂患者真实姓名或未脱敏病历号'],
    highlights: ['严格区分「规培应届（四证合一）」与「社招主治/副高」的版面侧重', '内科突出危重症抢救、穿刺/内镜/介入操作例数与疑难病例 MDT 汇报', '外科突出按手术级别拆分的独立主刀与一助例数、微创/腹腔镜技术与并发症控制', '教学医院/三甲强院高度看重临床+科研双轨能力（SCI、国自然青年/面上基金）'],
    sections: [
      { h: '一、医院人事科与科主任最先核对的 4 项资格', bullets: ['四证合一状态：应届临床专硕明确写清「预计 2026.06 取得毕业证、学位证、执业医师资格证（临床类别）及住院医师规范化培训合格证」', '社招职称与执业范围：写明现职称（住院医师/主治医师/副主任医师）、执业注册范围与取得年份', '硕博研究方向与导师：写清毕业院校、附属医院临床基地与导师姓名', '外语水平：CET-6 / 雅思 / 托福，体现英文指南与 SCI 写作能力'] },
      { h: '二、临床能力量化拆解（内科 / 外科通用公式）', bullets: ['管床与门诊：如「独立分管心内科病房 12–15 张床位，累计收治患者 1,400+ 例，规范完成三级查房与出院病历归档，甲级病案率 99.2%」', '手术与操作：外科写清「累计主刀腹腔镜胆囊切除/阑尾切除等二三级手术 180+ 台，担任四级肿瘤根治术一助 90+ 台」；内科写清「独立完成深静脉置管、腰穿/骨穿或胃肠镜操作例数」', '急危重症与安全：参与 MDT 会诊、危重抢救例数、全年零医疗纠纷与零责任差错'] },
      { h: '三、科研论文与课题基金的标准标注', p: ['按国际学术规范倒序列出代表作，加粗本人姓名并用 `*` 注明共同第一作者、标注中科院/JCR 分区与最新 IF（如 `**Zhang Y**, Li M. ... *Annals of Surgery* (中科院 1 区 Top, IF 10.1), 2025.`）。参与国自然/省卫健委课题写明项目编号与个人角色（主持/主要参与人）。'] },
      { h: '四、常见扣分项与医疗合规红线', bullets: ['临床规培生 33 个月轮转流水账写满一页，重点拟聘专科反而只有两行', '论文列表格式杂乱、缺少期刊年份或把综述混写成原创论著（Original Article）', '错别字或误写医学专业名词/药物通用名'] },
    ],
    rewrites: [
      { bad: '在三甲医院完成三年规范化培训，轮转多个内科科室，能独立处理常见病。', good: '某三甲医院内科基地规培（33 个月，结业考核前 5%）：重点轮转心内、呼吸、ICU，累计独立管床 620+ 例，独立完成胸穿/腹穿/深静脉置管 85 例，参与危重抢救 40+ 例，保持 0 差错 0 纠纷。', why: '交代基地考核排名、重点专科轮转、管床与操作例数及零差错记录。', formula: '规培基地与考核表现 + 重点科室管床/操作量 + 抢救与安全记录' },
      { bad: '担任普外科主治医师 4 年，熟悉腹腔镜手术，发表过几篇论文。', good: '三甲医院普外科主治医师（4 年）：年均主刀腹腔镜胃肠/胆道二三级手术 140+ 台、担任四级微创手术一助 70+ 台，围手术期并发症率 <1.2%；以第一作者发表 SCI 论著 3 篇（累计 IF 16.4，最高单篇中科院 2 区），主持省级卫健委青年课题 1 项。', why: '用手术分级例数、并发症控制、SCI 一作影响因子与主持课题构建三甲核心竞争力。', formula: '主刀/一助分级手术量 + 质控指标 + 一作 SCI(IF/分区) + 主持课题' },
      { bad: '参与导师临床科研课题，协助收集病例数据和统计分析。', good: '临床队列研究核心执行人：建立 860 例多中心肺癌靶向耐药随访数据库，运用 R/SPSS 完成 Cox 回归与生存曲线分析并构建列线图预测模型（C-index 0.84），成果以共一发表于 *Lung Cancer*（JCR Q1）。', why: '交代样本量、统计建模方法（Cox/列线图）、模型区分度与发表期刊。', formula: '队列样本规模 + 统计建模与关键指标 + 论文发表产出' },
    ],
    tplFaqs: [
      { q: '临床规培应届生与资深主治医师分别选哪套模板？', a: '规培应届与住院医师推荐「三甲医院临床主治医师」(fg_117_cn_clinical_physician) 单/双页自适应；临床教授或科研大牛推荐「临床医学教授学术 CV（3 页）」(fg_166_cn_academic_med_prof_3p)。' },
      { q: '医学科研博士申博/博后用哪套模板？', a: '推荐「国内申博生物医学双页」(fg_162_cn_phd_biomed_2p) 或海外全英文医学 CV (fg_14_clinical_medical)。' },
      { q: '支持在大简历母库同时管理「临床求职版」和「基金申报学术版」吗？', a: '支持，把全部论文、课题和手术统计存入大简历母库，一键按场景派生不同侧重版本。' },
    ],
    guideFaqs: [
      { q: '规培刚进基地还没拿证，找工作简历怎么写？', a: '明确写「已通过国家执业医师资格考试（待注册）/ 预计 202X 年 X 月取得规培合格证（四证合一）」，重点突出当前科室管床与操作实绩。' },
      { q: '没有 SCI 只有中文核心论文能投三甲吗？', a: '地市级三甲与临床主导型科室同样高度看重扎实临床动手能力与中华系列/北大核心论文，如实列出临床工作量、手术例数与中文核心成果即可。' },
      { q: '医学简历应该写几页？', a: '本科/规培应届建议 1–2 页；硕博及以上若 SCI 论文和课题丰富，自然排成 2–3 页最清晰得体。' },
    ],
    exampleFaqs: [
      { q: '范文里的手术统计表和论文列表好改吗？', a: '非常好改，支持表单与 Markdown 两种编辑模式，增删一条论文自动保持整洁对齐与分页控制。' },
      { q: '适合打印出来带去医院现场双选会吗？', a: '非常适合，标准 A4 矢量排版、清晰蓝白证件照位，线下打印质感极佳。' },
    ],
    related: ['hushi', 'shenbo-xueshu', 'gongwuyuan-guoqi'],
    updated: '2026-12-28',
  },

  {
    slug: 'lvshi-fawu',
    lang: 'zh',
    track: 'public',
    name: '红圈所律师与企业法务',
    nameEn: 'Top-Tier Law Firm & In-House Legal Counsel',
    category: '体制、国企与持证',
    kw: ['律师简历模板', '红圈所简历怎么写', '企业法务简历范文', '法学生律所实习简历'],
    intro: '红圈所合伙人与大厂法务总监看简历极度讲究「文本克制、法言法语与交易/案件清单（Representative Matters）」。一页纸内有没有通过法考（A 证）、涉外英语读写是否过关、参与过什么标的额的资本市场/争议解决/合规项目，6 秒即见分晓。',
    introEn: 'Showcase Bar admission, representative transactions or disputes, deal values, bilingual drafting, and crisp legal rigor.',
    audience: '适合红圈所/外资所非诉与诉讼律师、法学院本硕实习生、大厂/央国企法务、合规与知识产权法务求职者。',
    templates: ['fg_41_cn_law_legal', 'fg_130_cn_lawyer_capital', 'fg_101_cn_ip_patent', 'fg_249_cn_double_rule_finance'],
    example: {
      src: 'tpl',
      seed: 'fg_41_cn_law_legal',
      tpl: 'fg_41_cn_law_legal',
      title: '红圈所律师与企业法务简历范文（Representative Matters 标准版）',
      note: '来自轻记简历「律师与企业法务合规专版」官方旗舰模板，严谨黑白衬线/无衬线经典排版，零花哨修饰，符合顶级律所文书审美。',
      points: ['法律职业资格（A 证 / 律师执业证 / NY Bar）与外语硬分数置于首屏显眼位置', '执业与实习经历按「代表交易 / 争议案件清单」列出业务类型、标的额、核心法律文书与结果', '全篇标点、引注与日期对齐一丝不苟，直接体现法律人的文书交付标准'],
    },
    sixSecondChecklist: [
      '法律职业资格证（A 证）/ 律师执业证 / 涉外 Bar（NY/CA Bar）及英语分数首屏一眼可见',
      '非诉写明交易类型与标的额（IPO/并购/投融资/数据合规）；诉讼写明案由、标的额、审级与胜诉/和解结果',
      '明确列示个人起草的核心法律文件（尽调报告、SPA/SHA、法律意见书、起诉状/代理词）',
      '极简克制单栏黑白/深蓝细线版式，全篇零错别字、零中英文标点混用',
    ],
    mandatoryFields: ['法考 A 证 / 执业证号年份或涉外 Bar', '代表性交易/案件标的额与法律结果', '独立起草的核心法律文书与法规研究', '中英文法律检索（威科/北大法宝/Westlaw）与外语成绩'],
    bannedFields: ['把律所工作写成「整理卷宗、跑法院立案、端茶倒水」', '披露未公开的保密客户全称或违背律所利益冲突规范', '满篇花哨装饰颜色或图标（法律圈极度反感）', '标点半角全角混用、条款编号错乱（直接一票否决）'],
    highlights: ['非诉律师突出尽职调查（LDD）、交易文件（TS/SPA/SHA）审改、监管反馈回复与交割推进', '争议解决律师突出诉讼策略、证据链梳理、庭审代理表现、标的额与最终回款/减损金额', '企业法务突出合同审核周转效率、标准合同模板库建设、商业合规闭环与业务风控平衡', '涉外/出海法务突出英文合同独立起草能力、GDPR/出口管制与海外律所协同'],
    sections: [
      { h: '一、红圈所 / 外资所 vs 企业法务写法差异', bullets: ['律所（资本市场 / PE / 争议解决）：强专业纵深 + Representative Matters 列表，强调法学名校教育、法考/Bar、高强度法律检索与中英文交易文件起草', '互联网 / 制造企业法务：强商业理解 + 风险兜底，强调年审合同数、标准化模板降低法务耗时、隐私合规/知产维权以及「既控风险又不卡死业务」的协同案例'] },
      { h: '二、如何写出专业感十足的案件与交易清单', p: ['使用「客户行业脱敏 + 业务类型 + 标的额 + 个人核心工作 + 结果」五要素。例如非诉：「代表某美元基金投资国内头部机器人企业 B 轮融资（融资额 3 亿元）：独立负责核心知识产权与劳动合规 LDD，起草交割条件清单并协助审改中英文 SHA 关键优先权条款，保障项目 6 周顺利交割。」'] },
      { h: '三、法学生申请红圈所实习的加分武器', bullets: ['模拟法庭（Jessup / Vis Moot / 理律杯）写明队内角色（Oralist / Researcher）、诉状撰写部分与获奖轮次', '法学论文、案例评析公众号发表或法律检索竞赛成绩', '英语六级 600+ / 雅思 7.5+ / 托福 105+ 务必标出具体分数'] },
      { h: '四、法律人简历的「文书级」细节体检', p: ['合伙人判断一个新人靠不靠谱，往往只看 3 个细节：全篇日期横杠长短是否统一、中英文之间空格是否一致、法规与交易术语（如「尽职调查」「股权转让协议」）有无丝毫错字。建议导出 PDF 后逐字通读三遍。'] },
    ],
    rewrites: [
      { bad: '在某律所公司部实习，协助律师做尽职调查、查法条和翻译合同。', good: '某新能源独角兽港股 IPO 项目（拟募资 22 亿港元）：独立核查 16 家境内子公司资产权属与环保合规，起草中英文 LDD 报告 4 万字并整理 38 项联交所监管问询底稿，按期助力递表。', why: '去掉助理杂务感，呈现项目规模、独立核查模块、文书产出量与递表节点。', formula: '脱敏交易规模 + 独立核查/起草模块 + 文书量与关键里程碑' },
      { bad: '担任公司法务，负责审核日常业务合同和处理纠纷。', good: '独立支撑华南大区年营收 4.8 亿元业务的合同与风控：年审商业合同 920+ 份（平均 SLA <12 小时），沉淀 14 套标准化采购/经销范本降低重复审改 55%；主导 6 起货款追偿诉讼全部胜诉，实际回款 760 万元。', why: '量化支撑业务规模、审核时效、模板体系资产与真金白银的胜诉回款。', formula: '支撑业务体量 + 合同量/SLA/模板资产 + 胜诉与实际回款' },
      { bad: '处理过知识产权侵权案件，熟悉商标专利法。', good: '主导品牌电商与海外知产维权专项：搭建 24 小时侵权监测与平台投诉 SOP，全年下架侵权链接 1,400+ 条，代理 3 起不正当竞争诉讼均获判全额支持并获赔 210 万元。', why: '展现从单点诉讼到体系化维权 SOP 与最终获赔金额的商业闭环。', formula: '维权机制 SOP + 治理量级 + 胜诉与获赔金额' },
    ],
    tplFaqs: [
      { q: '红圈所非诉律师与企业法务分别推荐哪套模板？', a: '综合律师与企业法务推荐「律师与企业法务合规专版」(fg_41_cn_law_legal)；资本市场/并购律师推荐 (fg_130_cn_lawyer_capital) 或「双细线经典象牙白金融法务」(fg_249_cn_double_rule_finance)；知识产权法务推荐 (fg_101_cn_ip_patent)。' },
      { q: '外资律所（Magic Circle / 美资所）英文简历怎么准备？', a: '在轻记简历切换到纯英文无照片单栏模板（如 fg_01_ivy_classic / fg_06_london_minimal），按 Education → Bar & Qualifications → Legal Experience → Languages 结构严格压进 1 页。' },
      { q: '简历中需要列出完整案例清单吗？', a: '1–5 年律师在 1 页简历里精选 3–5 个最具代表性的交易/案件即可；高年级律师或合伙人可将完整 Representative Matters 附在第 2 页。' },
    ],
    guideFaqs: [
      { q: '法学生还没考法考，投律所日常实习怎么办？', a: '在资格栏注明「预计 2026 年参加国家统一法律职业资格考试」，用专业排名、模拟法庭、涉外英语分数和上一份扎实的检索实习补足说服力。' },
      { q: '律所转企业法务，简历重点怎么切换？', a: '减少纯法理学术探讨，重点突出你在商事合同谈判、行业监管落地、解决实际商业卡点与控制成本上的实战经验。' },
      { q: '法律简历放不放证件照？', a: '内资律所、央国企法务通常放端正职业正装照；外资所与英文简历一律不放照片。' },
    ],
    exampleFaqs: [
      { q: '范文可以直接套用改写为我自己的案件清单吗？', a: '可以，一键载入编辑器即可替换交易与案件条目，并保持文书级行距与标点规整。' },
      { q: '支持同时导出可编辑 Word (.docx) 供猎头整理吗？', a: '支持，猎头经常要求提供 Word 简历，轻记简历支持免费无水印同步导出 PDF 与可编辑 `.docx`。' },
    ],
    related: ['jinrong-cpa', 'gongwuyuan-guoqi', 'haiwai-qiuzhi'],
    updated: '2026-12-28',
  },

  // ---- 6 Native EN Guides ----
  {
    slug: 'en-ats-reality-2026',
    lang: 'en',
    track: 'global',
    name: 'ATS Reality Check 2026: Workday, Greenhouse & Ashby',
    nameEn: 'ATS Reality Check 2026: Workday, Greenhouse & Ashby',
    category: 'Global & Overseas',
    kw: ['ATS resume 2026', 'Workday resume parser', 'Greenhouse Ashby ATS', 'ATS myth debunked'],
    intro: 'Forget the viral myth that an "AI robot auto-rejects 75% of resumes." Modern ATS platforms (Workday, Greenhouse, Lever, Ashby) are structured databases and search engines used by human recruiters. What actually kills good candidates is broken text extraction, unreadable multi-column text boxes, unstandardized titles, and missing role keywords.',
    introEn: 'How Workday, Greenhouse, Lever, and Ashby actually parse and rank resumes in 2026 — without fear-mongering myths.',
    audience: 'For US, UK, Canada, EU, and global remote applicants applying through enterprise job portals.',
    templates: ['fg_01_ivy_classic', 'fg_02_silicon_mono', 'fg_04_mbb_consulting', 'fg_20_metro_clean'],
    example: {
      src: 'tpl',
      seed: 'fg_01_ivy_classic',
      tpl: 'fg_01_ivy_classic',
      title: 'Strict Single-Column ATS Resume Sample (US Letter)',
      note: 'Built on NoteCV "Ivy League Classic IB" — linear DOM reading order, selectable vector text, standard headings, and zero text-box traps.',
      points: ['Single-column layout guarantees Workday and iCIMS map dates, employers, and job titles into the right fields', 'Standard headings ("Experience", "Education", "Skills") avoid parser confusion caused by clever labels', 'Selectable vector PDF + native editable .docx parity for recruiting agencies that mandate Word'],
    },
    sixSecondChecklist: [
      'Copy-paste test: select all text in your exported PDF (Ctrl+A / Ctrl+C) and verify the reading order is clean top-to-bottom',
      'Standard section headers: Experience, Education, Projects, Skills — zero icons replacing section titles',
      'Right-aligned dates stay on the same visual line as company/role (no orphaned wrapped years)',
      'Exact terminology from the JD appears naturally in Skills and top experience bullets (e.g. "Kubernetes (EKS)", not just "cloud")',
    ],
    mandatoryFields: ['Plain selectable text layer (never rasterized image PDFs)', 'Standard month/year date formats (Jan 2024 – Present)', 'Canonical section headings and job titles', 'City/Region, Email, LinkedIn/GitHub in main document body (not hidden inside PDF headers/footers)'],
    bannedFields: ['Canva/Figma floating text boxes and multi-column SVG skill bars (●●●●○)', 'Putting contact info exclusively inside Word/PDF header/footer blocks (often stripped by parsers)', 'White-text keyword stuffing (immediately flagged by modern ATS viewers)', 'Headshots, date of birth, or marital status on US/UK/CA/AU applications'],
    highlights: ['Greenhouse, Lever, and Ashby display your original PDF directly to recruiters while indexing plain text for Boolean keyword search', 'Workday auto-fills application forms from your PDF — single-column layouts cut form-fix pain by 90%', 'Recruiters filter primarily by knockout questions, exact title/stack keywords, and recent relevant scope', 'NoteCV ships a built-in JD Keyword Audit that catches missing must-have skills without pushing keyword stuffing'],
    sections: [
      { h: '1. How Workday, Greenhouse, Lever & Ashby Actually Work', bullets: ['Greenhouse & Ashby: Store your original PDF for human review while running keyword search and structured scorecards; knockout questions (work auth, location, core stack) do the real initial filtering.', 'Workday & iCIMS: Rely heavily on automated resume-to-profile field extraction. Two-column tables, text boxes, and headers/footers routinely scramble company names and employment dates.', 'Recruiter Boolean Search: Recruiters search exact tokens ("TypeScript" AND "GraphQL" AND "PostgreSQL"). Spelling out both acronym and full term once (e.g., "Continuous Integration (CI/CD)") covers both queries.'] },
      { h: '2. Why Skill Dot Bars and Canva Templates Quietly Hurt You', p: ['A "4/5 dots in Python" graphic extracts as meaningless Unicode bullets (`●●●●○`) or disappears completely during text indexing. Worse, floating text boxes in graphic design tools frequently export in creation order rather than visual top-to-bottom order, interleaving your 2021 internship bullets with your 2025 senior role.'] },
      { h: '3. The 60-Second Self-Audit Before Every Submission', bullets: ['Open your exported PDF, press Ctrl+A → Copy → Paste into Notepad. If dates split away from job titles or columns collide, fix the template immediately.', 'Verify your file name is clean ASCII (`FirstName_LastName_Role_Resume.pdf`) and under 1 MB.', 'Run NoteCV’s local JD Keyword Check to confirm every genuine skill you already possess matches the exact phrasing in the job posting.'] },
      { h: '4. One Source, Two Views: Strict ATS vs. Direct Referral PDF', p: ['When applying via Workday or cold portals, always submit a strict single-column template (`fg_01` / `fg_02`). When emailing a startup founder or design lead directly, switch skins in one click inside NoteCV — same Master CV data, zero retyping.'] },
    ],
    rewrites: [
      { bad: 'Skills: Python ●●●●○ | SQL ●●●●● | AWS ●●●○○ | Leadership ●●●●○', good: 'Technical Skills: Python (FastAPI, Pandas), SQL (PostgreSQL, BigQuery), AWS (ECS, RDS, Lambda, Terraform), CI/CD (GitHub Actions, Docker).', why: 'Replaces unparseable visual dot ratings with concrete, recruiter-searchable technical stack keywords.', formula: 'Category: Core Tool (Specific Libraries / Production Services)' },
      { bad: 'My Journey | Stuff I Built | Where I Learned (inside 2-column Canva boxes)', good: 'Experience | Projects | Education (strict single-column linear layout with standard MMM YYYY – MMM YYYY dates).', why: 'Standard section anchors let Workday and Greenhouse map every role cleanly without dropping dates.', formula: 'Standard Heading + Linear DOM + Canonical Date Format' },
      { bad: 'Worked on cloud stuff and backend services for our e-commerce platform.', good: 'Engineered Go & PostgreSQL checkout microservices on AWS EKS (18K RPS peak), cutting P99 latency 44% and eliminating double-charge race conditions.', why: 'Embeds searchable domain keywords (Go, PostgreSQL, AWS EKS, microservices) alongside verifiable scale.', formula: 'Action Verb + Exact Tech Stack + Scale + Quantified Outcome' },
    ],
    tplFaqs: [
      { q: 'Which NoteCV templates are strictly single-column ATS safe?', a: 'All strict-ATS flagships including Ivy League Classic (fg_01_ivy_classic), Silicon Mono SWE (fg_02_silicon_mono), MBB Strategy (fg_04_mbb_consulting), and Metro Clean (fg_20_metro_clean).' },
      { q: 'Should I submit PDF or .docx to Workday and Lever?', a: 'PDF is preferred whenever accepted because typography stays locked. If a portal or staffing agency explicitly asks for Word, export native editable .docx directly from NoteCV.' },
      { q: 'Does NoteCV add hidden metadata or watermarks to free exports?', a: 'Never. Free PDF and .docx exports are clean, selectable, watermark-free files you fully own.' },
    ],
    guideFaqs: [
      { q: 'Do I really need a 95% ATS score from paid scanner sites?', a: 'No. Many paid "ATS score" tools inflate anxiety by penalizing normal synonyms. Focus on clean linear text extraction, matching the core required skills you genuinely have, and clear quantified scope.' },
      { q: 'Are hyperlinks in PDFs safe for ATS parsers?', a: 'Yes, standard clickable links for LinkedIn, GitHub, and your portfolio are safe — just avoid hiding crucial URLs behind raw icons without visible text.' },
      { q: 'Can I tailor one resume for 10 different JDs without maintaining 10 files?', a: 'Yes. Keep all roles and project variants inside NoteCV Master CV (/master) and branch per role in one click.' },
    ],
    exampleFaqs: [
      { q: 'Is the Ivy League sample editable directly in the browser?', a: 'Yes — open it with zero sign-up, edit on canvas or Markdown, and download PDF or .docx free.' },
      { q: 'Can I switch the sample from US Letter to A4 for UK/EU roles?', a: 'Yes, toggle US Letter and A4 in one click from the editor toolbar.' },
    ],
    related: ['en-swe-engineering', 'en-us-uk-ca-au-rules', 'en-finance-consulting'],
    updated: '2026-12-28',
  },

  {
    slug: 'en-swe-engineering',
    lang: 'en',
    track: 'tech',
    name: "Software Engineering Resume: Jake's Standard, Google XYZ & Anti-AI-Slop",
    nameEn: "Software Engineering Resume: Jake's Standard, Google XYZ & Anti-AI-Slop",
    category: 'Tech, Data & PM',
    kw: ['software engineer resume 2026', 'Jakes resume template', 'Google XYZ formula', 'SWE resume anti AI slop'],
    intro: 'Engineering managers can spot a ChatGPT-generated resume in three seconds ("Spearheaded synergistic scalable solutions leveraging cutting-edge microservices"). What earns interviews in 2026 is clean Jake’s-style single-column hierarchy, concrete engineering trade-offs, Google XYZ numbers, and zero buzzword fluff.',
    introEn: 'Write high-signal software engineering resumes using linear typography, Google XYZ quantification, and zero AI buzzwords.',
    audience: 'For Backend, Full-Stack, Frontend, ML Infra, Mobile, SRE, and Staff software engineers.',
    templates: ['fg_02_silicon_mono', 'fg_09_staff_architect', 'fg_53_en_ml_infra_swe', 'fg_62_en_platform_sre', 'fg_21_graphite_tech'],
    example: {
      src: 'tpl',
      seed: 'fg_02_silicon_mono',
      tpl: 'fg_02_silicon_mono',
      title: 'Silicon Valley Software Engineer Resume Sample (1-Page US Letter)',
      note: 'Built on NoteCV "Silicon Mono SWE" — high-density single-column layout inspired by Jake’s Resume without local LaTeX compilation headaches.',
      points: ['Header fits cleanly on 2 lines: Name, City/State, Email, GitHub, LinkedIn, Portfolio', 'Every bullet uses Google XYZ (Accomplished X as measured by Y, by doing Z) with bolded metrics only where earned', 'Skills grouped by Languages, Frameworks, Cloud/Infra, and Datastores — zero unbacked acronyms'],
    },
    sixSecondChecklist: [
      '0–7 YOE strictly 1 page (US Letter for US/CA; A4 for UK/EU); Staff/Principal 8+ YOE max 2 full pages',
      'Zero AI-slop verbs ("spearheaded", "orchestrated", "leveraged", "delved", "cutting-edge", "synergistic")',
      'Every top bullet answers: What scale? What technical decision? What measurable delta (latency, cost, reliability, revenue)?',
      'Skills list contains only tools you can whiteboard and debug live under interview pressure',
    ],
    mandatoryFields: ['Clean 1–2 line header with GitHub & portfolio links', 'Grouped Technical Skills (Languages / Infra / Data)', 'Quantified engineering impact per role (P99, throughput, infra $, SLA, dev velocity)', 'Architectural ownership or ambiguity solved (especially for Senior/Staff+)'],
    bannedFields: ['ChatGPT filler phrases ("passionate problem-solver", "fast-paced environment", "utilizing robust architecture")', 'Listing 35 languages/tools including things touched once in a weekend tutorial', '3-line Summary paragraphs repeating the exact bullets directly underneath', 'Task lists ("Attended daily standups, fixed Jira bugs, reviewed PRs")'],
    highlights: ['Replace "Responsible for" with concrete engineering verbs: Built, Migrated, Reduced, Cut, Eliminated, Designed, Automated', 'Show the before → after baseline (e.g., "cut p99 from 640ms to 110ms" beats "improved latency by 80%")', 'For Senior/Staff roles, surface scope: RFCs authored, cross-team migrations, on-call incident reduction, mentorship', 'Maintain one Master CV in NoteCV and branch Backend, Infra, and Full-Stack bullets per target role'],
    sections: [
      { h: '1. The Google XYZ Formula (Without Sounding Robotic)', p: ['Structure bullets as "Accomplished [X] as measured by [Y], by doing [Z]" — and vary the rhythm so it reads like a sharp engineer, not a template generator. Lead with the technical mechanism when the engineering complexity is the main hook, or lead with the metric when business scale is the hook.'] },
      { h: '2. Anti-AI-Slop Redlist: Words That Trigger Instant Skepticism', bullets: ['Kill empty intensifiers: spearheaded, orchestrated, revolutionized, leveraged, utilized, robust, seamless, cutting-edge, dynamic, synergistic.', 'Replace vague nouns with concrete artifacts: instead of "improved system efficiency," write "cut Postgres CPU utilization from 82% to 29% by replacing N+1 ORM queries with batched CTEs."', 'Keep every bullet 1–2 lines max (under ~28 words). Wall-of-text 4-line bullets do not get read.'] },
      { h: '3. Section Order by Seniority', bullets: ['New Grad / 0–2 YOE: Education → Technical Skills → Experience (Internships) → Projects.', 'Mid / Senior (3–7 YOE): Experience → Technical Skills → Selected OSS / Projects → Education.', 'Staff / Principal (8+ YOE): concise 2-line Scope Header → Experience (emphasizing org-wide RFCs, migrations, cost/reliability wins) → Patents/Talks → Education.'] },
      { h: '4. No-LaTeX Single-Column Precision', p: ['You do not need to fight Overleaf margin overflows at midnight. NoteCV compiles plain Markdown or form edits into exact 1-page Jake’s-grade vector PDFs with tabular numbers, crisp horizontal rules, and 1-click spacing calibration.'] },
    ],
    rewrites: [
      { bad: 'Leveraged cutting-edge microservices to spearhead a scalable backend solution that significantly enhanced system performance.', good: 'Rewrote billing webhook ingestion in Go + Kafka with idempotent PostgreSQL upserts, sustaining 14K events/sec at 99.99% uptime while cutting AWS compute spend by $42K/yr.', why: 'Eliminates pure AI-slop adjectives and replaces them with concrete stack, throughput, reliability, and dollar savings.', formula: 'Direct Verb + Concrete Architecture + Throughput/SLA + Cost or Latency Impact' },
      { bad: 'Responsible for frontend React development and fixing bugs across multiple web pages.', good: 'Built a shared React + TypeScript virtualized table package adopted across 6 internal dashboards, reducing initial render time on 50K-row datasets from 3.8s to 240ms.', why: 'Transforms generic ticket execution into reusable platform leverage and measurable rendering speed.', formula: 'Built Artifact + Adoption Scope + Before → After Performance' },
      { bad: 'Helped migrate legacy monolith to Kubernetes and improved CI/CD.', good: 'Migrated 11 Node.js services from EC2 to EKS with GitHub Actions canary deploys, dropping median deploy time from 47m to 6m and slashing rollback MTTR under 90s.', why: 'Clarifies exact migration count, tooling, deployment velocity, and incident recovery time.', formula: 'Migration Count & Stack + Mechanism + Velocity & MTTR Delta' },
    ],
    tplFaqs: [
      { q: 'Which template matches Jake’s Resume aesthetics most closely?', a: 'Silicon Mono SWE (fg_02_silicon_mono) delivers crisp single-column engineering hierarchy for 1-page resumes; Staff Systems Architect (fg_09_staff_architect) extends cleanly to 2 pages for Staff+.' },
      { q: 'Can I maintain my SWE resume in Markdown and sync with Claude Code or Cursor?', a: 'Yes — NoteCV supports CVMD 1.0 Markdown directly and connects to local coding agents via our MCP server (/api/mcp).' },
      { q: 'Should I include a Professional Summary as a software engineer?', a: 'Skip it for 0–7 YOE — let your top role speak immediately. Only Staff+/EM candidates benefit from a tight 2-line scope headline.' },
    ],
    guideFaqs: [
      { q: 'What if my company has low traffic and no "millions of users" metrics?', a: 'Use engineering quality and business efficiency metrics: build time reduced, test coverage/flakiness cut, cloud bill saved, manual ops hours eliminated, data accuracy or zero-downtime migration.' },
      { q: 'Should I bold metrics inside bullets?', a: 'Use bolding sparingly (at most 1–2 key numbers per role) or skip inline bolding entirely — over-bolding makes a page look noisy and AI-generated.' },
      { q: 'How many bullets per role?', a: '3–5 high-signal bullets for your current role, 2–3 for older roles, and 1–2 lines for roles older than 6 years.' },
    ],
    exampleFaqs: [
      { q: 'Can I customize the Silicon Mono SWE sample without creating an account?', a: 'Yes, click "Use Template" to edit locally in your browser and export selectable PDF or .docx free.' },
      { q: 'Are GitHub links clickable in the exported PDF?', a: 'Yes, all header and project URLs remain clickable vector links.' },
    ],
    related: ['en-ats-reality-2026', 'en-new-grad-intern', 'en-us-uk-ca-au-rules'],
    updated: '2026-12-28',
  },

  {
    slug: 'en-finance-consulting',
    lang: 'en',
    track: 'ops-pivot',
    name: 'Finance & Consulting 1-Page Blueprint: WSO IB & MBB',
    nameEn: 'Finance & Consulting 1-Page Blueprint: WSO IB & MBB',
    category: 'Ops, Pivot & Exec',
    kw: ['WSO investment banking resume', 'MBB consulting resume', 'McKinsey BCG Bain resume', 'PE VC resume template'],
    intro: 'Wall Street investment banks, private equity funds, and MBB consulting firms (McKinsey, BCG, Bain) enforce the strictest resume conventions in corporate hiring: zero exceptions to 1 page, conservative black-and-white serif/sans typography, exact deal/case quantification, and ruthless attention to formatting alignment.',
    introEn: 'Master strict 1-page WSO Investment Banking and MBB strategy consulting resume standards with exact deal & EBITDA rigor.',
    audience: 'For Investment Banking, PE/VC, Hedge Fund, Corporate Finance, and MBB / Tier-2 Strategy Consulting applicants.',
    templates: ['fg_01_ivy_classic', 'fg_04_mbb_consulting', 'fg_03_wallstreet_quant', 'fg_95_en_pe_vc_associate', 'fg_128_en_mba_applicant'],
    example: {
      src: 'tpl',
      seed: 'fg_04_mbb_consulting',
      tpl: 'fg_04_mbb_consulting',
      title: 'MBB Strategy Consulting & IB 1-Page Resume Sample',
      note: 'Built on NoteCV "MBB Strategy Consulting" — austere black-on-white typography calibrated to exact 1-page executive density.',
      points: ['Zero color accents, zero headshots, zero graphical dividers — pure typographic authority', 'IB/PE roles structured around Selected Transaction Experience (deal size, sector, modeling deliverable)', 'Consulting roles structured around client problem → analytical workstream → P&L / EBITDA / growth outcome'],
    },
    sixSecondChecklist: [
      'Strictly 1 full page (even for Associate/VP/Engagement Manager) — balanced 0.5–0.7 in margins',
      'Zero formatting defects: identical em/en dashes, aligned right-hand dates, consistent currency formatting ($1.2B vs $450M)',
      'IB/PE: Deal size, valuation methodology (DCF, LBO, Comps), and transaction milestone explicitly stated',
      'MBB: Clear leadership trajectory (fast-track promotion, client C-suite presentation) + quantified EBITDA/revenue lift',
    ],
    mandatoryFields: ['Education with GPA (if ≥3.6) / GMAT / honors (for analysts & MBA)', 'Deal sheet or structured case impact bullets', 'Quantified financial/commercial outcomes ($M/$B, bps, %, CAGR)', 'Concise Skills, Certifications (CFA/CPA/FINRA) & authentic Interests line'],
    bannedFields: ['Spilling onto page 2 (automatic credibility hit in IB & MBB)', 'Color bars, icons, avatars, or 2-column sidebars', 'Disclosing confidential non-public M&A client names', 'Generic buzzwords ("team player", "hardworking", "strong communication skills")'],
    highlights: ['Keep a crisp 1-line "Interests" row at the bottom (specific, memorable hooks like "Ultramarathons, 19th-century economic history" spark real interviewer rapport)', 'Highlight fast-track promotions or top-bucket ratings ("Promoted to Senior Associate 6 months ahead of cohort")', 'For quant/trading roles, emphasize Sharpe, PnL attribution, latency, and C++/Python research infra', 'Use NoteCV tabular numerals so every dollar figure and date column aligns vertically'],
    sections: [
      { h: '1. WSO Investment Banking Format Anatomy', bullets: ['Header: Centered Name (16–18pt bold), 1-line contact bar (City, Phone, Email, LinkedIn).', 'Education (top for Analysts/MBAs; bottom for Experienced): University, Degree, GPA, Honors, relevant coursework max 1 line.', 'Work & Deal Experience: Role header + 1-line summary + "Selected Transaction Experience" sub-bullets naming anonymized sector, deal value, and your exact model/CIM/diligence contribution.', 'Additional: Modeling tools (Excel, Capital IQ, FactSet, Bloomberg), Certifications (CFA/CPA), Languages, Interests.'] },
      { h: '2. MBB Consulting: Spiky Impact Over Broad Duties', p: ['McKinsey, BCG, and Bain screen for four traits: analytical problem solving, personal impact, leadership, and entrepreneurial drive. Structure every bullet around the decision you drove for a senior client (e.g., pricing overhaul, supply chain footprint, post-merger integration) and the dollar or basis-point result.'] },
      { h: '3. Anonymizing Confidential Deals Properly', p: ['Never name an unannounced sell-side or buy-side target. Write "$420M Sell-Side M&A Advisory for Mid-Market Healthcare SaaS Provider (Closed)" — recruiters immediately understand both the rigor and discretion.'] },
      { h: '4. The Formatting Precision Test', bullets: ['Check every period: either end all bullets with periods or none — never mix.', 'Check every date range: consistent spacing and dash style ("Jun 2023 – Present").', 'Check line fill: avoid awkward 1–2 word "widow" wrap lines that waste vertical space on a tight 1-page sheet.'] },
    ],
    rewrites: [
      { bad: 'Built financial models and prepared presentations for M&A deals in the technology sector.', good: '$680M Buy-Side Acquisition of B2B Payments Platform: Built operating & LBO sensitivity model across 5 debt tranches and authored 35-page Investment Committee memo; transaction closed at 11.4x EBITDA.', why: 'Specifies deal size, side, exact modeling artifact, IC deliverable, and closing multiple.', formula: 'Deal Value & Sector + Specific Model/Deliverable + Outcome/Multiple' },
      { bad: 'Helped retail client reduce costs and improve operations across multiple stores.', good: 'Led 4-person pricing & SKU rationalization workstream for $2.4B North American retailer; identified $38M annualized EBITDA uplift (+160 bps gross margin) adopted across 620 stores.', why: 'Shows team leadership, client scale, concrete commercial lever, and verified EBITDA impact.', formula: 'Leadership & Workstream + Client Scale + Dollar/bps P&L Impact' },
      { bad: 'Passed CFA Level 1 and have strong Excel and PowerPoint skills.', good: 'Certifications & Tools: CFA Level II Candidate; Financial Modeling (DCF, LBO, M&A Accretion/Dilution), Capital IQ, Bloomberg, FactSet, SQL, Python (Pandas).', why: 'Signals institutional-grade technical readiness instead of generic Office familiarity.', formula: 'Credential Level + Specific Valuation Methods & Market Data Terminals' },
    ],
    tplFaqs: [
      { q: 'Which template follows the Wall Street Oasis (WSO) IB standard?', a: 'Ivy League Classic IB (fg_01_ivy_classic) is engineered directly to WSO/Wharton 1-page US Letter proportions; pair with MBB Strategy Consulting (fg_04_mbb_consulting) for management consulting.' },
      { q: 'What about Quantitative Research and Hedge Fund resumes?', a: 'Use Wall Street Quant Researcher (fg_03_wallstreet_quant) to foreground math/CS pedigree, research benchmarks, and C++/Python/PyTorch systems.' },
      { q: 'Can I keep a full deal sheet in Master CV and pick 3 deals per application?', a: 'Yes — store every transaction as a block in NoteCV Master CV (/master) and assemble sector-specific 1-page resumes (TMT vs Healthcare vs FIG) in seconds.' },
    ],
    guideFaqs: [
      { q: 'Should I include SAT/GMAT scores on IB or MBB resumes?', a: 'Include GMAT (720+) or strong GRE for MBA/pre-MBA recruiting; omit SAT once you have 3+ years of full-time experience unless a specific PE headhunter requests it.' },
      { q: 'Is a 2-page resume ever acceptable for London banking or consulting?', a: 'London/EU experienced candidates (Director/VP+) occasionally use 2 pages on A4, but 1 crisp page remains the gold standard for Analysts, Associates, and Consultants globally.' },
      { q: 'What belongs in the Interests line?', a: '3–4 specific, honest hobbies that invite conversation (e.g., "Jazz piano, sourdough baking, Alpine trekking") — skip clichés like "reading, traveling, movies."' },
    ],
    exampleFaqs: [
      { q: 'Does the MBB sample export cleanly to both PDF and Word (.docx)?', a: 'Yes — free selectable PDF and native editable Word export with zero watermarks.' },
      { q: 'Can I adjust margins slightly to eliminate a 2-line overflow?', a: 'Yes, NoteCV’s 1-click density and margin tuner keeps your sheet locked cleanly to 1.00 page.' },
    ],
    related: ['en-ats-reality-2026', 'en-us-uk-ca-au-rules', 'en-new-grad-intern'],
    updated: '2026-12-28',
  },

  {
    slug: 'en-us-uk-ca-au-rules',
    lang: 'en',
    track: 'global',
    name: 'US vs UK vs Canada vs Australia Resume & CV Rules',
    nameEn: 'US vs UK vs Canada vs Australia Resume & CV Rules',
    category: 'Global & Overseas',
    kw: ['US vs UK resume difference', 'Canada resume format', 'Australia CV rules', 'US Letter vs A4 resume'],
    intro: 'Sending a US Letter resume to a London recruiter — or putting a headshot and date of birth on a Toronto application — signals you did not localize for the market. Here is the exact 2026 compliance matrix across the US, UK, Canada, and Australia.',
    introEn: 'Exact paper size, page length, photo bans, spelling conventions, and work-authorization rules across US, UK, CA, and AU.',
    audience: 'For international candidates, relocators, and remote applicants applying across Anglophone hiring markets.',
    templates: ['fg_06_london_minimal', 'fg_01_ivy_classic', 'fg_10_singapore_global', 'fg_218_en_swiss_marginalia_uk'],
    example: {
      src: 'tpl',
      seed: 'fg_06_london_minimal',
      tpl: 'fg_06_london_minimal',
      title: 'UK / Commonwealth A4 Photo-Free CV Sample',
      note: 'Built on NoteCV "London & EU Minimal" — A4 layout with clean British/Commonwealth conventions, zero headshot, and strict ATS linear text.',
      points: ['Proper A4 sizing for UK/AU/SG/EU — switches to US Letter in 1 click for US/Canada', 'Zero photo, zero DOB, zero nationality — compliant with EEOC (US), Equality Act (UK), and Australian Fair Work norms', 'Clear 1-line Work Authorization note where helpful (e.g. "UK Right to Work — No Sponsorship Required")'],
    },
    sixSecondChecklist: [
      'Paper matches destination: US Letter (8.5×11 in) for US & Canada; A4 (210×297 mm) for UK, Australia, NZ & Singapore',
      'Zero headshot, age, date of birth, gender, marital status, or full street address across ALL four countries',
      'Spelling matches target country: "Optimized / Analyzed" (US) vs "Optimised / Analysed" (UK/AU)',
      'Length fits local norm: US/CA 1 page (0–7 YOE); UK 2 pages standard for experienced; AU 2–3 pages acceptable for senior',
    ],
    mandatoryFields: ['Correct paper dimension (US Letter vs A4)', 'Localized spelling and phone format (+1 / +44 / +61)', 'Concise location (City, State/Country) + Work Rights if relocating', 'Quantified outcome bullets instead of responsibility lists'],
    bannedFields: ['Profile photos (triggers HR compliance rejection in US/UK/CA/AU)', 'Date of birth, age, marital status, religion, or national ID', 'Full street address (privacy risk — City & Country/Postcode is sufficient)', '"References available upon request" on US/UK resumes (optional only in AU)'],
    highlights: ['US & Canada: Call it a "Resume" (1 page standard), US Letter paper, concise bullet density, skip personal profile unless Senior+', 'United Kingdom: Call it a "CV" (2 pages standard for 3+ YOE), A4 paper, brief 2–3 line Profile at top is expected', 'Australia & New Zealand: A4 paper, 2–3 pages normal for mid/senior roles, clear work rights (Citizen / PR / 482 / 485) strongly improves callback rates', 'NoteCV Master CV lets you maintain one source and branch localized US Letter vs UK/AU A4 exports effortlessly'],
    sections: [
      { h: '1. Country-by-Country Quick Matrix', bullets: ['United States: US Letter · 1 page (2 only for 8–10+ YOE) · Photo banned · US English · No profile summary needed for ICs.', 'Canada: US Letter · 1–2 pages · Photo banned · Canadian/US English · State work permit/PR status clearly if immigrating.', 'United Kingdom: A4 · 2 pages standard (1 page for finance/new grad) · Photo banned · UK English · 2–3 line Personal Profile customary.', 'Australia: A4 · 2–3 pages common · Photo banned · AU English · Explicit Visa/Work Rights line helps agency recruiters fast-track you.'] },
      { h: '2. Why Headshots Get Resumes Discarded in Anglophone Markets', p: ['HR teams in the US, UK, Canada, and Australia operate under strict anti-discrimination laws (EEOC, UK Equality Act 2010, Canadian Human Rights Act). Including a headshot, birth date, or marital status creates legal liability — some enterprise recruiters will reject or redact the file before a hiring manager ever sees it.'] },
      { h: '3. Handling International Universities, Grades & Currencies', bullets: ['Translate unfamiliar grading scales cleanly: e.g. "GPA 3.8/4.0 (Top 5%)" for US/CA or "First-Class Honours equivalent" for UK.', 'Keep original currency for local revenue metrics or add a rough USD/GBP parenthetical for scale (e.g., "¥120M (~$17M USD) ARR").', 'Explain well-known domestic companies in 5 words if unknown abroad (e.g., "Meituan (China’s largest local-commerce platform)").'] },
      { h: '4. One-Click Paper & Locale Switching in NoteCV', p: ['Never re-build margins from scratch when applying to both New York and London. In NoteCV, store your core achievements in Master CV and flip between US Letter (`fg_02_silicon_mono`) and A4 (`fg_06_london_minimal`) with automatic density calibration.'] },
    ],
    rewrites: [
      { bad: 'Personal Info: Male, Age 27, Married, Chinese Citizen, No. 88 Zhongguancun Rd, Beijing [Headshot attached]', good: 'Alex Chen · London, UK (Skilled Worker Visa — Eligible to Transfer) · alex@email.com · linkedin.com/in/alexchen', why: 'Strips all legally sensitive PII and headshot while giving recruiters the exact location & work-rights signal they need.', formula: 'Name · City, Country (Work Rights) · Email · LinkedIn/GitHub' },
      { bad: 'Managed 80M RMB marketing budget for domestic e-commerce company.', good: 'Managed $11M (¥80M) annual performance marketing budget for a top-5 Asian e-commerce platform, lifting ROAS from 2.9x to 4.1x.', why: 'Contextualizes unfamiliar local currency and employer scale for US/UK/AU hiring managers.', formula: 'Verb + Contextualized Scale ($/£ + Company Context) + Universal KPI' },
    ],
    tplFaqs: [
      { q: 'Which templates work best for London, Sydney, and Singapore A4 CVs?', a: 'London & EU Minimal (fg_06_london_minimal), Singapore & APAC Global (fg_10_singapore_global), and Swiss Marginalia UK (fg_218_en_swiss_marginalia_uk) are calibrated natively for A4.' },
      { q: 'How do I switch between US Letter and A4 on the same resume?', a: 'Use the Paper Size toggle in NoteCV’s right toolbar — margins and line flow recalibrate automatically without clipping.' },
      { q: 'Does NoteCV automatically strip sensitive fields like address or ID number?', a: 'Yes, when deriving a resume from your Master CV Archive, private identity and full street address fields are redacted automatically.' },
    ],
    guideFaqs: [
      { q: 'If I am applying from abroad and need visa sponsorship, should I write that on my resume?', a: 'If you already hold work authorization (Citizen, PR, OPT, Graduate Route), state it clearly to boost callbacks. If you need sponsorship, leave it off the resume header and answer honestly on the application form.' },
      { q: 'Should I localize dates to DD/MM/YYYY vs MM/DD/YYYY?', a: 'Avoid ambiguous numeric dates completely! Always spell out the month ("Sep 2023 – Present"), which is 100% unambiguous globally.' },
      { q: 'Do UK or Australian recruiters still ask for Word (.docx) resumes?', a: 'Yes, recruitment agencies in London and Sydney frequently request `.docx` to strip contact headers before sending to clients. NoteCV exports native editable `.docx` free.' },
    ],
    exampleFaqs: [
      { q: 'Can I edit the London Minimal sample in British English and export A4 PDF?', a: 'Yes — it defaults to A4 and exports crisp selectable PDF and editable Word free.' },
      { q: 'Can I turn off photos globally across all templates?', a: 'Yes, NoteCV includes a 1-click Photo-Free Blind ATS toggle.' },
    ],
    related: ['en-ats-reality-2026', 'en-swe-engineering', 'en-finance-consulting'],
    updated: '2026-12-28',
  },

  {
    slug: 'en-new-grad-intern',
    lang: 'en',
    track: 'campus',
    name: 'New Grad & Zero-Internship Resume Playbook',
    nameEn: 'New Grad & Zero-Internship Resume Playbook',
    category: 'Campus & Intern',
    kw: ['new grad resume 2026', 'no internship resume', 'college student resume template', 'entry level ATS resume'],
    intro: 'Graduating without a Big Tech internship does not disqualify you — weak framing of your projects, coursework, and campus work does. Recruiters hiring interns and new grads look for three signals: technical or analytical fundamentals, proof you ship real artifacts independently, and clear graduation/start-date eligibility.',
    introEn: 'Turn academic projects, research, open source, and campus work into high-signal 1-page intern and new-grad resumes.',
    audience: 'For undergraduate and master’s students pursuing summer internships, co-ops, and 2026/2027 entry-level roles.',
    templates: ['fg_02_silicon_mono', 'fg_178_en_master_cs_us', 'fg_179_en_master_fin_uk', 'fg_221_en_bento_startup'],
    example: {
      src: 'tpl',
      seed: 'fg_178_en_master_cs_us',
      tpl: 'fg_178_en_master_cs_us',
      title: 'New Grad & Intern 1-Page Resume Sample (Education-First)',
      note: 'Built on NoteCV "US MSCS Graduate Application" — places Education, expected graduation date, and high-signal technical projects above the fold.',
      points: ['Expected graduation month/year (e.g., "Expected May 2027") is immediately visible for campus eligibility screening', 'Academic/personal projects read like real engineering/product work — with live URLs, test benchmarks, and users', 'Strictly 1 full page with zero fluff Objective statements'],
    },
    sixSecondChecklist: [
      'Education at the very top with University, Degree, Major, and Expected Graduation Month/Year',
      'GPA included if ≥ 3.5/4.0 (or Major GPA if significantly stronger); omitted cleanly if lower',
      '2–3 substantial Projects (capstone, OSS PRs, lab research, deployed apps) with GitHub/live demo links',
      'Strictly 1 page, zero high-school filler (unless a freshman applying for first-year programs)',
    ],
    mandatoryFields: ['Expected graduation date (Month + Year)', 'Concise Skills block aligned to target internship JD', '2–3 projects with verifiable code, data, or user outcomes', 'Relevant campus leadership, TA/RA roles, or competition placements'],
    bannedFields: ['Generic "Objective: Seeking a challenging internship to grow my skills"', 'Listing 12 basic intro courses ("Intro to Programming, Calculus I")', 'Tiny group homework labeled "Class Assignment" with zero metrics or deployment', 'Spilling onto page 2 as a student'],
    highlights: ['Treat your best 2 projects like real jobs: state the problem, architecture/method, testing/benchmarking, and real adoption', 'Teaching Assistant (TA) and Undergraduate Research Assistant (RA) roles count as strong relevant experience', 'Open-source merged PRs to recognized repos beat another generic To-Do app every time', 'Keep separate branches in Master CV for SWE vs Data vs PM internships instead of sending one generic sheet'],
    sections: [
      { h: '1. The Optimal New-Grad 1-Page Structure', bullets: ['Header (2 lines max): Name, City/State, Email, LinkedIn, GitHub / Portfolio.', 'Education: Degree, Expected Graduation Date, GPA (if ≥3.5), Honors/Scholarships, max 4–5 advanced relevant courses.', 'Experience (Internships, RA, TA, Campus Tech/Biz roles — skip if none and lead with Projects).', 'Projects (3 bullets each: architecture + hard technical/analytical choice + verifiable benchmark or user result).', 'Technical Skills & Leadership/Hackathons.'] },
      { h: '2. Upgrading Class Projects So They Do Not Look Like Homework', p: ['Drop "CS 301 Final Project" from the title. Give it a real product name, deploy it live or benchmark it against a baseline, write tests, and include the GitHub link. Quantify throughput, accuracy, latency, dataset size, or actual student/club users who tried it.'] },
      { h: '3. Turning Part-Time Jobs & Clubs Into Hireable Proof', p: ['Even retail, tutoring, or student club leadership works if you avoid chores: highlight scheduling 18 staff members, managing a $14K club budget, running a 400-attendee hackathon, or mentoring 35 freshmen in office hours.'] },
      { h: '4. Campus Recruiting Mistakes That Silently Cost Interviews', bullets: ['Missing graduation year — recruiters literally cannot tell if you qualify for Summer Intern vs New Grad.', 'Broken GitHub links or empty READMEs with zero screenshots or setup instructions.', 'Applying to SWE, Data, and Product with the exact same unedited resume.'] },
    ],
    rewrites: [
      { bad: 'Built a movie recommendation app for my database class using Python and SQL.', good: 'CineMatch — Collaborative-Filtering Movie Recommender (Python, FastAPI, PostgreSQL, React): Indexed 25M MovieLens ratings with pgvector ANN search, cutting top-20 query latency from 1.9s to 65ms (live demo + 92% pytest coverage).', why: 'Upgrades a class assignment into a deployed, benchmarked, tested software artifact.', formula: 'Project Name + Stack + Data Scale + Latency/Accuracy Benchmark + Proof Link' },
      { bad: 'Teaching Assistant for Data Structures class, graded homework and held office hours.', good: 'Undergraduate TA, Data Structures & Algorithms (180 students): Led weekly 30-student recitations, authored 6 automated Python grading suites cutting grading turnaround 50%, and mentored 40+ students on C++ memory debugging.', why: 'Shows scale, technical automation initiative, and communication clarity.', formula: 'Scope (Class Size) + Initiative/Artifact + Efficiency or Student Outcome' },
    ],
    tplFaqs: [
      { q: 'Which NoteCV templates work best for CS, Finance, and Startup new grads?', a: 'CS/SWE students should pick Silicon Mono (fg_02_silicon_mono) or US MSCS (fg_178_en_master_cs_us); Finance/Consulting grads pick UK/Global MFin (fg_179_en_master_fin_uk) or Ivy Classic (fg_01_ivy_classic).' },
      { q: 'Should I put Skills above Experience as a student?', a: 'Put Education first, then Technical Skills (2–3 crisp lines), then Experience and Projects so recruiters see your eligibility and stack within 5 seconds.' },
      { q: 'Is NoteCV free for students without a .edu verification?', a: 'Yes — free for everyone, no login and no credit card needed.' },
    ],
    guideFaqs: [
      { q: 'Should I leave off my GPA if it is 3.1?', a: 'Yes, omit cumulative GPA below ~3.4–3.5 unless a specific employer requires it; if your Major GPA is 3.7+, list "Major GPA: 3.7/4.0" instead.' },
      { q: 'How many hackathons or projects should I include?', a: '2–3 deep, well-documented projects beat 6 shallow one-line projects every time.' },
      { q: 'Can I include high school honors as a junior or senior?', a: 'Remove high school details once you enter sophomore/junior year unless it is an extraordinary national/international olympiad medal (IMO/IOI).' },
    ],
    exampleFaqs: [
      { q: 'Can I replace the sample projects with my own coursework and export immediately?', a: 'Yes — click "Use Template" and export clean vector PDF or Word free.' },
      { q: 'Does NoteCV warn me if my resume accidentally spills onto page 2?', a: 'Yes, the live paper preview shows exact page boundaries and lets you calibrate spacing to fit 1 page cleanly.' },
    ],
    related: ['en-swe-engineering', 'en-ats-reality-2026', 'en-academic-phd-cv'],
    updated: '2026-12-28',
  },

  {
    slug: 'en-academic-phd-cv',
    lang: 'en',
    track: 'academic',
    name: 'PhD & Academic CV Without LaTeX Pain',
    nameEn: 'PhD & Academic CV Without LaTeX Pain',
    category: 'Academic & PhD',
    kw: ['academic CV template', 'PhD application CV', 'LaTeX resume alternative', 'postdoc faculty CV'],
    intro: 'An Academic CV is NOT a 1-page industry resume. Admissions committees and faculty search panels evaluate verifiable scholarly evidence: peer-reviewed publications, clear authorship credit, research trajectory, grants/fellowships, teaching, and academic service — rendered in clean serif typography without wrestling LaTeX packages.',
    introEn: 'Build multi-page PhD, Postdoc, and Tenure-Track Academic CVs with proper publication standards and zero LaTeX debugging.',
    audience: 'For PhD applicants, Research Assistants, Postdocs, Fellowship candidates, and Tenure-Track faculty.',
    templates: ['fg_11_latex_academic', 'fg_13_phd_fellowship', 'fg_12_ai_researcher', 'fg_15_faculty_tenure', 'fg_14_clinical_medical'],
    example: {
      src: 'tpl',
      seed: 'fg_11_latex_academic',
      tpl: 'fg_11_latex_academic',
      title: 'LaTeX-Grade Academic & PhD CV Sample (Multi-Page)',
      note: 'Built on NoteCV "LaTeX Academic CV" — classic academic serif hierarchy with hanging-indent citations, ORCID/Scholar links, and clean multi-page flow.',
      points: ['Education, Research Interests, and Publications placed front and center — never buried below skills', 'Publications separated cleanly into Peer-Reviewed Journals/Conferences vs Preprints/Under Review, with your name bolded', 'Zero Overleaf compile errors — edit plain Markdown or form blocks and export selectable multi-page PDF'],
    },
    sixSecondChecklist: [
      'Name, affiliation, academic email, Google Scholar, ORCID, and personal lab/homepage clickable in the header',
      'Research Interests narrowed to 3–4 concrete subfields matching the target PI or department',
      'Publications follow one consistent citation format with your name bolded, `*` equal contribution, and venue acceptance status accurate',
      'Multi-page (2–3 pages for PhD; 3–6+ for Postdoc/Faculty) with zero orphaned section headers at page bottoms',
    ],
    mandatoryFields: ['Education (with thesis title & advisor name)', 'Publications separated by Peer-Reviewed vs Preprints/Submitted', 'Research Experience (method, benchmark, independent contribution)', 'Grants/Fellowships, Teaching/Mentoring, Service & References'],
    bannedFields: ['Mixing "Under Review" or "In Preparation" manuscripts into Published lists', 'Squeezing a 3-page academic record into 1 unreadable 8pt page', 'Headshots, birth date, or commercial marketing hype ("disruptive synergy")', 'Inventing impact factors or inflating author order'],
    highlights: ['Include exact fellowship/grant role (PI, Co-PI, Key Personnel), agency, award ID, and funding amount where applicable', 'List reviewing service explicitly (e.g., Reviewer: NeurIPS 2025, CVPR 2026, IEEE TPAMI)', 'Include both your full Academic CV and a crisp 1-page Industry Research Resume as separate branches in NoteCV Master CV', 'Switch effortlessly between US Letter (North American PhD) and A4 (UK/EU/ETH/Oxbridge/APAC)'],
    sections: [
      { h: '1. Canonical Academic CV Section Order', bullets: ['1. Header (Name, Affiliation, Email, Google Scholar, ORCID, arXiv, GitHub, Homepage).', '2. Research Interests (1–2 lines, sharply aligned to target lab/faculty).', '3. Education (Institution, Degree, Years, Thesis Title, Advisor, GPA/Distinctions).', '4. Publications & Preprints (Peer-Reviewed Journals / Conference Proceedings / Preprints & Under Review).', '5. Research Experience & Grants/Fellowships.', '6. Teaching, Mentoring, Academic Service (PC/Reviewer), Invited Talks, Technical Skills & References.'] },
      { h: '2. Honest Publication Formatting & Authorship Norms', p: ['Bold your name in every citation (`**A. Patel***, B. Kim, C. Chen†`). Clearly denote equal contribution (`*`) and corresponding authorship (`†`). Include clickable `[PDF]` and `[Code]` links alongside venue tier or spotlight/oral honors (e.g., "CVPR 2026, Oral, Top 1%").'] },
      { h: '3. PhD Applicant (2–3 Pages) vs. Faculty Dossier (4+ Pages)', p: ['Prospective PhD students should lead with Education → Research Interests → Publications/Preprints → Research Experience (describing hypotheses, experimental rigor, and independent work). Postdocs and Tenure-Track candidates should place Academic Appointments, Grants/Funding, and Peer-Reviewed Publications ahead of Skills.'] },
      { h: '4. Escaping LaTeX Margin & Overleaf Maintenance Pain', p: ['Academics love LaTeX aesthetics, not debugging `moderncv` package conflicts 20 minutes before a fellowship deadline. NoteCV renders authentic serif academic typography directly in the browser from plain CVMD Markdown — and keeps your full publication archive reusable inside Master CV.'] },
    ],
    rewrites: [
      { bad: 'Worked in ML lab on language models and submitted a paper to a conference.', good: 'Graduate Research Assistant, NLP Lab (Advisor: Prof. M. Rivera) — Designed sparse KV-cache eviction for 128K-context transformers; cut inference memory 41% with <0.3% drop on RULER benchmark (1st author, under review at NeurIPS 2026; code & arXiv linked).', why: 'Provides advisor, exact algorithmic contribution, benchmark name, quantitative trade-off, and honest review status.', formula: 'Title & Advisor + Technical Method + Benchmark Result + Accurate Venue Status' },
      { bad: 'Publications: Paper on protein folding (2025), Paper on graph neural nets (2024).', good: '[C1] **E. Lin***, R. Sato, D. Park. "Equivariant Flow Matching for Multi-Chain Protein Docking." *ICML 2025* (Spotlight, Top 3%). [[arXiv](...)] [[Code](...)]', why: 'Uses complete, verifiable scholarly citation format with bolded author name, equal contribution, and links.', formula: '[ID] **Author** (flags), Co-authors. "Title." *Venue Year* (Distinction). [Links]' },
    ],
    tplFaqs: [
      { q: 'Which NoteCV template gives an authentic LaTeX Academic CV look?', a: 'LaTeX Academic CV (fg_11_latex_academic) and PhD & Fellowship Application (fg_13_phd_fellowship) provide classic serif academic typography; Faculty Tenure-Track Dossier (fg_15_faculty_tenure) supports longer multi-page dossiers.' },
      { q: 'Can I maintain my full Academic CV and derive a 1-page industry ML resume?', a: 'Yes! Store all papers, research blocks, and projects in NoteCV Master CV (/master) and branch a 1-page industry version in one click.' },
      { q: 'Are multi-page headers and page breaks handled cleanly?', a: 'Yes — NoteCV prints crisp vector multi-page PDFs with live visual page-break boundaries in the editor.' },
    ],
    guideFaqs: [
      { q: 'Should I list references with full emails on my PhD CV?', a: 'List 2–3 faculty referees (Name, Title, Department, Institution, Official Email) after confirming their consent; otherwise write "References available upon request."' },
      { q: 'Should I put an industry skills matrix at the top of an Academic CV?', a: 'No. Place Technical/Experimental Skills near the bottom of an Academic CV — research output and publications always come first.' },
      { q: 'US Letter or A4 for PhD applications?', a: 'Use US Letter for US/Canadian universities and A4 for UK, EU (ETH, Oxford, Cambridge, Max Planck), Singapore, and Australia.' },
    ],
    exampleFaqs: [
      { q: 'How do I bold my own name inside every publication entry?', a: 'Wrap your name in double asterisks (`**Your Name**`) in Markdown or toggle bold directly on the canvas.' },
      { q: 'Are arXiv and Google Scholar links clickable in the exported PDF?', a: 'Yes, all inline links export as native clickable PDF annotations.' },
    ],
    related: ['en-new-grad-intern', 'en-ats-reality-2026', 'en-us-uk-ca-au-rules'],
    updated: '2026-12-28',
  },

  // ---- 2 Native JA Geek Guides ----
  {
    slug: 'ja-engineer-shokumu',
    lang: 'ja',
    track: 'tech',
    name: 'エンジニア向け GitHub/Markdown 職務経歴書 & STAR 定量化ガイド',
    nameEn: 'Japanese Engineer Shokumu-Keirekisho (Markdown & STAR Quantification)',
    category: '技術・データ・PdM',
    kw: ['エンジニア 職務経歴書 書き方', 'Markdown 職務経歴書', 'IT転職 職務経歴書 テンプレート', '職務経歴書 定量化'],
    intro: '日本の IT エンジニア中途採用（メガベンチャー・SaaS・外資系）では、Word の装飾表よりも「A4・2 ページ前後に凝縮された論理的な職務経歴書」と「GitHub / Zenn / Qiita の技術アウトプット」が圧倒的に評価されます。Markdown ベースで版管理しつつ、課題→技術選定→定量成果（STAR）を明快に伝える実践ガイドです。',
    introEn: 'Build clean 2-page Japanese engineering Shokumu-Keirekisho with Markdown workflow, technical trade-offs, and STAR metrics.',
    audience: 'Web バックエンド・フロントエンド・インフラ/SRE・AI・PdM・BrSE として日本企業／外資系 IT へ転職するエンジニア向け。',
    templates: ['fg_181_ja_shokumu_swe', 'fg_182_ja_shokumu_pm', 'fg_186_ja_shokumu_bridge', 'fg_227_ja_banner_split_gaishi', 'fg_262_ja_date_left_modern'],
    example: {
      src: 'tpl',
      seed: 'fg_181_ja_shokumu_swe',
      tpl: 'fg_181_ja_shokumu_swe',
      title: 'IT バックエンドエンジニア 職務経歴書サンプル（A4・2 ページ逆編年体）',
      note: 'NoteCV 公式「日系 IT バックエンド職務経歴書（2 ページ）」テンプレートの実例。証明写真なし・逆編年体・技術スタック表・定量成果を完備。',
      points: ['職務経歴書には原則として証明写真を貼らず（写真は履歴書側のみ）、冒頭に 3 行の職務要約と GitHub/Zenn リンクを配置', '直近の経歴から書く「逆編年体」を採用し、プロジェクトごとに【規模・役割 / 技術環境 / 課題と施策 / 成果】を構造化', '単なる使用技術リストではなく、なぜその構成を選んだか（トレードオフ）と障害削減・性能改善の数値を明記'],
    },
    sixSecondChecklist: [
      '証明写真なし・A4 縦 2 ページ（長くても 3 ページ以内）で情報がスッキリ収まっている',
      '冒頭の「職務要約（3〜5 行）」と「活かせる経験・スキル」だけで主力スタックと得意領域が一瞬で伝わる',
      '各プロジェクトにチーム規模・自分の担当フェーズ（要件定義〜運用）・技術環境・定量成果が入っている',
      'GitHub / Zenn / Qiita / 登壇資料（Speaker Deck）など実力を裏付ける URL がクリック可能になっている',
    ],
    mandatoryFields: ['職務要約（3〜5 行のキャリア概要）', '逆編年体の職務経歴（プロジェクト規模・役割・技術スタック）', 'STAR 形式の課題・技術選定・定量成果', 'GitHub / 技術ブログ / 登壇・OSS 実績'],
    bannedFields: ['職務経歴書への証明写真貼付（履歴書と混同する典型ミス）', '「詳細設計・実装・テストを担当」だけの業務一覧（成果・難易度が不明）', '実務未経験の技術を並べただけの星評価（★★★★☆）スキル表', '4〜5 ページに及ぶ冗長な常駐案件の羅列'],
    highlights: ['メガベンチャー・外資系では逆編年体（最新職歴が上）が標準。採用担当は直近 2〜3 年の再現性を最重視します', '受託・SES 出身でも「顧客課題の整理」「設計改善」「テスト自動化・レビュー標準化」を切り出せば自社開発企業に十分評価されます', 'NoteCV なら CVMD 1.0 Markdown で職務経歴書を管理し、日系企業向け A4 と外資系向け英文レジュメをマスター経歴庫からワンクリック分岐可能', 'テキスト選択可能なベクター PDF で出力されるため、HERP・Green・Findy・ビズリーチ等の採用システムでも文字化けゼロ'],
    sections: [
      { h: '1. 日本のエンジニア職務経歴書：黄金の 2 ページ構成', bullets: ['1 ページ目：タイトル・氏名・GitHub/Zenn → 職務要約（3〜5 行）→ 活かせる経験・技術スタック → 直近の職務経歴（最新プロジェクト 1〜2 件を詳述）。', '2 ページ目：過去の職務経歴（古くなるほど簡潔に圧縮）→ OSS・技術ブログ・登壇実績 → 自己 PR（再現性のある強みを 2〜3 点）。', '文字サイズ 10〜10.5pt、余白しっかり確保。Word での崩れを避け、Markdown / フォームから A4 PDF を一発出力するのが最短です。'] },
      { h: '2. 「作業の羅列」から抜け出す STAR 定量化のコツ', p: ['面接官が知りたいのは「何を担当したか」ではなく「あなたがいたことでシステムや事業がどう変わったか」です。レスポンス時間（P99）、障害件数、インフラ月額コスト、デプロイ所要時間、テストカバレッジ、開発リードタイムなど、エンジニアならではの一次指標で前後比較を書きましょう。'] },
      { h: '3. 技術スタック表の誠実な書き方（星評価・ドットバー禁止）', p: ['「Go ★★★★☆」のような主観スコアは面接官から最も敬遠されます。「Go（実務 4 年：高負荷 API 設計・goroutine 並行制御・pprof チューニング）」「AWS（実務 3 年：ECS/Aurora/Terraform による IaC 構築）」のように年数と実務レベルを 1 行で添えてください。'] },
      { h: '4. マスター経歴庫で「日系 2 ページ」と「外資英文 1 ページ」を両立', p: ['NoteCV のマスター経歴庫（/master）に全プロジェクトを一度記録しておけば、日系企業向けには丁寧な日本語 2 ページ職務経歴書、外資系向けには US Letter 1 ページ英文 ATS レジュメを 1 クリックで出し分けできます。'] },
    ],
    rewrites: [
      { bad: 'ECサイトのバックエンド開発を担当。Go と MySQL を使って API 実装やバグ修正を行った。', good: '月間 300 万 PV の EC 決済 API を Go / MySQL で刷新（6 名チーム・テックリード）：N+1 解消と Redis キャッシュ導入により注文 API の P99 レイテンシを 520ms→110ms へ 79% 短縮し、繁忙期ピーク時も障害ゼロを達成。', why: '規模・立場・具体施策・数値（P99・無障害）を揃え、再現可能な技術力を証明しています。', formula: 'サービス規模・役割 ＋ 技術施策 ＋ P99/コスト/品質の前後数値' },
      { bad: 'CI/CD の整備やテストコードの作成を行い、開発効率を改善した。', good: 'GitHub Actions による自動テスト・カナリアリリース基盤を構築し、E2E テスト並列化でビルド時間を 28 分→6 分へ短縮。リリース頻度を週 1 回から日次へ引き上げ、本番デプロイ起因のロールバックを年間 9 件→1 件へ削減。', why: '抽象的な「効率化」をビルド時間・デプロイ頻度・障害件数という Four Keys 指標に落とし込んでいます。', formula: '導入ツール・仕組み ＋ 時間/頻度/障害件数の定量的変化' },
    ],
    tplFaqs: [
      { q: 'エンジニア職務経歴書で一番おすすめのテンプレートは？', a: 'バックエンド・フルスタックなら「日系 IT バックエンド職務経歴書（2 ページ）」(fg_181_ja_shokumu_swe)、外資系志望なら「外資系バナー分割 EM」(fg_227_ja_banner_split_gaishi) が最適です。' },
      { q: '職務経歴書に顔写真は必要ですか？', a: '不要です。顔写真は「履歴書」のみに貼付し、職務経歴書は写真なし・テキスト中心のすっきりした構成にするのが日本企業・外資系共通のマナーです。' },
      { q: 'Markdown のまま編集して PDF や Word に書き出せますか？', a: 'はい。CVMD 1.0 Markdown とフォーム編集をリアルタイム同期でき、無料・透かしなしでベクター PDF と Word（.docx）を出力できます。' },
    ],
    guideFaqs: [
      { q: '経験社数が 4 社以上あり、2 ページに収まりません。どうすればよいですか？', a: '直近 2 社を詳しく書き、5 年以上前の経歴は「会社名・期間・役割・1 行サマリー」に圧縮して 2〜3 ページ以内に収めるのが鉄則です。' },
      { q: '守秘義務でクライアント名や詳細売上を書けない場合は？', a: '「大手金融機関向け基幹システム」「月間数百万リクエスト規模の BtoC SaaS」のように業界と規模感だけ抽象化して記載すれば問題ありません。' },
      { q: '自己 PR は何文字くらいが適切ですか？', a: '箇条書き 2〜3 項目、合計 250〜400 字程度がベストです。具体的なプロジェクト根拠を 1 行添えると説得力が格段に上がります。' },
    ],
    exampleFaqs: [
      { q: 'サンプルの職務経歴書はそのまま編集して使えますか？', a: 'はい。登録不要でエディタに読み込み、ご自身の経歴・技術スタックに書き換えて無料 PDF 出力できます。' },
      { q: '日英バイリンガルで外資系向けにも切り替えられますか？', a: 'はい。マスター経歴庫に実績を保存し、英文テンプレートへワンクリックで分岐作成できます。' },
    ],
    related: ['ja-mhlw-rirekisho', 'en-swe-engineering', 'en-ats-reality-2026'],
    updated: '2026-12-28',
  },

  {
    slug: 'ja-mhlw-rirekisho',
    lang: 'ja',
    track: 'global',
    name: '厚生労働省様式・履歴書マナー完全ガイド（新卒・中途・IT）',
    nameEn: 'Japanese MHLW / JIS Rirekisho Etiquette & Format Guide',
    category: '海外・グローバル就職',
    kw: ['履歴書 厚生労働省 テンプレート', 'JIS規格 履歴書 無料 PDF', '新卒 中途 履歴書 マナー', '履歴書 学歴 職歴 書き方'],
    intro: '日本の就職・転職活動で提出する「履歴書」は、自由形式の職務経歴書とは異なり、公的プロフィール帳票としての正確さとマナーが厳しく見られます。厚生労働省推奨様式（性別任意・通勤時間・扶養家族削除の最新基準）に準拠し、元号/西暦統一・学歴職歴の締め方・証明写真の規定まで 1 ページで完全網羅します。',
    introEn: 'Complete guide to modern MHLW-compliant Japanese Rirekisho etiquette: dates, education/career rows, photo norms, and PDF delivery.',
    audience: '新卒就活生、第二新卒・中途転職者、日本企業・日系大手へ応募する海外出身人材向け。',
    templates: ['fg_223_ja_rirekisho_jis_grad', 'fg_224_ja_rirekisho_jis_mid', 'fg_225_ja_rirekisho_jis_it', 'fg_187_ja_rirekisho_shinsotsu', 'fg_188_ja_rirekisho_tenshoku'],
    example: {
      src: 'tpl',
      seed: 'fg_223_ja_rirekisho_jis_grad',
      tpl: 'fg_223_ja_rirekisho_jis_grad',
      title: '厚生労働省推奨様式 履歴書サンプル（A4・証明写真枠付き）',
      note: 'NoteCV 公式「JIS / 厚労省準拠 履歴書」テンプレート。表組み枠線・証明写真枠・学歴職歴欄・免許資格欄・志望動機欄を美しく自動配置。',
      points: ['最新の厚生労働省様式に準拠し、性別欄は任意記載・不要な個人情報項目を排除した公正採用仕様', '年号は全欄で「西暦（2026 年 4 月）」または「和暦（令和 8 年 4 月）」のどちらかに完全統一', '学歴・職歴の末尾に「以上」を右寄せ配置、免許・資格は正式名称で取得年月順に整列'],
    },
    sixSecondChecklist: [
      '提出日（メール送付日または郵送日）が最新の日付に更新されている',
      '全項目を通じて西暦または和暦が 100% 統一されている（混在は最も多い減点ミス）',
      '証明写真がスーツ着用・無地背景・3 か月以内撮影の鮮明なデータで正しく収まっている',
      '学歴は正式名称（例：「高校」ではなく「高等学校」）、職歴末尾に「現在に至る」「以上」が抜けていない',
    ],
    mandatoryFields: ['提出日付・ふりがな・連絡先・証明写真（縦40mm×横30mm比率）', '正式名称による学歴・職歴（「現在に至る」「以上」）', '正式名称の免許・資格（例：普通自動車第一種運転免許、JLPT N1）', '応募企業に合わせた志望動機・本人希望記入欄（「貴社規定に従います」）'],
    bannedFields: ['西暦と和暦の混在（例：生年月日は平成、職歴は 2023 年）', '学校名・企業名の略称（「〇〇大」「(株)〇〇」は NG、「株式会社〇〇」と正式記載）', '本人希望欄に未合意の細かい年収・残業拒否条件を書き連ねる', 'スナップ写真・自撮り・背景が雑然とした写真の使用'],
    highlights: ['厚生労働省の最新履歴書様式例（2021 年改定以降）に基づき、公平選考に配慮したクリーンな項目設計を採用', 'IT・外資系や Web 応募では「西暦統一」が読みやすく実務標準になりつつあります', 'PDF ファイル名は必ず「履歴書_山田太郎_20260401.pdf」のように氏名と書類種別を明記', '履歴書（1 枚）＋職務経歴書（2 枚）を NoteCV 内で一括管理し、フォントとトーンを統一可能'],
    sections: [
      { h: '1. 厚生労働省推奨様式と旧 JIS 様式の違い', p: ['旧 JIS 規格様式にあった「性別（男・女選択）」「通勤時間」「扶養家族数」「配偶者」などの項目は、公正採用選考の観点から厚生労働省の新様式では任意記載または削除されています。NoteCV の最新履歴書テンプレートは現代の採用コンプライアンスに適合しつつ、紙面美と伝統的な一覧性を両立しています。'] },
      { h: '2. 学歴・職歴・資格欄の厳密な書き方ルール', bullets: ['学歴：新卒・中途とも高等学校卒業（または入学）から記載するのが一般的。「〇〇県立〇〇高等学校 卒業」「〇〇大学 経済学部 経済学科 入学／卒業」。', '職歴：株式会社は略さず「株式会社〇〇 入社」、退職は「一身上の都合により退職」または「会社都合により退職」。在職中は最終行に「現在に至る」、次行右端に「以上」。', '免許・資格：TOEIC は「TOEIC 公開テスト 860 点取得」、日本語能力試験は「日本語能力試験 N1 合格」のように正式名称＋スコアで記載。'] },
      { h: '3. 志望動機・自己 PR・本人希望欄の書き分け', bullets: ['志望動機：企業サイトの一文を丸写しせず、「自分の経験・強み × 応募先の事業課題・ポジション」の接点を 200〜300 字で端的に書く。', '本人希望記入欄：特別な事情（勤務地制約や入社可能日など）がない限り「貴社規定に従います。」と 1 行で結ぶのが標準マナー。'] },
      { h: '4. Web 提出・メール添付時の最終チェックリスト', p: ['メール添付時は Word（.docx）のまま送らず、レイアウト崩れしない PDF 形式で送付するのが原則です。印刷して持参する場合は A4（または A3 二つ折り）の上質紙を使い、文字潰れや写真のズレがないか事前確認してください。'] },
    ],
    rewrites: [
      { bad: '2018.4 〇〇大入学 / 令和4年3月 同校卒業 / (株)ABC入社', good: '2018 年 4 月　〇〇大学 工学部 情報工学科 入学｜2022 年 3 月　同大学 卒業｜2022 年 4 月　株式会社 ABC 入社（現在に至る）　以上', why: '西暦への完全統一、学部学科・株式会社の正式名称、「現在に至る」「以上」の正確な締め方に修正しました。', formula: '統一表記の年月 ＋ 正式名称（学部・株式会社） ＋ 規定の結び' },
      { bad: '本人希望欄：年収 650 万円以上希望。フルリモート必須。残業は月 10 時間まで。', good: '本人希望記入欄：貴社規定に従います。（入社可能日：内定後 1 か月程度で調整可能です）', why: '条件交渉は面接やオファー面談で行うのが日本採用の鉄則。履歴書には入社時期など客観事項のみ簡潔に記します。', formula: '「貴社規定に従います。」＋ 必要最小限の客観条件（入社可能日など）' },
    ],
    tplFaqs: [
      { q: '新卒・中途・IT 職でどの履歴書テンプレートを選べばよいですか？', a: '新卒は (fg_223_ja_rirekisho_jis_grad / fg_187_ja_rirekisho_shinsotsu)、中途転職は (fg_224_ja_rirekisho_jis_mid / fg_188_ja_rirekisho_tenshoku)、IT エンジニア向けは (fg_225_ja_rirekisho_jis_it) をおすすめします。' },
      { q: '証明写真はブラウザ上でそのままトリミングして貼り付けできますか？', a: 'はい。エディタ右側の写真パネルから画像をアップロードするだけで、履歴書枠にぴったりの縦横比・余白へ自動配置されます。' },
      { q: 'コンビニプリント用の A4 PDF 出力にも対応していますか？', a: 'はい。標準 A4（210×297mm）の鮮明なベクター PDF を無料でダウンロードでき、そのまま印刷・Web 提出の両方に使えます。' },
    ],
    guideFaqs: [
      { q: '手書きとパソコン作成、どちらが有利ですか？', a: '現代の採用では 95% 以上がパソコン作成（PDF 提出）を推奨または指定しています。丁寧さよりも誤字脱字ゼロ・統一フォーマット・読みやすさが重視されます。' },
      { q: '履歴書の「ふりがな」はひらがなとカタカナどちらですか？', a: '様式に「ふりがな」とあればひらがな、「フリガナ」とあればカタカナで合わせるのが細かいマナーです。' },
      { q: '海外出身で在留資格がある場合はどこに書けばよいですか？', a: '備考欄または本人希望記入欄に「在留資格：技術・人文知識・国際業務（就労制限なし）」と 1 行添えると採用担当者の確認がスムーズになります。' },
    ],
    exampleFaqs: [
      { q: 'サンプルの日付や学歴欄はすぐ差し替えられますか？', a: 'はい。フォームまたは直接編集で数分あればご自身の正式な履歴書が完成します。' },
      { q: '履歴書と職務経歴書をセットで管理できますか？', a: 'はい。NoteCV 内で両ドキュメントを保存・管理し、応募企業ごとに志望動機だけ差し替えて出力できます。' },
    ],
    related: ['ja-engineer-shokumu', 'en-ats-reality-2026', 'en-us-uk-ca-au-rules'],
    updated: '2026-12-28',
  },

  // ---- 2 Native KO Geek Guides ----
  {
    slug: 'ko-dev-career-desc',
    lang: 'ko',
    track: 'tech',
    name: '개발자 2페이지 경력기술서 작성법 · 노션 PDF 대안',
    nameEn: 'Korean Developer 2-Page Career Description (Notion PDF Alternative)',
    category: '기술·데이터·PM',
    kw: ['개발자 경력기술서 작성법', '노션 이력서 PDF 단점', '백엔드 이력서 템플릿', '네카라쿠배 이력서'],
    intro: '네카라쿠배·토스·당근 등 국내 IT 기업 채용에서 노션(Notion) 링크나 노션 PDF 내보내기는 페이지 잘림·여백 낭비·ATS 파싱 오류로 서류 탈락의 숨은 원인이 됩니다. 핵심 프로젝트 3~4개를 A4 2페이지 안에 문제-해결-수치 구조로 압축하는 개발자 경력기술서 실전 가이드입니다.',
    introEn: 'Replace broken Notion PDF exports with crisp A4 2-page Korean developer career descriptions anchored in engineering metrics.',
    audience: '국내 IT 플랫폼·스타트업·게임·반도체 분야 백엔드/프론트엔드/모바일/AI 신입 및 경력 개발자.',
    templates: ['fg_189_ko_backend_swe', 'fg_229_ko_profile_table_swe', 'fg_265_ko_authority_framed_swe', 'fg_190_ko_game_client', 'fg_191_ko_semiconductor'],
    example: {
      src: 'tpl',
      seed: 'fg_189_ko_backend_swe',
      tpl: 'fg_189_ko_backend_swe',
      title: '백엔드 개발자 경력기술서 샘플 (A4 · 문제-해결-수치 중심)',
      note: 'NoteCV 공식 한국어 백엔드 개발자 템플릿 실례. 증명사진 없이 핵심 기술 스택, 트래픽 규모, 장애 개선 수치를 한눈에 전달합니다.',
      points: ['노션 PDF처럼 표나 문단이 페이지 경계에서 잘리지 않도록 A4 정밀 페이지 제어 지원', '각 프로젝트를 [배경/트래픽 규모 → 병목 원인 → 기술적 선택과 트레이드오프 → 전후 수치] 4단으로 구조화', 'GitHub, 기술 블로그(Velog/Tistory), 오픈소스 PR 링크를 벡터 PDF 하이퍼링크로 완벽 보존'],
    },
    sixSecondChecklist: [
      'A4 2페이지 이내(주니어 1~2페이지)에 핵심 프로젝트가 페이지 끊김 없이 깔끔하게 배치됨',
      '증명사진·주민번호·가족관계·키/몸무게 등 불필요한 개인정보 완전 제거',
      '단순 기능 구현("로그인 API 개발")이 아닌 트래픽·TPS·응답속도(P99)·비용 절감 수치 포함',
      '기술 스택 나열 시 상/중/하 별점(★★★★☆) 대신 실제 프로덕션 활용 범위 명시',
    ],
    mandatoryFields: ['핵심 요약(3줄) 및 GitHub / Velog 링크', '역순 경력 및 프로젝트별 기여도·규모', '문제 정의 → 기술 의사결정 → 정량적 개선 결과', '트러블슈팅 또는 성능·비용 최적화 사례'],
    bannedFields: ['노션 웹페이지를 그대로 PDF 인쇄해 5~7페이지로 늘어진 문서', '별점·퍼센트 게이지(Java 90%) 같은 주관적 스킬 바', '회사 소개만 길고 본인이 실제로 작성한 코드·의사결정이 불명확한 서술', '단순 CRUD·유지보수 나열과 수치 없는 "성능을 크게 개선함" 표현'],
    highlights: ['채용 플랫폼(원티드·점핏·그리팅·나인하이어) 업로드 시 선형 텍스트 PDF가 파싱 오류 없이 가장 안전하게 열람됩니다', '토글(Toggle)로 숨겨진 노션 링크는 면접관이 클릭하지 않는 경우가 많아 정제된 2페이지 PDF 제출이 훨씬 유리합니다', '기술 블로그(Velog)나 GitHub PR을 프로젝트 bullet 끝에 자연스럽게 연결하면 서류 통과율이 크게 올라갑니다', 'NoteCV 마스터 경력함에 모든 프로젝트를 쌓아두고 국문 2페이지 경력기술서와 해외 영문 1페이지 이력서를 동시에 관리하세요'],
    sections: [
      { h: '1. 왜 노션(Notion) PDF 대신 전용 A4 이력서 엔진을 써야 할까?', bullets: ['노션 PDF 내보내기는 A4 비율을 무시해 코드 블록·콜아웃·프로젝트 제목이 페이지 중간에서 뚝 끊깁니다.', '노션 링크만 제출하면 사내 보안망에서 외부 페이지 접속이 차단되거나 평가 시스템(ATS) 미리보기가 깨집니다.', 'NoteCV는 Markdown(CVMD 1.0) 편집의 쾌적함은 그대로 유지하면서 A4 페이지 경계·줄간격·벡터 폰트를 1mm 오차 없이 제어합니다.'] },
      { h: '2. 면접관이 질문하고 싶게 만드는 프로젝트 서술 공식', p: ['"무엇을 만들었다"보다 "왜 기존 방식이 한계였고, A 대신 B를 선택해 어떤 수치가 바뀌었는가"가 핵심입니다. 예: 대용량 정산 배치 지연 문제 → Spring Batch 파티셔닝 + 커버링 인덱스 적용 → 처리 시간 3시간 20분 → 18분(91% 단축), 장애 알림 0건.'] },
      { h: '3. 주니어·신입 개발자 경력기술서 차별화 포인트', bullets: ['부트캠프 클론 코딩의 기능 목록(회원가입, 게시판)을 지우고, 부하 테스트(k6/JMeter)·동시성 제어(분산 락)·CI/CD 자동화 등 엔지니어링 검증 근거를 전면에 배치하세요.', '팀 프로젝트라면 본인 기여 영역을 명확히 구분하고, 실제 겪은 트러블슈팅 1~2개를 수치와 함께 정리하세요.'] },
      { h: '4. 그리팅·나인하이어·원티드 제출 전 최종 점검', p: ['파일명은 `홍길동_백엔드개발자_이력서.pdf`로 통일하고, PDF에서 텍스트 드래그 복사가 정상 작동하는지, 외부 링크(GitHub/Velog)가 새 창으로 열리는지 확인 후 제출하세요.'] },
    ],
    rewrites: [
      { bad: '주문 결제 시스템 백엔드 개발 및 유지보수, Redis 캐시 적용으로 성능 향상.', good: '일 주문 40만 건 결제·재고 차감 파이프라인 리팩토링(Spring Boot · Kafka · Redis): Lua 스크립트 기반 원자적 재고 차감과 멱등성 키를 도입해 프로모션 피크(6,500 TPS) 초과 판매 0건 달성, 주문 API P99 460ms→115ms 단축.', why: '트래픽 규모, 동시성 해결 메커니즘(Lua·멱등성), 비즈니스 무결성(초과 판매 0건)과 응답속도를 명확히 증명합니다.', formula: '트래픽 규모 ＋ 아키텍처/동시성 해법 ＋ 무결성/P99 수치' },
      { bad: 'React로 어드민 페이지 개발 및 번들 최적화 진행.', good: '사내 정산·물류 어드민 5종을 공통 디자인 시스템(React · TypeScript · TanStack Table)으로 통합하고 코드 스플리팅을 적용해 초기 번들 크기 44% 감소(1.4MB→780KB), 신규 화면 개발 공수 35% 절감.', why: '단순 화면 개발을 공통 플랫폼 자산화와 번들/생산성 수치로 끌어올렸습니다.', formula: '대상 시스템 범위 ＋ 공통화/최적화 기법 ＋ 번들 크기·공수 절감률' },
    ],
    tplFaqs: [
      { q: '백엔드·풀스택·게임·반도체 개발자는 어떤 템플릿이 가장 좋나요?', a: 'IT 플랫폼/스타트업 백엔드는 (fg_189_ko_backend_swe) 또는 프레임형 (fg_265_ko_authority_framed_swe), 정돈된 표 구조가 필요하면 (fg_229_ko_profile_table_swe), 게임은 (fg_190_ko_game_client), 반도체는 (fg_191_ko_semiconductor)를 추천합니다.' },
      { q: 'Markdown으로 쓰던 노션 이력서를 쉽게 옮길 수 있나요?', a: '네. 기존 Markdown이나 PDF/Word 파일을 바로 불러와 A4 페이지 맞춤 레이아웃으로 즉시 변환할 수 있습니다.' },
      { q: 'PDF와 편집 가능한 Word(.docx) 모두 무료인가요?', a: '네, 회원가입이나 결제 없이 텍스트 선택 가능한 벡터 PDF와 Word(.docx)를 무료로 내보낼 수 있습니다.' },
    ],
    guideFaqs: [
      { q: '개발자 경력기술서는 몇 페이지가 적당한가요?', a: '신입~3년 차는 1~2페이지, 4년 차 이상 시니어는 핵심 프로젝트 위주로 2~3페이지가 가장 집중도 높게 읽힙니다.' },
      { q: 'GitHub 잔디가 부족한데 링크를 넣어야 하나요?', a: '잔디 수보다 대표 레포지토리 1~2개의 깔끔한 README·아키텍처 다이어그램·테스트 코드가 중요합니다. 비공개 사내 프로젝트가 대부분이라면 기술 블로그 링크가 훌륭한 대안입니다.' },
      { q: '국문 경력기술서와 해외 지원용 영문 이력서를 같이 관리할 수 있나요?', a: '네. 마스터 경력함(/master)에 경력을 한 번 등록해 두고 국문 A4 버전과 영문 US Letter 버전을 원클릭으로 분기 생성할 수 있습니다.' },
    ],
    exampleFaqs: [
      { q: '샘플 템플릿의 증명사진 영역은 기본 숨김인가요?', a: '네, IT 개발자 경력기술서 기본값은 깔끔한 무사진 구성이며 필요 시 원클릭으로 표시할 수 있습니다.' },
      { q: 'Velog나 GitHub 링크가 PDF에서도 클릭되나요?', a: '네, 벡터 PDF 내보내기 시 모든 URL이 클릭 가능한 하이퍼링크로 유지됩니다.' },
    ],
    related: ['ko-wanted-blind-resume', 'en-swe-engineering', 'en-ats-reality-2026'],
    updated: '2026-12-28',
  },

  {
    slug: 'ko-wanted-blind-resume',
    lang: 'ko',
    track: 'global',
    name: '원티드·블라인드 채용 무사진 이력서 & STAR 정량화',
    nameEn: 'Korean Wanted / Blind-Hiring Photo-Free Resume & STAR Guide',
    category: '해외·글로벌 취업',
    kw: ['원티드 이력서 작성법', '블라인드 채용 이력서', '무사진 이력서 템플릿', 'PM 마케팅 경력기술서'],
    intro: '채용절차법 개정 이후 국내 IT·스타트업·외국계·공기업 블라인드 채용에서는 증명사진, 나이, 성별, 출신지, 가족관계를 제외한 직무 역량 중심 이력서가 표준으로 자리 잡았습니다. 원티드·리멤버·링크드인에서 10초 안에 면접 제안을 이끌어내는 무사진 STAR 이력서 작성 원칙을 정리했습니다.',
    introEn: 'Master photo-free blind hiring standards for Wanted, startups, MNCs, and Korean public recruitment with quantified STAR stories.',
    audience: 'PM/PO, 그로스 마케터, 브랜드/사업개발(BD), 신입 공채·블라인드 채용 및 외국계 한국 지사 지원자.',
    templates: ['fg_192_ko_product_growth', 'fg_231_ko_profile_table_grad', 'fg_230_ko_profile_table_corp', 'fg_194_ko_global_biz', 'fg_264_ko_industrial_nameplate'],
    example: {
      src: 'tpl',
      seed: 'fg_192_ko_product_growth',
      tpl: 'fg_192_ko_product_growth',
      title: '무사진 성과 중심 PM·그로스 이력서 샘플 (원티드/블라인드 호환)',
      note: 'NoteCV 공식 한국어 프로덕트·그로스 템플릿. 불필요한 신상 표를 없애고 핵심 성과 요약 3줄과 STAR 수치 불릿을 첫 화면에 배치했습니다.',
      points: ['증명사진·생년월일·주소 등 편견 유발 항목을 완전히 배제한 100% 직무 중심 헤더', '경력 상단에 핵심 KPI 성과 3줄(Core Highlights)을 요약해 채용 담당자의 6초 스크리닝 통과', '각 프로젝트가 상황(S)·과제(T)·행동(A)·비즈니스 결과(R)로 명확하게 연결됨'],
    },
    sixSecondChecklist: [
      '사진·나이·성별·가족사항 없이 이름, 직무 타이틀, 연락처, 포트폴리오/링크드인만 깔끔하게 기재',
      '첫 1/3 영역에 지원 직무와 직결되는 대표 정량 성과 2~3개 배치',
      '업무 설명("마케팅 캠페인 운영") 대신 전환율·매출·CAC·리텐션·리드 수 등 비즈니스 지표 명시',
      '1~2페이지 균형 잡힌 여백과 깨지지 않는 텍스트 PDF(원티드/그리팅 ATS 완벽 호환)',
    ],
    mandatoryFields: ['지원 직무 한 줄 포지셔닝(예: B2B SaaS 그로스 PM)', '핵심 성과 요약(Executive Summary 3줄)', 'STAR 기반 정량 경력 및 프로젝트 성과', '직무 핵심 툴(SQL/GA4/Amplitude/Figma) 및 어학 점수'],
    bannedFields: ['채용절차법 위반 소지가 있는 가족 직업·키/체중·혼인 여부·상세 주소', '공기업 블라인드 채용에서의 출신 학교명·지역·가족관계 암시 문구', '수치 없이 형용사만 가득한 자기소개("열정적이고 소통 능력이 뛰어남")', '포트폴리오·성과 근거 없는 단순 직무기술서(JD) 복붙'],
    highlights: ['원티드·링크드인 이력서는 PDF 1장으로 핵심만 보고 포트폴리오 링크로 검증하는 흐름이 대세입니다', '대기업·공채용 사진 포함 표 형식과 스타트업·외국계용 무사진 ATS 형식을 NoteCV에서 클릭 한 번으로 전환 가능', 'B2B·운영 직무도 리드 타임 단축, 객단가(ARPU), 재계약률(NRR), 업무 자동화 절감 시간으로 충분히 정량화할 수 있습니다', 'JD 키워드 분석기로 공고 필수 역량이 이력서에 누락되지 않았는지 제출 전 30초 점검하세요'],
    sections: [
      { h: '1. 무사진·블라인드 채용 이력서의 필수 체크리스트', bullets: ['일반 IT·스타트업·외국계: 사진, 출생연도, 성별, 상세 주소 생략 → 이름, 이메일, 전화번호, LinkedIn/포트폴리오 URL만 기재.', '공기업·공공기관 블라인드: 학교명·이메일 도메인(학교 계정 금지!)·출신지·성별이 드러나는 동아리/장학금 명칭까지 철저히 마스킹.'] },
      { h: '2. 직무별 STAR 핵심 지표(KPI) 치환표', bullets: ['PM / PO: MAU/리텐션(D7/D30), 핵심 퍼널 전환율, A/B 테스트 승률, 출시 리드타임, ARR/구독 유지율.', '마케팅 / 그로스: ROAS, CAC 절감률, 유입 대비 전환율(CVR), 리드(SQL) 수, 오가닉 트래픽 성장률.', '사업개발(BD) / 영업 / CS: 신규 계약 매출, 파이프라인 전환율, 핵심 고객 이탈률(Churn) 감소, 업셀링 비율.'] },
      { h: '3. 서류 합격률을 2배 높이는 상단 3줄 요약(Summary)', p: ['긴 자기소개서 대신 이력서 최상단에 3줄 불릿으로 본인 정체성을 못 박으세요. 예: "5년 차 커머스 그로스 PM — 결제 퍼널 개편으로 전환율 +4.8%p 및 연간 GMV 140억 추가 견인 / SQL·Amplitude 기반 40+ A/B 실험 주도."'] },
      { h: '4. 원티드·리멤버 제출용 PDF 최종 점검', p: ['원티드 기본 폼만 채우기보다 정제된 첨부 PDF 이력서를 함께 올릴 때 서류 통과율이 뚜렷하게 높습니다. 텍스트 복사가 가능한 벡터 PDF로 내보내고, 포트폴리오 노션/구글드라이브 권한이 "링크가 있는 모든 사용자 보기 가능"인지 꼭 확인하세요.'] },
    ],
    rewrites: [
      { bad: '퍼포먼스 마케팅 채널 운영 및 광고 소재 기획, 월간 리포트 작성.', good: '월 1.8억 원 규모 메타·구글·네이버 퍼포먼스 광고 총괄: 구매 의도 기반 오디언스 세분화 및 주간 크리에이티브 A/B 테스트 체계 구축으로 6개월간 CAC 31% 절감, ROAS 240%→385% 개선.', why: '운영 예산 규모, 체계적 실험 액션, CAC·ROAS 전후 수치를 제시해 즉시 검증 가능한 마케터로 포지셔닝합니다.', formula: '예산 규모 ＋ 최적화 메커니즘 ＋ CAC/ROAS/매출 개선 수치' },
      { bad: '신규 서비스 기획 및 디자이너·개발자와 협업하여 런칭 완료.', good: 'B2B 구독 온보딩 플로우 0→1 개편 주도(개발 4·디자인 2명 협업): 고객 인터뷰 20건으로 초기 이탈 구간을 파악해 셀프 셋업 위자드를 도입, 무료→유료 전환율 6.2%→11.4%(+5.2%p) 달성.', why: '협업 규모, 사용자 리서치 근거, 구체적 제품 개선안과 유료 전환 결과를 완성했습니다.', formula: '주도 범위·협업 규모 ＋ 리서치·솔루션 ＋ 핵심 전환율 상승' },
    ],
    tplFaqs: [
      { q: '무사진 스타트업용과 대기업 공채용 템플릿을 쉽게 바꿀 수 있나요?', a: '네. 스타트업·원티드용은 (fg_192_ko_product_growth / fg_264_ko_industrial_nameplate), 대기업/공채 정형 표가 필요할 때는 (fg_230_ko_profile_table_corp / fg_231_ko_profile_table_grad)로 원클릭 전환할 수 있습니다.' },
      { q: '공기업 블라인드 채용용으로 학교명·이메일을 자동 숨김할 수 있나요?', a: '마스터 경력함에서 블라인드 전용 분기(Branch)를 하나 만들어 학교·개인정보를 마스킹한 버전만 별도 관리할 수 있습니다.' },
      { q: '영문 외국계 지원서도 같은 경력으로 만들 수 있나요?', a: '네, 글로벌 비즈니스 템플릿 (fg_194_ko_global_biz) 또는 영문 ATS 템플릿으로 즉시 확장 가능합니다.' },
    ],
    guideFaqs: [
      { q: '한국 대기업 중 아직 증명사진을 요구하는 곳은 어떻게 하나요?', a: '채용 공고에 명시적 사진 요구가 있는 전통 대기업·금융권만 사진 영역을 켜고, 그 외 IT·스타트업·외국계는 무사진 버전을 제출하는 2-트랙 전략이 가장 안전합니다.' },
      { q: '신입이라 매출이나 전환율 수치가 없으면 어떻게 쓰나요?', a: '학회·공모전·인턴·개인 프로젝트에서의 표본 수, 설문 응답 수, 제작 기간 단축, 수상 순위(상위 %), 조회수/참여자 수 등 객관적 규모 수치를 활용하세요.' },
      { q: '자기소개서를 이력서 PDF 안에 같이 넣어야 하나요?', a: '아닙니다. 이력서 PDF는 1~2페이지 핵심 경력·성과에 집중하고, 자기소개서는 요구하는 채용 포털에만 별도 첨부하는 것이 깔끔합니다.' },
    ],
    exampleFaqs: [
      { q: '원티드·그리팅에 올렸을 때 폰트가 깨지지 않나요?', a: '네, 표준 웹폰트가 내장된 선형 벡터 PDF로 출력되어 어떤 채용 시스템에서도 동일하게 렌더링됩니다.' },
      { q: '무료로 몇 번이든 수정하고 다시 내려받을 수 있나요?', a: '네, 횟수 제한이나 워터마크 없이 무료로 무제한 수정·내보내기 가능합니다.' },
    ],
    related: ['ko-dev-career-desc', 'en-ats-reality-2026', 'en-us-uk-ca-au-rules'],
    updated: '2026-12-28',
  },

  // ---- 2 Native DE Guides ----
  {
    slug: 'de-tabellarischer-lebenslauf',
    lang: 'de',
    track: 'global',
    name: 'Tabellarischer Lebenslauf 2026 · DACH & Schweiz (ohne ß)',
    nameEn: 'German Tabellarischer Lebenslauf 2026 (DACH & Swiss Rules)',
    category: 'International & DACH',
    kw: ['tabellarischer Lebenslauf 2026', 'Lebenslauf DIN A4 Vorlage', 'Schweiz Lebenslauf ohne ß', 'DSGVO Lebenslauf'],
    intro: 'Ein überzeugender Lebenslauf in Deutschland, Österreich und der Schweiz folgt klaren, unaufgeregten Regeln: lückenlose antichronologische Struktur auf DIN A4 (1–2 Seiten), exakte Monatsangaben (`MM/JJJJ`), konkrete Arbeitsergebnisse statt Stellenbeschreibungen und regionale Feinheiten — etwa das konsequente Weglassen des „ß“ („ss“) bei Bewerbungen in der Schweiz.',
    introEn: 'Master 2026 DACH tabular CV standards: DIN A4 structure, MM/YYYY chronology, optional photo etiquette, and Swiss "ss" spelling.',
    audience: 'Für Berufserfahrene, Absolventen, Ingenieure, IT-Fachkräfte und Finance/Consulting-Bewerber in Deutschland, Österreich und der Schweiz.',
    templates: ['fg_233_de_lebenslauf_it', 'fg_196_de_software_eng', 'fg_234_de_lebenslauf_fin', 'fg_236_de_swiss_grid_pm', 'fg_195_de_automotive_eng'],
    example: {
      src: 'tpl',
      seed: 'fg_233_de_lebenslauf_it',
      tpl: 'fg_233_de_lebenslauf_it',
      title: 'Tabellarischer Lebenslauf (DIN A4 · IT & Cloud-Architekt)',
      note: 'Basiert auf der offiziellen NoteCV-Vorlage „DIN-A4-Raster Cloud & Backend“ — klare linke Zeitspalte, DSGVO-lokal im Browser und kostenlos als Vektor-PDF & Word.',
      points: ['Antichronologische Gliederung (aktuellste Position zuerst) mit einheitlichem Format `MM/JJJJ – MM/JJJJ`', 'Kompetenz- und Sprachangaben nach europäischem Referenzrahmen (GER/CEFR: Deutsch C2, Englisch C1)', 'Optionales Bewerbungsfoto mit einem Klick ausblendbar für internationale Konzerne oder anonyme Verfahren'],
    },
    sixSecondChecklist: [
      'DIN A4, maximal 2 Seiten (Berufseinsteiger 1 Seite) mit ruhiger, klarer Typografie',
      'Lückenlose Zeitangaben im einheitlichen Format `04/2023 – heute` (keine unerklärten Monatslücken > 3 Monate)',
      'Jede Station enthält 3–4 ergebnisorientierte Stichpunkte mit Zahlen statt allgemeiner Tätigkeitslisten',
      'Sprachniveaus präzise nach GER/CEFR (z. B. Englisch C1 verhandlungssicher) und für die Schweiz konsequent „ss“ statt „ß“',
    ],
    mandatoryFields: ['Vollständige Kontaktdaten (Ort, Telefon, seriöse E-Mail, LinkedIn/GitHub)', 'Antichronologische Berufserfahrung mit Zeitraum `MM/JJJJ`', 'Studium / Ausbildung inkl. Abschlussnote (bei Berufseinstieg relevant)', 'Fachkompetenzen, Zertifikate & Sprachkenntnisse nach GER (A1–C2)'],
    bannedFields: ['Konfession, Familienstand, Namen/Berufe der Eltern (veraltet & AGG-irrelevant)', 'Unlesbare 3-Seiten-Fließtexte oder grelle Grafik-Hintergründe', 'Bewerbungsfotos aus dem Urlaub oder unscharfe Selfies (lieber professionell oder ganz ohne Foto)', 'Rechtschreib- oder Datumsbrüche (z. B. Mischung aus „2022–2024“ und „03/2024 – heute“); in der Schweiz niemals „ß“'],
    highlights: ['Deutschland & Österreich: Bewerbungsfoto ist rechtlich freiwillig (AGG), im Mittelstand aber weiterhin geschätzt; in Tech/International häufig ohne Foto', 'Schweiz (D-CH): Immer „ss“ statt „ß“ (z. B. „Strasse“, „Grosskunden“, „Abschluss“), Aufenthaltsbewilligung (B/C/EU-Bürger) kurz nennen, 2 Referenzen oft üblich', 'Ort/Datum & eingescannte Unterschrift sind bei digitalen PDF-Bewerbungen heute optional, im konservativen Mittelstand jedoch weiterhin ein seriöser Abschluss', 'NoteCV speichert Entwürfe DSGVO-freundlich lokal im Browser — ohne Pflichtkonto und ohne Abofalle'],
    sections: [
      { h: '1. Aufbau eines modernen tabellarischen Lebenslaufs (DACH 2026)', bullets: ['Kopfzeile: Name, Zielposition, Wohnort (PLZ + Stadt reicht meist aus), Telefon, E-Mail, LinkedIn/GitHub.', 'Kurzprofil (optional, 2–3 Zeilen bei 5+ Jahren Erfahrung): Kernkompetenz, Branche, messbarer Schwerpunkt.', 'Berufserfahrung (antichronologisch): Unternehmen, Ort, Rolle, Zeitraum `MM/JJJJ`, 3–5 messbare Erfolge.', 'Ausbildung & Studium: Hochschule, Studiengang, Schwerpunkt/Abschlussarbeit, ggf. Note.', 'Kenntnisse, Zertifikate & Sprachen (GER-Stufen: Muttersprache / C2 / C1 / B2).'] },
      { h: '2. Deutschland vs. Österreich vs. Schweiz: Wichtige Unterschiede', bullets: ['Deutschland: 1–2 Seiten DIN A4, Zeugnispaket separat anhängen, Foto optional (bei Konzernen wie SAP/Siemens zunehmend ohne Foto).', 'Österreich: Akademische Titel (Dipl.-Ing., Mag., MSc) spielen im Namen weiterhin eine wichtige Rolle.', 'Schweiz: Konsequent „ss“ statt „ß“ verwenden! Bei Umzug oder Grenzgängern Bewilligungsstatus (z. B. „EU-Bürger / Bewilligung B“) klar angeben; 2–3 Seiten bei Senior-Profilen üblich.'] },
      { h: '3. Lücken, Elternzeit & Weiterbildung souverän darstellen', p: ['Zeitliche Lücken von mehr als 2–3 Monaten fallen Recruiterinnen sofort auf. Benennen Sie Auszeiten sachlich in einer knappen Zeile (z. B. „05/2024 – 10/2024 | Weiterbildung Cloud Architecture (AWS Solutions Architect) & berufliche Neuorientierung“ oder „Elternzeit“) — Klarheit schlägt Verschweigen.'] },
      { h: '4. DSGVO-lokale Erstellung & kostenfreier PDF/Word-Export', p: ['Viele Lebenslauf-Portale verlangen erst ein Konto und blockieren dann den PDF-Download mit einem 4-Wochen-Abo. Bei NoteCV bleibt Ihr Lebenslauf lokal im Browser, sensible Daten Ihres Master-CVs werden beim Ableiten automatisch geschützt, und Vektor-PDF sowie bearbeitbares Word (`.docx`) sind kostenlos.'] },
    ],
    rewrites: [
      { bad: 'Zuständig für Controlling-Berichte, Budgetplanung und Abstimmung mit Fachabteilungen.', good: 'Senior Controller DACH (Umsatzvolumen 140 Mio. €): Automatisierung des monatlichen SAP-FI/CO- und Power-BI-Reportings, Verkürzung des Monatsabschlusses von 9 auf 4 Arbeitstage sowie Realisierung von 1,8 Mio. € Kosteneinsparungen.', why: 'Ersetzt eine blasse Stellenbeschreibung durch Umsatzverantwortung, konkrete Systeme und messbare Zeit-/Kostenvorteile.', formula: 'Verantwortungsrahmen ＋ System/Prozessverbesserung ＋ Zeit- oder €-Ergebnis' },
      { bad: 'Entwicklung von Backend-Services in Java und Betreuung der Cloud-Infrastruktur.', good: 'Entwicklung hochverfügbarer Payment-Microservices (Java 21, Spring Boot, Kubernetes): Reduzierung der P99-Antwortzeit um 54 % (390 ms → 180 ms) bei 99,98 % Verfügbarkeit und 26 % geringeren AWS-Betriebskosten.', why: 'Zeigt modernen Stack, konkrete Architekturverantwortung und überprüfbare Produktionskennzahlen.', formula: 'Architektur & Stack ＋ Performance-/Stabilitätskennzahl ＋ Kosteneffekt' },
    ],
    tplFaqs: [
      { q: 'Welche Vorlagen passen besonders gut für DACH-Bewerbungen?', a: 'Für IT/Tech empfehlen sich „DIN-A4-Raster Cloud & Backend“ (fg_233_de_lebenslauf_it) und (fg_196_de_software_eng), für Finanzen/Controlling (fg_234_de_lebenslauf_fin), für die Schweiz „DACH Swiss Grid“ (fg_236_de_swiss_grid_pm).' },
      { q: 'Kann ich ein Bewerbungsfoto einfügen oder komplett ausblenden?', a: 'Ja. Sie können Ihr Foto direkt im Editor zuschneiden oder für anonyme/internationale Bewerbungen mit einem Klick vollständig ausblenden.' },
      { q: 'Werden meine Daten DSGVO-konform behandelt?', a: 'Ja — Local-First im Browser ohne Registrierungspflicht; alle Details finden Sie unter /de/datenschutz und /de/impressum.' },
    ],
    guideFaqs: [
      { q: 'Muss der Lebenslauf in Deutschland noch unterschrieben werden?', a: 'Bei Online-Bewerbungen per Portal oder E-Mail ist eine Unterschrift heute nicht mehr zwingend erforderlich; im klassischen Mittelstand oder öffentlichen Dienst schadet eine saubere Orts-/Datumszeile am Ende jedoch nicht.' },
      { q: 'Wie benenne ich die PDF-Datei richtig?', a: 'Klar und eindeutig ohne Umlaute/Leerzeichen: `Lebenslauf_Vorname_Nachname_Position.pdf`, Dateigröße idealerweise unter 1–2 MB.' },
      { q: 'Kann ich denselben Werdegang auf Deutsch (DIN A4) und Englisch (US Letter) pflegen?', a: 'Ja! Im NoteCV Master-CV (/master) pflegen Sie alle Stationen zentral und leiten deutsche sowie englische Varianten mit einem Klick ab.' },
    ],
    exampleFaqs: [
      { q: 'Kann ich die deutsche Vorlage ohne Anmeldung bearbeiten und als PDF & Word laden?', a: 'Ja — direkt im Browser anpassen und kostenlos als durchsuchbares Vektor-PDF oder bearbeitbares Word (.docx) herunterladen.' },
      { q: 'Bleibt die zweispaltige Datumsstruktur beim Kopieren ATS-lesbar?', a: 'Ja, NoteCV nutzt sauberes semantisches HTML/CSS statt schwebender Grafikboxen.' },
    ],
    related: ['de-ats-vs-canva', 'en-ats-reality-2026', 'en-us-uk-ca-au-rules'],
    updated: '2026-12-28',
  },

  {
    slug: 'de-ats-vs-canva',
    lang: 'de',
    track: 'tech',
    name: 'ATS-Check vs. Canva & 2-Track-Bewerbung in DACH',
    nameEn: 'German ATS Check vs. Canva & 2-Track Application Strategy',
    category: 'Tech, Daten & Produkt',
    kw: ['ATS Lebenslauf Deutsch', 'Canva Lebenslauf Probleme', 'Personio Workday SAP SuccessFactors ATS', '2-Track Bewerbung'],
    intro: 'Immer mehr DACH-Unternehmen setzen auf Personio, SAP SuccessFactors, Workday, Greenhouse oder Join. Schicke Canva-Lebensläufe mit freien Textboxen, Icons und Balkengrafiken zerbrechen dort regelmäßig beim CV-Parsing. Mit der 2-Track-Strategie verbinden Sie 100 % ATS-Lesbarkeit mit starker visueller Klarheit — aus einer einzigen Quelle.',
    introEn: 'Why Canva text boxes fail Personio, SAP SuccessFactors, and Workday in Germany — and how to run a 2-track ATS + visual workflow.',
    audience: 'Für Tech-, Engineering-, Produkt-, Consulting- und Konzernbewerber in Deutschland, Österreich und der Schweiz.',
    templates: ['fg_196_de_software_eng', 'fg_235_de_lebenslauf_eng', 'fg_259_de_date_left_modern', 'fg_258_de_diagonal_lebenslauf', 'fg_197_de_master_study'],
    example: {
      src: 'tpl',
      seed: 'fg_196_de_software_eng',
      tpl: 'fg_196_de_software_eng',
      title: 'ATS-sicherer IT- & Engineering-Lebenslauf (DIN A4)',
      note: 'Basiert auf NoteCV „DE Software Engineer Lebenslauf“ — strikt lineare Textebene für SAP SuccessFactors, Workday und Personio plus integrierter Keyword-Check.',
      points: ['Kein Grafik-Text-Chaos: Strg+A → Kopieren liefert exakt die gewünschte Lesereihenfolge von oben nach unten', 'Keine Skill-Balken oder Sternchen, sondern präzise Fachbegriffe inkl. deutscher Umlaute (`äöüß`) im ATS-Check', 'Ein-Klick-Wechsel zwischen klassisch-strikter Konzern-Variante und moderner Direktbewerbungs-Variante'],
    },
    sixSecondChecklist: [
      'Der Copy-Paste-Test (PDF-Text markieren und in Editor einfügen) ergibt saubere Absätze ohne zerhackte Spalten',
      'Standard-Überschriften („Berufserfahrung“, „Ausbildung“, „Kenntnisse“, „Sprachen“) statt verspielter Kreativtitel',
      'Keine Fortschrittsbalken, Kreisdiagramme oder Symbol-Icons anstelle von Textlabels („E-Mail“, „Telefon“)',
      'Zentrale Fachbegriffe aus der Stellenanzeige tauchen wortgenau im Lebenslauf auf (z. B. „SAP S/4HANA“, „ISO 26262“, „Bilanzierung nach HGB/IFRS“)',
    ],
    mandatoryFields: ['Lineare, markierbare Vektor-Textebene', 'Exakte deutsche & englische Fachbegriffe aus der Stellenanzeige', 'Eindeutige Datumsformate (`MM/JJJJ`)', 'Bearbeitbarer `.docx`-Export für Personalberatungen/Headhunter'],
    bannedFields: ['Frei schwebende Canva-Textboxen und dekorative Infografik-Diagramme', 'Kontaktinformationen ausschließlich in Word-Kopf-/Fußzeilen', 'Abgeflachte Bild-PDFs ohne Textlayer', 'Fehlende Trennung zwischen Konzern-Portal (ATS-strikt) und Direktkontakt'],
    highlights: ['Personio, SAP SuccessFactors und Workday parsen strukturierte Einspalter deutlich zuverlässiger als Grafik-Templates', 'NoteCVs integrierter ATS-Analyzer beherrscht echte Unicode-Worterkennung für deutsche Umlaute (`äöüß`) und filtert deutsche Stoppwörter sauber heraus', 'Headhunter in DACH fordern oft eine Word-Datei (`.docx`) an — Canva scheitert hier, NoteCV exportiert natives bearbeitbares Word', 'Mit der 2-Track-Strategie schalten Sie per Klick zwischen strikter Konzern-Vorlage und modernem Layout um — ohne eine Zeile neu zu tippen'],
    sections: [
      { h: '1. Was bei Canva-PDFs in SAP SuccessFactors & Workday wirklich passiert', bullets: ['Grafik-Textboxen werden im PDF oft in der Reihenfolge gespeichert, in der sie angeklickt wurden — nicht visuell von oben nach unten.', 'Ergebnis: Ihr aktueller Arbeitgeber landet im Parser plötzlich unter „Ausbildung“, und Zeiträume werden komplett verschluckt.', 'Sobald Sie eine einzige Zeile ergänzen, müssen Sie in Canva zehn Boxen von Hand nach unten schieben.'] },
      { h: '2. Die 2-Track-Bewerbungsstrategie für DACH', bullets: ['Track A (Konzern-Portals wie Siemens, BMW, Bosch, Allianz, SAP / Workday): Strikt einspaltiger, ATS-optimierter DIN-A4-Lebenslauf (`fg_196_de_software_eng` oder `fg_235_de_lebenslauf_eng`).', 'Track B (Direktbewerbung per E-Mail, Scale-up, Mittelstand oder Design/Brand): Modernes, visuell prägnantes DIN-A4-Layout (`fg_258_de_diagonal_lebenslauf` oder `fg_259_de_date_left_modern`) — weiterhin mit sauber markierbarem Textlayer.'] },
      { h: '3. Deutsche Fachbegriffe & ATS-Keywords ohne Keyword-Stuffing', p: ['Achten Sie auf zusammengesetzte deutsche Fachwörter und gängige Doppelbegriffe: Wenn die Stelle „Anforderungsmanagement (Requirements Engineering)“ oder „Wirtschaftsprüfung / HGB & IFRS“ nennt, nutzen Sie die exakte Formulierung dort, wo sie Ihrer echten Erfahrung entspricht.'] },
      { h: '4. Sofort-Check: Ist Ihr aktueller Lebenslauf ATS-tauglich?', p: ['Importieren Sie Ihr bestehendes PDF oder Word-Dokument in NoteCV, kopieren Sie die Stellenanzeige in den integrierten ATS-Check und prüfen Sie in 30 Sekunden fehlende Fachbegriffe, Lesereihenfolge und Seitenumbruch.'] },
    ],
    rewrites: [
      { bad: 'Kenntnisse: SAP ●●●●○ | Python ●●●○○ | Projektleitung ●●●●● (Canva-Grafikbalken)', good: 'Fachkompetenzen: SAP S/4HANA (MM/SD, Customizing), Python (Pandas, Automatisierung), Klassisches & agiles Projektmanagement (PRINCE2, Scrum, Jira).', why: 'Wandelt nicht-parsbare Punkte in präzise Suchbegriffe um, die Recruiter und ATS-Filter direkt matchen.', formula: 'Kategorie: System/Tool (Konkrete Module & Zertifizierungen)' },
      { bad: 'Zwei-Spalten-Textkästen in Canva mit abgeschnittenen Jahreszahlen und fehlendem Word-Export.', good: 'Strukturierter DIN-A4-Lebenslauf in NoteCV mit linearer Textebene, automatischem 1–2-Seiten-Fluss und kostenlosem PDF- sowie Word-Export (`.docx`).', why: 'Behebt Parser-Abbrüche, spart manuelles Boxen-Verschieben und erfüllt Headhunter-Anforderungen.', formula: 'Semantisches Layout ＋ Lineares Parsing ＋ PDF & .docx Parität' },
    ],
    tplFaqs: [
      { q: 'Welche Vorlagen sind maximal ATS-sicher für Workday & SAP SuccessFactors?', a: 'Die klaren linearen DIN-A4-Layouts (fg_196_de_software_eng), (fg_235_de_lebenslauf_eng) und (fg_197_de_master_study) sind optimal für strenge Konzern-Parser.' },
      { q: 'Kann ich meinen vorhandenen Canva-Lebenslauf in NoteCV retten?', a: 'Ja! Laden Sie das bestehende PDF direkt in den NoteCV-Importer hoch, lassen Sie die Blöcke sauber strukturieren und wählen Sie eine ATS-klare DIN-A4-Vorlage.' },
      { q: 'Verarbeitet der NoteCV ATS-Check deutsche Umlaute wie ä, ö, ü, ß korrekt?', a: 'Ja, der integrierte Analyzer nutzt volle Unicode-Worterkennung und trennt Wörter mit Umlauten nicht in der Mitte auf.' },
    ],
    guideFaqs: [
      { q: 'Lehnt ein ATS in Deutschland Bewerbungen vollautomatisch ab?', a: 'In der EU greift Art. 22 DSGVO gegen rein automatisierte Entscheidungen. ATS-Systeme sortieren, parsen und filtern jedoch nach Suchbegriffen — fehlerhaftes Parsing sorgt dafür, dass Ihr Profil in Recruiter-Suchen schlicht nicht auftaucht.' },
      { q: 'Warum fragen deutsche Personalberatungen oft nach einer Word-Datei?', a: 'Headhunter entfernen für die anonyme Erstvorstellung beim Kunden häufig Ihre Kontaktdaten oder fügen ein Deckblatt hinzu — dafür ist ein echtes bearbeitbares `.docx` unverzichtbar.' },
      { q: 'Wie viele Keywords aus der Stellenanzeige sollte ich übernehmen?', a: 'Konzentrieren Sie sich auf die 6–10 fachlichen Kernbegriffe, die Sie wirklich beherrschen, und bauen Sie diese natürlich in Ihre Berufserfahrung und Kompetenzen ein.' },
    ],
    exampleFaqs: [
      { q: 'Kann ich das Beispiel in 1 Klick in ein anderes Layout umschalten?', a: 'Ja — alle 9 deutschen und insgesamt 265 internationalen Vorlagen teilen dieselbe Datenbasis.' },
      { q: 'Entstehen beim Export als PDF oder Word Kosten?', a: 'Nein, PDF, PNG, Word (.docx) und Markdown sind komplett kostenlos ohne Wasserzeichen.' },
    ],
    related: ['de-tabellarischer-lebenslauf', 'en-ats-reality-2026', 'en-swe-engineering'],
    updated: '2026-12-28',
  },

  // ---- 2 Native FR Guides ----
  {
    slug: 'fr-cv-alternance-stage',
    lang: 'fr',
    track: 'campus',
    name: 'CV Alternance & Stage · Rythme, Permis B & Savoir-être',
    nameEn: 'French CV for Alternance & Internships (Rythme, Permis B & Soft Skills)',
    category: 'Campus & Alternance',
    kw: ['CV alternance gratuit', 'CV stage étudiant modèle', 'rythme alternance sur CV', 'CV Parcoursup école commerce ingénieur'],
    intro: 'En France, un recruteur qui ouvre un CV d’alternance ou de stage cherche trois informations concrètes dès les 5 premières secondes : le type de contrat et le rythme école/entreprise (ex. « 3 sem. entreprise / 1 sem. école »), la date de disponibilité et votre capacité à être rapidement opérationnel — même sans grande expérience préalable.',
    introEn: 'Build a standout 1-page French CV for alternance and internships featuring contract rhythm, availability, projects, and mobility.',
    audience: 'Pour les étudiants en BTS, BUT, Licence, Master, École d’ingénieurs et École de commerce cherchant une alternance ou un stage en France, Belgique ou Suisse romande.',
    templates: ['fg_237_fr_cv_moderne_tech', 'fg_238_fr_cv_moderne_mkt', 'fg_200_fr_ingenieur_data', 'fg_198_fr_luxury_brand'],
    example: {
      src: 'tpl',
      seed: 'fg_237_fr_cv_moderne_tech',
      tpl: 'fg_237_fr_cv_moderne_tech',
      title: 'Modèle de CV Alternance & Stage (1 Page A4 · Moderne & Lisible)',
      note: 'Basé sur le modèle officiel NoteCV « FR Modern Sidebar » — titre accrocheur avec rythme d’alternance, projets académiques valorisés et export PDF gratuit sans inscription.',
      points: ['Titre précis en haut du CV : « Alternance Développeur Full-Stack — Rythme 3 sem. / 1 sem. (Dès sept. 2026 · 24 mois) »', 'Projets d’école, hackathons, jobs étudiants et vie associative traduits en résultats chiffrés', 'Mentions utiles propres au marché français : mobilité, Permis B (si pertinent), niveaux de langues CECRL (B2/C1) et outils métiers'],
    },
    sixSecondChecklist: [
      'Titre clair incluant le poste visé, le contrat (Alternance / Stage 6 mois), le rythme et la date de début',
      'Strictement 1 page A4 équilibrée — jamais de page 2 à moitié vide pour un étudiant',
      'Au moins 2 projets académiques ou associatifs décrits avec contexte, outils et résultat mesurable',
      'Langues indiquées avec le cadre CECRL officiel (Anglais C1 — TOEIC 895) plutôt que « lu, écrit, parlé »',
    ],
    mandatoryFields: ['Titre précis + rythme d’alternance / durée de stage + date de disponibilité', 'Formation (école, diplôme préparé, spécialité, année)', 'Projets académiques/personnels ou premières expériences chiffrées', 'Outils métiers, langues (CECRL) & mobilité / Permis B si utile'],
    bannedFields: ['Oublier le rythme d’alternance ou la durée du stage (cause n°1 de tri négatif en RH)', 'Barres de progression arbitraires (« Pack Office 90 % », « Anglais 3/5 étoiles »)', 'Liste générique de savoir-être sans preuve (« dynamique, motivé, rigoureux »)', 'Fautes d’orthographe ou d’accords (particulièrement éliminatoires en France)'],
    highlights: ['Indiquez clairement « Contrat d’apprentissage » ou « Contrat de professionnalisation » si votre école le précise (aide à l’embauche appréciée des RH)', 'Valorisez vos jobs étudiants (restauration, vente, animation) par des indicateurs concrets : volume clients, gestion de caisse, autonomie en rush', 'Les projets de groupe, mémoires et associations (BDE, Junior-Entreprise) prouvent concrètement vos savoir-être sans tomber dans les clichés', 'NoteCV fonctionne 100 % sans compte ni abonnement caché (RGPD local-first) et exporte gratuitement en PDF et Word'],
    sections: [
      { h: '1. L’en-tête gagnant d’un CV Alternance / Stage', bullets: ['Ligne 1 : Poste exact + type de contrat (« Candidature Alternance — Chargé(e) de Marketing Digital »).', 'Ligne 2 : Rythme, durée & disponibilité (« Rythme 4j entreprise / 1j école · 12 ou 24 mois · Dès septembre 2026 »).', 'Coordonnées : Ville + zone de mobilité, téléphone, e-mail sobre, LinkedIn / GitHub / Portfolio, Permis B (utile hors métropole ou postes terrain).'] },
      { h: '2. Comment remplir un CV solide avec peu d’expérience ?', p: ['Mettez en avant vos Projets Académiques & Personnels juste sous la Formation : projet tutoré, étude de marché, application codée en BUT/Master, Junior-Entreprise ou compte social media développé. Chaque bloc doit répondre à : quel objectif, quels outils utilisés et quel livrable final ?'] },
      { h: '3. Savoir-être (Soft Skills) & Centres d’intérêt : sortez du lot', p: ['Au lieu d’écrire « Esprit d’équipe, autonomie, créativité », ancrez chaque qualité dans un fait (« Trésorier BDE — gestion d’un budget de 18 k€ et coordination de 12 bénévoles » ; « Volley-ball en compétition régionale depuis 6 ans »).'] },
      { h: '4. Relecture & conformité RGPD avant envoi', bullets: ['Nom de fichier propre : `CV_Prenom_Nom_Alternance_Data.pdf`.', 'Vérifiez l’absence de fautes d’orthographe et l’homogénéité des dates (`Sept. 2024 – Juin 2026`).', 'Avec le Master CV NoteCV, déclinez un CV par type de poste (ex. Data Analyst vs Product Analyst) en 30 secondes.'] },
    ],
    rewrites: [
      { bad: 'Projet étudiant : création d’un site web en groupe pour un cours d’informatique.', good: 'Application de covoiturage campus (React, Node.js, PostgreSQL — équipe de 4) : conception de l’API de recherche géolocalisée et de l’authentification JWT, testée par 160 étudiants avec un temps de réponse moyen <120 ms (code sur GitHub).', why: 'Transforme un TP scolaire en réalisation technique crédible avec pile logicielle, rôle précis et validation réelle.', formula: 'Nom du projet & stack ＋ Rôle individuel précis ＋ Preuve ou métrique' },
      { bad: 'Job d’été vendeur en magasin de prêt-à-porter, accueil clients et encaissement.', good: 'Conseiller de vente (CDDU 3 mois, magasin 450 m²) : accueil et conseil de 80+ clients/jour, réassort et merchandising vitrine ; taux de transformation carte fidélité à 34 % (+9 pts vs objectif boutique).', why: 'Prouve le sens commercial, la résistance au rythme et le dépassement d’objectifs dès un job étudiant.', formula: 'Volume d’activité ＋ Missions clés ＋ Indicateur vs objectif' },
    ],
    tplFaqs: [
      { q: 'Quel modèle choisir pour une alternance en tech, marketing ou finance ?', a: 'Tech/Dev : « FR Modern Sidebar Full-Stack » (fg_237_fr_cv_moderne_tech) ou « Ingénieur Data » (fg_200_fr_ingenieur_data) ; Marketing/Luxe : (fg_238_fr_cv_moderne_mkt / fg_198_fr_luxury_brand).' },
      { q: 'Faut-il mettre une photo sur un CV d’alternance en France ?', a: 'En France, la photo reste courante mais jamais obligatoire légalement. Choisissez un portrait sobre et lumineux, ou masquez la photo en un clic pour les grands groupes internationaux et l’étranger.' },
      { q: 'L’export PDF est-il vraiment gratuit pour les étudiants ?', a: 'Oui, totalement gratuit, sans filigrane et sans inscription obligatoire.' },
    ],
    guideFaqs: [
      { q: 'Doit-on indiquer le Baccalauréat sur un CV en Master ?', a: 'En BTS/Licence (Bac+1 à Bac+3), oui (surtout avec mention). En Master 2 ou après plusieurs stages significatifs, vous pouvez l’omettre pour libérer de la place aux expériences.' },
      { q: 'Comment indiquer son niveau d’anglais sans TOEIC ?', a: 'Utilisez le cadre européen CECRL honnêtement (ex. « Anglais : niveau B2 — professionnel courant ») et précisez un séjour Erasmus ou des cours suivis en anglais si applicable.' },
      { q: 'Peut-on adapter son CV en anglais pour un stage à l’étranger ?', a: 'Oui : enregistrez votre parcours dans le Master CV NoteCV puis générez une version anglaise sans photo en un clic.' },
    ],
    exampleFaqs: [
      { q: 'Puis-je modifier le modèle d’alternance directement sans créer de compte ?', a: 'Oui, vos brouillons restent stockés localement dans votre navigateur (conforme RGPD) et le PDF est téléchargeable immédiatement.' },
      { q: 'Comment éviter que mon CV déborde sur une deuxième page ?', a: 'NoteCV affiche la limite exacte de la page A4 en temps réel et propose un réglage rapide d’espacement pour tenir proprement sur 1 page.' },
    ],
    related: ['fr-cv-moderne-ats', 'en-new-grad-intern', 'en-ats-reality-2026'],
    updated: '2026-12-28',
  },

  {
    slug: 'fr-cv-moderne-ats',
    lang: 'fr',
    track: 'global',
    name: 'CV Moderne 1 Page vs. ATS Grands Groupes (CAC 40 & Cabinets)',
    nameEn: 'French 1-Page Modern CV vs. Enterprise ATS (CAC 40 & Consulting)',
    category: 'International & Europe',
    kw: ['CV compatible ATS français', 'CV 1 page cadre France', 'CV Workday Taleo SmartRecruiters', 'modèle CV gratuit Word PDF'],
    intro: 'En France, la norme du CV en 1 page A4 domine jusqu’à 7–10 ans d’expérience, mais les grands groupes du CAC 40, banques, cabinets de conseil et scale-ups filtrent désormais via Workday, SmartRecruiters, Lever ou Taleo. Voici comment allier élégance éditoriale à la française et compatibilité ATS irréprochable.',
    introEn: 'Balance crisp 1-page French CV elegance with strict Workday/SmartRecruiters ATS parsing for CAC 40, consulting, and tech.',
    audience: 'Pour les cadres, ingénieurs, consultants, profils finance/audit, produit et marketing postulant en France, Belgique, Luxembourg et Suisse.',
    templates: ['fg_199_fr_finance_audit', 'fg_239_fr_cv_moderne_fin', 'fg_261_fr_dark_right_conseil', 'fg_200_fr_ingenieur_data', 'fg_240_fr_editorial_design'],
    example: {
      src: 'tpl',
      seed: 'fg_199_fr_finance_audit',
      tpl: 'fg_199_fr_finance_audit',
      title: 'CV 1 Page Compatible ATS — Finance, Audit & Conseil (Format A4)',
      note: 'Basé sur NoteCV « FR Finance & Audit CV » — colonne unique haute précision, texte vectoriel linéaire sélectionnable et export Word (.docx) inclus.',
      points: ['Architecture 1 page A4 ultra-lisible privilégiée par les cabinets de conseil, M&A, audit et directions financières', 'Texte 100 % sélectionnable sans boîtes flottantes : aucun mot accentué (`éèêçàœ`) coupé par l’analyseur ATS', 'Export simultané PDF vectoriel (candidatures directes) et Word `.docx` modifiable (cabinets de recrutement)'],
    },
    sixSecondChecklist: [
      '1 page A4 dense mais aérée (2 pages uniquement pour 8–10+ ans de direction ou profils recherche/académiques)',
      'Titres de rubriques standards (« Expériences professionnelles », « Formation », « Compétences », « Langues »)',
      'Chaque poste démarre par le périmètre (CA géré, équipe, budget) suivi de 3–4 résultats chiffrés',
      'Test copier-coller PDF réussi : ordre de lecture propre, accents français intacts, aucun bloc Canva désordonné',
    ],
    mandatoryFields: ['Intitulé de poste précis aligné sur l’offre', 'Périmètre de responsabilité + 3–4 réalisations chiffrées par poste', 'Diplômes (Grande École / Master / Ingénieur) & certifications clés', 'Langues CECRL et outils techniques/métiers exacts'],
    bannedFields: ['Infographies Canva avec jauges de compétences et cadres superposés', 'Phrase d’accroche bateau de 6 lignes sans chiffres', 'Déborder de 5 lignes sur une deuxième page mal remplie', 'Omettre la version Word (`.docx`) demandée par de nombreux cabinets de chasse'],
    highlights: ['CAC 40, banques (BNP, SG, Natixis) & conseil (MBB, Big 4) : privilégiez un CV 1 page sobre et linéaire (`fg_199_fr_finance_audit`)', 'Tech, produit, marque & luxe : un CV moderne à colonne latérale propre (`fg_237` / `fg_261`) reste excellent dès lors que le texte reste vectoriel et sélectionnable', 'L’audit ATS intégré à NoteCV gère nativement les caractères français accentués (`é, è, ê, ç, à, œ`) et les mots vides français', 'Respect strict du RGPD : édition sans inscription, stockage local dans votre navigateur, mentions légales (`/fr/mentions-legales`) et confidentialité (`/fr/confidentialite`) transparentes'],
    sections: [
      { h: '1. CV 1 page sobre vs. CV moderne à colonne : quand choisir quoi ?', bullets: ['Portails grands groupes (Workday, Taleo, SmartRecruiters) & Finance/Conseil : optez pour la colonne unique classique (`fg_199_fr_finance_audit` ou `fg_200_fr_ingenieur_data`), 100 % immunisée contre les erreurs de parsing.', 'Start-ups, scale-ups, direction artistique & envoi direct par e-mail : un modèle moderne structuré (`fg_239_fr_cv_moderne_fin`, `fg_261_fr_dark_right_conseil`, `fg_240_fr_editorial_design`) valorise votre sens visuel tout en gardant un texte vectoriel propre.'] },
      { h: '2. Structurer ses réalisations à la manière des recruteurs français', p: ['Évitez l’énumération de tâches issues de votre fiche de poste. Ouvrez chaque expérience par 1 ligne de contexte (secteur, taille d’équipe, CA ou budget), puis 3 puces orientées impact : verbe d’action à l’infinitif ou participe passé + levier mis en œuvre + résultat chiffré (€, %, jours gagnés, NPS).'] },
      { h: '3. Pourquoi l’export Word (`.docx`) reste indispensable en France', p: ['De nombreux cabinets de recrutement et ESN anonymisent votre CV avant de le transmettre au client final. Exporter à la fois un PDF vectoriel verrouillé et un Word `.docx` propre depuis NoteCV vous évite toute reconversion cassée.'] },
      { h: '4. Un seul Master CV pour postuler en français et en anglais', p: ['Vous postulez à Paris, Bruxelles, Genève ou Londres ? Centralisez vos expériences une fois dans le Master CV NoteCV (`/master`) et générez en un clic vos variantes françaises (A4) et anglaises sans photo (A4 ou US Letter).'] },
    ],
    rewrites: [
      { bad: 'Audit légal de sociétés industrielles, rédaction de synthèses et relation client.', good: 'Auditeur Senior (Big 4 · portefeuille de 9 groupes industriels, CA 80–650 M€) : conduite des revues IFRS/French GAAP sur les cycles revenus et stocks, encadrement de 4 juniors et identification de 2,4 M€ d’ajustements d’audit avant clôture.', why: 'Précise le portefeuille, les normes comptables, l’encadrement et l’impact financier concret.', formula: 'Périmètre portefeuille ＋ Normes & cycles clés ＋ Encadrement & montant identifié' },
      { bad: 'Chef de projet transformation digitale, coordination des équipes métiers et IT.', good: 'Chef de Projet Transformation CRM (Salesforce · 350 utilisateurs Europe) : pilotage du déploiement sur 4 filiales en 7 mois (budget 1,1 M€ respecté), adoption à 91 % à M+3 et réduction de 28 % du cycle de devis commercial.', why: 'Remplace un rôle générique par un outil précis, le budget tenu, l’adoption et le gain commercial.', formula: 'Périmètre outil & utilisateurs ＋ Délai/Budget tenu ＋ Adoption & gain business' },
    ],
    tplFaqs: [
      { q: 'Quels modèles français sont les plus sûrs face aux ATS grands groupes ?', a: '« FR Finance & Audit CV » (fg_199_fr_finance_audit) et « FR Data & AI Engineer CV » (fg_200_fr_ingenieur_data) offrent une structure linéaire 100 % compatible Workday, SmartRecruiters et Taleo.' },
      { q: 'L’audit de mots-clés NoteCV reconnaît-il les accents français ?', a: 'Oui, l’analyseur gère intégralement les mots accentués (`éèêçàœ`) et ignore les mots de liaison français pour ne souligner que les vrais mots-clés métiers.' },
      { q: 'Puis-je basculer d’un CV moderne à un CV strict ATS sans tout ressaisir ?', a: 'Oui, changez de modèle en un clic dans l’éditeur NoteCV : vos textes et rubriques s’adaptent automatiquement.' },
    ],
    guideFaqs: [
      { q: 'Un CV de 2 pages est-il accepté en France ?', a: 'En dessous de 7–8 ans d’expérience, 1 page A4 reste très largement privilégiée. Au-delà (Direction, Expertise technique senior, Consulting avancé), 2 pages complètes et structurées sont parfaitement admises.' },
      { q: 'Faut-il indiquer son âge ou sa situation familiale ?', a: 'Non, ce n’est ni obligatoire ni recommandé au regard des principes de non-discrimination. Privilégiez vos années d’expérience et votre zone géographique.' },
      { q: 'Comment NoteCV protège-t-il mes données selon le RGPD ?', a: 'Vos brouillons sont conservés localement dans votre navigateur sans compte obligatoire, sans cookie publicitaire et sans entraînement d’IA. Détails sur /fr/confidentialite.' },
    ],
    exampleFaqs: [
      { q: 'Puis-je télécharger ce modèle en PDF et Word gratuitement ?', a: 'Oui, export PDF vectoriel, PNG, Word modifiable (.docx) et Markdown 100 % gratuit sans abonnement.' },
      { q: 'Le texte du PDF reste-t-il sélectionnable ?', a: 'Oui, chaque export génère un vrai texte vectoriel sélectionnable et indexable par les ATS.' },
    ],
    related: ['fr-cv-alternance-stage', 'en-ats-reality-2026', 'de-tabellarischer-lebenslauf'],
    updated: '2026-12-28',
  },
]

export const ZH_EXPERIENCE_GUIDES: ReadonlyArray<ExperienceGuide> = EXPERIENCE_GUIDES.filter(
  g => !g.lang || g.lang === 'zh',
)

function normalizeGuideLang(locale?: string): ExperienceGuideLang {
  const low = (locale || '').trim().toLowerCase()
  if (low === 'zh' || low.startsWith('zh-')) return 'zh'
  if (low === 'ja' || low.startsWith('ja-')) return 'ja'
  if (low === 'ko' || low.startsWith('ko-')) return 'ko'
  if (low === 'de' || low.startsWith('de-')) return 'de'
  if (low === 'fr' || low.startsWith('fr-')) return 'fr'
  return 'en'
}

export function getExperienceGuidesByLang(locale: string): ExperienceGuide[] {
  const target = normalizeGuideLang(locale)
  return EXPERIENCE_GUIDES.filter(g => (g.lang ?? 'zh') === target)
}

export function getExperienceGuideBySlug(slug: string): ExperienceGuide | undefined {
  return EXPERIENCE_GUIDES.find(g => g.slug === slug)
}

export function getExperienceTrackMeta(track: ExperienceTrackId): ExperienceTrackMeta | undefined {
  return EXPERIENCE_TRACKS.find(t => t.id === track)
}

export const EXPERIENCE_CATEGORIES: ReadonlyArray<{ name: string; track: ExperienceTrackId; items: ExperienceGuide[] }> =
  EXPERIENCE_TRACKS.map(tr => ({
    name: tr.labelZh,
    track: tr.id,
    items: ZH_EXPERIENCE_GUIDES.filter(g => g.track === tr.id),
  })).filter(c => c.items.length > 0)

export function guidesForTemplate(tplId: string, lang?: ExperienceGuideLang): ExperienceGuide[] {
  const pool = lang ? EXPERIENCE_GUIDES.filter(g => (g.lang ?? 'zh') === lang) : EXPERIENCE_GUIDES
  return pool.filter(g => g.templates.includes(tplId))
}
