# Global & Domestic Resume Benchmarks — Flagship 200-Template Reference Guide

- **Date:** 2026-12-26
- **Scope:** Authoritative, 100% anonymized, zero-PII benchmark specification for cvkit's 200-template Flagship Overhaul (`scripts/template-manifest.mjs`, `scripts/skin-engine.mjs`, Wave A–D seed generators, and 4-Gate Auditors).
- **Coverage:** All **22 scenarios** in `shared/resumeScenarios.ts` × **8 orthogonal persona modifiers** × **22 CSS archetypes** × **6 pure languages** (`zh`, `en`, `ja`, `ko`, `de`, `fr`; zero `bilingual` mixing).
- **Hard Quality Contracts:**
  - **Layout Gate:** 1-page fill `88%–97%` (zero page-2 spill); 2–3 page intermediate pages `>= 88%` and final page `85%–97%`; `pagedCount === pdfPageCount === spec.pages`; `orphanHeadingCount === 0`; `brokenImageCount === 0`.
  - **Purity Gate:** Strictly pure single language per template; pairwise 5-gram Jaccard similarity `< 0.25`; zero legacy tokens (`codecv`, `acmenlei`, `小C`, `xxxx`, `XX大学`); zero AI slop; zero PII or third-party copied text.

---

## 1. Quick-Reference Content Budgets & Pagination Targets

To pass Chrome CDP full-page layout calibration (`88%–97%` on 1-page, `85%–97%` final page on 2–3 pages) on the first draft, calibrate word/character counts and bullet density by language, paper size, and skin density (`compact` / `standard` / `airy`):

| Language / Script | Paper | Pages | Recommended Body Font & Line Height | Target Length (Visible Text) | Structural Rhythm |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`zh` (简体中文)** | A4 (`794×1123px`) | 1p | `Noto Sans SC` / `Noto Serif SC`, `13–14px`, LH `1.45–1.55` | `1,050–1,450` 汉字（compact 可至 `1,600`） | 4–5 模块 · 2–3 段核心经历 × 3–4 条量化要点（每条 38–68 字，占 1.5–2.5 行） |
| **`zh` (简体中文)** | A4 | 2p | `13–13.5px`, LH `1.48–1.55` | `2,200–2,850` 汉字 | P1 满页（摘要 + 近 2 段核心经历）；P2（早期经历/核心项目 + 专利/论文/顾问 + 教育）末页 ≥ 86% |
| **`zh` (简体中文 · 学术 CV)** | A4 | 3p | `Noto Serif SC`, `12.5–13px`, LH `1.48–1.52` | `3,300–4,200` 汉字 | P1 资历/基金；P2 分类代表论著；P3 教学/审稿/专利/学术服务，杜绝页底孤立 `##` |
| **`en` (US/UK/AU ATS)** | US Letter (`816×1056px`) | 1p | `Inter` / `Georgia` / `Times New Roman`, `12.5–13.5px`, LH `1.38–1.48` | `480–640` words | 4–5 sections · 3–4 roles/projects × 3–4 XYZ bullets (`16–28` words/bullet, 1.5–2 lines each) |
| **`en` (EU/SG/HK / Executive)** | A4 / Letter | 2p | `13px`, LH `1.42–1.50` | `980–1,280` words | P1 Summary + Core Competencies + Latest 1–2 roles; P2 Prior roles + Board/Advisory + Education |
| **`en` (LaTeX Academic CV)** | A4 / Letter | 2–3p | `Georgia` / serif, `12.5px`, LH `1.42–1.48` | `1,450–2,100` words (3p) | Full numbered bibliography (`[J1]`, `[C1]`), Grants with PI/amount, Talks, Teaching, PC Service |
| **`ja` (履歴書 1p)** | A4 | 1p | `Noto Sans JP`, `12.5–13.5px`, LH `1.45–1.52` | `900–1,250` 文字 | 基本情報 + 学歴・職歴表（昇順＋「現在に至る」「以上」）+ 免許・資格 + 志望動機 + 本人希望欄 |
| **`ja` (職務経歴書 2p)** | A4 | 2p | `Noto Sans JP`, `12.5–13.5px`, LH `1.48–1.55` | `2,100–2,750` 文字 | P1 職務要約 + 職務経歴（逆編年体・直近社）; P2 過去社 + 活かせる経験・知識・技術 + 資格・語学 + 自己PR |
| **`ko` (이력서 / 경력기술서)** | A4 | 1–2p | `Noto Sans KR`, `13–13.5px`, LH `1.48–1.55` | `1p: 950–1,350` 자 / `2p: 2,000–2,650` 자 | 상단 한 줄 요약 + 핵심 역량 + 기술 스택 + 경력 사항/프로젝트 성과(문제-해결-수치) + 학력/자격·어학 |
| **`de` (Lebenslauf)** | A4 | 1–2p | `Inter`, `13px`, LH `1.45–1.50` | `1p: 450–600` Wörter / `2p: 900–1,180` Wörter | Antichronologisch · Kurzprofil + Berufserfahrung + Studium/Ausbildung + Kenntnisse/Sprachen (GER) + Ort/Datum |
| **`fr` (CV Professionnel)** | A4 | 1p | `Inter` / `Georgia`, `13px`, LH `1.42–1.48` | `460–610` mots | En-tête + Titre du poste + Accroche (2–3 lignes) + Expériences + Formation (Bac+5) + Compétences/Langues/Intérêts |

---

## 2. All 22 Domestic & Global Scenarios (`shared/resumeScenarios.ts`) — Exact Structural & Content Benchmarks

Every scenario below binds directly to its `scenarioId` in `shared/resumeScenarios.ts` and specifies: exact module sequence, paper/photo/page rules, realistic domain KPIs, authentic action verbs, anti-slop redlines, and recommended archetype pairings.

### Group A · 校招与实习 (`campus`)

#### 1. `campus-intern` — 暑期 / 日常实习 (`zh` · 1p A4 · Photo optional)
- **Module Order:** `::: header`（姓名 + 意向岗位 + **可实习时长/到岗时间如「可实习 4 个月 · 随时到岗」** + 手机/邮箱/GitHub）→ `## 教育背景`（院校层次标签、专业、GPA/排名、4–6 门高分核心课）→ `## 实习经历`（无实习则升级为 `## 核心项目经历` 置顶并标明个人独立承担比例）→ `## 课程与竞赛项目` → `## 专业技能` → `## 荣誉奖项`
- **Realistic KPIs:** 压测 QPS（`1,800–4,500 QPS`）、P99 延迟降幅（`-45%` 至 `-82%`）、单元测试覆盖率（`85%–94%`）、模型 F1/AUC（`0.89 → 0.93`）、竞品分析产出份数与采纳率、调研有效样本量（`300–800 份`）、个人模块代码占比（`独立负责 60% 后端模块`）。
- **Action Verbs:** `独立设计`、`搭建并部署`、`复现并优化`、`压测调优`、`调研拆解`、`梳理并输出`、`落地验证`。
- **Anti-Slop:** 严禁写「熟悉 Office、性格开朗、热爱学习、抗压能力强」；严禁把未实际跑通的框架列成「精通」；严禁漏写可实习时长和到岗时间。
- **Archetype Pairing (≥3):** `campus-fresh` (ribbon), `swiss-minimal` (minimal), `silicon-mono` (geek), `timeline-track` (structured).

#### 2. `campus-grad` — 校招秋招 / 春招 (`zh` · 1p A4 · Photo optional)
- **Module Order:** `::: header`（姓名 + 届别如「2026 届应届」+ 意向岗位 + GitHub/作品集）→ `## 教育背景`（精炼 2–3 行）→ `## 实习经历`（占 **50%–60%** 版面，时间倒序、最新大厂/核心实习最重）→ `## 核心项目与科研` → `## 专业技能` → `## 竞赛与荣誉`
- **Realistic KPIs:** 线上接口 P99 延迟（`420ms → 85ms`）、首屏 LCP（`2.6s → 1.1s`）、A/B 实验核心指标正向提升（点击率 `+3.8%` / 7 日留存 `+2.1pp`）、自动化脚本节省人天（`每周释放 12 人时`）、代码合入与零 P0/P1 线上故障。
- **Action Verbs:** `主导开发`、`重构`、`攻克`、`定位并根治`、`推动上线`、`搭建自动化`、`量化验证`。
- **Anti-Slop:** 严禁把公司整条业务线的亿元营收写成个人功劳而不交代个人模块贡献；严禁 4+ 条无指标流水账。
- **Archetype Pairing (≥3):** `dense-pro` (minimal), `metro-ribbon` (ribbon), `silicon-mono` (geek), `campus-fresh` (ribbon).

#### 3. `campus-mgmt-trainee` — 管培生 / 央国企校招 (`zh` · 1p A4 · Photo **required**)
- **Module Order:** `::: header`（姓名 + **政治面貌** + 毕业年份 + 籍贯/意向城市 + 证件照）→ `## 教育背景`（GPA/排名、四六级/雅思）→ `## 核心实习经历` → `## 校园领导力与大型活动统筹` → `## 荣誉表彰与证书` → `## 综合技能`
- **Realistic KPIs:** 统筹跨院系/跨部门团队人数（`15–35 人`）、活动预算管理（`5–18 万元`）、赞助洽谈金额、参会/触达人数（`1,200–3,000 人次`）与同比增幅（`+35%–55%`）、NPS/满意度（`94%–97%`）、商赛全国名次。
- **Action Verbs:** `统筹`、`牵头协调`、`跨部门联动`、`制定并落地`、`整合资源`、`复盘迭代`、`促成合作`。
- **Anti-Slop:** 严禁只写「担任主席团负责组织迎新晚会」而无规模、预算、转化与复盘数据；严禁漏掉政治面貌与省级以上表彰。
- **Archetype Pairing (≥3):** `split-header-card` (executive), `civic-formal` (executive), `campus-fresh` (ribbon), `atelier-rail` (ribbon).

---

### Group B · 社招与转型 (`social`)

#### 4. `social-standard` — 社招跳槽（1–5 年）(`zh` · 1p A4 · Photo optional)
- **Module Order:** `::: header` + 2–3 行高密度核心定位摘要 → `## 工作经历`（占 **60%–70%** 版面，按公司倒序，公司/部门/职位/时间统一多栏对齐）→ `## 核心代表项目`（可选合并入工作经历）→ `## 专业技能` → `## 教育背景`（置底精简为 1–2 行，去掉 GPA 与社团）
- **Realistic KPIs:** 业务收益（GMV/ARR 增长、转化率 `+1.8pp–6.5pp`、获客成本 CAC `-18%–32%`）、工程性能（QPS 提升 `3×`、SLA `99.95%–99.99%`、构建耗时 `-55%`、云资源月省 `¥8–35 万`）、交付效率（需求周期从 14 天缩至 5 天）。
- **Action Verbs:** `主导设计`、`重构`、`驱动增长`、`搭建`、`推进落地`、`降本增效`、`排查并根治`、`标准化交付`。
- **Anti-Slop:** 禁用「负责日常开发/参与需求评审/协助测试上线/维护系统稳定」等弱动词流水账；禁止把教育和校园社团放在首位。
- **Archetype Pairing (≥3):** `dense-pro` (minimal), `atelier-rail` (ribbon), `silicon-mono` (geek), `split-header-card` (executive), `timeline-track` (structured).

