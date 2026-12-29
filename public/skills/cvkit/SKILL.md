---
name: cvkit
description: Create, edit, layout, visually inspect, live-watch, ATS/Anti-AI-Slop audit, track job/academic applications, query global career rubrics & interview grill risks, import BibTeX publications, and export factory-grade A4/US Letter resumes (including One-Source Dual-View Styled + Strict ATS PDFs) across 22 scenarios and 8 special personas via NoteCV/cvkit MCP v3.4 (/api/mcp, 48 private tools with cvk_* token) or Zero-Auth Public MCP (/api/mcp/public, 4 read-only tools). Supports 275 original flagship templates across 6 pure languages (zh/en/ja/ko/de/fr) and 44 structural archetypes, CVMD 1.0 Markdown (1-6 dynamic columns + L/C/R/J justify + 29 academic/regional SVG icons), Cloudflare R2 /i/ image hosting, multi-master personal resume libraries with origin/branch variants & BibTeX import, Canvas PR Resume Clinic accepted-pin mirroring, live director studio, and PDF/PNG/Word/Markdown export.
---

# NoteCV / cvkit 专业简历专家 Agent Skill（四轴全场景体系 × 48 私有 + 4 公开 MCP 工具 × 大简历母库 + 职业情报 + 投递追踪 × 出厂级四道闸）

当用户希望**维护个人「大简历母库」、导入学术 BibTeX（`.bib`）论文发表、记录口语经历并派生岗位分支、查看人生修改时间线、按目标岗位 JD + 自选模板一键派生简历、调用官方 6 秒审稿规范与面经深挖防穿帮检查、逆向提取范本纯结构配方、自动修复社区红笔诊所采纳的 PR 建议、追踪「投递记录」（记投了哪家公司/院校并自动推进面试/Offer 阶段）、从零制作/精修简历、多栏（1–6 列 + 两端对齐）排版、严格控页、视觉体检或导出双视图 PDF/PNG/MD** 时，调用 `cvkit` MCP Server：

- **私有工作区 MCP（48 工具）**：`https://notecv.com/api/mcp` · 鉴权：`Authorization: Bearer cvk_...`（可在 `https://notecv.com/account#agent` 或编辑器/母库右侧「本地 Agent」面板自动签发；同一把密钥同时兼容全部 REST API）。
- **零鉴权公开 MCP（4 工具）**：`https://notecv.com/api/mcp/public`（无需登录或令牌，可直接调用 `public_template_list`、`public_rubric_get`、`public_mianjing_preview`、`public_global_rules`）。
- **排版语法速查**：编写 CVMD 1.0 源码（含 1–6 列多栏、L/C/R/J 对齐、29 种矢量图标 / 70 别名含 `:orcid:` `:scholar:` `:arxiv:` `:doi:` `:xing:` `:qiita:` `:zenn:` `:velog:`、插图与水印）前按需阅读 `references/syntax.md`（在线双语文档：`https://notecv.com/docs/cvmd-syntax`）。

---

## 第一步：四轴精准路由（先按需只读 1–2 份 Playbook 或调 `career_rubric_get`，再动手写稿）

收到用户需求后，先判定**场景（22 类）+ 特殊人群（8 类）+ 行业（16 类）**，只读取命中的 1–2 份本地手册（或调用 `career_rubric_get` 拉取 33 篇 6 语种实时审稿规范）即可获得行业顶级顾问级规范（切勿把 10 份全读浪费上下文）：

