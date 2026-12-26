// cvkit 原生「简历经验宝典」唯一数据源（6 大赛道 × 13 篇旗舰专题，同时驱动 SPA /community 与 SSR /jianli/*）
export type ExperienceTrackId = 'campus' | 'tech' | 'public' | 'academic' | 'ops-pivot' | 'global'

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
      note: '来自 cvkit「清朗校招秋招通用 Pro」官方旗舰模板真实示例稿，教育背景置顶、一页满页校准，免登录可直接套用替换。',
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
      { h: '四、校招投递避坑清单', bullets: ['PDF 文件命名规范：「姓名-应聘岗位-学校-可实习时长.pdf」', '同一份底稿不要海投不同方向：先在 cvkit 大简历母库沉淀全部经历，再按目标岗位 JD 一键派生对应版本', '切勿把网申系统里的照片裁歪或使用生活自拍，证件照干净端正即可'] },
    ],
    rewrites: [
      { bad: '在校期间参加过多个社团活动，组织能力强，曾负责学院公众号运营。', good: '独立负责学院公众号（粉丝 4,200→7,600），搭建「考研/保研经验」专栏并制定周三固定排期，单篇最高阅读 1.4 万，推文平均打开率提升 42%。', why: '去掉不可验证的「组织能力强」，用粉丝增长、栏目动作与打开率建立职场可信度。', formula: '职责范围 + 体系动作（SOP/专栏） + 核心增量数据' },
      { bad: '大三做过一个校园二手交易小程序课程设计，实现了登录和发布功能。', good: '独立研发校园二手交易小程序（Vue 3 + Node.js + MySQL），实现基于关键词与价格区间的联合索引检索与图片压缩上传，校内试运行 2 周注册 380 人、促成交易 94 笔。', why: '从「实现了什么按钮」升级为「技术方案 + 真实落地验证数据」。', formula: '技术栈 + 核心难点/方案 + 真实使用规模或压测指标' },
      { bad: '熟悉 Office、Python、数据分析，学习能力强，能快速融入团队。', good: '技能工具：SQL（多表关联/窗口函数）、Python（pandas 清洗与 matplotlib 可视化）、Excel（数据透视与 VLOOKUP）；英语 CET-6（586），可流畅阅读英文文档。', why: '具体到函数/库与英语分数，立刻和空泛模板拉开差距。', formula: '工具名（具体应用场景/熟练点） + 可量化语言/证书分数' },
    ],
    tplFaqs: [
      { q: '大学生找实习一定要用 1 页模板吗？', a: '是的，除非有丰富顶会论文发表，否则实习和校招一律建议 1 页 A4。cvkit 校招旗舰模板均已按 1 页满页密度校准，编辑器支持实时监控是否超页。' },
      { q: '实习简历要不要放证件照？', a: '国内校招/国企/管培通常建议放清晰素雅的证件照；互联网研发岗放不放均可，海外实习申请则建议开启「无照片模式」。' },
      { q: '没有实习怎么选模板？', a: '推荐「清朗校招秋招通用 Pro」(fg_25_cn_campus_pro)，将「项目与竞赛经历」紧接教育背景，结构天然适配零实习同学。' },
    ],
    guideFaqs: [
      { q: 'GPA 不高要不要写在简历上？', a: '排名前 30% 或 GPA ≥ 3.4/4.0 建议写；如果总绩点一般但核心专业课高，可改写为「核心专业课均分 89/100」或「大三学年排名提升至前 15%」。' },
      { q: '可以同时投递产品和运营两个方向吗？', a: '可以，但绝不要用同一份简历海投。建议把全部校园和项目经历存入 cvkit「大简历母库」，分别为产品岗和运营岗派生不同侧重的版本。' },
      { q: '零经验怎么写求职简历开头？', a: '不需要写长段「自我评价」，直接把「目标岗位 + 可到岗时间 + 实习周期」放在头部信息栏，把宝贵的第一屏留给教育和项目成果。' },
    ],
    exampleFaqs: [
      { q: '这份应届校招范文可以直接改吗？', a: '可以，点击「用此模板编辑」即可载入编辑器逐项替换为你自己的学校、项目与成果。' },
      { q: '导出 PDF 会乱码吗？', a: '不会，cvkit 导出的是标准真文本矢量 PDF，牛客、Boss、北森等网申系统均可准确抽取字段。' },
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
      note: '来自 cvkit「资深 Web 前端工程化专家」旗舰模板的完整示例稿，单栏 ATS 友好，可一键套用后替换为你的经历。',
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
      { q: '前端简历选单栏还是双栏？', a: '优先单栏。cvkit 全套前端旗舰模板均采用单栏真文本排版，保证招聘系统 ATS 解析率与面试官扫读效率。' },
      { q: '校招前端用哪套模板？', a: '推荐「应届校招 Web 前端开发」(fg_48_cn_frontend_campus)，教育与开源模块比例专为校招设计。' },
      { q: '支持直接导出可点击链接的 PDF 吗？', a: '支持。写在信息栏中的 GitHub 与作品链接在矢量 PDF 导出后均可直接点击跳转。' },
    ],
    guideFaqs: [
      { q: '前端技能栏写多少条合适？', a: '控制在 4–6 行、8–12 个核心技术点，只写能在面试中展开聊 5 分钟以上的项目。' },
      { q: '业务以 CRUD 为主怎么写出亮点？', a: '从表单联动性能、权限颗粒度封装、表格大数据渲染、请求缓存竞态处理、错误监控与自动化测试 5 个角度深挖工程价值。' },
      { q: '不同公司 JD 差异大怎么改简历？', a: '把全部项目写入 cvkit 大简历母库，分别为 React 岗、工程化岗、可视化岗派生表达分支，投递时按 JD 一键拼装。' },
    ],
    exampleFaqs: [
      { q: '这份前端范文可以直接套用吗？', a: '可以，点「用此模板编辑」即可载入完整结构，将指标与项目替换为你的真实经历即可。' },
      { q: '可以一键切换其他极客或大厂皮肤吗？', a: '可以，编辑器右侧支持在 200 套官方旗舰皮肤间无损实时切换。' },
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
      note: '来自 cvkit「资深 Java 后端高并发架构」旗舰模板完整示例稿，极简大厂风，可直接套用修改。',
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
      { q: '怎么针对 Go / Java 混合 JD 调整简历？', a: '在 cvkit 大简历母库为同一段高并发经历派生「Java Spring 版」和「分布式架构通用版」两个分支，按 JD 自动匹配。' },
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
      note: '来自 cvkit「AI 大模型与 Agent 工程师 Pro」官方旗舰模板，完整覆盖 Agent 编排、RAG 评测与推理降本指标。',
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
      note: '来自 cvkit「商业与数据分析师 Pro」旗舰模板示例稿，完整展示分析闭环与 A/B 实验量化写法。',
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
      note: '来自 cvkit「高级产品经理指标叙事 Pro」旗舰模板示例稿，凸显商业闭环、需求取舍与北极星指标增长。',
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
      note: '来自 cvkit「央国企与银行管培标准版」旗舰模板，端庄稳重深蓝/素黑配色，支持蓝白底证件照自动排版。',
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
      { h: '一、体制与央国企简历必含信息清单', p: ['与欧美和互联网不同，选调生、国企与事业单位明确需要核对个人规范基础信息：姓名、性别、出生年月、民族、政治面貌、籍贯/生源地、联系方式、学历学位与证件照。可在 cvkit「大简历母库」的通用个人档案中一次性维护好，派生不同简历时自动按场景取舍。'] },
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
      { q: '打印纸质面试简历会不会偏移？', a: '不会，cvkit 严格按 210×297mm 标准 A4 尺寸排版，支持矢量浏览器打印与高清云端 PDF 导出。' },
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
    templates: ['fg_45_cn_medical_nurse', 'fg_118_cn_icu_nurse', 'fg_117_cn_clinical_physician', 'fg_119_cn_pharmacist_cra', 'fg_34_cn_public_classic'],
    example: {
      src: 'tpl',
      seed: 'fg_45_cn_medical_nurse',
      tpl: 'fg_45_cn_medical_nurse',
      title: '护士简历范文（三甲医院临床责任护士）',
      note: 'cvkit 为临床护理岗位编写的官方旗舰范文，版式干净正式、执业资格醒目，支持一键套用修改。',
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
      note: '来自 cvkit「考研复试导师面试学术版」旗舰模板，专为导师审阅优化：初试分/专业排名、科研/毕设、英语与读研规划一目了然。',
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
      { q: '不同学科有专属考研/保研模板吗？', a: '有！cvkit 提供电子通信 (fg_154)、经管金融 (fg_155)、医学人文 (fg_156) 考研专版，以及 CS/AI (fg_157)、数统量化 (fg_158)、工科材料 (fg_159)、法学经管 (fg_160) 保研夏令营专版。' },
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
      note: '来自 cvkit「LaTeX 经典海外学术 CV」旗舰模板，无需折腾本地 TeX 编译环境，浏览器直出经典学术衬线排版。',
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
    highlights: ['浏览器免配置输出地道 LaTeX 学术衬线质感', '2–3 页多页自然分页，配合编辑器目标页数精准控页', '国内申博（申请-考核）与海外全英文 PhD 双套标准兼备', '配套 cvkit「投递进度追踪」已原生支持「海外·申博学术」模式（套磁 → 材料初审 → PI 面试 → Funding/Offer）'],
    sections: [
      { h: '一、Academic CV 的标准板块顺序', bullets: ['1. Header（姓名、学术邮箱、Google Scholar、GitHub、ORCID、个人主页）', '2. Research Interests（1–2 行精准子方向）', '3. Education（硕博/本科、GPA、导师姓名、学位论文题目）', '4. Publications & Preprints（分 Published / Under Review，加粗本人姓名，注明共一 `*` 或通讯）', '5. Research Experience（实验室、时间、PI、研究问题 → 方法创新 → 核心结果）', '6. Honors & Grants / Teaching & Reviewing Service / Technical Skills / References'] },
      { h: '二、国内「申请-考核」制 vs 海外 PhD 差异', p: ['国内申博常需在头部注明政治面貌、本科/硕士院校层次、外语免试达标情况（如雅思 6.5 / 托福 90 / 六级 550+）及省级以上科研项目参与编号；海外 PhD CV 则严守学术盲审规范，删去一切个人敏感属性，聚焦独立研究潜力。'] },
      { h: '三、在投论文与科研产出如何合规标注', p: ['Under Review / Submitted 论文单独建小节，注明投递期刊/会议简称与 arXiv 链接（如允许公开）；不要把仅有想法未成稿的课题写进 Publications，放入 Research Experience 标注 `Ongoing` 即可。'] },
      { h: '四、学术套磁配套工作流', p: ['在 cvkit「投递记录」切到「海外·申博学术」模式，逐条记录目标 PI、套磁状态、PI 面试与 Funding 进度，并直接绑定对应版本的学术 CV，告别混乱文件夹。'] },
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
      { q: '如何同时准备国内申博和海外 PhD 两份 CV？', a: '在 cvkit 大简历母库维护全量论文与课题，分别派生「国内中文申博 2 页版」和「海外全英文 LaTeX 版」，新增一篇论文两处同步复用。' },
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
      note: '来自 cvkit「小红书 / 抖音新媒体内容运营」旗舰模板，单栏高清晰视觉层次，可直接套用修改。',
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
      note: '来自 cvkit「企业高管与总监双页精华 Pro」旗舰模板，顶部设「核心管理战绩摘要」，直观展现营收与组织掌舵力。',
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
    highlights: ['转行三步翻译法：删掉旧行业黑话 → 抽象通用底层能力 → 补上新方向真实项目实证', '高管双页格局：第一页战略摘要与近 5 年核心战绩，第二页早期晋升路径、董事/行业荣誉与教育', '独立/自由职业用「咨询/工作室主体 + 精选 3 个商业项目」呈现专业契约感', '结合 cvkit 8 类特殊人群 Playbook（空窗/转行/大龄/创业回归），AI 助手可按策略定向重构'],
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
      note: '来自 cvkit「硅谷极简研发工程师」纯英文旗舰模板，默认 US Letter 无照片单栏结构，100% 适配 Greenhouse / Lever / Workday ATS 解析。',
      points: ['Zero photo, zero age/gender/nationality — 100% compliant with US/UK anti-discrimination screening', 'Every bullet opens with a strong past-tense action verb following Google XYZ formula', 'Strict single-column clean typography that passes Workday / Greenhouse automated parsing'],
    },
    sixSecondChecklist: [
      'US/UK/CA/AU：绝对无照片、无出生日期/性别/婚育/身份证，纸张选 US Letter（英澳欧选 A4）',
      '每条 Bullet 以强动词开头（Architected / Reduced / Scaled / Shipped），绝不写第一人称 `I / My / Responsible for`',
      '严格套用 Google XYZ 公式：`Accomplished [X] as measured by [Y], by doing [Z]`',
      '日企/德企/法企选用对应纯母语旗舰模板（cvkit 已内置纯英/日/韩/德/法 6 语种共 54+ 套海外模板）',
    ],
    mandatoryFields: ['目标国家规范纸张（US Letter vs A4）', '强动词开头 + 量化结果（XYZ 公式）', '工作签证/合法工作状态（海外本地投递按需一行注明）', '纯目标语种专业术语（避免中式直译）'],
    bannedFields: ['欧美简历放个人照片、出生年月、性别、国籍、政治面貌', '英文 Bullet 出现 `I` / `Responsible for` / `Helped with`', '在英文模板里混杂中文标点（，。、）或中文字体', '把国内职位头衔中式直译（如把研发写成 `Code Writer`）'],
    highlights: ['54+ 套纯外语官方旗舰模板（英/日/韩/德/法），字体与间距均按目标语种原生校准', '一键开启「欧美无照片模式」与 US Letter 纸张，从源头杜绝文化踩雷', '日企全套覆盖新卒/中途标准履历书（1 页）与 IT/PM/商社/制造/BrSE 职务经历书（2 页纯日语）', '德企/法企模板内置 CEFR 语言等级与欧洲规范排版'],
    sections: [
      { h: '一、北美 / 英国 / 新加坡英文 ATS 简历铁律', bullets: ['盲审红线：严禁放照片、年龄、性别、婚姻状况、详细家庭住址（只留 `City, State/Country` 即可）', '纸张规格：美国/加拿大用 `US Letter`（8.5×11 in）；英国/欧盟/新加坡/澳洲用 `A4`', '动词与时态：当前在职用一般现在时（`Architect`），过往经历一律过去时（`Architected`），禁用 `I / We / Responsible for`', 'ATS 关键词：把目标 JD 里的核心技术名词与职级词汇自然嵌入 Skills 与 Experience 首行'] },
      { h: '二、赴日求职：履历书（履歴書）vs 职务经历书（職務経歴書）', bullets: ['履歴書（1 页规范表）：固定个人基本项、学历职历年表、资格证书、志望动机，需贴规范西装证件照（推荐模板 `fg_187` / `fg_188`）', '職務経歴書（2 页详述）：突出「職務要約 → 活かせる経験・知識 → 職務経歴（项目背景/担当/成果）→ 自己PR」，技术/商社/BrSE 可直接套用 `fg_181`–`fg_186` 纯日语模板'] },
      { h: '三、德法与欧洲外企简历特点', p: ['德企注重严谨时间线、工程资质与明确语言水平（如 `Deutsch: C1, Englisch: C2`）；法企商科/奢侈品/数据岗重视院校体系（Grande École/Master）、跨文化项目与简洁优雅的版面层级（推荐 `fg_195`–`fg_200`）。'] },
      { h: '四、跨语种投递与 ATS 排雷清单', bullets: ['英文 PDF 文件名严禁出现中文与空格，使用 `FirstName_LastName_Role_Resume.pdf`', '彻底清除中式标点（，。；（））与中文字体回退，确保纯目标语种版面渲染', '使用 cvkit 大简历母库维护中文母本，派生海外英文/日文分支时自动切换 US Letter 与无照片规则'] },
    ],
    rewrites: [
      { bad: 'I was responsible for backend API development and helped improve database performance.', good: 'Re-architected high-traffic checkout APIs in Go and PostgreSQL, cutting P99 latency by 62% (410ms → 155ms) and supporting $18M peak holiday GMV with 99.99% uptime.', why: 'Drops passive "I was responsible for", opens with a strong action verb, and applies Google XYZ quantification.', formula: 'Strong Action Verb + Technical Scope + Quantified Uplift (Before → After) + Business Scale' },
      { bad: 'Responsible for managing social media accounts and increasing followers.', good: 'Scaled B2B LinkedIn & YouTube organic pipeline from 8K to 42K subscribers in 9 months, generating 640+ SQLs at 54% lower CAC than paid search.', why: 'Translates vanity follower work into Western B2B pipeline metrics (SQLs & CAC).', formula: 'Verb + Channel Growth (Before → After + Timeframe) + Pipeline / CAC Metric' },
      { bad: '在日企项目里做过对日开发和沟通协调，日语 N1。', good: '日系金融基幹システム刷新案件にて BrSE を担当（日本語 JLPT N1）：要件定義から結合テストまでオフショア 12 名を牽引し、重大障害ゼロ・納期遵守率 100% で本番移行を完遂。', why: '符合日本职务经历书书面敬语体与工程交付零重大故障的审阅偏好。', formula: '案件背景・役割（資格） + 担当工程・体制規模 + 品質/納期成果' },
    ],
    tplFaqs: [
      { q: '欧美简历一键怎么切 US Letter 和无照片？', a: '所有北美模板（如 fg_01 / fg_02 / fg_05）默认即为 US Letter 且隐藏头像；任何其他模板也可在编辑器右侧 1 秒切换纸张并开启「欧美无照片模式」。' },
      { q: '日企、韩企、德企、法企都有纯外语示例模板吗？', a: '全部都有！模板中心按语言筛选「日本語 / 한국어 / Deutsch / Français / English」即可看到全套 54+ 海外纯外语旗舰模板。' },
      { q: '导出英文 PDF 能通过 Greenhouse / Workday 解析吗？', a: '可以，全部采用标准单栏真文本矢量 PDF，实测主流海外 ATS 抽取准确无乱码。' },
    ],
    guideFaqs: [
      { q: '国内同学把中文经历直接机翻成英文投外企行不行？', a: '不行，中式直译和缺少动词量化很容易秒拒。建议先存入中文大简历母库，再在「派生分支」中让 AI 按 Google XYZ 英文专业表达重构。' },
      { q: '海外英文简历 1 页还是 2 页？', a: '北美行业界 0–8 年经验严格 1 页 US Letter；Staff+/VP 高管或学术 PhD CV 可自然写 2 页。' },
      { q: '投海外岗位需要写签证状态吗？', a: '如果你已具备目标国合法工作许可（如 US Citizen / OPT / UK Skilled Worker / 日本技人国），在头部用 3–5 个词简短注明能显著提升 HR 约面率。' },
    ],
    exampleFaqs: [
      { q: 'Can I edit this Silicon Valley template directly in English?', a: 'Yes! Switch cvkit UI to EN on the top bar and click "Use Template" to edit in full English workspace mode.' },
      { q: 'Are Japanese Rirekisho and Shokumu-keirekisho both included?', a: 'Yes — fg_187/188 provide 1-page Rirekisho and fg_181–186 provide 2-page Shokumu-keirekisho in pure Japanese.' },
    ],
    related: ['shenbo-xueshu', 'qianduan', 'zhuanhang-gaoguan'],
    updated: '2026-12-26',
  },
]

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
    items: EXPERIENCE_GUIDES.filter(g => g.track === tr.id),
  })).filter(c => c.items.length > 0)

export function guidesForTemplate(tplId: string): ExperienceGuide[] {
  return EXPERIENCE_GUIDES.filter(g => g.templates.includes(tplId))
}
