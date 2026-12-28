// cvkit 四轴正交简历场景目录：22 大场景（5 分组）× 8 特殊人群修饰器 + 出厂级四道闸规范（前后端与 Agent 唯一事实源）

export type ScenarioGroupId = 'campus' | 'social' | 'academic' | 'public' | 'global'

export interface ScenarioGroupMeta {
  id: ScenarioGroupId
  label: string
  labelEn: string
}

export interface ResumeScenarioSpec {
  id: string
  group: ScenarioGroupId
  label: string
  labelEn: string
  shortHint: string
  shortHintEn?: string
  /** 仅面向中国大陆语境展示的场景（如考研/保研/选调生/央国企校招） */
  cnOnly?: boolean
  paper: 'a4' | 'letter'
  pages: string
  atsBlind: boolean
  photoPolicy: 'none' | 'optional' | 'required'
  moduleOrder: string
  contentRules: string
  antiSlop: string
  playbookFile: string
}

export interface SpecialPersonaSpec {
  id: string
  label: string
  labelEn: string
  hint: string
  hintEn?: string
  /** 仅面向中国大陆语境展示的修饰器（如 985/211、留学生回国、大专专升本） */
  cnOnly?: boolean
  guidance: string
}

export const SCENARIO_GROUPS: readonly ScenarioGroupMeta[] = [
  { id: 'campus', label: '校招与实习', labelEn: 'Campus & Intern' },
  { id: 'social', label: '社招与转型', labelEn: 'Experienced & Pivot' },
  { id: 'academic', label: '升学与科研', labelEn: 'Grad & Academic' },
  { id: 'public', label: '体制与专技', labelEn: 'Public & Licensed' },
  { id: 'global', label: '创意与出海', labelEn: 'Creative & Global' },
] as const

