# cvkit 社区与简历经验体系重构设计方案

**日期**：2026-12-26  
**状态**：待确认（Draft for Approval）  
**关联范围**：`/community`（SPA）、`/jianli/*` & `/p/:id` & `/gallery` & `/sitemap.xml`（SSR）、D1 Schema（`migrations/0031_community_refactor.sql`）、后端社区/管理 API、`AdminPage`、旧站遗留种子清理与社区模板路由修复。

---

## 1. 背景与目标（Intent & Why）

当前 cvkit 的「社区与面经」是从旧站迁移保留的遗留壳子，存在以下核心问题：
1. **旧站痕迹与死链污染**：D1 `posts` 表仅余 8 篇旧站迁移文章，其中 3 篇正文仍嵌有旧站外链（`codecvcv.com`），`category` 全空、0 评论 0 点赞；`public/seeds/` 下还残留 ~22.5 MB 未被引用的旧站 JSON 文件（含 `jobs.json`、`posts.json`、`mianjing-*.json`）。
2. **互动功能残缺**：普通用户无法在社区发帖（无 `POST /api/posts`）；`mianjing_entries` 列表不返回正文且无详情接口（提交的面经无法点开阅读）；无举报与后台内容审核能力。
3. **「简历经验」严重割裂且脱离产品优势**：仓库内已有 cvkit 原生的 22 场景 × 8 特殊人群方法论（`shared/resumeScenarios.ts`）与 10 套原创写作手册，但仅服务于 AI 内部提示词；前台 `/jianli/*` SEO 指南只覆盖 5 个职业且残留过时的「114 套模板」文案，与 200 套旗舰模板、大简历母库、AI Agent 之间缺少一键闭环。
4. **顺带发现的社区生态 Bug**：模板中心点击「社区原创皮肤」跳 `/editor?ctpl=:id` 时，`App.tsx` 守卫漏掉 `route.communityTemplateId` 会误落回 `BuilderChat`；`functions/api/_routes/templates.ts` 漏读写 `region` / `scenario_group` / `style` 字段。

### 目标（Goals）
- 彻底清除旧站迁移内容、外链与废弃种子文件，并建立自动化门禁防止回归。
- 用 **唯一数据源 `shared/experienceGuides.ts`** 打造 6 大赛道、13 篇高交互原生「简历经验宝典」，同时驱动 SPA `/community` 主频道与 SSR `/jianli/*` SEO 落地页（保留原 5 个职业 URL 零断链，并扩充至 13 个专题）。
- 补全真正可用的轻量实战社区闭环：发帖（可挂载公开简历与模板）、点赞（含已赞态）、评论、作者管理、可展开阅读的「面经反哺」详情、公开作品与原创皮肤聚合，以及 `AdminPage` 社区治理面板。
- 全量遵循 Figma Studio UI3 零阴影扁平视觉规范；UI 导航、赛道标签、经验卡片标题/摘要与全部表单按钮支持完整中/EN 双语（长篇正文策略见 4.2 节说明）。

### 非目标与反目标（Non-Goals & Anti-Goals）
- **非目标**：本期不做重型画布级匿名脱敏互评系统（留作二期演进，仅在 Schema 预留字段）；不引入复杂社交关系链（关注/私信/积分商城）。
- **反目标**：禁止默认展示“0 帖子 / 0 回复”空列表；禁止堆砌纯文字 SEO 软文而不提供互动工具桥接；禁止伪造阅读量/假日期/引流代写广告；**严禁删除 `wookat` 账号中保留的 3 份体验测试简历**。

---

## 2. 方案对比与选型（Approaches）

| 方案 | 核心形态 | 权衡 | 结论 |
| --- | --- | --- | --- |
| **方案 A（选定）** | 官方原生「简历经验宝典」打底 + 轻量闭环实战社区（发帖/面经详情/作品展示/后台审核），Schema 预留画布门诊字段 | Day-1 不靠人海即有高工具价值，同时具备真实 UGC 交流、SEO 统一数据源与治理闭环；仅需 1 次平滑 D1 迁移 | **已选定** |
| 方案 B | 纯静态经验知识库 + 作品馆（砍掉发帖/评论/面经） | 零冷启动与审核负担，但完全失去用户互助与面经沉淀能力 | 不采用 |
| 方案 C | 方案 A + 画布级自动脱敏 AI 秒评门诊 | 差异化最强，但需脱敏快照体系、匿名画布权限与 AI 防刷风控，周期翻倍 | 留作二期，本期在 Schema 预留 `post_type='critique'` 与 `resume_id` |