#### 5. `social-senior` — 资深专家 / 架构师（5+ 年）(`zh`/`en` · 1–2p A4/Letter · Photo optional)
- **Module Order:** `::: header` + 3 行专家核心壁垒摘要（系统体量 + 架构拍板 + 跨团队杠杆）→ `## 工作经历与架构里程碑`（近 5–8 年详写 Trade-off 决策，早期经历压缩至 2–3 行）→ `## 关键攻坚项目与技术影响力` → `## 专利 / 开源 / 行业标准 / 技术布道` → `## 教育背景`
- **Realistic KPIs:** 峰值流量（`80k–500k QPS` / 日处理百亿级事件）、多活容灾 RPO/RTO（`RTO < 30s`）、SLA `99.995%`、年度 FinOps 降本（`¥120–680 万` / `$400K–$2.5M`）、中台复用率（赋能 `12+` 业务线 / `180+` 研发）、团队梯队培养（Mentor `8–15` 名高工晋升）、发明专利与开源 Stars。
- **Action Verbs:** `拍板选型`、`主导架构演进`、`制定技术标准`、`攻坚`、`治理`、`沉淀中台能力`、`跨团队赋能` / `Architected`, `Spearheaded`, `Established`, `Unified`, `Scaled`, `Decommissioned`.
- **Anti-Slop:** 禁止把 8 年经验写成「CRUD 业务接口 × 8 遍」；禁止在技能栏堆砌 35 个入门级工具名；严禁 2 页模板第二页只有半页（必须 `85%–97%`）。
- **Archetype Pairing (≥3):** `obsidian-geek` (geek), `blueprint-spec` (geek), `executive-banner` (executive), `swiss-minimal` (minimal).

#### 6. `social-career-change` — 跨行转岗 / 转型 (`zh` · 1p A4 · Photo optional)
- **Module Order:** `::: header` + **3 行转型价值主张**（可迁移底层能力 + 已完成的目标方向作品/验证）→ `## 目标方向实战项目与作品`（置顶证明即战力，附可验证链接）→ `## 过往工作经历`（全面用目标岗位术语重构旧经历）→ `## 核心技能与转岗认证` → `## 教育背景`
- **Realistic KPIs:** 迁移成果指标（如原教培老师→产品/增长：续费漏斗转化率 `62% → 78%`、SOP 培训覆盖 `120+` 讲师；原传统工科→数据分析/软件：自动化脚本将报表耗时从 3 天压缩至 20 分钟；原客服/销售→用户运营/B2B 客户成功：客诉根因归类降 `38%`、年复购率 `84%`）+ 独立上线转岗项目实测指标。
- **Action Verbs:** `迁移并构建`、`独立策划并上线`、`拆解漏斗`、`洞察痛点`、`搭建体系`、`重构流程`。
- **Anti-Slop:** 严禁出现道歉式自贬（「虽然我跨行没有经验，但我学习能力强、愿意从零做起」）；严禁保留与目标岗位零相关的旧流水账。
- **Archetype Pairing (≥3):** `metro-ribbon` (ribbon), `sidebar-accent` (structured), `swiss-minimal` (minimal), `atelier-rail` (ribbon).

#### 7. `social-executive` — 管理层 / 总监 / VP / CxO (`zh`/`en` · 2p A4/Letter · Photo optional for `zh`, none for `en` US)
- **Module Order:**
  - **Page 1:** `::: header` + **Executive Summary**（3–4 行经营定位）+ **核心经营里程碑 / Key Impact Highlights**（3–4 条顶层战绩数字）+ **核心管理胜任力矩阵**（`P&L 经营 | 组织变革 | 战略增长 | 投融资与并购 | 董事会治理`）+ `## 任职履历`（当前及最近一段高管履历，每段标题下必带**经营上下文行**：业务体量/营收规模 · 汇报线 · 团队规模）
  - **Page 2:** `## 任职履历（续）`（早期履历精炼至 10–15 年内）→ `## 董事会 / 行业顾问与荣誉` → `## 教育背景与 EMBA / 高管研修`
- **Realistic KPIs:** P&L 营收规模（`¥2亿–30亿` / `$50M–$500M ARR`）、EBITDA / 毛利率扩张（`+320–650 bps`）、年度降本增效（`¥1,500万–8,000万` / `$5M–$30M`）、直管与虚线团队规模（`80–650 FTEs` 跨多区域）、市占率跃升、核心高管留存率（`92%+`）、M&A 并购整合协同兑现提前周期。
- **Action Verbs:** `掌舵`、`统筹 P&L`、`主导战略转型`、`重构组织架构`、`推动并购整合`、`扭亏为盈`、`向董事会汇报` / `Directed`, `Orchestrated`, `Turned around`, `Expanded EBITDA`, `Restructured`, `Steered`.
- **Anti-Slop:** 严禁写基层执行琐事（如「审核周报」「优化单个按钮」）；严禁使用无基数吹嘘（「行业颠覆者、卓越领导力」）；严禁单页硬塞或第 2 页空荡。
- **Archetype Pairing (≥3):** `executive-banner` (executive), `editorial-serif` (editorial), `split-header-card` (executive), `ivy-classic` (minimal).

#### 8. `social-freelance` — 自由职业 / 独立顾问 / 外包接单 (`zh`/`en` · 1–2p A4 · Photo optional)
- **Module Order:** `::: header`（含个人作品站/案例集/GitHub 入口）+ 个人定位与交付承诺 → `## 核心可交付服务矩阵`（服务项 · 典型交付周期 · 交付物标准，GFM 表格或 3 列分栏）→ `## 代表客户案例与交付 ROI`（整合在「独立顾问 / 自由职业 · 起止年份」名下，精选 3–5 个高价值脱敏客户案）→ `## 过往全职背书` → `## 技术/工具栈与认证` → `## 教育背景`
- **Realistic KPIs:** 累计服务企业客户数（`18–45 家`）、老客户复购/续约率（`68%–85%`）、按期一次验收率（`96%–100%`）、单项目交付周期缩短（`4 周上线 MVP`）、客户侧可量化 ROI（官网询盘转化 `+42%`、ERP 自动化月省人力 `160 小时`、广告 ROAS `1.8 → 3.4`）。
- **Action Verbs:** `独立承接并交付`、`驻场诊断`、`定制架构`、`按期验收`、`助力客户实现`、`复购续约`。
- **Anti-Slop:** 严禁把 12 个零碎短期外包拆成 12 段经历制造「频繁跳槽」假象；严禁泄露保密客户真实名称（脱敏为「某华东上市新消费品牌」「某跨境医疗器械企业」）。
- **Archetype Pairing (≥3):** `warm-gallery` (editorial), `sidebar-accent` (structured), `metro-ribbon` (ribbon), `swiss-minimal` (minimal).

#### 9. `social-founder` — 创业者 / 联合创始人 / BP 简历 (`zh`/`en` · 1p A4 · Photo optional)
- **Module Order:** `::: header`（核心标签：明确区分「BP 创始人页」或「创业回归垂直岗」）+ 3 行创业核心摘要 → `## 创业经历（0→1 商业闭环）`（产品形态、PMF 验证、用户/留存、营收/付费、融资轮次与合规背书、团队搭建）→ `## 过往核心大厂/行业履历` → `## 行业荣誉 / 媒体与生态资源` → `## 教育背景`
- **Realistic KPIs:** 产品上线周期（`90 天上线 V1.0`）、种子至规模化用户（`0 → 28 万注册 / 4.2 万 MAU`）、付费转化率（`6.8%`）、月经常性收入 MRR/ARR（`¥85 万 MRR` / 现金流打正）、天使/Pre-A 轮融资额（仅写已交割轮次）、B 端标杆付费客户数与净留存率 NDR（`118%`）。
- **Action Verbs:** `联合创立`、`从 0 到 1 验证 PMF`、`主导产品与商业化`、`完成融资交割`、`搭建核心团队`、`实现正向现金流`。
- **Anti-Slop:** 严禁大段空谈「颠覆万亿市场愿景」却没有上线节点、用户数和收入数据；严禁把未交割的 TS 意向写成已到账融资；回归企业求职版须淡化虚衔、强化亲手落地的垂直专业能力。
- **Archetype Pairing (≥3):** `executive-banner` (executive), `editorial-serif` (editorial), `split-header-card` (executive), `atelier-rail` (ribbon).

---

### Group C · 升学与科研 (`academic`)

#### 10. `academic-kaoyan` — 考研复试（导师面试）(`zh` · **严格 1p A4** · Photo **required**)
- **Module Order:** `::: header`（姓名 + **报考院校与专业** + **初试总分与四科单科明细** + 联系信息 + 蓝/白底证件照）→ `## 教育背景`（本科院校、专业、GPA/排名、英语四六级精确分数、5–6 门高分核心专业课）→ `## 毕业设计 / 科研与课程实验`（研究问题 → 方法/工具 → 个人独立工作量 → 实验结果）→ `## 学科竞赛与荣誉奖项` → `## 专业技能与学术工具`（编程/仿真/实验仪器/LaTeX）→ `## 读研规划`（2–3 行紧扣报考方向）
- **Realistic KPIs:** 初试总分与单科（如 `总分 408（专业排名 4/86）· 数学一 136 · 英语一 82 · 408 专业课 124 · 政治 66`）、六级 `CET-6 572`、毕设/实验量化指标（分类准确率 `91.4%`、仿真收敛误差 `< 1.2%`、测试样本 `12,000+` 条）、竞赛获奖等级与队内排名。
- **Action Verbs:** `独立完成毕设`、`设计实验方案`、`搭建仿真模型`、`复现基线算法`、`系统检索文献`、`开展对比验证`。
- **Anti-Slop:** 严禁写任何复试被导师深挖会答不上来的前沿术语；严禁把学生会外联/发传单写占半页；严禁混用互联网黑话（「抓手、闭环、赋能」）；严禁超页。
- **Archetype Pairing (≥3):** `scholar-clean` (academic), `academic-latex` (academic), `campus-fresh` (ribbon), `swiss-minimal` (minimal).

#### 11. `academic-baoyan` — 保研夏令营 / 预推免 (`zh` · **严格 1p A4** · Photo **required**)
- **Module Order:** `::: header`（姓名 + **推免资格 / 意向研究方向** + 本科院校 + 手机/邮箱/GitHub + 正规证件照）→ `## 教育背景`（**加权平均分 + GPA + 专业排名分子分母与百分比** 如 `GPA 3.92/4.0 · 专业排名 2/134 (Top 1.5%)` + `CET-6 618 / IELTS 7.5` + 核心高分课）→ `## 论文与学术成果`（单列！加粗本人姓名、标清一作/共一、CCF/SCI 分区与审稿状态）→ `## 科研经历`（大创/导师课题，写清个人贡献：推导/代码/消融实验/撰文）→ `## 学科竞赛与奖学金`（国奖、美赛 M/F 奖、挑战杯、ACM）→ `## 学术与工程技能`
- **Realistic KPIs:** 专业排名（`Top 1%–5%`）、英语成绩（`CET-6 580+` / `TOEFL 104` / `IELTS 7.5`）、发表/录用/在审论文（`IEEE TCSVT (SCI Q1) 第一作者` / `NeurIPS Workshop` / `Under Review`）、国家级大创结题优秀、发明专利受理/实审、算法指标增益（`mIoU +2.6%` / `推理显存 -31%`）。
- **Action Verbs:** `提出`、`独立推导`、`实现并改进`、`开展消融实验`、`撰写英文初稿`、`开源复现代码`。
- **Anti-Slop:** 严禁将未投稿草稿标为 `Published/Accepted`；严禁使用花哨电商彩色皮肤；严禁弱化排名分母只写「专业前列」。
- **Archetype Pairing (≥3):** `scholar-clean` (academic), `academic-latex` (academic), `ivy-classic` (minimal), `atelier-rail` (ribbon).