export const RESUME_SCENARIOS: readonly ResumeScenarioSpec[] = [
  // ---- A. 校招与实习 ----
  {
    id: 'campus-intern',
    group: 'campus',
    label: '暑期 / 日常实习',
    labelEn: 'Internship',
    shortHint: '1 页 A4 · 教育置顶 · 突出项目与可实习时长',
    paper: 'a4',
    pages: '严格 1 页',
    atsBlind: false,
    photoPolicy: 'optional',
    moduleOrder: '基本信息（含可实习时长/到岗时间）→ 教育背景（GPA/排名/核心课）→ 实习经历 → 课程/竞赛项目 → 专业技能 → 荣誉奖项',
    contentRules:
      '突出学习上手速度、工程/业务落地完整度、具体产出与可量化结果；无实习时把高含金量课程设计、实验室或竞赛项目升级为「核心项目经历」，标明个人独立承担比例。',
    antiSlop: '禁用「熟悉办公软件、热爱学习、性格开朗」等空话；不堆砌未实际使用过的框架清单。',
    playbookFile: '01-campus-intern.md',
  },
  {
    id: 'campus-grad',
    group: 'campus',
    label: '校招秋招 / 春招',
    labelEn: 'New Grad',
    shortHint: '1 页 A4 · 强实习量化 + 技术栈/业务匹配',
    paper: 'a4',
    pages: '严格 1 页',
    atsBlind: false,
    photoPolicy: 'optional',
    moduleOrder: '基本信息 → 教育背景 → 实习经历（最重）→ 项目/科研经历 → 专业技能 → 获奖/竞赛',
    contentRules:
      '每段实习用 STAR/XYZ 讲清「业务痛点 → 个人技术/方案决策 → 线上指标或交付结果」，重点对齐目标岗位 JD 关键词；时间倒序，最新最相关实习占最大篇幅。',
    antiSlop: '禁止照抄公司团队业绩却不写个人贡献；禁止 4+ 条无数字流水账。',
    playbookFile: '01-campus-intern.md',
  },
  {
    id: 'campus-mgmt-trainee',
    group: 'campus',
    label: '管培生 / 央国企校招',
    labelEn: 'Management Trainee',
    shortHint: '1 页 A4 · 领导力、跨部门统筹与政治面貌',
    paper: 'a4',
    pages: '严格 1 页',
    atsBlind: false,
    photoPolicy: 'required',
    moduleOrder: '基本信息（含政治面貌/籍贯/毕业时间）→ 教育背景 → 核心实习 → 校园领导力与大型活动统筹 → 荣誉/证书 → 技能',
    contentRules:
      '强调跨团队协调、资源整合、商业分析与从 0 到 1 带队落地结果（团队人数、预算/覆盖规模、达成率）；保留党员、学生会/社团核心职务及省级以上表彰。',
    antiSlop: '避免只写「负责组织活动」不写参与人数、拉新/满意度与复盘优化。',
    playbookFile: '01-campus-intern.md',
  },

  // ---- B. 社会招聘与转型 ----
  {
    id: 'social-standard',
    group: 'social',
    label: '社招跳槽（1–5 年）',
    labelEn: 'Mid-Level (1-5y)',
    shortHint: '1 页 A4（3-5年可1-2页）· 工作经历置顶、结果先行',
    paper: 'a4',
    pages: '1 页（资深可 2 页，第 2 页 ≥ 60%）',
    atsBlind: false,
    photoPolicy: 'optional',
    moduleOrder: '基本信息 + 2-3 行高密度定位摘要 → 工作经历（按公司倒序，最重）→ 核心代表项目 → 专业技能 → 教育背景（置底精简）',
    contentRules:
      '工作经历绝对核心（占 65%+ 版面）；每条要点以强动作动词开头，聚焦业务收益（营收/转化/成本/延迟/稳定性/效率）而非日常职责清单；教育背景压缩为 1–2 行置底。',
    antiSlop: '禁用「参与开发、负责维护、协助推进」等弱动词开头的流水账。',
    playbookFile: '02-social-career-change.md',
  },
  {
    id: 'social-senior',
    group: 'social',
    label: '资深专家 / 架构师（5+ 年）',
    labelEn: 'Staff / Principal',
    shortHint: '1–2 页 · 复杂系统决策、技术/业务壁垒与跨团队影响',
    paper: 'a4',
    pages: '1–2 页（切忌 1.2 页半空尾页）',
    atsBlind: false,
    photoPolicy: 'optional',
    moduleOrder: '基本信息 + 专家核心优势摘要 → 工作经历与架构/业务里程碑 → 关键攻坚项目与技术影响力 → 专利/开源/标准/演讲 → 教育背景',
    contentRules:
      '突出端到端复杂问题拆解、关键 Trade-off 选型、高并发/高可用或亿元级业务指标、机制沉淀与 Mentor/跨部门赋能，而非细枝末节的 CRUD 实现。',
    antiSlop: '避免堆砌 30 个入门级工具名；避免写满初级执行细节却看不出架构拍板权。',
    playbookFile: '02-social-career-change.md',
  },
  {
    id: 'social-career-change',
    group: 'social',
    label: '跨行转岗 / 转型',
    labelEn: 'Career Pivot',
    shortHint: '1 页 · 摘要重构定位 + 可迁移能力置顶',
    paper: 'a4',
    pages: '严格 1 页',
    atsBlind: false,
    photoPolicy: 'optional',
    moduleOrder: '基本信息 + 转型价值主张（3 行讲清动机与迁移优势）→ 目标方向相关项目/作品集 → 过往经历（重构为目标岗位语言）→ 核心技能 → 教育与转岗认证',
    contentRules:
      '用目标行业的术语重新翻译旧经历（如把「销售跟单」翻译为「客户需求洞察、漏斗转化分析与复购优化」），压缩无关旧细节，放大与目标岗位重叠的实战项目与作品证据。',
    antiSlop: '忌在简历里道歉式写「虽然我没有经验但我愿意学」；用作品和迁移成果证明即战力。',
    playbookFile: '02-social-career-change.md',
  },
  {
    id: 'social-executive',
    group: 'social',
    label: '管理层 / 总监 / VP / CxO',
    labelEn: 'Executive / VP',
    shortHint: '2 页 · 战略 P&L、组织规模与商业里程碑',
    paper: 'a4',
    pages: '1–2 页（典型 2 页）',
    atsBlind: false,
    photoPolicy: 'optional',
    moduleOrder: '高管摘要（核心战绩 3 条数字）→ 关键商业与组织里程碑 → 履历（标明汇报线、团队规模与预算/P&L）→ 董事会/行业顾问与荣誉 → 教育与 EMBA',
    contentRules:
      '每段履历必须显性交代「业务体量（ARR/GMV/预算）+ 组织规模（直管/虚线人数）+ 战略动作 + 财务/市占结果」，克制沉稳、留白大方。',
    antiSlop: '禁止写基层执行琐事；禁止无基数的夸大形容词（「颠覆性、行业领先」）。',
    playbookFile: '03-executive-freelance-founder.md',
  },
  {
    id: 'social-freelance',
    group: 'social',
    label: '自由职业 / 独立顾问 / 外包接单',
    labelEn: 'Freelance / Consultant',
    shortHint: '1–2 页 · 服务能力矩阵 + 客户案例与交付 ROI',
    paper: 'a4',
    pages: '1–2 页',
    atsBlind: false,
    photoPolicy: 'optional',
    moduleOrder: '个人定位 + 核心可交付服务清单 → 代表客户案例与交付成果（按行业/价值排序）→ 过往全职背书 → 技术/工具栈与作品链接 → 教育',
    contentRules:
      '将零散接单整合为「独立顾问 / 自由职业（起止年份）」下的精选代表案例，突出客户痛点、交付周期、可验证链接与客户复购/ROI（保密客户可脱敏为「某头部消费品牌」）。',
    antiSlop: '避免把 15 个零碎小单按时间流水账排成一串频繁跳槽假象。',
    playbookFile: '03-executive-freelance-founder.md',
  },
  {
    id: 'social-founder',
    group: 'social',
    label: '创业者 / 联合创始人 / BP 简历',
    labelEn: 'Founder / Entrepreneur',
    shortHint: '1 页 · 从 0 到 1 商业闭环、融资/营收与抗压落地',
    paper: 'a4',
    pages: '1 页',
    atsBlind: false,
    photoPolicy: 'optional',
    moduleOrder: '核心标签与创业摘要 → 创业经历（产品/用户/营收/融资/团队）→ 过往核心大厂/行业背书 → 行业资源与荣誉 → 教育背景',
    contentRules:
      '若是求职（创业回归职场），明确标出目标岗位方向并证明能融入协作体系与专注垂直落地；若是融资/合伙人介绍，强调市场洞察、PMF 验证、关键营收/留存数据与核心背书。',
    antiSlop: '禁止大篇幅空谈愿景而不写具体用户量、收入或产品上线节点。',
    playbookFile: '03-executive-freelance-founder.md',
  },

  // ---- C. 升学与学术科研 ----
  {
    id: 'academic-kaoyan',
    group: 'academic',
    label: '考研复试（导师面试）',
    labelEn: 'Kaoyan Re-exam',
    shortHint: '严格 1 页 A4 · 初试总分/单科置顶 + 毕业设计/科研潜力',
    paper: 'a4',
    pages: '严格 1 页（导师 30 秒扫完）',
    atsBlind: false,
    photoPolicy: 'required',
    moduleOrder: '基本信息（含报考院校专业/初试总分与各科明细）→ 教育背景（本科院校/GPA/四六级）→ 科研/毕业设计/大创经历 → 竞赛与获奖 → 专业技能（实验/编程/文献）→ 读研规划（2–3 行）',
    contentRules:
      '初试成绩高分或专业排名前列必须放在最显眼位置！重点写清毕业论文/大创/课程实验的研究问题、方法与个人工作量，展示「进组就能干活」的科研基本功；读研规划紧扣报考方向。',
    antiSlop: '禁止把学生会/兼职发传单写得比专业课和科研还多；严禁虚夸「精通某前沿方向」导致复试被导师问穿。',
    playbookFile: '04-domestic-grad.md',
  },
  {
    id: 'academic-baoyan',
    group: 'academic',
    label: '保研夏令营 / 预推免',
    labelEn: 'Baoyan / Summer Camp',
    shortHint: '严格 1 页 A4 · 排名/GPA + 论文/大创/国奖 + 英语六级/雅思',
    paper: 'a4',
    pages: '严格 1 页',
    atsBlind: false,
    photoPolicy: 'required',
    moduleOrder: '基本信息（含推免资格/意向研究方向）→ 教育背景（专业排名如 2/120 前 1.7%、GPA、英语六级/托福雅思）→ 科研经历与发表论文/专利 → 学科竞赛（数学建模/挑战杯/ACM等）→ 技能与学术工具',
    contentRules:
      '数字硬核度决定入营率：排名分子分母与百分比、核心专业课高分、一作/共一论文（标清期刊/会议分区或审稿状态）、国家级竞赛级别缺一不可；清晰交代每段科研中个人负责的实验/代码/推导部分。',
    antiSlop: '切忌把未投稿草稿写成已发表；切忌用花哨电商风彩色模板，保持学术沉稳单栏蓝/墨色。',
    playbookFile: '04-domestic-grad.md',
  },
  {
    id: 'academic-phd-apply',
    group: 'academic',
    label: '申博 / 读博申请（申请-考核 / 海外 PhD）',
    labelEn: 'PhD Application',
    shortHint: '2–3 页学术 CV · Research Interests + Publications + 科研独立性',
    paper: 'a4',
    pages: '2–3 页（内容驱动，不硬压 1 页）',
    atsBlind: false,
    photoPolicy: 'optional',
    moduleOrder: 'Name & Academic Links (Google Scholar/ORCID/GitHub) → Research Interests → Education & Thesis Title → Publications & Preprints（加粗本人姓名）→ Research Experience → Honors/Grants → Teaching/Service → Skills',
    contentRules:
      '严禁写成求职简历！核心证明「独立科研与持续产出能力」：规范列出全部发表/在投论文（标准引用格式，加粗本人姓名并标 CCF/SCI 分区与影响因子/共同一作）、硕士学位论文题目与导师、独立设计与攻关的科研项目。海外 PhD 禁用照片、年龄、婚姻、政治面貌。',
    antiSlop: '禁止套用互联网「赋能/抓手/闭环」商业话术；禁止把论文拆散藏在普通项目里不单列 Publications。',
    playbookFile: '05-phd-academic-cv.md',
  },
  {
    id: 'academic-cv',
    group: 'academic',
    label: '科研 / 学术 CV（教职 / 博后 / 基金）',
    labelEn: 'Academic CV (Faculty/Postdoc)',
    shortHint: '不限页数 · 论文/基金/教学/审稿/学术服务全记录',
    paper: 'a4',
    pages: '不限页（典型 3–6 页，严禁孤立标题）',
    atsBlind: true,
    photoPolicy: 'none',
    moduleOrder: 'Academic Profile & ORCID/Scholar → Appointments & Education → Research Grants & Funding（注明 PI/Co-PI 与金额）→ Peer-Reviewed Publications（分类编号）→ Invited Talks → Teaching & Mentoring → Academic Service（Reviewer/PC）→ Awards',
    contentRules:
      '学术 CV 追求完整、准确、可核验：论文按 Journal / Conference / Preprint 分类倒序编号，基金标清项目编号、资助机构、角色与额度，完整呈现审稿人/PC 委员、授课与指导学生记录。',
    antiSlop: '严禁使用商业营销形容词与进度条技能图；保持极简经典衬线或学术无衬线单栏排版。',
    playbookFile: '05-phd-academic-cv.md',
  },

  // ---- D. 体制内与持证专技 ----
  {
    id: 'public-civil',
    group: 'public',
    label: '选调生 / 公务员 / 事业单位',
    labelEn: 'Civil Service / Public Sector',
    shortHint: '1 页严谨版式 · 政治面貌/党团/公文写作/基层实践',
    paper: 'a4',
    pages: '严格 1 页',
    atsBlind: false,
    photoPolicy: 'required',
    moduleOrder: '基本信息（含政治面貌、籍贯、出生年月、学历学位、证件照）→ 教育背景 → 党团/学生骨干职务 → 政务实习/基层实践/挂职 → 公文写作与荣誉表彰 → 资格证书与特长',
    contentRules:
      '语气端庄稳重、客观平实；重点突出中共党员/预备党员身份、奖学金与三好/优秀团干表彰、政务部门实习、调研报告/公文起草字数与采纳情况、基层志愿与群众工作经验。配色限沉稳深蓝/政务灰黑。',
    antiSlop: '严禁使用夸张英文缩写、花哨撞色或过度个人英雄主义表述。',
    playbookFile: '06-public-licensed.md',
  },
  {
    id: 'public-soe-bank',
    group: 'public',
    label: '央企 / 国企 / 银行 / 电网',
    labelEn: 'SOE / Banking',
    shortHint: '1 页稳重版式 · 合规风控/稳定性/持证与项目交付',
    paper: 'a4',
    pages: '1 页（社招资深可 2 页）',
    atsBlind: false,
    photoPolicy: 'required',
    moduleOrder: '基本信息（含政治面貌、学历、英语/计算机等级、蓝/白底证件照）→ 教育背景 → 实习/工作经历 → 职业资格证书（CPA/CFA/银行从业/软考等）→ 校园/项目成果 → 荣誉',
    contentRules:
      '突出规范化流程执行、数据合规/风控意识、大客户服务或大型政企项目稳定交付成果；持证与学历背书（统招本科/硕士、四六级）要清晰靠前展示。',
    antiSlop: '忌使用互联网黑话堆砌；忌频繁短期跳槽无合理解释。',
    playbookFile: '06-public-licensed.md',
  },
  {
    id: 'public-licensed',
    group: 'public',
    label: '持证专技（医护 / 律所 / CPA / 建筑 / 教师）',
    labelEn: 'Licensed Professional',
    shortHint: '1–2 页 · 执业资格置顶 + 病例/案件/审计/教学量化',
    paper: 'a4',
    pages: '1–2 页',
    atsBlind: false,
    photoPolicy: 'required',
    moduleOrder: '基本信息 + 执业资格/职称（最显眼置顶）→ 执业/临床/律所/教学核心经历 → 代表案件/手术/审计/课程成果 → 专业技能与合规培训 → 教育背景与规培/进修',
    contentRules:
      '执业证号/资格（执业医师/规培证、法律职业资格 A 证、CPA 全科、一级建造师、教师资格证与普通话等级）必须置于顶部或第一模块！用行业硬指标量化：日均门诊/参与手术台次、主办标的额与胜诉/结案率、主审 IPO/年报项目数、所带班级提分与教研奖项。',
    antiSlop: '严禁泄露患者隐私或保密客户敏感案号（务必脱敏处理）。',
    playbookFile: '06-public-licensed.md',
  },
  {
    id: 'public-craft',
    group: 'public',
    label: '蓝领技工 / 技能工匠 / 生产运维',
    labelEn: 'Skilled Trade / Manufacturing',
    shortHint: '1 页直观清晰 · 实操工种/设备型号/特种作业证/零事故',
    paper: 'a4',
    pages: '严格 1 页',
    atsBlind: false,
    photoPolicy: 'required',
    moduleOrder: '基本信息（含现居地、到岗时间、驾照/特种证）→ 核心实操技能与熟悉设备型号 → 职业资格/特种作业证书（电工/焊工/叉车/CNC/PLC）→ 工作经历 → 学历/技校培训',
    contentRules:
      '语言朴实直白、一眼看懂能干什么活！明确写出熟练操作的机床/设备/系统型号（如西门子 PLC、发那科 CNC、高压电工证）、良品率提升、故障排查速度、降本节耗与安全生产零事故天数。',
    antiSlop: '严禁强行套用互联网高管黑话（「赋能、抓手、闭环」），让一线主管看着违和。',
    playbookFile: '07-creative-bluecollar.md',
  },

  // ---- E. 创意作品集与出海跨国 ----
  {
    id: 'creative-portfolio',
    group: 'global',
    label: '创意设计 / 影视传媒 / 游戏美术',
    labelEn: 'Creative / Design / Media',
    shortHint: '1 页高审美 · 作品集链接置顶 + 工具链 + 商业/传播数据',
    paper: 'a4',
    pages: '严格 1 页',
    atsBlind: false,
    photoPolicy: 'optional',
    moduleOrder: '基本信息 + 显眼作品集入口（Behance/站酷/Figma/个人站/Showreel）→ 代表项目与商业/传播数据 → 工作经历 → 设计/创作工具链 → 获奖（红点/iF/站酷推荐等）→ 教育',
    contentRules:
      '简历本身就是设计品：版面留白克制、字体层次分明；每段项目既讲设计/创意方法论，也给商业或传播结果（点击率/转化率/播放量/上线周期/设计规范复用率）。',
    antiSlop: '禁止用难以阅读的技能星级/百分比进度条；禁止忘了放可点击的作品集链接。',
    playbookFile: '07-creative-bluecollar.md',
  },
  {
    id: 'global-us-uk',
    group: 'global',
    label: '欧美澳外企（ATS · US Letter）',
    labelEn: 'US / UK / AU (ATS Blind)',
    shortHint: 'US Letter · 严禁照片/年龄/性别 · XYZ 强动词英文',
    paper: 'letter',
    pages: '1 page (2 pages for 8+ yrs)',
    atsBlind: true,
    photoPolicy: 'none',
    moduleOrder: 'Name + City, State/Country + Email + Phone + LinkedIn/GitHub (NO photo/DOB/gender/marital status) → Professional Summary (optional) → Experience (XYZ bullets) → Projects → Technical Skills → Education',
    contentRules:
      'Strictly English ATS-compliant single-column layout (`atsBlind: true`, `paperSize: "letter"`). Every bullet uses Google XYZ formula ("Accomplished [X] as measured by [Y], by doing [Z]") starting with strong past-tense action verbs (Architected, Spearheaded, Reduced, Delivered). Zero first-person pronouns (I/my/we).',
    antiSlop: 'NEVER include headshot photo, age, DOB, gender, nationality, marital status, or "Responsible for..." / "Helped with..." weak openings.',
    playbookFile: '08-global-overseas.md',
  },
  {
    id: 'global-eu-apac',
    group: 'global',
    label: '欧洲 / 新加坡 / 港澳外企',
    labelEn: 'EU / SG / HK International',
    shortHint: 'A4 · 英文/双语 · 签证/工作许可与跨文化协作',
    paper: 'a4',
    pages: '1–2 pages A4',
    atsBlind: false,
    photoPolicy: 'optional',
    moduleOrder: 'Header (include Work Authorization/Visa status if helpful & Languages with CEFR/IELTS) → Profile Summary → Work Experience → Key Projects → Education → Skills & Languages',
    contentRules:
      'Clean A4 international style; highlight multilingual proficiency (e.g., Mandarin Native, English Fluent/C1, Cantonese/German), cross-regional stakeholder collaboration, and work authorization clarity (e.g., HK IANG / SG EP eligible / EU Blue Card).',
    antiSlop: 'Avoid Chinese-only jargon untranslated; explain domestic company scale briefly in English (e.g., "ByteDance — global short-video platform, 1B+ MAU").',
    playbookFile: '08-global-overseas.md',
  },
  {
    id: 'global-japan',
    group: 'global',
    label: '日企双表（履历书 / 职务经历书）',
    labelEn: 'Japan (Rirekisho / Shokumu)',
    shortHint: 'A4 · 敬语客观体 · 职务要約/活かせる経験/自己PR',
    paper: 'a4',
    pages: '职务经历书 2 页 A4 标准',
    atsBlind: false,
    photoPolicy: 'required',
    moduleOrder: '基本情報（含日语等级 JLPT N1/N2、在留资格）→ 職務要約（3-4 行）→ 職務経歴（倒序，含公司规模/所属部门/担当业务/实绩）→ 活かせる経験・知識・技術 → 資格・語学 → 自己PR',
    contentRules:
      '遵循日本求职「职务经历书」规范：时间用西历统一（例：2022年4月～現在），标明日语商务沟通等级与团队协同、品质改善（改善/KAIZEN）及长期稳定贡献。',
    antiSlop: '忌使用过于自我吹嘘的美式口吻，保持谦逊、细致、可核验的日系专业文风。',
    playbookFile: '08-global-overseas.md',
  },
  {
    id: 'global-overseas-study',
    group: 'global',
    label: '留学申请（英美港新欧 Master）',
    labelEn: 'Overseas Master Application',
    shortHint: '1 页（学术强可 2 页）· GPA/语言标化 + 学术/实习闭环',
    paper: 'a4',
    pages: '1 页（英美建议 1 页；欧陆/研究型硕士可 2 页）',
    atsBlind: true,
    photoPolicy: 'none',
    moduleOrder: 'Header (NO photo for US/UK/SG) → Education (GPA, Ranking, Relevant Coursework, Standardized Scores IELTS/TOEFL/GRE/GMAT) → Research / Academic Projects → Professional Internships → Leadership & Extracurriculars → Honors & Skills',
    contentRules:
      'Prove academic readiness + clear career/research motivation for the target Master program: list high-relevance quantitative/core coursework, capstone/research methodology, and internships directly aligned with the applied program.',
    antiSlop: 'Avoid photos or personal info for US/UK admissions; avoid listing unrelated high-school awards.',
    playbookFile: '08-global-overseas.md',
  },
] as const

