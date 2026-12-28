---
name: cvkit
description: Create, edit, layout, visually inspect, live-watch, ATS-audit, track job/academic applications, and export factory-grade A4/US Letter resumes across 22 scenarios (campus, experienced, executive, Kaoyan, Baoyan, PhD, academic CV, civil service, SOE, licensed pros, creative, blue-collar, US/UK/EU/JP global) and 8 special personas via cvkit MCP v3 (/api/mcp) or REST API (/api/*) using a cvk_* token. Supports 265 original flagship templates across 6 pure languages (zh/en/ja/ko/de/fr) and 42 structural archetypes, CVMD 1.0 Markdown (1-6 dynamic columns + L/C/R/J justify), Cloudflare R2 /i/ image hosting, multi-master personal resume libraries with origin/branch variants, pure-doc/265-skin master preview, chronological life history, surgical line/text patching, avatar border/shadow & inline/floating/watermark controls, ATS keyword audits, job/academic application tracking (progress_list/get/log/update/delete, 44 MCP tools), live director studio with trajectory playback/visual stage compare/single-step undo/interactive canvas guidance pins, local-agent bridge (resume & master workbench), and PDF/PNG/Markdown export.
---

# cvkit 专业简历专家 Agent Skill（四轴全场景体系 × 44 工具 × 大简历母库 + 投递追踪 × 出厂级四道闸）

当用户希望**维护个人「大简历母库」、记录口语经历并派生岗位分支、查看人生修改时间线、按目标岗位 JD + 自选模板一键派生简历、追踪和管理「投递记录」（记投了哪家公司/院校、自动推进笔试/面试/Offer 阶段并绑定简历）、从零制作/精修简历、考研/保研/申博/学术 CV 编写、出海欧美/日企双表定制、多栏（1–6 列 + 两端对齐）排版、严格控页、视觉体检或导出 PDF/PNG/MD** 时，调用 `cvkit` MCP Server（`https://notecv.com/api/mcp`）。

- **鉴权方式**：`Authorization: Bearer cvk_...`（可在 `https://notecv.com/account#agent` 或编辑器/母库工作台右侧「本地 Agent」面板自动签发；同一把密钥同时兼容 MCP `/api/mcp` 与全部简历/母库 REST API）。
- **排版语法速查**：编写 CVMD 1.0 源码（含 1–6 列多栏、L/C/R/J 对齐、64 图标短码、插图与水印）前按需阅读 `references/syntax.md`（在线版：`https://notecv.com/docs/cvmd-syntax`）。

---

## 第一步：四轴精准路由（先按需只读 1–2 份 Playbook，再动手写稿）

收到用户需求后，先判定**场景（22 类）+ 特殊人群（8 类）+ 行业（16 类）**，只读取命中的 1–2 份本地手册即可获得行业顶级顾问级规范（切勿把 10 份全读浪费上下文）：

| 场景分组 | 涵盖细分场景 | 必读手册（`references/playbooks/`） |
|---|---|---|
| **校招与实习** | 暑期/日常实习 · 秋招/春招应届 · 管培生/央国企校招 | `01-campus-intern.md` |
| **社招与转型** | 社招 1–5 年 · 资深专家/架构师 5+ 年 · 跨行转岗/转型 | `02-social-career-change.md` |
| **高管/自由/创业** | 总监/VP/CxO · 自由职业/独立顾问 · 创业者/BP 简历 | `03-executive-freelance-founder.md` |
| **国内升学双轨** | 考研复试（导师面，初试分置顶）· 保研夏令营/预推免（严格区分！） | `04-domestic-grad.md` |
| **申博与学术 CV** | 申博/读博申请（申请-考核 & 海外 PhD）· 教职/博后/基金学术 CV（不强压 1 页） | `05-phd-academic-cv.md` |
| **体制与持证专技** | 选调生/公考/事业编 · 央国企/银行 · 医师/律所/CPA/建筑/教师 | `06-public-licensed.md` |
| **创意与一线技工** | 创意设计/影视传媒/游戏美术 · 蓝领技工/技能工匠/生产运维 | `07-creative-bluecollar.md` |
| **出海与国际留学** | 欧美澳外企（ATS Blind · US Letter）· 欧新港澳 · 日企双表 · 海外留学 Master | `08-global-overseas.md` |
| **八大特殊人群叠加** | 大专高职专升本 · 985名校 · 留学生回国 · 退伍军人 · 宝妈空窗重返 · 45+资深 · 跨专业 · 残障友好 | `09-personas-special.md` |
| **行业 KPI 与动词库** | 16 大行业硬核 KPI 指标 · 14 大学科转换矩阵 · 中英文强动词 & 反 AI 废话对照 | `10-industries-majors.md` |

---

## 第二步：出厂级成品四道质量闸（全部通过才可交付！）

每份简历交付前必须逐项验证以下四道闸：

1. **闸 1 · 内容真实与反废话（Content Integrity & Anti-Slop）**：
   - **绝不编造**用户未提供的公司名、院校、论文、执业证或虚假绝对数字；缺少具体量化数据时，保留原事实并用 **`[约 X%]` / `[约 X 人]`** 显性占位并在交付汇报中列出待核实清单。
   - 彻底清除「负责/参与/协助/精通 Office/性格开朗/抗压能力强」等 AI 空话，全部升级为 STAR/XYZ 强动词 + 方法 + 结果表达。
2. **闸 2 · 场景与人群严格对齐（Domain & Persona Fit）**：
   - 考研复试 ≠ 保研 ≠ 申博 ≠ 学术 CV；蓝领技工严禁互联网黑话；欧美外企与海外 PhD/留学严格执行 `atsBlind: true`（隐藏照片、删除年龄/性别/婚姻/政治面貌）与 `paperSize: "letter"`（美加）。
3. **闸 3 · CVMD 1.0 排版与控页精度（Typography & Layout）**：
   - 顶部规范使用 `::: header` + 图标短码；每段教育/工作/实习/项目头部用单行多栏支持 **1–6 列**与 **`L / C / R / J`（左/中/右/两端对齐）**，如 `{44L 32C 24R} **公司** || 职位 || 2023.06 - 至今`。
   - 单页简历目标填充率 **82%–96%**（既不超页溢出，也不底部留白半页）；多页简历与学术 CV 严禁出现只剩 2–3 行的半空尾页与页底孤立小节标题。
4. **闸 4 · 视觉渲染与 ATS 实测闭环（Visual & ATS Gate）**：
   - 大改或控页完成后**必须调用 `resume_inspect({ resumeId })` 查看真实渲染 PNG 与像素高度**（`fits === true`），并调用 `resume_ats_audit({ resumeId })` 复核 ATS 评分与 JD 关键词覆盖率。
   - 若轻微溢出（`< 90px`）用 `resume_style_set` 微调字号（最低 `12px`）、行距（最低 `1.3`）或上下边距；较大溢出（`>= 90px`）用 `resume_patch` 精简低相关描述，再次 `resume_inspect` 直到完美。

---

## 核心工程黄金法则

1. **第一时间把实时观摩导演台链接发给用户，并响应画布交互指导**：几乎全部简历工具均返回 24 小时免登录观摩链接 `liveWatchUrl`（`/live/:id?t=lwt_...`）和编辑器链接 `editorUrl`（`/editor?r=:id`）。创建或定位简历后立刻发给用户，让用户实时看到每步修改轨迹、进行前后视觉对比或直接在画布框选指出问题。
   - **主动推进过程可视化**：进行长耗时分析或连续多步改稿前，可调用 `resume_live_status({ resumeId, phase, label, detail })` 向观摩页广播实时进度条（结束后传 `clear: true` 清除）。
   - **闭环响应用户框选指导**：当任意工具返回 `pendingUserGuidance` 或用户提醒已在观摩页打钉留言时，立即调用 `resume_guidance_list({ resumeId })` 查看局部截图、行号与样式上下文，完成修改后逐条调用 `resume_guidance_resolve({ resumeId, guidanceId, resolutionNote })` 销项。
2. **外科手术式局部修改优先**：修改已有简历时，先 `resume_md_get({ resumeId, withLineNumbers: true })` 拿 `L1:` 行号，再用 `resume_patch` / `resume_insert_block` / `resume_layout_edit` 精准修改，**禁止为改几句话而整文重写**。每次调用写清简洁中文 `summary`。
3. **母库原始母本永不丢失 + 全轨迹留痕**：通过 `item_upsert` / `variant_update` 维护母库时，优先保留 `variantKind: "origin"` 作为原始事实底稿，针对不同岗位派生 `variantKind: "branch"` 新分支；所有母库操作均自动记入 `master_activity`（`actor: "mcp_agent"`），用户可在网页「修改时间线」完整回溯。

---

## 三条标准执行工作流

### 工作流 A：新建 / 精修单份简历
1. **读手册 + 选皮肤**：按四轴路由读 1–2 份 Playbook → `template_list({ query, lang })` 从 **265 套官方旗舰**皮肤选定 `templateId`。
2. **创建并分享实时观摩**：`resume_create({ templateId, title, targetPages, useTemplateSeed: true })` → 立刻给用户发 `liveWatchUrl`。
3. **结构化改稿与精调**：`resume_md_get` → `resume_patch` / `resume_insert_block` / `resume_layout_edit`（支持 1–6 列与 `left/center/right/justify`）→ `resume_style_set`（配色/字号/行距/页边距/纸张/ATS 无照片/正文两端对齐）→ `resume_avatar_set` / `resume_image_insert` / `resume_image_style`。
4. **四道闸验收与交付**：`resume_ats_audit` + `resume_inspect` 确认视觉与指标全部达标 → `resume_export({ resumeId, format: 'pdf' | 'png' | 'md' })` 交付定稿，汇报改写亮点与 `[约 X%]` 待确认清单；若用户同时投递该岗位，顺手调用 `progress_log` 记入投递看板并绑定 `resumeId`。

### 工作流 B：大简历母库维护（1 份人生大简历 → N 份岗位定制简历）
1. **定位或创建母库**：`master_list` 获取 `masterId`；新建多母库用 `master_create`（默认 `plain` 极简纯文档预览，可设置 `headerMd` 个人名片头与任意 265 套默认模板），批量导入用 `master_import_structured`，整库分叉用 `master_clone`。
2. **分块沉淀与多岗位派生分支**：`master_get({ masterId })` 审视全部 9 大分区经历（含 `period` 时间段与 `unified` 通用必带标记）；用 `item_upsert`（`variantKind: "origin" | "branch"`）、`variant_update`、`variant_delete`（受唯一分支保护）、`item_delete` 维护经历与多分支表达；用 `master_update_settings` 更新默认模板/名片头。
3. **大简历预览与时间线复盘**：`master_preview({ masterId, mode: 'primary' | 'all_branches' })` 生成完整个人大简历 Markdown；`master_history({ masterId, order: 'desc' | 'asc' })` 按时间顺序梳理修改轨迹。
4. **按 JD + 自选模板一键派生投递简历**：先 `template_list` 确认 265 套官方旗舰模板之一（不可用 `plain`）→ `resume_select({ masterId, templateId, title, targetJd, targetPages, selections })` 自动继承抬头名片与布局中性纸张参数并建立母库派生谱系 → 立刻发 `liveWatchUrl` → 执行四道闸验收闭环与导出。

### 工作流 C：投递记录与求职/申博进度自动追踪（外部 Agent 边投递/读邮件边记账）
1. **投递即入库 / 同岗位自动推进**：当用户刚完成网申、发完套磁邮件或收到笔试/一面/二面/三面/Offer/拒信通知时，调用 `progress_log({ name, post, status, workLocation, channel, link, mark, resumeId })`；默认 `upsertByCompanyRole: true` 会自动匹配同公司+同岗位已有记录并推进阶段、追加备注（`appendMark: true`），绝不产生重复行；`status` 同时兼容中英文阶段名（如 `Applied` / `OA` / `Round 1` / `Offer` / `Closed`）。
2. **查阅漏斗与状态时间线**：用 `progress_list({ query, status, resumeId })` 拉取全部投递记录与漏斗统计（已投递 / 面试中 / Offer / 流程终止）；用 `progress_get({ progressId })` 查看单条记录的完整状态变更时间线与所投简历链接。
3. **精准修改与清理**：用 `progress_update({ progressId, status, mark, appendMark, resumeId })` 推进阶段或补记面试反馈（阶段变化自动写入时间线）；误录条目用 `progress_delete({ progressId })` 清理。

---

## 44 个 MCP 工具速查

| 分类 | 工具名 | 用途 |
|---|---|---|
| 发现与模板（2） | `template_list`、`snippet_list` | 检索 265 套全行业 6 语种官方旗舰皮肤与 10 种内置 CVMD 1.0 结构化模块 |
| 大简历母库（12） | `master_list`、`master_create`、`master_get`、`master_update_settings`、`master_clone`、`master_preview`、`master_history`、`master_import_structured`、`item_upsert`、`item_delete`、`variant_update`、`variant_delete` | 多母库建库/整库克隆、默认皮肤与名片头设置、9 大分区 + 母本/分支维护、完整大简历预览（主本/全分支）与人生修改时间线查询 |
| 简历生命周期（7） | `resume_list`、`resume_create`、`resume_get`、`resume_select`、`resume_update_meta`、`resume_set_pages`、`resume_delete` | 创建、查询、从母库按 JD 派生建稿（自动继承抬头与中性版面参数）、改名/换肤/控页与删除 |
| 精准编辑与排版（9） | `resume_md_get`、`resume_md_set`、`resume_patch`、`resume_insert_block`、`resume_layout_edit`、`resume_style_set`、`resume_avatar_set`、`resume_image_insert`、`resume_image_style` | 行号读取、局部 Patch、安全插块、1–6 列/表格/两端对齐、样式控页与 `customCss`、头像边框阴影、插图与底层水印 |
| 实时导演台与交互指导（3） | `resume_live_status`、`resume_guidance_list`、`resume_guidance_resolve` | 向 `/live/:id` 推送实时执行状态进度条、拉取用户画布框选截图与指导意见、改完后逐条标记已解决 |
| 体检/分享/历史/交付（6） | `resume_ats_audit`、`resume_share_set`、`resume_versions`、`resume_restore_version`、`resume_inspect`、`resume_export` | ATS 评分与 JD 缺词检测、公开分享、30 版快照回滚、高清 PNG 视觉自查、PDF/PNG/MD 导出 |
| 投递记录追踪（5） | `progress_list`、`progress_get`、`progress_log`、`progress_update`、`progress_delete` | 查询投递漏斗与列表、看状态变更时间线、投递即记账/同岗位自动去重推进阶段、更新备注与关联简历、删除记录 |

---

## 无 MCP 客户端时的 REST API 兜底
同样使用 `Authorization: Bearer cvk_...`：
- 大简历母库：`GET/POST /api/master`、`GET/PATCH/DELETE /api/master/:id`、`POST /api/master/:id/clone`、`GET /api/master/:id/preview`、`GET /api/master/:id/activities`、`POST /api/master/:id/items`、`PATCH/DELETE /api/items/:id`、`POST /api/items/:id/variants`、`PATCH/DELETE /api/variants/:id`
- 投递记录追踪：`GET /api/progress`（支持 `?q=&status=&resumeId=&withSummary=1`）、`GET /api/progress/:id/events`、`POST /api/progress`、`PATCH/DELETE /api/progress/:id`
- 简历与导出：`POST /api/media`（multipart `file` 上传图片至 R2，返回 `/i/<hex12>.<ext>`）、`GET/POST /api/resumes`、`PATCH/DELETE /api/resumes/:id`、`POST /api/resumes/:id/live-token`、`GET /api/live/:id?t=<watchToken>&since=<rev>`、`POST /api/measure`、`POST /api/export`（支持 `templateId: "plain"` 导出大简历）
- 注：`/api/mcp-tokens*`、`/api/bridge/devices`、`/api/bridge/tasks` 与 `/api/admin/*` 仅允许网页登录态 JWT 访问。