---

## 3. 信息架构与内容边界

严格划分全站三个内容面的职责，避免重复与失焦：
- **使用指南（`/docs/*`）**：只讲 *cvkit 工具怎么用*（语法、排版、插图、MCP/Bridge、导演台）。不混入求职写作方法论。
- **简历实战社区（`/community/*`）**：产品内主互动阵地，4 大频道：
  1. `简历经验`（默认首页，`/community` 与 `/community/guides/:slug`）：6 大赛道 × 13 篇可交互原生宝典。
  2. `实战广场`（`/community/posts` 与 `/community/posts/:id`）：用户发帖交流、简历求诊、改写复盘，可挂载公开简历与模板。
  3. `面经反哺`（`/community/mianjing` 与 `/community/mianjing/:id`）：可点击展开全文的真实面经库，关联「被深挖的简历原句 → 回大简历强化」。
  4. `作品广场`（`/community/showcase`）：聚合公开简历案例（`/api/gallery`）与审核通过的社区原创皮肤（`/api/templates/community`）。
- **SEO 落地页（`/jianli/*`、`/p/:id`、`/gallery`、`/t/:id`）**：搜索引擎自然流量漏斗，与 `shared/experienceGuides.ts` 同源渲染，一键导流至 `/editor?tpl=...` 与 `/community/*`。

---

## 4. 唯一数据源：`shared/experienceGuides.ts`

将 `shared/resumeScenarios.ts`（22 场景 × 8 人群）与 `.agents/skills/cvkit/references/playbooks/01-10.md` 提炼为强类型原生数据模块 `shared/experienceGuides.ts`，并由单测强制校验所有 `templates[]` 与 `example.tpl` 均存在于 `web/src/features/templates/catalog.json`（200 套官方旗舰）。

### 4.1 6 大赛道与 13 篇旗舰专题（100% 向下兼容原 5 个 `/jianli/:slug`）

| 赛道 (`track`) | 赛道中文 / EN | 专题 Slug（★ = 原有 SEO URL 兼容） | 主推旗舰模板 ID（已校验存在） |
| --- | --- | --- | --- |
| `campus` | 校招与实习 / Campus & Intern | `xiaozhao-shixi`（大学生实习与应届校招） | `fg_25_cn_campus_pro`, `fg_87_cn_campus_backend_intern`, `fg_89_cn_campus_pm_intern`, `fg_135_cn_campus_mgmt_soe` |
| `tech` | 技术、数据与产品 / Tech & Product | ★`qianduan`（前端工程师） | `fg_47_cn_frontend_senior`, `fg_48_cn_frontend_campus`, `fg_49_cn_frontend_geek`, `fg_26_cn_tech_senior` |
| `tech` | 技术、数据与产品 / Tech & Product | ★`java-houduan`（Java 后端工程师） | `fg_50_cn_java_senior`, `fg_51_cn_java_campus`, `fg_26_cn_tech_senior`, `fg_27_cn_architect` |
| `tech` | 技术、数据与产品 / Tech & Product | `ai-agent`（AI 大模型与算法） | `fg_28_cn_ai_agent`, `fg_88_cn_campus_algo_intern`, `fg_141_cn_senior_ai_2p`, `fg_12_ai_researcher` |
| `tech` | 技术、数据与产品 / Tech & Product | ★`shuju-fenxi`（数据分析师） | `fg_30_cn_data_growth`, `fg_72_cn_data_bi`, `fg_73_cn_data_ops`, `fg_90_cn_campus_data_intern` |
| `tech` | 技术、数据与产品 / Tech & Product | `chanpin-jingli`（产品经理） | `fg_29_cn_product_metrics`, `fg_89_cn_campus_pm_intern`, `fg_142_cn_senior_product_2p`, `fg_05_faang_product` |
| `public` | 体制、国企与持证 / Public & Licensed | `gongwuyuan-guoqi`（选调公考与央国企） | `fg_34_cn_public_classic`, `fg_167_cn_civil_xuandiao`, `fg_168_cn_civil_gov`, `fg_171_cn_soe_grid_energy` |
| `public` | 体制、国企与持证 / Public & Licensed | ★`hushi`（临床护理与医疗健康） | `fg_45_cn_medical_nurse`, `fg_118_cn_icu_nurse`, `fg_117_cn_clinical_physician`, `fg_119_cn_pharmacist_cra` |
| `academic` | 考研、保研与申博 / Academic & PhD | `kaoyan-baoyan`（考研复试与保研夏令营） | `fg_40_cn_grad_reexam`, `fg_157_cn_baoyan_cs_ai`, `fg_154_cn_kaoyan_ee_comm`, `fg_155_cn_kaoyan_econ_fin` |
| `academic` | 考研、保研与申博 / Academic & PhD | `shenbo-xueshu`（国内申博与海外 PhD CV） | `fg_161_cn_phd_cs_2p`, `fg_11_latex_academic`, `fg_13_phd_fellowship`, `fg_164_cn_academic_faculty_3p` |
| `ops-pivot` | 运营、转行与高管 / Ops, Pivot & Exec | ★`xinmeiti-yunying`（新媒体与增长运营） | `fg_110_cn_social_media_ops`, `fg_33_cn_ops_marketing`, `fg_44_cn_media_pr`, `fg_111_cn_ecommerce_ops` |
| `ops-pivot` | 运营、转行与高管 / Ops, Pivot & Exec | `zhuanhang-gaoguan`（跨行转岗与高管/独立） | `fg_137_cn_pivot_edu_to_pm`, `fg_139_cn_pivot_eng_to_swe`, `fg_36_cn_executive_onepage`, `fg_150_cn_founder_saas_bp` |
| `global` | 出海与海外求职 / Global & Overseas | `haiwai-qiuzhi`（欧美英文 ATS 与日德法求职） | `fg_02_silicon_mono`, `fg_01_ivy_classic`, `fg_181_ja_shokumu_swe`, `fg_196_de_software_eng`, `fg_198_fr_luxury_brand` |