export const SPECIAL_PERSONAS: readonly SpecialPersonaSpec[] = [
  {
    id: 'vocational',
    label: '大专 / 高职 / 专升本',
    labelEn: 'Associate / Vocational',
    hint: '弱化第一学历焦虑，实操作品与考证置顶',
    guidance:
      '【人群策略：大专/高职/专升本】学历模块精炼放后（若已有工作/核心项目则把项目与实操技能置顶）；若已完成统招专升本或自考本科，突出最高学历与实操成果、技能大赛/职业证书、独立上线作品/代码/案例链接，用「低门槛入职即干活、动手极强」打败学历筛选偏见，严禁自卑道歉语气。',
  },
  {
    id: 'elite-school',
    label: '985 / 211 / 名校光环',
    labelEn: 'Top University',
    hint: '强化名校标签、奖学金、高难度硬核项目',
    guidance:
      '【人群策略：985/211/海外名校】在教育背景清晰标出院校层次标签（如 `985` `211` `C9` / QS Top 50）、GPA 专业排名与重量级奖学金；同时警惕「只有名校空壳」，必须配以高难度硬核项目/顶级大厂实习或顶会产出以拉开差距。',
  },
  {
    id: 'returnee',
    label: '留学生回国求职',
    labelEn: 'Overseas Returnee',
    hint: '标注认证时间/QS排名，对齐国内大厂术语',
    guidance:
      '【人群策略：留学生回国】教育背景明确注明毕业时间与留服认证/校招应届生界定年份（如 2026 届应届），必要时附 QS/USNews 排名；把海外课程项目/实习精准翻译为国内招聘方熟悉的业务术语与指标，突出双语/全球化视野与快速适应国内节奏的实绩。',
  },
  {
    id: 'veteran',
    label: '退伍军人转业',
    labelEn: 'Military Veteran',
    hint: '将部队履历翻译为组织管理/应急/安保/执行力',
    guidance:
      '【人群策略：退伍军人】严禁泄露涉密番号或敏感装备信息，脱敏保留服役起止、军功/优秀士兵嘉奖与岗位职责；把部队经历精准翻译为企业语言（如：班排骨干→带队管理与跨团队协同、后勤装备→供应链资产精细化管理、应急处突→高并发/高压力风控与危机响应）。',
  },
  {
    id: 'return-to-work',
    label: '宝妈 / 空窗重返职场',
    labelEn: 'Career Returner',
    hint: '坦然收窄空窗观感，用近期技能刷新与复出作品证明即战力',
    guidance:
      '【人群策略：空窗/宝妈重返职场】不要在简历中愧疚式解释家庭琐事；把过往最硬核的职涯高光置前，并在近期补充「技能刷新 / 独立项目 / 自由职业咨询 / 行业认证」条目，证明工具链与行业认知保持最新，工作稳定性高、可立即全职投入。',
  },
  {
    id: 'senior-45plus',
    label: '45+ 资深专家 / 顾问',
    labelEn: 'Senior 45+ Expert',
    hint: '聚焦近 10-15 年核心战绩，隐去出生年月防年龄偏见',
    guidance:
      '【人群策略：45+ 资深专家】建议省略出生年月与年龄字段；重点精炼近 10–15 年高含金量履历，更早期经历合并为 2–3 行「早期职业履历概述」；突出高确定性交付、复杂难题兜底、降本增效 ROI 与熟练拥抱 AI/现代化工具链的能力，打破「观念陈旧」刻板印象。',
  },
  {
    id: 'cross-major',
    label: '跨专业求职 / 跨考',
    labelEn: 'Cross-Major',
    hint: '突出复合背景优势与目标方向自驱成果',
    guidance:
      '【人群策略：跨专业/跨考】在教育中仅保留与目标方向有交叉或证明数理/逻辑能力的课程，迅速过渡到「目标方向核心项目 / 自学作品 / 交叉复合优势」（如「金融+计算机」「医学+AI」「文科+数据分析」），让面试官看到复合视角而非短板。',
  },
  {
    id: 'accessibility',
    label: '残障友好 / 远程适配',
    labelEn: 'Accessible / Remote-Friendly',
    hint: '以专业产出为核心，清晰传达高效异步/远程协作能力',
    guidance:
      '【人群策略：残障友好/无障碍支持】完全以专业能力、可验证产出与高效远程/异步协作成果为核心，不要求披露任何非必要的健康隐私；若申请定向残障友好岗位，可由用户自主决定是否标注相关证明。',
  },
] as const