#### 12. `academic-phd-apply` — 申博 / 读博申请（国内申请-考核 / 海外 PhD）(`zh`/`en` · **2p A4/Letter** · Photo optional for `zh`, **none** for overseas `en`)
- **Module Order:** `::: header`（Name + Target PhD Track + Email + **Google Scholar / ORCID / GitHub / Homepage**）→ `## Research Interests`（3–5 个细分方向）→ `## Education`（硕博/本硕院校、GPA、**学位论文题目 Thesis Title 与导师**）→ `## Publications & Preprints`（规范编号 `[J1]`, `[C1]`，加粗本人姓名，`*` 共一，`†` 通讯，标注 SCI/CCF 分区、IF、Oral/Spotlight）→ `## Research Experience`（按课题详述科学问题、独立方法论创新、实验结果与开源产出）→ `## Selected Honors, Scholarships & Grants` → `## Teaching & Academic Service`（助教 TA / Sub-reviewer）→ `## Technical & Experimental Skills`
- **Realistic KPIs:** 一作/共一顶会顶刊篇数（`2–5` 篇，含 `Published` / `Accepted` / `Under Review`）、Google Scholar 引用数与开源仓库 Stars、参与国自然面上/重点项目（写清子课题独立攻关部分）、审稿会议/期刊数、实验定量突破（SOTA 提升、样本复杂度/收敛阶理论证明）。
- **Action Verbs:** `Formulated`, `Proved`, `Designed`, `Conducted ablation studies`, `Authored`, `Released open-source benchmark` / `提出并证明`、`独立设计`、`主导撰写`、`开源评测基准`。
- **Anti-Slop:** 严禁写成求职简历或出现商业营销话术；严禁把论文拆散藏在普通项目条目中不单列 `Publications`；海外 PhD 严禁出现照片/年龄/性别/婚姻/政治面貌。
- **Archetype Pairing (≥3):** `academic-latex` (academic), `scholar-clean` (academic), `ivy-classic` (minimal), `swiss-minimal` (minimal).

#### 13. `academic-cv` — 科研 / 学术 CV（教职 / 博后 / 基金）(`zh`/`en` · **3p A4/Letter** · **atsBlind: true, NO photo**)
- **Module Order:** `::: header`（Academic Title, Affiliation, Email, ORCID, Google Scholar, DBLP, Lab URL）→ `## Academic Appointments & Education`（Postdoc / Visiting Scholar / PhD / MS / BS）→ `## Research Grants & Funding`（**项目名称 · 资助机构 · 角色 PI/Co-PI · 额度 · 起止年份**，如国自然青年基金/NSF/ERC）→ `## Peer-Reviewed Publications`（分类编号：`Journal Articles`, `Refereed Conference Proceedings`, `Preprints & Working Papers`, `Book Chapters & Patents`）→ `## Invited Talks & Seminars` → `## Teaching & Student Mentoring`（独立授课课程号/人数、指导博硕本人数及去向）→ `## Academic & Professional Service`（Area Chair / PC Member / Journal Reviewer）→ `## Honors & Awards`
- **Realistic KPIs:** 发表总篇数与一作/通讯占比、总引用与 `h-index`、主持科研经费总额（如 `NSFC 青年基金 ¥30 万 PI` / `$450,000 Co-PI`）、独立授课评教分（`4.8/5.0`）、指导学生毕业去向与联名顶会论文数、顶刊/顶会审稿总数（`25+` 篇）。
- **Action Verbs:** `Principal Investigator`, `Instructed`, `Supervised`, `Served as Area Chair / Reviewer`, `Delivered keynote/invited talk` / `主持`、`独立讲授`、`联合指导`、`担任审稿人`、`受邀作专题报告`。
- **Anti-Slop:** 严禁出现技能百分比进度条、商业夸张形容词、个人生活照；严禁在 3 页学术 CV 分页处产生孤立章节标题或半空尾页（P3 必须 `85%–97%`）。
- **Archetype Pairing (≥3):** `academic-latex` (academic), `ivy-classic` (minimal), `scholar-clean` (academic), `editorial-serif` (editorial).

---

### Group D · 体制内与持证专技 (`public`)

#### 14. `public-civil` — 选调生 / 公务员 / 事业单位 (`zh` · **严格 1p A4** · Photo **required**)
- **Module Order:** `::: header`（姓名 + 性别 + 出生年月 + **政治面貌（中共党员/中共预备党员）** + 籍贯 + 学历学位 + 联系方式 + 正规免冠证件照）→ `## 教育背景`（与学信网一致的院校专业、核心课、奖学金）→ `## 党团与学生骨干履历`（党支部书记、团委/学生会核心职务）→ `## 政务实习与基层实践`（政府机关挂职、乡村振兴调研、基层志愿）→ `## 公文写作与代表材料`（通知/简报/调研报告/讲话稿字数与采纳批示情况）→ `## 荣誉表彰与技能证书`（三好/优干/优秀党员、计算机二级、普通话、英语等级）
- **Realistic KPIs:** 起草政务信息/调研报告/会议纪要篇数与字数（如 `30 余篇、累计 6.5 万字`）、获省市区委简报采纳/领导批示次数（`4 篇获内刊采纳`）、基层调研走访农户/企业数（`走访 68 户、形成 1.8 万字对策报告`）、组织党日/志愿服务覆盖人次（`1,200+ 人次`）。
- **Action Verbs:** `起草`、`编纂`、`统筹协调`、`深入基层调研`、`提炼报送`、`对接落实`、`做好会务保障`。
- **Anti-Slop:** 严禁夹杂英文缩写（如「赋能、OKR、Sync、Alignment」）；严禁过度个人英雄主义表功；严禁使用花哨高饱和撞色皮肤。
- **Archetype Pairing (≥3):** `civic-formal` (executive), `swiss-minimal` (minimal), `split-header-card` (executive), `scholar-clean` (academic).

#### 15. `public-soe-bank` — 央企 / 国企 / 银行 / 电网 (`zh` · 1p A4，社招资深可 2p · Photo **required**)
- **Module Order:** `::: header`（姓名 + 政治面貌 + 学历/院校层次 + 英语/计算机等级 + 证件照）→ `## 教育背景` → `## 工作 / 实习经历`（突出流程合规、风控零差错、政企大客户/能源电力项目交付）→ `## 职业资格与专业证书`（银行从业、证券/基金、CPA/CFA、软考高项、注册电气/一建）→ `## 项目与校园成果` → `## 荣誉奖励`
- **Realistic KPIs:** 对公/零售授信及存款日均增长（`拓展对公有效户 14 户、新增授信 ¥1.2 亿元`）、信贷不良率/合规检查零缺陷（`连续 3 年合规内审 100% 通过`）、电网/能源变电与调度零非停事故天数（`安全运行 1,095 天`）、大型政企招投标中标额与回款率（`98.5%`）、柜面/审批单笔耗时降幅（`-28%`）。
- **Action Verbs:** `规范执行`、`统筹推进`、`严控合规风险`、`拓展维护`、`牵头编制`、`保障稳定运行`。
- **Anti-Slop:** 严禁堆砌轻浮互联网黑话；严禁呈现无合理解释的频繁短期跳槽；严禁隐藏政治面貌、统招学历及核心资格证。
- **Archetype Pairing (≥3):** `civic-formal` (executive), `split-header-card` (executive), `executive-banner` (executive), `dense-pro` (minimal).

#### 16. `public-licensed` — 持证专技（临床医师 / 律所律师 / CPA 审计 / 一级建造师 / 教师）(`zh` · 1–2p A4 · Photo **required**)
- **Module Order:** `::: header` + **置顶执业资格与职称栏**（3 秒可见！）→ `## 执业 / 临床 / 律所 / 审计 / 工程 / 教学核心经历` → `## 代表性病例 / 案件 / 审计项目 / 工程项目 / 教研成果` → `## 专业技能与合规培训` → `## 教育背景与规培 / 进修`
- **Five Sub-Domain KPI Benchmarks:**
  1. **临床医师 / 护理 / 药学：** 执业医师/护士证 + 规培合格证 + 主治职称 + BLS/ACLS；年接诊/管床数（`年管床 360+ 人次`）、独立/一助手术台次（`主刀/一助 180+ 台`）、四大穿刺与急诊抢救例数、甲级病历率（`98.5%+`）、零院感/医疗差错、SCI/中华系列核心期刊论文。
  2. **律所律师 / 企业法务：** 法律职业资格 A 证 + 律师执业证；主办诉讼/仲裁标的额（`累计标的 ¥4.8 亿元`）、胜诉/调解结案率（`89%`）、IPO/并购/发债交易金额（`参与 3 单主板 IPO、募资 ¥26 亿元`）、年审起草合同份数（`420+ 份`）、法律尽调底稿与风控拦截起数。
  3. **CPA 审计 / 财税内控：** CPA 全科/专业阶段 + 中高级会计师/税务师；主审上市公司/拟 IPO 审计项目数（`4 家主板年报 + 2 家 IPO`）、覆盖资产总额（`¥35 亿元+`）、识别重大错报/调账金额（`¥620 万元`）、结账周期缩短（`T+10 → T+4`）、合规节税额与内控零重大缺陷。
  4. **一级建造师 / 建筑工程 / 造价：** 一级建造师（房建/市政/机电）+ 高级工程师 + 安全员 B/C 证；操盘总建筑面积（`18 万㎡`）、工程总造价（`¥4.2 亿元`）、施工组织降本（`节约 ¥980 万元 / 6.2%`）、工期提前天数（`提前 24 天竣工`）、BIM/审图一次通过率、安全零事故与省市级优质结构/文明工地奖。
  5. **中小学 / 高校教师：** 教师资格证（学段+学科）+ 普通话一级乙等/二甲 + 中高级教师职称；所带班级平均分与及格/优秀率跃升（`年级排名第 7 → 第 2，一本上线率 +14pp`）、省市级优质课/教学基本功大赛一等奖、主持市级教研课题、公开课与家校满意度（`98%`）。
- **Action Verbs:** `独立主诊/主刀`、`主办代理`、`主审复核`、`全面统筹施工`、`分层施教并提分`、`出具专项意见`。
- **Anti-Slop & Compliance:** **严禁暴露患者真实姓名/住院号**；**严禁泄露未公开案件/审计客户真实涉密名称与案号**（统一脱敏如「某主板上市新能源制造企业」）；严禁将核心执业资格埋在页底。
- **Archetype Pairing (≥3):** `medical-clinical` (academic), `civic-formal` (executive), `split-header-card` (executive), `ivy-classic` (minimal), `sidebar-accent` (structured).

#### 17. `public-craft` — 蓝领技工 / 技能工匠 / 生产运维 (`zh` · **严格 1p A4** · Photo **required**)
- **Module Order:** `::: header`（姓名 + 意向工种 + 现居城市 + **到岗时间如「随时到岗 · 可倒班」** + 核心特种证/驾照简称 + 干净证件照）→ `## 核心实操技能与熟悉设备`（**置顶！明确具体设备品牌型号**）→ `## 特种作业与职业资格证书`（写清等级与在有效期内）→ `## 工作经历`（车间/厂区 · 工种 · 起止时间）→ `## 技校 / 培训背景`（精炼 1–2 行置底）
- **Five Sub-Domain Equipment, Certs & KPI Benchmarks:**
  1. **CNC 数控加工与编程：** 发那科 FANUC 0i-MF / 西门子 840D 五轴加工中心、三菱 M80、UG/Mastercam、三坐标检具；首件合格率（`99.4%`）、尺寸公差稳定 `±0.005mm`、换模调机时间 SMED 缩短 `35%`、刀具损耗月降 `18%`。
  2. **PLC 自动化与工业电气运维：** 西门子 S7-1200/1500、三菱 FX5U/Q 系列、欧姆龙 PLC、ABB/汇川变频器、伺服驱动、EPLAN 图纸；产线 **OEE（设备综合效率）** `76% → 86%`、平均故障修复时间 **MTTR** 缩短 `42%`（`48 分钟 → 28 分钟`）、设备开机率 `98.8%`。
  3. **高/低压电工与厂房配电：** 应急管理部高压/低压电工操作证、维修电工技师证、10kV 变配电室巡检、LOTO 上锁挂牌、热成像测温排故；配电系统连续 `4 年安全零事故`、年度厂区节电改造省电费 `¥26 万`。
  4. **新能源汽车维修 / 机电技师：** 低压电工证 + 汽车维修高级工 + 三电高压安全资质、示波器/诊断仪（道通/元征）、BMS/电机控制器排故；一次修复率（FFR）`97.2%`、单日高效工时产出、返修率 `< 1.1%`、客户满意度 `99%`。
  5. **产线运维 / 焊工 / 班组长：** 熔化焊接与热切割操作证（氩弧焊/二保焊）、叉车 N1 / 行车证、TPM 点检与 5S；产线一次良品率（FPY）`95.8% → 99.1%`、带教新徒弟 `12 人`、连续 `1,460 天安全零工伤`。