*(共 6 大赛道、13 篇专题；兼容旧有全部 5 条 `/jianli/:slug` URL)*

### 4.2 单篇专题结构（交互式经验而非长文墙）
每篇 `ExperienceGuide` 统一包含：
- 元信息：`slug`, `track`, `name`, `nameEn`, `category`, `kw`, `audience`, `intro`, `introEn`, `updated`
- **6 秒扫视清单**（`sixSecondChecklist: string[]`）：HR / 导师第一眼验证的 4–5 项硬信号
- **必写 vs 雷区字段对照**（`mandatoryFields: string[]`, `bannedFields: string[]`）：例如欧美 ATS 禁照片/年龄、选调国企必写政治面貌与籍贯
- **互动改前 / 改后对比卡**（`rewrites: { bad, good, why, formula }[]`）：前端渲染红绿 Diff 卡片，支持「一键复制改写公式」与「带公式打开大简历 AI 改写」（跳转 `/master?capture=1` 或打开剪贴板引导）
- **结构化章节**（`sections`）、**真实范文映射**（`example`）与 **配套模板横廊**（`templates[]`，点击直接进入 `/editor?tpl=...`）
- **双端联动与双语边界（架构决策）**：
  - `functions/_seo/data.ts` 改为直接基于 `shared/experienceGuides.ts` 导出 `OCCUPATIONS` / `CATEGORIES` / `bySlug`；
  - `functions/jianli/index.ts` 动态读取 `TPL_IDS.length`（200 套），消除过时的「114 套模板」文案；
  - `functions/sitemap.xml.ts` 自动收录全部 13 个专题的 39 个 `/jianli/*` 页面以及 `/community`；
  - SPA `/community/guides/:slug` 复用同一份数据，并接入 D1 互动（使用确定性 ID `guide:<slug>` 挂载点赞与评论，零额外数据表）；
  - **双语深度**：遵循现有 `/docs` 约定——所有社区界面框架、导航、赛道筛选项、卡片标题/简介（`nameEn`/`introEn`）、发帖/面经表单与按钮均完整支持中/EN 切换；13 篇经验详情正文主体以中文精编为主（其中 `haiwai-qiuzhi` 与 `shenbo-xueshu` 内含地道英文改写示范），英文界面查看详情时展示英文工具栏与「Chinese Editorial Guide」轻徽标，避免双倍膨胀前端/Worker 包体。

---