export const FACTORY_QUALITY_GATES_BRIEF = `【出厂级成品四道质量闸（必须全部通过才能交卷）】
1. 内容真实闸：绝不捏造任何用户未提供的公司、学校、论文、证书或虚假绝对数字；缺少具体量化数据时，必须保留原事实并用 \`[约 X%]\` / \`[约 X 人]\` 占位符显性提示用户回填。消除一切「负责/参与/协助/精通办公软件」式 AI 废话。
2. 场景与人群对齐闸：严格遵循所选场景的模块顺序、语气深度（如学术 CV 严禁用商业黑话、欧美 ATS 严禁照片与隐私字段、考研复试把初试分与科研放最前、蓝领技工写清设备型号与证书）及特殊人群策略。
3. 排版与控页闸：规范使用 CVMD 1.0（顶部 \`::: header\`、每段经历用 \`{比例+对齐} A || B || C\` 支持 1–6 列及 \`L/C/R/J\` 对齐、要点用 \`- \` 与 \`**加粗**\` 数字）。单页简历目标填充率 82%–96%（不超页、不空荡），多页简历绝不出现只剩 2–3 行的半空尾页与孤立小节标题。
4. 视觉审美与 ATS 闸：字号与行距协调（中文常见 13–14px / 1.45–1.55 行距），配色贴合行业气质，欧美外企开启 \`atsBlind: true\` + \`paperSize: "letter"\`，改稿后优先用 \`run_ats_audit\` / \`measure_layout\` 自检闭环。`