- **Action Verbs:** `独立调试`、`快速排查并根治`、`校准精度`、`执行 LOTO 安全规程`、`改良工装治具`、`带教新工`。
- **Anti-Slop:** **绝不允许出现任何互联网黑话**（「赋能、抓手、闭环、颗粒度、生态协同」）；字号偏大清晰（`13.5–14px`），语言朴实直白让车间主管 10 秒看懂能干什么活。
- **Archetype Pairing (≥3):** `craft-practical` (structured), `blueprint-spec` (geek), `sidebar-accent` (structured), `dense-pro` (minimal).

---

### Group E · 创意作品集与出海跨国 (`global`)

#### 18. `creative-portfolio` — 创意设计 / 影视传媒 / 游戏美术 (`zh`/`en` · **严格 1p A4** · Photo optional)
- **Module Order:** `::: header`（姓名 + 角色头衔 + **显眼可点击作品集链接** Behance / 站酷 / Figma / Dribbble / ArtStation / Showreel + 联系方式）→ `## 核心代表项目与作品成果`（创意方法论 + 商业/传播量化结果）→ `## 工作经历` → `## 设计 / 创作工具链`（分组呈现，零星级/进度条）→ `## 行业奖项与推荐`（红点/iF/站酷首页推荐/金投赏）→ `## 教育背景`
- **Realistic KPIs:** UI/UX 设计系统组件复用率（`84%`）、核心页面改版点击率 CTR `+19%` / 注册转化 `+12%` / 任务耗时 `-34%`；影视/短视频全网播放量（`单支最高 680 万、累计 4,200 万+`）、5 秒完播率 `48%`、投放 ROI `3.6`；游戏 3D/原画资产面数与 DrawCall 达标率 `100%`、单月稳定交付角色/场景套数与一次性过审率 `95%`。
- **Action Verbs:** `主导视觉升级`、`构建设计系统`、`操盘全案创意`、`执导剪辑`、`统筹美术管线`、`落地交互动效`。
- **Anti-Slop:** **严禁使用技能进度条或 5 颗星自评**；严禁忘记放置作品集链接；严禁只谈「有艺术美感」而零商业/传播/工程验收数据。
- **Archetype Pairing (≥3):** `creative-accent` (editorial), `warm-gallery` (editorial), `editorial-serif` (editorial), `atelier-rail` (ribbon).