## 5. 数据库演进与旧站清理（`migrations/0031_community_refactor.sql`）

### 5.1 增量 Schema 迁移（完全向后兼容，不破坏已有表主键）
1. **`posts` 表扩展列**：
   - `user_id TEXT NOT NULL DEFAULT ''`（作者归属，用于编辑/删除鉴权）
   - `post_type TEXT NOT NULL DEFAULT 'experience'`（枚举：`critique` 简历求诊 / `rewrite` 改写复盘 / `experience` 求职经验 / `discussion` 讨论交流）
   - `track TEXT NOT NULL DEFAULT ''`（6 大赛道枚举或空）
   - `resume_id TEXT`（可选，挂载作者已开启公开分享的简历 ID）
   - `template_id TEXT`（可选，关联的官方旗舰模板 ID）
   - `pinned INTEGER NOT NULL DEFAULT 0`（置顶标记，管理员可控）
   - 新增索引：`idx_posts_list (deleted, status, pinned DESC, created_at DESC)`、`idx_posts_user (user_id, created_at DESC)`。
2. **`mianjing_entries` 表扩展列**：
   - `track TEXT NOT NULL DEFAULT 'tech'`
   - `role_name TEXT NOT NULL DEFAULT ''`
   - `resume_claim TEXT NOT NULL DEFAULT ''`（记录面试中被重点追问的简历原句/经历点）
   - `status TEXT NOT NULL DEFAULT 'published'`（`published` | `hidden`）
   - `deleted INTEGER NOT NULL DEFAULT 0`
   - 新增索引：`idx_mianjing_list (deleted, status, created_at DESC)`。
3. **新增 `content_reports` 举报表**：
   - `id TEXT PRIMARY KEY`
   - `target_type TEXT NOT NULL`（`post` | `comment` | `mianjing`）
   - `target_id TEXT NOT NULL`
   - `reporter_id TEXT NOT NULL`
   - `reason TEXT NOT NULL`
   - `status TEXT NOT NULL DEFAULT 'open'`（`open` | `resolved` | `dismissed`）
   - `created_at INTEGER NOT NULL`
   - 新增索引：`idx_reports_status (status, created_at DESC)`。
4. **多态互动约定（零新表复用 `post_comments` 与 `post_reactions`）**：
   - 普通帖子：`post_id = <post._id>`
   - 官方简历经验专题：`post_id = 'guide:' || <slug>`
   - 面经条目：`post_id = 'mj:' || <mianjing.id>`

### 5.2 旧站数据彻底清理与原生冷启动内容
- **全量归档旧站迁移行（幂等）**：经线上 `codecv-db` 实查，此前无任何用户发帖入口，`posts` 表中现有全部记录均为旧站迁移/早期测试行。迁移 `0031` 在新增 `user_id` 列之后、插入首发帖之前，直接执行 `UPDATE posts SET deleted = 1, status = 'archived' WHERE user_id = ''`，确保所有旧站迁移文章（含 `codecvcv.com` 外链与 `tcb.qcloud.la` 封面）彻底退出公开流与 sitemap，且重复执行完全幂等。
- 在迁移脚本中通过 `INSERT OR IGNORE` 插入 **3 篇 100% cvkit 原生高质量首发帖**（`author = 'cvkit 编辑部'`，`user_id = 'system_cvkit'`，`status = 'published'`，`deleted = 0`，1 篇 `pinned = 1` 欢迎与社区规范贴 + 1 篇 `rewrite` 实操改写示范 + 1 篇 `critique` 简历求诊示范帖，附真实旗舰模板关联），确保「实战广场」首日即有高质量示范且零旧站链接。
- **废弃静态文件清理**：删除 `public/seeds/` 根目录中经检索零引用的旧站种子文件（`jobs.json` 22MB、`posts.json`、`post-detail.json`、`mianjing-detail.json`、`mianjing-list.json`、`mianjing-meta.json`、`feedbacks.json`、`categories.json`、`category-cards.json`、`schools.json`、`template-names.json`、`tpl-index.json`）；保留 `public/seeds/tpl/` 与 `public/seeds/ex/`。
- **防回归门禁**：在单元测试中增加静态扫描断言，确保 `shared/`、`functions/`、`web/src/` 不含 `codecvcv.com` 或 `tcb.qcloud.la`。

---

## 6. 后端 API 与治理接口