| 场景分组 | 涵盖细分场景 | 必读手册（`references/playbooks/`） |
|---|---|---|
| **校招与实习** | 暑期/日常实习 · 秋招/春招应届 · 管培生/央国企校招 | `01-campus-intern.md` |
| **社招与转型** | 社招 1–5 年 · 资深专家/架构师 5+ 年 · 跨行转岗/转型 | `02-social-career-change.md` |
| **高管/自由/创业** | 总监/VP/CxO · 自由职业/独立顾问 · 创业者/BP 简历 | `03-executive-freelance-founder.md` |
| **国内升学双轨** | 考研复试（导师面，初试分置顶）· 保研夏令营/预推免（严格区分！） | `04-domestic-grad.md` |
| **申博与学术 CV** | 申博/读博申请（申请-考核 & 海外 PhD）· 教职/博后/基金学术 CV（支持 `master_import_bibtex`） | `05-phd-academic-cv.md` |
| **体制与持证专技** | 选调生/公考/事业编 · 央国企/银行 · 医师/律所/CPA/建筑/教师 | `06-public-licensed.md` |
| **创意与一线技工** | 创意设计/影视传媒/游戏美术 · 蓝领技工/技能工匠/生产运维 | `07-creative-bluecollar.md` |
| **出海与国际留学** | 欧美澳外企（Strict ATS · US Letter）· 欧新港澳 · 日企職務経歴書 · 韩企경력기술서 · 德法合规 | `08-global-overseas.md` |
| **八大特殊人群叠加** | 大专高职专升本 · 985名校 · 留学生回国 · 退伍军人 · 宝妈空窗重返 · 45+资深 · 跨专业 · 残障友好 | `09-personas-special.md` |
| **行业 KPI 与动词库** | 16 大行业硬核 KPI 指标 · 14 大学科转换矩阵 · 中英文强动词 & 反 AI 废话对照 | `10-industries-majors.md` |

---

## 第二步：出厂级成品四道质量闸（全部通过才可交付！）

每份简历交付前必须逐项验证以下四道闸：

1. **闸 1 · 内容真实与反 AI 套话（Content Integrity & Anti-AI-Slop）**：
   - **绝不编造**用户未提供的公司名、院校、论文、执业证或虚假绝对数字；缺少具体量化数据时，保留原事实并用 **`[约 X%]` / `[约 X 人]`** 显性占位并在交付汇报中列出待核实清单。
   - 彻底清除「负责/参与/协助/赋能/抓手/形成闭环/spearheaded/delved/synergized/leveraged」等 AI 套话，全部升级为 STAR/XYZ 强动词 + 方法 + 结果表达，严禁使用技能进度条/圆点打分（`●●●●○`）。
2. **闸 2 · 场景与地区规范严格对齐（Domain & Global Compliance Fit）**：
   - 考研复试 ≠ 保研 ≠ 申博 ≠ 学术 CV；欧美澳外企与海外 PhD/留学严格执行 `atsBlind: true`（严禁照片、删除年龄/性别/婚姻/政治面貌）与正确纸张（美加 `paperSize: "letter"`；英/澳/欧/中/日/韩 `a4`）。
3. **闸 3 · CVMD 1.0 排版与控页精度（Typography & Layout）**：
   - 顶部规范使用 `::: header` + 矢量图标短码；每段教育/工作/实习/项目头部用单行多栏支持 **1–6 列**与 **`L / C / R / J`（左/中/右/两端对齐）**，如 `{44L 32C 24R} **公司** || 职位 || 2023.06 - 至今`。
   - 单页简历目标填充率 **82%–96%**；多页简历与学术 CV 可开启可选页眉 `runningHeader`，严禁出现只剩 2–3 行的半空尾页与页底孤立小节标题。
4. **闸 4 · 视觉渲染、ATS 与面经防穿帮闭环（Visual, ATS & Grill Gate）**：
   - 大改或控页完成后**必须调用 `resume_inspect({ resumeId })` 查看真实渲染 PNG 与像素高度**（`fits === true`），并调用 `resume_ats_audit({ resumeId })` 复核 ATS 评分、反 AI 套话（`aiSlopFlags`）与 JD 关键词覆盖率；重要投递前可顺手调用 `mianjing_grill_check` 预演高频深挖题。
   - 若轻微溢出（`< 90px`）用 `resume_style_set` 微调字号（最低 `12px`）、行距（最低 `1.3`）或上下边距；较大溢出（`>= 90px`）用 `resume_patch` 精简低相关描述，再次 `resume_inspect` 直到完美。

---

## 核心工程黄金法则