export function getScenarioById(id?: string | null): ResumeScenarioSpec | null {
  if (!id) return null
  return RESUME_SCENARIOS.find(s => s.id === id) ?? null
}

export function getPersonaById(id: string): SpecialPersonaSpec | null {
  return SPECIAL_PERSONAS.find(p => p.id === id) ?? null
}

const CN_ONLY_SCENARIO_IDS = new Set([
  'campus-mgmt-trainee',
  'academic-kaoyan',
  'academic-baoyan',
  'public-civil',
  'public-soe-bank',
])

const CN_ONLY_PERSONA_IDS = new Set(['vocational', 'elite-school', 'returnee'])

const SCENARIO_HINT_EN: Readonly<Record<string, string>> = {
  'campus-intern': '1 page · Education on top · Projects & availability',
  'campus-grad': '1 page · Strong internship metrics & JD alignment',
  'campus-mgmt-trainee': '1 page · Leadership, cross-team execution & awards',
  'social-standard': '1–2 pages · Experience first, impact & quantified metrics',
  'social-senior': '1–2 pages · Architecture trade-offs, scale & leadership',
  'social-career-change': '1 page · Transferable achievements & target-role framing',
  'social-executive': '2 pages · P&L ownership, org scale & business milestones',
  'social-freelance': '1–2 pages · Client deliverables, portfolio & ROI',
  'social-founder': '1 page · 0-to-1 traction, revenue/funding & execution',
  'academic-kaoyan': '1 page A4 · Exam scores & research potential',
  'academic-baoyan': '1 page A4 · Ranking/GPA, publications & competitions',
  'academic-phd-apply': '2–3 page Academic CV · Publications, thesis & research',
  'academic-cv': 'Full Academic CV · Grants, peer-reviewed papers & teaching',
  'public-civil': '1 page A4 · Public sector & policy practice',
  'public-soe-bank': '1 page A4 · Compliance, risk & certifications',
  'public-licensed': '1–2 pages · Licenses on top · Clinical/legal/CPA metrics',
  'public-craft': '1 page · Hands-on equipment, safety & trade certs',
  'creative-portfolio': '1 page · Portfolio links on top · Reach & conversion metrics',
  'global-us-uk': 'US Letter / A4 · Photo-free ATS · Google XYZ action verbs',
  'global-eu-apac': 'A4 · Multilingual / GDPR-ready · Work authorization & impact',
  'global-japan': 'A4 · Japanese Rirekisho / Shokumu Keirekisho format',
  'global-overseas-study': '1–2 pages · GPA, test scores, research & internships',
}