### 6.1 公开只读接口（`functions/api/_routes/public.ts`）
- `GET /api/posts?type=&track=&q=&limit=`：返回 `pinned DESC, created_at DESC` 排序列表，包含 `postType`, `track`, `resumeId`, `templateId`, `pinned`, `viewCount`, `likes`, `commentCount`, `userId`（仅判断是否为本人显示管理按钮，不返回敏感信息）。
- `GET /api/posts/:id`：异步递增 `view_count`；返回完整正文、关联公开简历摘要（仅当该简历仍为 `share_on='1'` 时返回标题与模板，防止隐私泄露）、关联模板元数据、评论列表、`likes` 与 `likedByMe`（若请求携带有效登录态）。
- `GET /api/guides/:slug/engagement`：校验 `slug` 属于 `EXPERIENCE_GUIDES`，返回该经验专题的 `likes`, `likedByMe`, `comments`。
- `GET /api/mianjing?track=&q=`：过滤 `deleted=0 AND status='published'`，返回包含 `track`, `roleName`, `resumeClaim`, `summary`（截取前 160 字纯文本）与 `commentCount` 的列表。
- `GET /api/mianjing/:id`：返回单篇面经完整 `contentMd`、字段信息、`likes`, `likedByMe`, `comments`（读取 `post_id = 'mj:' + id`）。
- `functions/p/[id].ts`：升级 `mdLite` 支持列表/引用/行内代码，并添加顶部 CTA「在 cvkit 社区互动页打开（点赞与评论）」指向 `/community/posts/:id`。

### 6.2 登录读写接口（`functions/api/_routes/workspace.ts`，100% Zod + 限流 + 统一反垃圾校验）
- **统一内容风控契约（`shared/communityPolicy.ts`，架构决策）**：
  - 覆盖全部 4 个社区写入端点：`POST /api/posts`、`PATCH /api/posts/:id`（防止先发正常帖再编辑塞广告）、`POST /api/mianjing`、`POST /api/posts/:id/comments`；
  - **允许正常外部链接**（如 GitHub、个人作品集、Notion、arXiv 论文链接等简历求诊必需链接）；
  - **高置信黑名单直接拒绝（`400 validation_error`）**：命中旧站域名（`codecvcv.com`、`tcb.qcloud.la`）或明显作弊/代考/代写引流词（如 `OfferStar`、笔试/面试代考作弊、付费代写简历/加微引流等）直接拦截并返回明确提示，不引入额外 `pending` 审核态。
- `POST /api/posts`（限流 10 次 / 10 分钟）：校验 `PostCreateSchema` 与内容风控；若传 `resumeId`，强校验归属当前用户且已开启 `share_on='1'`（防误把私密简历挂上社区）；若传 `templateId`，校验在 `TPL_SET` 内；写入 `posts` 返回 `201 { id }`。
- `PATCH /api/posts/:id` / `DELETE /api/posts/:id`：校验 `user_id === currentUserId || canWriteAdmin(principal)`；软删除置 `deleted = 1`。
- `POST /api/posts/:id/like` & `POST /api/posts/:id/comments`（限流 20 次 / 5 分钟）：校验目标存在——支持普通 `posts._id`、`guide:<validSlug>`、`mj:<validMianjingId>`；支持删除评论 `DELETE /api/comments/:cid`（仅评论作者或管理员）。
- `POST /api/mianjing`（限流 10 次 / 10 分钟）：升级 `MianjingCreateSchema` 支持 `track`、`roleName`、`resumeClaim`，返回 `201 { id }`；新增 `DELETE /api/mianjing/:id`（作者或管理员软删除）。
- `POST /api/community/report`（限流 10 次 / 10 分钟）：校验 `ReportCreateSchema`，写入 `content_reports`（同一用户对同一目标去重）。

### 6.3 管理后台接口（`functions/api/_routes/admin.ts`）
- `GET /api/admin/community`：需要 `canReadAdmin`；返回最近帖子（含隐藏/置顶状态）、最近面经与未处理举报列表 `reports`。
- `PATCH /api/admin/posts/:id`：需要 `canWriteAdmin`；支持更新 `pinned`、`status`（`published` / `hidden`）、`deleted`（`0` / `1`）。
- `PATCH /api/admin/mianjing/:id`：需要 `canWriteAdmin`；支持更新 `status`、`deleted`。
- `PATCH /api/admin/reports/:id`：需要 `canWriteAdmin`；支持标记 `resolved` / `dismissed`。
- `GET /api/admin/stats`：保持原有 7 项指标兼容，新增 `openReports` 字段。