1. **第一时间把实时观摩导演台链接发给用户，并响应画布指导与社区 PR 采纳项**：几乎全部简历工具均返回 24 小时免登录观摩链接 `liveWatchUrl`（`/live/:id?t=lwt_...`）和编辑器链接 `editorUrl`（`/editor?r=:id`）。创建或定位简历后立刻发给用户。
   - **闭环响应框选指导 + 社区红笔 PR 建议**：用户在简历诊所（`/review/:snapshotId`）一键采纳的同行红笔 Diff 建议会自动镜像写入 `resume_live_guidance`。当工具返回 `pendingUserGuidance` 或用户要求应用诊所意见时，立即调用 `resume_guidance_list({ resumeId })` 逐条修改并调用 `resume_guidance_resolve` 销项。
2. **外科手术式局部修改优先**：修改已有简历时，先 `resume_md_get({ resumeId, withLineNumbers: true })` 拿 `L1:` 行号，再用 `resume_patch` / `resume_insert_block` / `resume_layout_edit` 精准修改，**禁止为改几句话而整文重写**。
3. **母库原始母本永不丢失 + 全轨迹留痕**：通过 `item_upsert` / `variant_update` / `master_import_bibtex` 维护母库时，优先保留 `variantKind: "origin"` 作为原始事实底稿，针对不同岗位派生 `variantKind: "branch"` 新分支；所有母库操作均自动记入 `master_activity`。

---

## 四条标准执行工作流

### 工作流 A：新建 / 精修单份简历
1. **读规范 + 选皮肤**：调 `career_rubric_get`（或读 1–2 份 Playbook）→ `template_list({ query, lang })` 从 **275 套官方旗舰**皮肤选定 `templateId`（欧美大厂优先 `strict` 单栏如 `fg_266_en_jakes_latex_swe`）。
2. **创建并分享实时观摩**：`resume_create({ templateId, title, targetPages, useTemplateSeed: true })` → 立刻给用户发 `liveWatchUrl`。
3. **结构化改稿与精调**：`resume_md_get` → `resume_patch` / `resume_insert_block` / `resume_layout_edit` → `resume_style_set` → `resume_avatar_set` / `resume_image_insert` / `resume_image_style`。
4. **四道闸验收与交付**：`resume_ats_audit` + `mianjing_grill_check` + `resume_inspect` → `resume_export({ resumeId, format: 'pdf' | 'png' | 'md' })` 交付定稿，顺手调用 `progress_log` 记入投递看板并绑定 `resumeId`。

### 工作流 B：大简历母库维护与学术 BibTeX 导入（1 份人生大简历 → N 份岗位定制简历）
1. **定位或创建母库**：`master_list` 获取 `masterId`；新建用 `master_create`，批量导入用 `master_import_structured`，**学术论文批量导入直接调用 `master_import_bibtex({ masterId, bibtex, authorName })`**（自动加粗作者、写入 DOI/arXiv 图标与中英双格式分支）。
2. **分块沉淀与多岗位派生分支**：`master_get` / `item_upsert` / `variant_update` / `master_preview` / `master_history`。
3. **按 JD + 自选模板一键派生投递简历**：先 `template_list` 确认 275 套官方旗舰模板之一（不可用 `plain`）→ `resume_select` → 立刻发 `liveWatchUrl` → 执行四道闸验收闭环与导出。

### 工作流 C：投递记录与求职/申博进度自动追踪
1. **投递即入库 / 同岗位自动推进**：`progress_log({ name, post, status, workLocation, channel, link, mark, resumeId })`（默认同公司+同岗位去重推进并记录时间线，兼容中英文阶段别名）。
2. **查阅漏斗与推进/清理**：`progress_list`、`progress_get`、`progress_update`、`progress_delete`。

### 工作流 D：结构逆向学习（零抄袭重构）
- 若用户希望借鉴某份公开简历快照或官方范本的排版节奏，调用 `resume_reverse_engineer({ snapshotId | templateId })` 获取 100% 零个人隐私/零文字抄袭的 `StructureRecipe`（章节顺序、各段要点条数、量化密度与 ATS 等级），再用用户自己的母库素材按该结构重构。

---

## 48 个私有 MCP v3.4 工具 + 4 个公开 MCP 工具速查