const SCENARIO_LOCALE_LABELS: Readonly<Record<string, Partial<Record<string, string>>>> = {
  'zh-TW': {
    'campus-intern': '暑期 / 日常實習',
    'campus-grad': '應屆新鮮人求職',
    'social-standard': '轉職 / 社會招聘（1–5 年）',
    'social-senior': '資深專家 / 架構師（5+ 年）',
    'social-career-change': '跨領域轉職',
    'social-executive': '管理層 / 總監 / VP',
    'social-freelance': '自由工作者 / 獨立顧問',
    'social-founder': '創業者 / 共同創辦人',
    'academic-phd-apply': '博士班申請（PhD CV）',
    'academic-cv': '學術履歷（教職 / 博後）',
    'public-licensed': '專業證照（醫護 / 律師 / CPA / 教師）',
    'public-craft': '技術專才 / 製造維運',
    'creative-portfolio': '創意設計 / 作品集履歷',
    'global-us-uk': '歐美澳外商（無照 ATS）',
    'global-eu-apac': '港台新歐跨國企業（A4 雙語）',
    'global-japan': '日商履歷書 / 職務經歷書',
    'global-overseas-study': '海外研究所申請（Master）',
  },
  ja: {
    'global-japan': '履歴書・職務経歴書（日本標準）',
    'campus-intern': 'インターンシップ応募',
    'campus-grad': '新卒採用（就活）',
    'social-standard': '中途転職（1〜5年）',
    'social-senior': 'シニア・テックリード（5年以上）',
    'social-career-change': '異業種・未経験転職',
    'social-executive': '管理職・部長・VP',
    'social-freelance': 'フリーランス・業務委託',
    'social-founder': '起業家・共同創業者',
    'academic-phd-apply': '博士課程出願（Academic CV）',
    'academic-cv': '研究者・教員向け CV',
    'public-licensed': '専門資格職（医療・法務・会計・教育）',
    'public-craft': '製造・技術・保守エンジニア',
    'creative-portfolio': 'クリエイティブ・デザイン',
    'global-us-uk': '外資系・英語圏 ATS（写真なし）',
    'global-eu-apac': '欧州・APAC 外資系（A4 英語）',
    'global-overseas-study': '海外大学院出願（Master）',
  },
  ko: {
    'campus-intern': '인턴십 지원',
    'campus-grad': '신입 공채 / 수시 채용',
    'social-standard': '경력 이직 (1–5년차)',
    'social-senior': '시니어 / 테크리드 (5년+)',
    'social-career-change': '직무 전환 / 커리어 피벗',
    'social-executive': '임원 / 디렉터 / VP',
    'social-freelance': '프리랜서 / 독립 컨설턴트',
    'social-founder': '창업가 / 공동창업자',
    'academic-phd-apply': '박사 과정 지원 (PhD CV)',
    'academic-cv': '연구직 / 교수 Academic CV',
    'public-licensed': '전문자격직 (의료/법조/CPA/교원)',
    'public-craft': '생산 / 설비 / 현장 엔지니어',
    'creative-portfolio': '디자인 / 크리에이티브 포트폴리오',
    'global-us-uk': '북미·영국 외국계 ATS (사진 제외)',
    'global-eu-apac': '유럽·싱가포르 글로벌 이력서 (A4)',
    'global-japan': '일본 취업 (이력서 / 직무경력서)',
    'global-overseas-study': '해외 대학원 지원 (Master)',
  },
  de: {
    'global-eu-apac': 'Deutschland / EU Lebenslauf (DIN A4 · DSGVO)',
    'campus-intern': 'Praktikum / Werkstudent',
    'campus-grad': 'Berufseinstieg / Absolvent',
    'social-standard': 'Berufserfahren (1–5 Jahre)',
    'social-senior': 'Senior / Lead / Architekt (5+ Jahre)',
    'social-career-change': 'Quereinstieg / Branchenwechsel',
    'social-executive': 'Führungskraft / Director / VP',
    'social-freelance': 'Freelancer / Berater',
    'social-founder': 'Gründer / Startup',
    'academic-phd-apply': 'Promotion / PhD Bewerbung',
    'academic-cv': 'Akademischer Lebenslauf (CV)',
    'public-licensed': 'Reglementierte Berufe (Medizin/Jura/Steuer)',
    'public-craft': 'Handwerk / Technik / Produktion',
    'creative-portfolio': 'Design / Kreativ / Portfolio',
    'global-us-uk': 'USA / UK International ATS (ohne Foto)',
    'global-japan': 'Japan (Rirekisho / Shokumu)',
    'global-overseas-study': 'Master-Bewerbung (International)',
  },
  fr: {
    'global-eu-apac': 'CV France / Europe (A4 · RGPD)',
    'campus-intern': 'Stage / Alternance',
    'campus-grad': 'Jeune diplômé',
    'social-standard': 'Confirmé (1–5 ans)',
    'social-senior': 'Senior / Staff / Architecte (5+ ans)',
    'social-career-change': 'Reconversion professionnelle',
    'social-executive': 'Direction / VP / Cadre dirigeant',
    'social-freelance': 'Freelance / Consultant',
    'social-founder': 'Fondateur / Entrepreneur',
    'academic-phd-apply': 'Candidature Doctorat (PhD CV)',
    'academic-cv': 'CV Académique / Recherche',
    'public-licensed': 'Professions réglementées (Santé/Droit/Audit)',
    'public-craft': 'Métiers techniques / Industrie',
    'creative-portfolio': 'Design / Créatif / Portfolio',
    'global-us-uk': 'ATS International US / UK (sans photo)',
    'global-japan': 'Japon (Rirekisho / Shokumu)',
    'global-overseas-study': 'Candidature Master International',
  },
}