### 6.4 顺带修复的两个社区相关 Bug
1. `web/src/App.tsx`：编辑页渲染条件从 `route.templateId || route.resumeId` 改为 `route.templateId || route.resumeId || route.communityTemplateId`，恢复「模板中心 → 社区原创皮肤 → 编辑器」完整链路。
2. `functions/api/_routes/templates.ts`：在 `SELECT_COLS`、`INSERT` 和输出映射中补齐 `region`、`scenario_group`、`style` 三列（已在迁移 `0030` 建列）。

---

## 7. 前端路由与 UI 设计

### 7.1 深链路由（`web/src/core/router.ts`）
扩展 `AppRoute` 增加 `communityTab?: 'guides' | 'posts' | 'mianjing' | 'showcase'` 与 `communityId?: string`：
- `/community` → `{ page: 'community', communityTab: 'guides' }`
- `/community/guides/:slug` → `{ page: 'community', communityTab: 'guides', communityId: slug }`
- `/community/posts` / `/community/posts/:id` → `{ page: 'community', communityTab: 'posts', communityId?: id }`
- `/community/mianjing` / `/community/mianjing/:id` → `{ page: 'community', communityTab: 'mianjing', communityId?: id }`
- `/community/showcase` → `{ page: 'community', communityTab: 'showcase' }`

### 7.2 前端模块拆分（`web/src/features/community/`）
- `CommunityPage.tsx`：主壳体（顶部标题 + 4 频道 `Tabs` + 快捷发帖 / 投递面经按钮 + 子视图分发，全量支持 ZH/EN）。
- `ExperienceGuidesView.tsx`：6 大赛道筛选条 + 搜索 + 13 篇经验卡片网格 + `ExperienceGuideDetail` 详情页（6 秒清单、必写/雷区对照、红绿改前/改后 Diff 卡片含一键复制与大简历 AI 联动、配套模板封面直达编辑器、点赞与评论区）。
- `CommunityPostsView.tsx`：帖子类型/赛道筛选 + 搜索 + 置顶徽标 + 帖子详情页（挂载公开简历卡片 `/r/:id` 或模板卡片、点赞/评论/编辑/删除/举报）+ `PostComposerDialog` 发帖/编辑弹窗（自动拉取当前用户已公开分享的简历供一键挂载）。
- `MianjingView.tsx`：赛道/搜索筛选 + 可点击卡片/表格 + `MianjingDetail` 详情页（完整 Markdown 正文、「被深挖的简历原句」高亮框、「去大简历母库强化这段经历」一键跳转 `/master?capture=1`、点赞/评论/举报）+ `MianjingComposerDialog` 投递弹窗。
- `CommunityShowcaseView.tsx`：整合「公开简历广场（`/api/gallery`）」与「社区原创皮肤（`/api/templates/community`）」，零跳转割裂。
- `web/src/features/admin/AdminPage.tsx`：新增第 5 个 Tab「社区治理」（举报处理 + 帖子置顶/隐藏/删除 + 面经隐藏/删除）。

---

## 8. 交付与验收边界（Left to Builder & Verification）

- **留给实现阶段决定的细节**：组件内部状态拆分、骨架屏占位高度、具体 Tailwind 间距微调、单测 Mock 工厂封装。
- **硬性验收门禁**：
  1. `npx tsc --noEmit` 0 errors；
  2. `npx biome lint .` 0 errors；
  3. 全量 Vitest 通过（新增测试覆盖：`shared/experienceGuides.test.ts` 校验全部模板 ID 存在且零旧站链接、`functions/api/community.test.ts` 覆盖发帖/鉴权/隐私简历校验/面经详情/举报/后台治理、`router.test.ts` 覆盖社区深链、`ssr.test.ts` 覆盖 `/jianli` 新 13 专题与 200 套文案）；
  4. `node scripts/verify-render.mjs` 200/200 零回归 & `npm run build` 成功；
  5. 远程 D1 执行 `0031_community_refactor.sql`（保留 `wookat` 账号全部测试简历）、部署 Cloudflare Pages 并执行线上端点冒烟验证。