| 分类 | 工具名 | 用途 |
|---|---|---|
| 发现与模板（2） | `template_list`、`snippet_list` | 检索 275 套全行业 6 语种（44 骨架）官方旗舰皮肤与 10 种内置 CVMD 1.0 结构化模块 |
| 大简历母库（13） | `master_list`、`master_create`、`master_get`、`master_update_settings`、`master_clone`、`master_preview`、`master_history`、`master_import_structured`、`master_import_bibtex`、`item_upsert`、`item_delete`、`variant_update`、`variant_delete` | 多母库建库/整库克隆、默认皮肤与名片头设置、9 大分区 + 母本/分支维护、**学术 BibTeX 批量导入**、大简历预览与人生修改时间线 |
| 简历生命周期（7） | `resume_list`、`resume_create`、`resume_get`、`resume_select`、`resume_update_meta`、`resume_set_pages`、`resume_delete` | 创建、查询、从母库按 JD 派生建稿、改名/换肤/控页与删除 |
| 精准编辑与排版（9） | `resume_md_get`、`resume_md_set`、`resume_patch`、`resume_insert_block`、`resume_layout_edit`、`resume_style_set`、`resume_avatar_set`、`resume_image_insert`、`resume_image_style` | 行号读取、局部 Patch、安全插块、1–6 列/表格/两端对齐、样式控页与 `customCss`、头像边框阴影、插图与底层水印 |
| 实时导演台与诊所 PR 指导（3） | `resume_live_status`、`resume_guidance_list`、`resume_guidance_resolve` | 实时状态播报、拉取 `/live/:id` 框选指导与**简历诊所已采纳红笔 PR 建议**、逐条销项 |
| 体检/分享/历史/交付（6） | `resume_ats_audit`、`resume_share_set`、`resume_versions`、`resume_restore_version`、`resume_inspect`、`resume_export` | ATS + 反 AI 套话评分与 JD 缺词检测、公开分享、30 版快照回滚、高清 PNG 视觉自查、PDF/PNG/MD 导出 |
| 投递记录追踪（5） | `progress_list`、`progress_get`、`progress_log`、`progress_update`、`progress_delete` | 投递漏斗查询、状态时间线、投递即记账/同岗位自动推进、更新关联简历与删除 |
| 职业情报与逆向工程（3） | `career_rubric_get`、`mianjing_grill_check`、`resume_reverse_engineer` | 拉取 33 篇 6 语种 6 秒审稿规范、对照真实面经预演深挖追问（Give-to-Get）、提取零抄袭纯结构配方 |
| 零鉴权公开 MCP（4，`/api/mcp/public`） | `public_template_list`、`public_rubric_get`、`public_mianjing_preview`、`public_global_rules` | 免令牌只读访问 275 模板清单、33 篇专家规范、脱敏面经预览与全球 9 国简历合规矩阵 |

---

## 无 MCP 客户端时的 REST API 兜底
同样使用 `Authorization: Bearer cvk_...`：
- 大简历母库：`GET/POST /api/master`、`GET/PATCH/DELETE /api/master/:id`、`POST /api/master/:id/clone`、`GET /api/master/:id/preview`、`GET /api/master/:id/activities`、`POST /api/master/:id/items`、`PATCH/DELETE /api/items/:id`、`POST /api/items/:id/variants`、`PATCH/DELETE /api/variants/:id`
- 投递记录追踪：`GET /api/progress`、`GET /api/progress/:id/events`、`POST /api/progress`、`PATCH/DELETE /api/progress/:id`
- 简历、诊所与导出：`POST /api/media`、`GET/POST /api/resumes`、`PATCH/DELETE /api/resumes/:id`、`POST /api/resumes/:id/snapshot`、`GET /api/snapshots/:id`、`GET /r/:id/profile.json`、`POST /api/measure`、`POST /api/export`
- 注：`/api/snapshots/:id/pins` 仅限真实网页登录会话（防 AI 刷评）；`/api/mcp-tokens*`、`/api/bridge/*` 与 `/api/admin/*` 仅允许网页登录态 JWT 访问。