const PERSONA_HINT_EN: Readonly<Record<string, string>> = {
  vocational: 'Lead with hands-on projects, portfolio & certifications',
  'elite-school': 'Highlight university honors, GPA & flagship projects',
  returnee: 'Translate international impact into target market terms',
  veteran: 'Translate military leadership, ops & crisis response to corporate terms',
  'return-to-work': 'Frame career break cleanly with recent skill refresh & projects',
  'senior-45plus': 'Focus on last 10–15 years of impact; omit birth year',
  'cross-major': 'Highlight cross-disciplinary strengths & target-role projects',
  accessibility: 'Center measurable outcomes and async/remote collaboration',
}

const GROUP_LOCALE_LABELS: Readonly<Record<string, Partial<Record<ScenarioGroupId, string>>>> = {
  'zh-TW': { campus: '實習與新鮮人', social: '轉職與資深', academic: '升學與學術', public: '專業證照與技術', global: '創意與跨國' },
  ja: { campus: 'インターン・新卒', social: '中途・キャリア', academic: '学術・研究', public: '専門資格・技術', global: '日本・外資・クリエイティブ' },
  ko: { campus: '인턴 · 신입', social: '경력 · 이직', academic: '학술 · 대학원', public: '전문직 · 기술', global: '글로벌 · 디자인' },
  de: { campus: 'Studium & Einstieg', social: 'Berufserfahren', academic: 'Forschung & Lehre', public: 'Fach- & Lehrberufe', global: 'International & Kreativ' },
  fr: { campus: 'Stage & Diplômé', social: 'Expérimenté', academic: 'Académique & PhD', public: 'Métiers spécialisés', global: 'International & Créatif' },
}