#### 19. `global-us-uk` — 欧美澳外企 ATS Blind (`en` · **US Letter** `816×1056px` for US/CA, A4 for UK/AU · **atsBlind: true, STRICTLY NO PHOTO**)
- **Sub-Archetype Benchmarks Covered:**
  - **Jake's Resume / FAANG SWE (1p Letter):** `Header (Name · City, ST · Email · Phone · LinkedIn · GitHub)` → `Education` (for new grad) or `Experience` (for mid-level, 3–4 roles × 3–4 Google XYZ bullets) → `Projects` → `Technical Skills` (grouped: Languages, Frameworks, Cloud/Infra, Databases).
  - **FAANG Staff / Principal Engineer (1–2p Letter):** `Header` → `Summary` (2–3 lines scope/scale) → `Experience` (org-wide RFCs, multi-team architecture, p99 latency, FinOps `$M` savings, mentorship) → `Selected Architecture & Open Source` → `Skills` → `Education`.
  - **Harvard OCS / MBB Strategy Consulting (1p Letter):** `Header` → `Education` (GPA, Dean's List, GMAT/SAT if strong) → `Experience` (explicit `"So What?"` commercial impact: EBITDA, market entry `$M`, cost takeout `%`, C-suite decks) → `Leadership & Activities` → `Skills & Interests` (specific, memorable interests).
  - **Wall Street Oasis (WSO) IB / PE / Quant (1p Letter):** `Header` → `Education` (GPA, Quantitative Coursework, CFA/Series) → `Experience` (with nested `Selected Transaction Experience:` / `Deal Sheet:` showing deal size `$450M`, valuation DCF/LBO/Comps, or Quant Sharpe `2.4`, max drawdown `-4.8%`, alpha decay) → `Leadership` → `Skills, Certifications & Interests`.
  - **Silicon Valley Product Manager (1p Letter):** `Header` → `Experience` (North Star metrics: DAU/MAU, activation `+14%`, NRR `124%`, ARR `$18M`, A/B experiment velocity, GTM launches across eng/design/sales) → `Education` → `Skills & Tools`.
  - **Boardroom Executive / VP (2p Letter):** Strictly 2 full pages (`P1`: Executive Summary + Core Competencies + Career Impact Highlights + Current C-suite/VP role with P&L/headcount context line; `P2`: Prior Leadership + Board & Advisory Seats + Executive Education/MBA).
- **Strict EEO & Legal Redlines:** **ZERO photo/headshot, ZERO DOB/age, ZERO gender, ZERO marital status, ZERO nationality, ZERO full street address, ZERO first-person pronouns (`I`, `me`, `my`, `we`, `our`).**
- **Google XYZ Formula:** `Accomplished [X] as measured by [Y], by doing [Z].` Strong past-tense verbs for past roles (`Architected`, `Engineered`, `Spearheaded`, `Accelerated`, `Reduced`, `Automated`, `Negotiated`, `Scaled`, `Streamlined`); present tense for current role.
- **Anti-Slop:** NEVER open with `Responsible for...`, `Helped with...`, `Worked on...`, `Assisted in...`, `Team player`, `Passionate about...`, or unquantified adjectives (`significantly improved`).
- **Archetype Pairing (≥4):** `ivy-classic` (minimal), `silicon-mono` (geek), `dense-pro` (minimal), `executive-banner` (executive), `swiss-minimal` (minimal).

#### 20. `global-eu-apac` — 欧洲 / 新加坡 / 港澳外企 (`en` / `de` / `fr` · 1–2p A4 · Photo optional in EU/APAC, none for UK/SG corporate ATS)
- **Module Order (`en` international A4):** `::: header`（Name · City/Country · Email · Phone · LinkedIn · **Work Authorization / Visa Clarity** e.g. `Singapore EP Eligible` / `HK IANG Visa` / `EU Blue Card Eligible`）→ `## Profile Summary`（3 lines highlighting cross-border scope & multilingual execution）→ `## Professional Experience`（include brief 4–6 word scale context for domestic Asian companies when targeting global recruiters）→ `## Key Cross-Regional Projects` → `## Education` → `## Technical Skills & Languages`（CEFR/IELTS explicitly graded: `English (C1 / IELTS 8.0), Mandarin (Native), Cantonese (Conversational)`）
- **Realistic KPIs:** Multi-market GTM launches (`6 APAC / EMEA markets`), cross-border GMV/ARR (`SGD 14M` / `€8.5M`), localization latency reduction, multi-currency reconciliation accuracy `99.98%`, distributed stakeholder alignment across `3–5` time zones.
- **Action Verbs:** `Localized`, `Orchestrated across APAC/EMEA`, `Expanded market share`, `Harmonized compliance`, `Partnered with regional leadership`.
- **Anti-Slop:** Never leave untranslated domestic Chinese idioms/company acronyms unexplained; never mix Chinese sentences into an English template (strict pure-language rule).
- **Archetype Pairing (≥3):** `swiss-minimal` (minimal), `metro-ribbon` (ribbon), `split-header-card` (executive), `atelier-rail` (ribbon).

#### 21. `global-japan` — 日企双表：履歴書 (Rirekisho) & 職務経歴書 (Shokumu-keirekisho) (`ja` · A4 · Photo **required**)
*(Full native Japanese conventions detailed in Section 4.3 below.)*
- **Two Distinct Document Formats Supported:**
  - **Format A · 職務経歴書 (`Shokumu-keirekisho`, 2p A4 standard — 6 of 8 `ja` templates):** 逆編年体（最新職歴が先頭）· `職務要約` → `職務経歴`（会社名・事業内容・従業員数・雇用形態 + `【担当業務】` + `【実績・取り組み】`）→ `活かせる経験・知識・技術`（IT 系可含スキルマトリクス）→ `資格・語学`（JLPT N1 / TOEIC / 簿記 / 応用情報）→ `自己PR`。
  - **Format B · 履歴書 (`Rirekisho`, 1p A4 MHLW modern format — 2 of 8 `ja` templates，含新卒与転職):** 基本情報（ふりがな、生年月日、現住所、連絡先、証明写真）→ `学歴・職歴`（**昇順 / 古い順**、正式校名・社名、「現在に至る」「以上」右寄せ）→ `免許・資格` → `志望動機・自己PR` → `本人希望記入欄`（「貴社の規定に従います」）。
- **Archetype Pairing (≥3):** `jp-shokumu` (structured), `civic-formal` (executive), `swiss-minimal` (minimal), `blueprint-spec` (geek — for IT スキルシート).

#### 22. `global-overseas-study` — 留学申请（英美港新欧 Master）(`en` / `de` / `fr` · 1p Letter/A4 for US/UK/SG/HK taught Master; 1–2p A4 for EU/research Master · **atsBlind: true, NO photo for US/UK/SG**)
- **Module Order:** `::: header`（Name, Email, Phone, LinkedIn/GitHub; NO photo/age/gender for US/UK/SG）→ `## Education`（Institution, Degree, **GPA + Scale & Ranking**, **Relevant Quantitative/Core Coursework**, Standardized Test Scores `TOEFL 110` / `IELTS 7.5` / `GRE 328 (Q170)` / `GMAT 730`）→ `## Research & Academic Projects`（research question, methodology, quantitative findings, capstone/thesis）→ `## Professional Internships` → `## Leadership & Extracurricular Activities` → `## Honors, Awards & Technical Skills`
- **Realistic KPIs:** GPA (`3.85/4.0, Top 5%`), GRE Quant `169–170`, IELTS `7.5–8.0`, replication/empirical model improvement (`R²`, `AUC`, `RMSE` reduction), econometric dataset scale (`120,000 panel observations`), top-tier internship deliverables aligned with target Master curriculum.
- **Action Verbs:** `Investigated`, `Modeled`, `Evaluated`, `Synthesized`, `Co-authored`, `Presented`, `Quantified`.
- **Anti-Slop:** No high-school awards; no photos/DOB on US/UK/SG applications; ensure tight narrative coherence between coursework, research, and internship toward the target Master program.
- **Archetype Pairing (≥3):** `ivy-classic` (minimal), `academic-latex` (academic), `scholar-clean` (academic), `swiss-minimal` (minimal).

---

### Orthogonal Modifiers: 8 Special Personas (`SPECIAL_PERSONAS`) Quick Rules
When a template or user overlays any persona modifier onto a scenario:
1. **`vocational` (大专/高职/专升本):** Put `核心项目/实操技能/证书` ABOVE `教育背景`; show highest degree first; highlight skills competitions & live links; zero self-deprecating tone.
2. **`elite-school` (985/211/C9/QS Top 50):** Display tier tags inline (`` `985` `C9` ``) with GPA/rank; pair with genuinely hard technical/commercial depth (no shallow course demos).
3. **`returnee` (留学生回国):** State exact graduation month + 留服认证/校招届别 (`2025.11 毕业 · 符合 2026 届校招`) + QS rank if top; translate foreign coursework/internships into domestic KPI terminology.
4. **`veteran` (退伍军人):** **NEVER include classified military unit numbers, base coordinates, or sensitive equipment specs.** Use `中国人民解放军某部` + honors (`三等功/优秀义务兵`) and translate leadership/logistics/comms/emergency duties into corporate operations/supply-chain/risk language.
5. **`return-to-work` (宝妈/空窗重返):** Zero apologetic family explanations; feature recent skill refresh, independent projects, certifications, or consulting deliverables upfront alongside prior career peak.
6. **`senior-45plus` (45+ 资深专家):** Omit DOB/age; focus deeply on the latest 10–15 years, compress earlier career into a 2–3 line `早期职业履历概述`, and foreground modern/AI toolchain mastery + deterministic ROI.
7. **`cross-major` (跨专业/跨考):** Keep only quantitative/transferable coursework; lead with target-field projects and frame the combination as a rare compound edge (`医学+AI`, `法学+合规产品`).
8. **`accessibility` (残障友好/远程适配):** Center 100% on verifiable output and strong async/remote execution; never solicit or fabricate medical/disability disclosures.

---

## 3. Chinese Domestic Specialized Industry Benchmarks (`zh` Deep-Dive)

Beyond the 22 scenarios, the 200-template catalog covers specialized domestic Chinese professions across traditional engineering, finance, operations, trade, healthcare, and corporate functions. Use these verified domain KPIs and technical vocabularies:

| Industry Track | Core Domain Vocabulary & Tools | Realistic Quantified KPI Benchmarks | Anti-Slop Redlines |
| :--- | :--- | :--- | :--- |
| **数字 IC / 芯片研发** | RTL/Verilog/SystemVerilog, UVM 验证, Synopsys DC/PT, UPF 低功耗, AXI/AHB, 时序收敛, ECO, DFT | 主频 `1.2–2.4 GHz`, 动态功耗降 `12%–22%`, 功能/代码覆盖率 `99.5%+`, 提前定位深层 Bug `15–40` 个, **一次性流片成功 (First-time Tape-out)** | 禁写「熟悉芯片流程」而不写 PPA、覆盖率、工艺节点与模块规模 |
| **嵌入式 / 硬件 / 机器人** | STM32/ARM/RISC-V, FreeRTOS/RT-Thread/Linux 驱动, CAN/SPI/I2C/EtherCAT, PCB 8–12 层叠层, EMC/ESD, ROS2/SLAM | 中断响应 `< 5μs`, Boot 时间 `4.2s → 0.8s`, Flash/RAM 裁剪 `-25%`, MTBF `> 50,000h`, CISPR 32 Class B 余量 `> 6dB` 一次过测, 量产出货 `50 万+ 台` | 禁只列芯片型号不写实时性、内存/功耗约束与量产规模 |
| **机械 / 车辆工程** | SolidWorks/CATIA V5/NX, ANSYS FEA/CFD, GD&T, DFMEA, APQP/PPAP, VCU/BMS 标定, NVH, ISO 26262/ASPICE | 拓扑减重 `10%–18%`, 单机 BOM 降本 `¥2.8–45`, 疲劳寿命 `+30%`, 量产前 ECN 减 `50%`, 续航提升 `+3.5%–5%`, 车内怠速噪声 `-3.5 dB(A)` | 禁只写「熟练画图建模」而不交代公差、BOM、验证工况与量产转化 |
| **电气自动化 / 电力能源** | 继电保护, 10kV/110kV 变配电, 电力电子 DC-DC/逆变器, PSCAD/ETAP, EPLAN, PLC/SCADA, 风光储并网 | 满载转换效率 `96.2%`, 满载温升 `-12℃`, THD `< 2.5%`, 变电站配电容量 `50 MVA`, 安全零非停运行 `1,000+ 天` | 禁漏写电压等级、效率/温升或安规认证一次通过率 |
| **土木 / 建筑规划 / 暖通** | AutoCAD, Revit BIM, PKPM/YJK, 广联达造价, EPC 总包, 绿色建筑二星/三星, 施工组织设计 | 建筑面积 `8–35 万㎡`, 工程造价 `¥1.5–12 亿元`, 审图/消防验收一次通过, 碰撞检查减少返工 `120+ 处`, 工期提前 `18–35 天`, 降本 `5%–8%` | 禁不标项目阶段（方案/初设/施工图/现场 EPC）与单体规模 |
| **智能制造 / 工业工程 / 供应链** | 精益生产 Lean, 六西格玛黑带/绿带, VSM, SMED, MES/WMS/TMS/SAP, S&OP, VMI, QBR, IATF 16949 | OEE `74% → 86%`, UPH `+18%`, FPY `96% → 99.3%`, 采购年降本 `6%–11%`（`¥300–1,200 万`）, 准交率 OTD `91% → 98.5%`, 库存周转天数 DIO `-15 天` | 禁把采购写成「询价下单跟货」，必须给品类采购额与 QCD 指标 |
| **金融 / 投行 / 量化 / 保险** | DCF/LBO/Comps, 招股书/并购重组, Wind/Bloomberg, Python 多因子/高频回测, 精算 GLM, 风险 VaR | 交易/融资规模 `¥5–40 亿元`, 夏普比率 `2.1–2.8`, 最大回撤 `< 6%`, 投研覆盖标的 `25+` 家, 核保赔付率优化 `-2.4pp`, AUM 管理规模 | 禁吹嘘虚构年化收益或泄露未公开交易代码 |
| **运营 / 电商 / 新媒体 / 品牌公关** | 全域投放, 千川/巨量引擎, 私域 SCRM, 货盘规划, 达人矩阵, SEO/SEM, 危机公关舆情 | GMV `¥1,200 万 → ¥3,800 万`, ROAS `2.1 → 3.8`, 进店转化率 `+3.2pp`, 复购率 `28% → 43%`, 爆文/视频自然流量占比 `62%`, 获客成本 CAC `-26%` | 禁只写「发公众号写推文做活动」不给转化、ROI 和留存数据 |
| **跨境电商 / 外贸 / B2B 销售** | Amazon FBA/独立站 Shopify, TikTok Shop, FOB/CIF/DDP, 信用证 L/C, 展会获客, MEDDIC, CRM Pipeline | 年销售额 `$1.2M–$8M`, ACoS `28% → 16%`, 退货率 `< 2.8%`, 年度 Quota 达成率 `124%`, 签约 ACV/ARR, 大客户续费率 NDR `115%`, 回款率 `98%` | 禁只写「开发国外客户、维护老客户」不写地区、成交额与回款周期 |
| **人力资源 HR / 行政职能** | 招聘漏斗, 胜任力模型, OKR/KPI 绩效, 薪酬带宽, 劳动法合规, EHR/飞书人事, 办公集采与基建 | 关键岗 TTF 到岗周期 `45 天 → 24 天`, Offer 接受率 `86%`, 核心人才主动离职率 `-4.5pp`, 年度校招录用 `120+ 人`, 行政采购年降本 `14%`（`¥65 万`） | 禁写「负责招聘录用、办入离职、发办公用品」流水账 |
| **护理 / 药学 / 公共卫生** | 三甲科室轮转, GCP/GMP/GLP, CRA/CRC 临床监查, 处方点评, 合理用药, 流行病学 SPSS/R | 护理技术操作考核 `99 分`, 静脉穿刺一次成功率 `97%`, 监查中心数 `6 家`/入组 `140 例`, 处方不合理拦截率 `+35%`, 零医疗差错 | 禁泄露患者/受试者隐私信息 |

---

## 4. Six Pure-Language Standards & Native Benchmarks (`zh`, `en`, `ja`, `ko`, `de`, `fr`)

**Absolute Rule:** Every template has ONE pure primary language (`lang`). Never duplicate section headings in two languages (`工作经历 / Work Experience`) or mix body paragraphs across languages. Industry-standard acronyms (`SQL`, `AWS`, `IFRS`, `ISO 26262`, `AUTOSAR`, `JLPT N1`, `TOEIC`, `OPIc`, `CEFR C1`) are naturally retained in their authentic local usage.

### 4.1 Chinese (`zh`) — 简体中文标杆规范
- **Date Format:** `YYYY.MM - YYYY.MM` / `YYYY.MM - 至今` (uniform right-aligned via CVMD `{46L 30C 24R}`).
- **Typography:** `Noto Sans SC` (modern/tech/business/craft) or `Noto Serif SC` (academic/editorial/executive); `13–14px`, line height `1.45–1.55`.
- **Voice & Style:** Concise declarative prose without first-person `我/本人` (except rare 1-line `自我规划` in Kaoyan/Civil Service); bold key figures (`**65ms (-92%)**`); exact register matching (formal plain prose for `public-civil`, grounded workshop vocabulary for `public-craft`, scholarly precision for `academic-*`, commercial metric punch for `social-*`).
- **Action Verb Bank:**
  - Engineering: `主导架构`、`重构`、`攻克`、`压测调优`、`根因治理`、`自动化构建`、`零停机迁移`
  - Business/Ops: `统筹推进`、`拆解漏斗`、`驱动增长`、`促成签约`、`精细化运营`、`谈判降本`
  - Academic: `提出`、`独立推导`、`复现并改进`、`开展消融实验`、`撰写并发表`
  - Public/Formal: `起草`、`编纂`、`统筹协调`、`深入调研`、`落实推进`
- **Anti-Slop Checklist:** Zero `负责/参与/协助/做了` weak bullet starts; zero `精通 Office / 性格开朗 / 抗压能力强 / 团队协作良好`; zero `赋能/抓手/闭环` in academic, civil-service, medical, or blue-collar resumes.

### 4.2 English (`en`) — US / UK / AU / SG / HK / Global Academic Standards
- **Date Format:** `Mon YYYY – Mon YYYY` / `Mon YYYY – Present` (e.g., `Jun 2023 – Present`, en-dash `–`, strictly right-aligned).
- **Paper & Compliance:**
  - **US / Canada (`region: 'us'`):** `paperSize: 'letter'` (`816×1056px`), `atsBlind: true`, **NO photo, NO DOB/age, NO gender/marital/nationality**.
  - **UK / AU / EU / SG / HK (`region: 'global'` / `'eu'`):** `paperSize: 'a4'`, typically `atsBlind: true` (no photo), include `Work Authorization` line when helpful (`UK Skilled Worker`, `SG EP Eligible`, `HK IANG`).
- **Typography:** `Inter` (modern tech/product/EU-APAC) or `Georgia` / classic serif (Harvard/WSO/MBB/LaTeX Academic CV/Executive); `12.5–13.5px`, line height `1.38–1.48`.
- **Voice & Grammar:** Implied first person (zero `I/me/my/we/our`). Past tense for completed roles, present tense for current role. Every bullet follows **Google XYZ**: `[Strong Action Verb] + [X Outcome] + [Y Quantified Metric] + [Z Method/Scope]`.
- **Action Verb Bank:** `Architected`, `Engineered`, `Spearheaded`, `Accelerated`, `Reduced`, `Automated`, `Orchestrated`, `Delivered`, `Scaled`, `Negotiated`, `Modeled`, `Published`, `Directed`, `Restructured`, `Formulated`, `Streamlined`.
- **Anti-Slop Checklist:** Zero `Responsible for`, `Helped with`, `Worked on`, `Assisted in`, `Duties included`; zero soft-skill fluff (`Results-driven self-starter with strong communication skills`); zero uncalibrated percentages without baselines or scale.

### 4.3 Japanese (`ja`) — Authentic 日企双表（履歴書 & 職務経歴書）
- **Date Format:** **Western Calendar (`西暦`) unified throughout** — e.g., `2022年4月 ～ 現在` or `2020年4月 ～ 2023年3月` (NEVER mix Western years with Reiwa `令和`). Top right date line: `2026年12月現在`.
- **Typography & Photo:** `Noto Sans JP` (`400/700`), `12.5–13.5px`, line height `1.48–1.55`, A4 (`794×1123px`), formal studio portrait **required** (`hasPhoto: true`).
- **Tone & Keigo Discipline:**
  - **職務経歴書 (`Shokumu-keirekisho`):** Uniform **「だ・である調」 or concise nominal endings (`体言止め`)** inside experience bullets (e.g., `…を推進。`, `…を実現（前年比120%）。`, `…の設計・実装を担当。`), with polite/humble business phrasing (`貴社`, `貢献したい`) in `職務要約` or `自己PR` (keep tone consistent within each section; never mix `です・ます` and `だ・である` inside the same paragraph).
  - **履歴書 (`Rirekisho`):** Polite `です・ます調` in `志望動機・自己PR` and `本人希望記入欄` (`貴社の規定に従います`). Follow post-2020 **厚生労働省様式例 (MHLW)** — omit intrusive legacy fields like spouse/dependents count (`配偶者・扶養家族数`) and commute time (`通勤時間`) where unnecessary.
- **Exact 2-Page `職務経歴書` Blueprint (6 templates: IT/Backend, IT/Skill-Sheet, 総合商社 DX/営業, 大手メーカー生産/品質, 金融/コンサル, 企画/マーケ):**
  - **Page 1:**
    1. Header: `職務経歴書` · `YYYY年MM月現在` · `氏名`（ふりがな）· 連絡先 · 証明写真 · 語学/在留資格（必要時）
    2. `## 職務要約`（3–4 行、キャリア年数・専門領域・代表的成果を簡潔に総括）
    3. `## 職務経歴`（**逆編年体 / Reverse Chronological**）— Each employer block MUST show company profile line (`■事業内容：…｜従業員数：…名｜雇用形態：正社員`) + `【所属・役職】` + `【担当業務】` + `【実績・取り組み】`（定量数値＋改善プロセス KAIZEN）.
  - **Page 2:**
    4. `## 職務経歴（続き）`（前職・過去の経歴）
    5. `## 活かせる経験・知識・技術`（技術スタック・担当工程・マネジメント規模を一覧化；IT エンジニアは `スキル一覧（言語 / FW / インフラ / 担当工程・経験年数）` を GFM テーブルで構造化）
    6. `## 資格・語学`（正式名称＋取得年月：`2023年11月 応用情報技術者試験 合格`、`2024年6月 TOEIC L&R 890点`、`日本語能力試験（JLPT）N1`）
    7. `## 自己PR`（結論 → 具体的課題と行動 → 数値成果 → 入社後の貢献；250–380 文字の堅実・謙虚な筆致）
- **Exact 1-Page `履歴書` Blueprint (2 templates: 新卒エントリー / 中途転職用):**
  - Header (`履歴書` · 氏名＋ふりがな · 生年月日 · 現住所 · 連絡先 · 証明写真) → `## 学歴・職歴`（**昇順 / 古い順**、高校卒業〜大学入学・卒業、社名正式表記＋在職時は右寄せ「現在に至る」＋次行右寄せ「以上」）→ `## 免許・資格`（取得順・正式名称）→ `## 志望動機・自己PR`（新卒はガクチカ＝学生時代に力を入れたこと重視）→ `## 本人希望記入欄`（`貴社の規定に従います。`）。
- **Authentic Japanese Action Expressions:** `〜を主導`、`要件定義から運用保守まで一貫して担当`、`業務フローを標準化・自動化`、`KPI を前年比 122% へ伸長`、`クロスファンクショナルな折衝・調整を推進`、`クラウドコストを月額 28% 削減`、`品質改善（KAIZEN）により不具合発生率を 65% 低減`。
- **NDA & Anti-Slop Checklist:** Never boast in aggressive US-style superlatives (`業界最強`、`圧倒的No.1`); redact confidential client names properly (`大手総合商社向け基幹システム`、`国内メガバンク向け勘定系刷新`); never mix Western & Japanese era dates; never write casual spoken Japanese (`〜しましたけど`、`がんばりました`).

### 4.4 Korean (`ko`) — Authentic 한국 기업 이력서 & 경력기술서
- **Date Format:** `YYYY.MM – YYYY.MM` or `YYYY.MM – 현재` (reverse chronological).
- **Typography & Photo:** `Noto Sans KR` (`400/700`), `13–13.5px`, line height `1.48–1.55`, A4 (`794×1123px`). Follow modern Korean **블라인드 채용 (Blind Hiring)** norms for IT big-tech (Toss/Naver/Kakao/Coupang: **no photo / no family / no hometown**), while traditional conglomerate/corporate/business tracks may optionally include a clean portrait (`hasPhoto: true/false` balanced across the 6 `ko` templates).
- **Exact Section Architecture (6 templates: 빅테크 백엔드/풀스택 2p, 게임 클라이언트/기획, 반도체 공정/데이터, 퍼포먼스 마케팅/이커머스, B2B 비즈니스/전략, 대기업/IT 신입):**
  1. `::: header`: 성명 · 직무 타이틀 · 한 줄 엘리베이터 피치 (`대규모 트래픽 분산 처리와 결제 안정성 최적화에 강점을 가진 5년 차 백엔드 개발자`) · 연락처 · GitHub/기술 블로그/포트폴리오 링크
  2. `## 핵심 역량 (Core Competencies)`: 3–4 bullet points synthesizing job-aligned strengths (NOT bare tool names)
  3. `## 기술 스택 / 보유 역량`: Grouped cleanly (`Language`, `Framework`, `Database`, `Infra & DevOps` or domain tools like `GA4`, `SQL`, `SPC/JMP`, `Unreal Engine`)
  4. `## 경력 사항 및 주요 프로젝트 성과`: Reverse chronological; each company has tenure + role + brief team/product context, followed by **문제(배경) → 해결(기술/액션) → 성과(정량 수치 + 본인 기여도 %)**
  5. `## 학력` (역순, 신입은 상단 배치 가능)
  6. `## 자격증 · 어학 · 수상` (Authentic Korean credentials: `정보처리기사`, `SQLD`, `ADsP`, `OPIc IH / AL`, `TOEIC 925`, `TOEIC Speaking AL`, `데이터분석준전문가`)
- **Authentic Korean Business Prose & Endings:** Concise noun-phrase / plain-form bullet endings (`~구축`, `~설계 및 구현`, `~최적화`, `~단축`, `~절감`, `~달성`, `~개선함`, `~리드함`). Never write overly verbose `~했습니다` diary prose in bullet lists.
- **Authentic Korean KPI Benchmarks:**
  - IT Big Tech: `동시 접속자 수 300% 대응`, `API 평균 응답 속도 1.2s → 240ms (80% 단축)`, `월간 장애 건수 4건 → 0건`, `배포 소요 시간 45분 → 6분`
  - Semiconductor (삼성/SK하이닉스 계열): `공정 수율(Yield) +2.4%p 개선`, `Python 로그 분석 자동화로 분석 시간 4시간 → 25분 (89% 단축)`, `SPC 이상 감지 오탐률 38% 감소`
  - Game (넥슨/크래프톤 계열): `FGT 이탈 구간 재설계로 D+1 리텐션 +11.5%p 상승`, `프레임 드랍 구간 최적화로 모바일 60fps 유지율 98% 달성`, `ARPPU +18%`
  - Marketing / Commerce: `광고 효율 ROAS 210% → 340% 달성`, `A/B 테스트 기반 CTR +27% 개선`, `재구매율 14%p 상승`
- **Anti-Slop Checklist:** Ban vague qualitative clichés (`열심히 참여함`, `긍정적인 평가를 받음`, `성실하고 소통을 잘함`, `팀워크 향상`); always specify contribution share (`기여도 70%` / `백엔드 전담`); verify exact casing of tech terms (`Spring Boot`, `TypeScript`, `PostgreSQL`).

### 4.5 German (`de`) — Authentic Tabellarischer Lebenslauf (DIN 5008)
- **Date Format:** `MM/YYYY – MM/YYYY` or `MM/YYYY – heute` (strictly **antichronologisch**, gapless `lückenlos`).
- **Typography & Photo:** `Inter` (`400/600/700`) or `Georgia`, `13px`, line height `1.45–1.50`, A4 (`794×1123px`). Under AGG (Allgemeines Gleichbehandlungsgesetz), `Bewerbungsfoto` is legally optional though still culturally common in traditional engineering/automotive (`hasPhoto: true` on Automotive/Engineering, optional/clean `hasPhoto: false` on modern Tech/Master). Omit marital status & religion.
- **Exact Section Architecture (3 templates: Automotive/Maschinenbau Ingenieur 1–2p, Senior Software/Cloud Engineer 1p, Masterstudium Bewerbung 1p):**
  1. `::: header` (`Persönliche Daten`): Vor- und Nachname · Zielposition · Ort (z. B. `München, Deutschland`) · Telefon (`+49 ...`) · seriöse E-Mail · LinkedIn/GitHub
  2. `## Kurzprofil` (2–3 prägnante Sätze ohne „Ich“-Form)
  3. `## Berufserfahrung` (oder `## Praktische Erfahrung` bei Master-Bewerbung): Zeitraum (`MM/YYYY – MM/YYYY`), Position, Unternehmen & Standort, 3–5 messbare Stichpunkte im Nominalstil oder präzisen Partizipialstil
  4. `## Ausbildung / Studium`: Abschluss (`M.Sc. Maschinenbau`, `B.Sc. Informatik`), Hochschule & Ort, Abschlussnote (deutsche Skala z. B. `1,4`, wenn sehr gut) & Thema der Abschlussarbeit (`Masterarbeit: „…“`)
  5. `## Kenntnisse & Fähigkeiten`: Klar strukturiert (`CAD / Simulation`, `Automotive-Standards: ISO 26262, ASPICE, FMEA, AUTOSAR`, `Programmiersprachen & Cloud`, `Methoden: Scrum, Lean, Six Sigma`)
  6. `## Sprachen`: Strikte **GER / CEFR-Skala** (`Deutsch: Muttersprache / C2`, `Englisch: Verhandlungssicher (C1)`, `Französisch: Grundkenntnisse (B1)`)
  7. `## Zertifikate & Weiterbildungen` / `## Ehrenamt` (z. B. `Formula Student Team`, `AWS Solutions Architect`, `PSM I`)
  8. Footer line (traditional DACH polish): `München, Dezember 2026` (left-aligned)
- **Authentic German Action/Nominal Formulations:** `Entwicklung und Integration von…`, `Reduzierung der Latenzzeit um 34 % durch…`, `Konzeptionierung und Validierung gemäß ISO 26262 (ASIL C)`, `Leitung eines 6-köpfigen interdisziplinären Projektteams`, `Optimierung der CI/CD-Pipeline (Deployment-Zeit -60 %)`, `Budgetverantwortung von 450 T€`.
- **Anti-Slop Checklist:** Never write `Ich habe...` sentences; never use English-style hyped buzzwords (`Weltklasse`, `Rockstar`, `Visionär`); always use proper German decimal commas (`1,4`, `18,5 %`) and space before `%` (`25 %`) per DIN 5008; ensure all umlauts and `ß` (`ä, ö, ü, ß`) are authentic and never ASCII-mangled (`ae/oe/ue`).

### 4.6 French (`fr`) — Authentic CV Professionnel Français
- **Date Format:** `Mois YYYY – Mois YYYY` or `YYYY – Présent` (e.g., `Sept. 2022 – Présent`, reverse chronological).
- **Typography & Photo:** `Inter` / `Georgia`, `13px`, line height `1.42–1.48`, strictly **1 page A4** for `< 10` years experience (2 pages only for executive/senior 10+ yrs). Photo is culturally frequent in Luxe/Corporate France (`hasPhoto: true` on Luxe/Finance, optional on Tech/Ingénieur).
- **Exact Section Architecture (3 templates: Luxe & Marketing Retail, Finance / M&A / Contrôle de gestion, Ingénieur Grande École / Tech):**
  1. `::: header`: Prénom NOM · **Intitulé du poste visé** (ex. `Contrôleur de Gestion Retail – Secteur Luxe`) · Ville (`Paris, France`) · `+33 ...` · E-mail professionnel · LinkedIn
  2. `## Profil / Accroche` (2–3 lignes calibrées Bac+5 + spécialité + chiffres clés)
  3. `## Expériences Professionnelles` (ordre anti-chronologique; chaque puce démarre par un **verbe d'action au participe passé ou à l'infinitif** — uniforme sur tout le CV)
  4. `## Formation` (diplôme **Bac+5 / Grande École / Master 2 / Diplôme d'Ingénieur** en tête, mention `Très Bien` / majeure / double diplôme, certifications `AMF`, `CFA`, `Lean Six Sigma Green Belt`)
  5. `## Compétences & Outils` (groupées : `Métiers`, `Outils / BI / SI`, `Tech`)
  6. `## Langues` (`Français : Langue maternelle`, `Anglais : Courant / C1 (TOEIC 965)`, `Italien : Intermédiaire (B2)`)
  7. `## Centres d'intérêt` (spécifiques et différenciants — jamais `Sport, cinéma, voyages`)
- **Authentic French Action Verbs (Past Participle Standard):**
  - Finance / Luxe: `Piloté`, `Modélisé`, `Valorisé`, `Consolidé`, `Négocié`, `Déployé`, `Orchestré`, `Optimisé`, `Repositionné`, `Réduit`
  - Ingénierie / Tech: `Conçu`, `Architecturé`, `Automatisé`, `Industrialisé`, `Fiabilisé`, `Accéléré`, `Standardisé`
- **French Typographic & Anti-Slop Rules:** Apply French spacing around high punctuation where appropriate (`:` with non-breaking space in French prose, € after number `45 M€`, decimal comma `4,2 %`); ban weak openings (`Participation à…`, `Aide sur…`, `En charge de…`, `Missions diverses`); ban generic hobbies (`Lecture, musique, sport`).

---

## 5. High-Craft Visual Layout Patterns × 22 CSS Archetypes Pairing Matrix

All 200 templates compile through `scripts/skin-engine.mjs` using **22 distinct archetypes** mapped to **7 community style axes** (`minimal`, `ribbon`, `executive`, `academic`, `geek`, `editorial`, `structured`). All CSS obeys strict engine invariants: zero `!important`, zero `mm` units, all color tokens derived from `--markdown-primary-bg-color` via `color-mix(in srgb, ...)`, and `break-after: avoid` on headings.

| Style Axis | Archetype ID | Visual Signature & Layout Mechanics | Recommended Density | Typography & Palette Direction | Ideal Scenarios & Languages |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`minimal`** | `ivy-classic` | Centered classic header, crisp 1px horizontal rules below small-caps `h2`, ultra-clean ATS linear flow | `standard` / `compact` | Serif (`Georgia` / `Noto Serif SC`), Ink `#111827`, Accent `#1E3A5F` / `#0F172A` | `global-us-uk` (Harvard/WSO/MBB), `global-overseas-study`, `academic-baoyan`, `social-executive` (`en`/`zh`) |
| **`minimal`** | `swiss-minimal` | Clean asymmetric Swiss top hairline bar, generous whitespace, strict vertical tab alignment | `standard` | Sans (`Inter` / `Noto Sans SC`), Ink `#18181B`, Accent `#0F766E` / `#1D4ED8` | `global-eu-apac`, `campus-intern`, `social-senior`, `de`/`fr` modern tech & master |
| **`minimal`** | `dense-pro` | High-density single-page grid, tight bullet rhythm, crisp pill-less inline tags, maximizes content above the fold | `compact` | Sans (`Noto Sans SC` / `Inter`), Ink `#111827`, Accent `#2563EB` / `#0F172A` | `campus-grad`, `social-standard` (大厂社招), `global-us-uk` (FAANG SWE), `ko` tech |
| **`ribbon`** | `atelier-rail` | Signature left vertical accent rail (3–4px) along `h2` & header, understated tonal tint wash | `standard` | Sans (`Noto Sans SC` / `Inter`), Accent `#2563EB` / `#0D9488` / `#4F46E5` | `social-standard`, `social-career-change`, `global-eu-apac`, `creative-portfolio` |
| **`ribbon`** | `metro-ribbon` | Soft tinted section header ribbon bands (`color-mix` 8%–12% tint) with bold left anchor bar | `standard` | Sans (`Noto Sans SC` / `Noto Sans KR`), Accent `#0284C7` / `#059669` | `campus-grad`, `social-career-change`, `social-freelance`, `ko` marketing/business |
| **`ribbon`** | `campus-fresh` | Crisp collegiate top accent strip, subtle academic badge slot, structured education highlight | `standard` | Sans (`Noto Sans SC`), Accent `#1D4ED8` / `#0F766E` / `#7C3AED` | `campus-intern`, `campus-grad`, `campus-mgmt-trainee`, `academic-kaoyan` |
| **`executive`** | `executive-banner` | Full-width deep authoritative header banner (dark navy/charcoal/burgundy) with inverted white typography | `airy` / `standard` | Serif/Sans hybrid, Accent `#1E293B` / `#1E3A5F` / `#3F1D2B` | `social-executive` (2p), `social-founder`, `social-senior`, `public-soe-bank`, `fr` luxury/finance |
| **`executive`** | `split-header-card` | Two-column executive name-card header (`::: cols 68L 32R`) with clean divider & structured KPI highlight row | `standard` | Sans (`Noto Sans SC` / `Inter`), Accent `#1E3A8A` / `#334155` | `campus-mgmt-trainee`, `social-standard`, `public-soe-bank`, `public-licensed`, `global-eu-apac` |
| **`executive`** | `civic-formal` | Dignified double-rule formal header, conservative institutional palette, crisp tabular info grid | `standard` | `Noto Serif SC` / `Noto Sans SC`, Accent `#1E3A5F` / `#1F2937` | `public-civil` (选调/公考), `public-soe-bank` (国企/电网/银行), `public-licensed` (律所/CPA), `ja` 履歴書 |
| **`academic`** | `academic-latex` | Authentic TeX/Computer Modern aesthetic: refined serif hierarchy, hanging bibliography indent, rule-under-heading | `compact` / `standard` | Serif (`Georgia` / `Noto Serif SC`), Ink `#0F172A`, Accent `#111827` / `#1E3A8A` | `academic-phd-apply` (2p), `academic-cv` (3p), `global-overseas-study`, `academic-baoyan` |
| **`academic`** | `scholar-clean` | Clean Chinese/international academic hybrid with structured score/ranking callout strip & sober blue/ink rules | `standard` | `Noto Sans SC` + `Noto Serif SC` headings, Accent `#1E40AF` / `#1E3A5F` | `academic-kaoyan` (初试分置顶), `academic-baoyan` (排名置顶), `academic-phd-apply` |
| **`academic`** | `medical-clinical` | Sterile, high-clarity clinical layout with crisp bordered credential callout box at top for licenses/titles | `standard` | Sans (`Noto Sans SC` / `Inter`), Accent `#0F766E` / `#0369A1` | `public-licensed` (临床医师/护理/药学/高校教师), `academic-cv` (Clinical/Medical CV) |
| **`geek`** | `silicon-mono` | Monospace accent metadata (`code` pills, dates, tech tags), subtle left gutter markers, Silicon Valley SWE feel | `compact` | `Inter` / `Noto Sans SC` + Monospace tags, Accent `#0F172A` / `#2563EB` | `global-us-uk` (SWE), `campus-grad`, `social-standard` (后端/AI/全栈), `ko` IT big-tech |
| **`geek`** | `blueprint-spec` | Engineering specification sheet: numbered sections (`01`, `02`), subtle dashed hairline grid, CAD/hardware precision | `compact` / `standard` | Sans + Mono metrics, Accent `#1D4ED8` / `#0369A1` | `social-senior`, `public-craft` (PLC/CNC), traditional engineering (`数字IC/机械/车辆/电气`), `de` Automotive, `ja` IT スキルシート |
| **`geek`** | `obsidian-geek` | High-contrast graphite header strip with crisp accent underline, refined dark-slate badges for architecture scope | `standard` | `Noto Sans SC` / `Inter`, Accent `#18181B` / `#4F46E5` | `social-senior` (架构师/AI大模型), `social-founder` (技术创始人), `global-us-uk` (Staff Engineer) |
| **`editorial`** | `editorial-serif` | Magazine editorial double-hairline masthead, authoritative serif display name, refined breathing room | `airy` / `standard` | Serif (`Georgia` / `Noto Serif SC`), Accent `#27272A` / `#7C2D12` / `#1E3A5F` | `social-executive`, `social-founder`, `creative-portfolio`, `fr` luxury/editorial, `academic-cv` |
| **`editorial`** | `creative-accent` | Geometric corner accent rule, bold asymmetric title lockup, prominent portfolio link pill, crisp modern rhythm | `standard` | Sans (`Inter` / `Noto Sans SC`), Accent `#E11D48` / `#7C3AED` / `#0F766E` | `creative-portfolio` (UI/UX/影视/游戏美术), `social-standard` (品牌/新媒体) |
| **`editorial`** | `warm-gallery` | Warm neutral gallery tint header (`#F7F5F2` tone derived via accent), calm architectural elegance | `airy` / `standard` | Sans/Serif, Accent `#92400E` / `#57534E` / `#3F6212` | `creative-portfolio` (建筑/工业/空间设计), `social-freelance` (独立顾问), `fr` brand/luxury |
| **`structured`** | `timeline-track` | Subtle vertical timeline rail connecting experience nodes with clean date alignment, high visual scannability | `standard` | Sans (`Noto Sans SC` / `Inter` / `Noto Sans KR`), Accent `#2563EB` / `#0891B2` | `social-standard`, `campus-intern`, `de` Lebenslauf, `ko` 경력기술서 |
| **`structured`** | `sidebar-accent` | Soft tonal vertical info band (`::: cols 30L 70R` header/summary or subtle left rail metadata) preserving ATS-clean reading order | `standard` | Sans (`Noto Sans SC` / `Inter`), Accent `#0F766E` / `#334155` | `social-career-change`, `social-freelance`, `public-licensed`, `public-craft`, `de` Lebenslauf |
| **`structured`** | `craft-practical` | High-contrast, large-legibility practical grid (`13.5–14px` body), bold equipment/certificate callout blocks, zero pretentious ornament | `standard` | Sans (`Noto Sans SC`), Ink `#111827`, Accent `#1E40AF` / `#B45309` | `public-craft` (CNC/PLC/电工/汽修/产线运维), 制造/物流/一线服务 |
| **`structured`** | `jp-shokumu` | Authentic Japanese business document framing: centered title bar, right-aligned date/name header, crisp framed company-meta blocks (`事業内容・従業員数`) & GFM skill tables | `standard` | `Noto Sans JP`, Ink `#111827`, Accent `#1E3A5F` / `#334155` | `global-japan` (職務経歴書 2p & 履歴書 1p — IT/商社/メーカー/金融/新卒) |

### CVMD 1.0 Layout Patterns for Maximum Visual Craft
1. **Header with Portrait (Domestic `zh`, `ja`, `de` engineering, `fr` corporate):**
   ```markdown
   ::: header
   ::: cols 78L 22R
   # 陈致远
   **高级分布式架构师** · 8 年高并发金融核心系统经验
   :phone: 138-0013-8026 · :email: zhiyuan.chen@example.cn · :location: 上海 · :github: [github.com/zhiyuan-arch](https://github.com/zhiyuan-arch)
   |||
   ![个人头像](/images/avatars/tech-m.webp)
   :::
   :::
   ```
2. **ATS-Blind Header (US/UK/AU `en`, Overseas Master, 3p Academic CV, Korean Blind Tech):**
   ```markdown
   ::: header
   # Hannah Lindqvist
   Staff Infrastructure Engineer · Distributed Storage & Cloud FinOps
   :location: Seattle, WA · :phone: +1 (206) 555-0148 · :email: hannah.lindqvist@example.com · :linkedin: [linkedin.com/in/hlindqvist](https://linkedin.com/in/hlindqvist) · :github: [github.com/hlindqvist](https://github.com/hlindqvist)
   :::
   ```
3. **Uniform Multi-Column Alignment Across All Entries (`{widths}`):**
   - 3-column experience row: `{44L 32C 24R} **星澜数科 · 交易引擎部** || 资深后端工程师 || 2022.06 - 至今`
   - 4-column education row: `{36L 28C 16C 20R} **华东理工大学** `211` || 机械设计制造及其自动化 || 本科 || 2020.09 - 2024.06`
   - 4-column Kaoyan score strip: `{25J 25J 25J 25J} **初试总分：406** || **数学一：135** || **专业课 408：124** || **英语一：81**`
4. **Avatar Pool Binding (`public/images/avatars/*.webp`):**
   - `campus-f.webp` / `campus-m.webp` → `campus-intern`, `campus-grad`, `campus-mgmt-trainee`, `academic-kaoyan`, `academic-baoyan`, `ja`/`ko` new grad
   - `tech-m.webp` / `tech-f.webp` → `social-standard` / `social-senior` (研发/AI/算法/数据/产品), `ja`/`de` IT engineer
   - `corporate-m.webp` / `corporate-f.webp` → `public-civil`, `public-soe-bank`, `public-licensed` (律所/CPA), 金融/HR/法务/外贸, `ja` 商社/金融, `fr` finance/luxury
   - `executive-m.webp` / `executive-f.webp` → `social-executive`, `social-founder`, `social-senior` (资深专家/顾问)
   - `medical-f.webp` / `edu-f.webp` → `public-licensed` (临床医师/护理/药学 & 中小学/高校教师)
   - `creative-f.webp` / `craft-m.webp` → `creative-portfolio` / `public-craft` & 传统制造现场工科

---

## 6. Strict Anonymization, Zero-PII & Zero-Copyright Standards

Every one of the 200 templates MUST pass automated and manual compliance auditing under these strict rules:

### 6.1 Unique Fictional Persona Naming Rules (200 Distinct Names)
- **Hard Rule:** All 200 templates have **200 strictly unique, culturally natural, ordinary fictional names**. Zero name reuse across templates.
- **Banned Cliché / Legacy Names (Auto-Fail):**
  - `zh`: `张三`, `李四`, `王五`, `王小明`, `小明`, `小C`, `林见微` (retired from mass reuse), `某某`, `XXX`, `测试用户`
  - `en`: `John Doe`, `Jane Doe`, `Jane Smith`, `John Smith`, `Alex Mercer`, `Test User`
  - `ja`: `山田太郎`, `山田花子`, `鈴木一郎`, `佐藤太郎`, `テスト太郎`
  - `ko`: `홍길동`, `김철수`, `이영희`, `아무개`
  - `de`: `Max Mustermann`, `Erika Mustermann`, `Otto Normalverbraucher`
  - `fr`: `Jean Dupont`, `Marie Curie`, `Camille Martin` (overused boilerplate)
- **Authentic Naming Patterns:**
  - `zh`: Natural 2–3 character contemporary names drawn from balanced ordinary surnames (`周、陈、沈、顾、陆、许、何、高、唐、宋、韩、郑、梁、谢、冯、曹、彭、曾、萧、程、袁、邓、傅、钟、姜、廖、范、方、石、姚、谭、魏、苏、潘、杜、丁、戴、夏、汪、田`) paired with grounded given names (e.g., `周明哲`, `沈清禾`, `陆嘉宁`, `许景行`, `顾知夏`, `梁承宇`, `谢安然`, `曹启明`).
  - `en`: Diverse, realistic international names across US/UK/EU/APAC (e.g., `Claire Whitmore`, `Devon Patel`, `Marcus Lindholm`, `Priya Subramanian`, `Owen Gallagher`, `Nadia Benali`, `Tessa Kowalski`, `Daniel Tan`).
  - `ja`: Natural Japanese names with matching furigana where applicable (e.g., `高橋 健太 (たかはし けんた)`, `中村 美咲 (なかむら みさき)`, `小林 大輔`, `藤田 彩香`, `渡辺 翔太`, `伊藤 結衣`, `松本 拓海`, `斎藤 凛`).
  - `ko`: Natural Korean names (e.g., `박지훈`, `김서연`, `이도현`, `최유진`, `정민재`, `한소희` — avoid celebrity matches! Prefer `정민규`, `한지민`→avoid, use `한지윤`, `강태우`, `윤하은`, `조성민`, `서예린`).
  - `de`: Natural DACH names (e.g., `Lukas Brenner`, `Katharina Seidel`, `Tobias Hartmann`).
  - `fr`: Natural French names (e.g., `Élodie Marchand`, `Bastien Lefèvre`, `Chloé Delacroix`).

### 6.2 Safe Synthetic Contact Formats (Zero Real Numbers or Domains)
Never use real personal phone numbers, real personal emails, or real ID/license numbers:
- **Email Domains (RFC 2606 / Reserved Safe Patterns):**
  - `zh`: `<pinyin>@example.cn` (or `<pinyin>@example.edu.cn` for students/academics)
  - `en`: `<first.last>@example.com` (or `<first.last>@example.edu` for academic CV / PhD)
  - `ja`: `<romaji>@example.jp`
  - `ko`: `<romaji>@example.kr`
  - `de`: `<vorname.nachname>@example.de`
  - `fr`: `<prenom.nom>@example.fr`
- **Synthetic Non-Routable Phone Numbers:**
  - `zh`: `138-0013-8001` through `138-0013-8200` (China synthetic test range `138-0013-8xxx` — never real subscriber numbers, never ugly `XXXX`)
  - `en` (US/CA): `+1 (415) 555-0101` .. `555-0199` (official NANP `555-01xx` fictional block)
  - `en` (UK): `+44 20 7946 0101` .. `0199` (official Ofcom drama range)
  - `en` (SG/HK/AU): `+65 6000 01xx` / `+852 5000 01xx` / `+61 491 570 1xx` (official ACMA fictional range)
  - `ja`: `090-0000-0101` .. `0199`
  - `ko`: `010-0000-0101` .. `0199`
  - `de`: `+49 151 0000 0101` .. `0199`
  - `fr`: `+33 6 00 00 01 01` .. `99`
- **Synthetic Profile URLs:** Use persona-matched fictional handles (`github.com/<fictional-handle>`, `linkedin.com/in/<fictional-handle>`, `orcid.org/0000-0000-0000-01xx`, `behance.net/<fictional-handle>`).

### 6.3 Fictionalized Entities, Redaction & Zero-Copyright Rules
1. **Employers, Labs, Hospitals & Law Firms:** Use grounded, realistic **fictional company/organization names** (e.g., `星澜智算科技有限公司`, `启明精密装备股份有限公司`, `清和律师事务所`, `华衡会计师事务所`, `华东某三甲综合医院`, `Vektor Cloud Systems`, `Northstar Capital Partners`, `株式会社ネクストブリッジ`, `주식회사 브릿지랩스`, `Nordstern Mobility GmbH`, `Maison Valmont Paris`) — avoid impersonating confidential internal figures of real private companies, and NEVER write placeholder tokens like `XX科技`, `某某大学`, `xxxx`, or `ACME Corp`.
2. **Universities:** May use realistic regional/public fictional university names OR real well-known public universities solely as authentic educational context without implying official endorsement or copying any real graduate's biography. Never use `XX大学` or `某高校`.
3. **Sensitive Identifiers (Strictly Redacted/Synthetic):**
   - **No real ID numbers, license registration numbers, patent numbers, case docket numbers, hospital patient IDs, or classified military unit codes.**
   - Use clean status wording (`执业医师资格证（内科）`, `法律职业资格 A 证`, `一级建造师（建筑工程·在册）`, `发明专利（已授权，第一发明人）`, `国家自然科学基金青年项目（主持）`).
4. **Zero Third-Party Copyright / Plagiarism:**
   - All prose must be **100% originally authored** from the structural patterns and KPI ranges in this guide — NEVER verbatim copy sentences from Harvard sample PDFs, WSO examples, LinkedIn profiles, Doda/Mynavi samples, or Chinese resume sites.
   - Enforce automated **5-gram Jaccard similarity `< 0.25`** across all 200 seeds (`scripts/template-factory.mjs audit-content`).
   - Enforce automated **zero legacy tokens** (`codecv`, `acmenlei`, `小C`, `xxxx`, `XX大学`, `placeholder`, `Lorem ipsum`).

---

## 7. Pre-Flight 4-Gate Checklist for Template Generators & Auditors

Before any template seed in `public/seeds/tpl/fg_*.json` is accepted into the 200-template library:
1. **Gate 1 · Realism & Anti-Slop:** Realistic career progression (dates align cleanly with degree graduation & seniority), credible domain-authentic KPIs with before/after baselines, strong domain verbs, zero forbidden clichés or wrong-domain jargon.
2. **Gate 2 · Scenario, Persona & Pure-Language Fidelity:** Exact match to `scenarioId` module order, photo/ATS policy (`atsBlind: true` ⇒ zero avatar image in MD), paper size (`letter` vs `a4`), and pure single language (`zh`/`en`/`ja`/`ko`/`de`/`fr`, zero bilingual headings or mixed scripts).
3. **Gate 3 · Chrome CDP Full-Page Pagination Gate:** `pagedCount === pdfPageCount === targetPages`, single-page fill `0.88–0.97`, multi-page intermediate pages `>= 0.88` and last page `0.85–0.97`, `orphanHeadingCount === 0`, `brokenImageCount === 0`, crisp CVMD 1.0 column alignment (`{widths} ||`).
4. **Gate 4 · Anonymization & Uniqueness Gate:** Unique fictional persona name across all 200 templates, safe synthetic phone/email/URL, zero real PII/NDA leaks, zero legacy/placeholder strings, and pairwise 5-gram similarity `< 0.25`.

---

I have verified all 22 scenarios in `shared/resumeScenarios.ts`, all 10 playbooks, the 22 skin archetypes in the flagship design spec & plan, and external domestic/global conventions across `zh`, `en`, `ja`, `ko`, `de`, and `fr`. Ready for Task 5 file creation (`docs/superpowers/references/2026-12-26-resume-benchmarks.md` and `scripts/template-manifest.mjs`).