export function getScenarioGroupLabel(g: ScenarioGroupMeta, locale: string): string {
  if (locale === 'zh') return g.label
  return GROUP_LOCALE_LABELS[locale]?.[g.id] ?? g.labelEn
}

export function getScenarioLabel(sc: ResumeScenarioSpec, locale: string): string {
  if (locale === 'zh') return sc.label
  return SCENARIO_LOCALE_LABELS[locale]?.[sc.id] ?? sc.labelEn
}

export function getScenarioHint(sc: ResumeScenarioSpec, locale: string): string {
  if (locale === 'zh') return sc.shortHint
  return sc.shortHintEn ?? SCENARIO_HINT_EN[sc.id] ?? sc.shortHint
}

export function getPersonaLabel(p: SpecialPersonaSpec, locale: string): string {
  if (locale === 'zh') return p.label
  return p.labelEn
}

export function getPersonaHint(p: SpecialPersonaSpec, locale: string): string {
  if (locale === 'zh') return p.hint
  return p.hintEn ?? PERSONA_HINT_EN[p.id] ?? p.hint
}

/** 按访客语言与所在区域过滤并重排场景：非中国大陆语境自动隐藏考研/保研/公务员/央国企，并将本地核心求职规范置顶 */
export function getVisibleScenariosForLocale(locale: string, regionCode?: string | null): ResumeScenarioSpec[] {
  if (locale === 'zh') return [...RESUME_SCENARIOS]
  const visible = RESUME_SCENARIOS.filter(sc => !sc.cnOnly && !CN_ONLY_SCENARIO_IDS.has(sc.id))
  const priorityIds: string[] =
    locale === 'ja'
      ? ['global-japan', 'social-standard', 'campus-grad', 'social-senior', 'global-us-uk']
      : locale === 'de' || locale === 'fr'
        ? ['global-eu-apac', 'social-standard', 'social-senior', 'campus-grad', 'global-us-uk']
        : locale === 'zh-TW'
          ? ['global-eu-apac', 'social-standard', 'campus-grad', 'social-senior', 'global-us-uk']
          : locale === 'ko'
            ? ['social-standard', 'campus-grad', 'social-senior', 'global-eu-apac', 'global-us-uk']
            : regionCode === 'eu' || regionCode === 'hk-tw-sg'
              ? ['global-eu-apac', 'global-us-uk', 'social-standard', 'social-senior', 'campus-grad']
              : ['global-us-uk', 'social-standard', 'social-senior', 'campus-grad', 'campus-intern']

  const rank = new Map(priorityIds.map((id, idx) => [id, idx]))
  return [...visible].sort((a, b) => (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99))
}

/** 按访客语言过滤特殊人群修饰器：非中国大陆语境隐藏 985/211、留学生回国、大专专升本，保留全球通用修饰器 */
export function getVisiblePersonasForLocale(locale: string): SpecialPersonaSpec[] {
  if (locale === 'zh') return [...SPECIAL_PERSONAS]
  return SPECIAL_PERSONAS.filter(p => !p.cnOnly && !CN_ONLY_PERSONA_IDS.has(p.id))
}

export function buildScenarioPromptGuidance(
  scenarioId?: string | null,
  personaIds?: readonly string[] | null,
  locale: string = 'zh',
): string {
  const parts: string[] = []
  const sc = getScenarioById(scenarioId)
  if (sc) {
    if (locale !== 'zh') {
      parts.push(
        `[Selected Resume Playbook: ${getScenarioLabel(sc, locale)} (${sc.id})]`,
        `- Paper & Length: ${sc.paper === 'letter' ? 'US Letter' : 'A4'} | ${sc.pages} | Photo: ${
          sc.photoPolicy === 'none' ? 'STRICTLY NO PHOTO (enable atsBlind)' : sc.photoPolicy === 'required' ? 'Standard headshot' : 'Optional'
        }`,
        `- Recommended Order: ${sc.moduleOrder}`,
        `- Core Rules: ${sc.contentRules}`,
        `- Avoid: ${sc.antiSlop}`,
      )
    } else {
      parts.push(
        `【当前锁定简历场景：${sc.label}（${sc.id}）】`,
        `- 纸张与篇幅：${sc.paper === 'letter' ? 'US Letter' : 'A4'}｜${sc.pages}｜照片策略：${
          sc.photoPolicy === 'none' ? '严禁放照片（建议开启 atsBlind）' : sc.photoPolicy === 'required' ? '建议配正规证件照' : '可选'
        }`,
        `- 推荐模块顺序：${sc.moduleOrder}`,
        `- 核心写作规范：${sc.contentRules}`,
        `- 避坑反废话：${sc.antiSlop}`,
      )
    }
  }
  const activePersonas = (personaIds ?? [])
    .map(id => getPersonaById(id))
    .filter((p): p is SpecialPersonaSpec => Boolean(p))
  if (activePersonas.length > 0) {
    parts.push(locale !== 'zh' ? '[Special Candidate Modifiers]' : '【叠加特殊人群策略】')
    for (const p of activePersonas) {
      parts.push(locale !== 'zh' ? `- ${p.labelEn}: ${getPersonaHint(p, locale)}` : `- ${p.guidance}`)
    }
  }
  return parts.join('\n')
}
