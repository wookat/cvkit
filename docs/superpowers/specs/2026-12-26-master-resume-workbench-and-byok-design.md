# cvkit「大简历母库工作台」、三端 Agent 全链路对齐与自接模型（BYOK）设计方案

> **日期**：2026-12-26  
> **状态**：已通过独立技术审阅（Builder Check），全部数据边界与安全策略已收口，待用户最终确认进入实施计划  
> **适用仓库**：`cvkit`（Cloudflare Pages + D1 + Upstash KV + R2 + `cvkit-render`）

---

## 1. 背景、意图与核心目标

### 1.1 用户痛点与核心意图
求职者在整个职业与学业周期中，面对不同岗位（大厂研发、算法、科研申博、实习、社招等）往往需要反复翻找旧简历、手动复制删改、重调排版，耗时极长且容易漏掉重要成果。

本次升级的目标是把 `cvkit` 从“单份简历编辑器”彻底进化为**「1 份个人人生大简历母库 → N 份岗位定制派生简历」**的 AI 原生简历创作工作台：
- 用户像维护个人档案一样，把全部学习经历、成绩、实习、工作、科研、项目、奖项、技能沉淀在分块管理的**经历复用母库（大简历）**中（支持多母库，通常一人一库）；
- 随时可像读一份完整文档一样**预览与下载自己的大简历**（默认采用极简无模板纯文档版式，也支持任选 160 套模板中的任意一套作为默认模板），并通过**按时间顺序的修改历史（人生时间线）**回顾每一次经历沉淀与改写；
- 同一段经历可保留详尽甚至口语化的**原始母本**，再按岗位需要派生多套专业化表达分支，基础信息与通用块只维护一份；
- 随时通过**口语 AI 补充**一句话/一段话录入新经历，并结合目标 **JD + 自选模板**由 AI 一键生成高度贴合的岗位简历（微调即投），成品里改得好的段落还能**反向回存**为母库新分支；
- **三种操作方式能力 100% 对齐**：用户既可以纯手动操作，也可以直接在网页内用强大的**云端网页 Agent**操作（且支持用户自接自己的大模型 BYOK），也可以通过 **MCP v3 / Bridge** 让本地 Agent 操作同一份母库。

### 1.2 核心目标（Goals）
- **G1 · 高辨识度入口与母子谱系可视化**：顶栏将「经历复用母库」提升为一级主入口；「我的简历」页顶部新增醒目的大简历母库枢纽卡片（一键预览、口语补充、按 JD 派生、进入管理）；简历列表展示派生来源母库与 JD 关联。
- **G2 · 大简历数据模型与本地/云端同步升级**：扩展 9 大标准经历分区（补齐 `work` 全职工作与 `research` 科研学术），增加母库个人名片头 `header_md`、默认模板 `default_template_id`、默认排版参数、经历时间段 `period` 与通用标记 `unified`、版本角色 `kind: 'origin' | 'branch'` 以及按时间顺序的母库变更历史表 `master_activity`；全量兼容访客本地存储（`localStore`）与登录后幂等上云（`sync.ts`）。
- **G3 · Figma Studio UI3 风格「大简历工作台」**：重构 `/master` 页面为三态一体工作台（`分块与分支` / `大简历预览` / `修改时间线` + 宽屏分屏并排），配备常驻「口语 AI 补充」条、极简无模板纯文档皮肤 `style_plain.css`、完整大简历 PDF/PNG/MD 下载、可自选 160 套模板的 JD 定制抽屉、以及「从成品简历一键回存母库」闭环。
- **G4 · 三端能力统一对齐（Manual / Web Agent / Local MCP Agent）**：抽取统一服务端领域层 `functions/api/_masterService.ts`，让手动 REST API、进驻母库工作台的**网页云端 Agent**、编辑器 Agent 与 **MCP v3（`/api/mcp`）**共享同一业务与权限逻辑，并自动记录操作来源（`user | web_agent | mcp_agent`）到时间线。
- **G5 · 用户自接模型（BYOK）**：支持用户在浏览器端配置任意 OpenAI-Compatible 模型（含主流预设与自定义 Base URL + API Key + Model ID），一键测试连通性；Key 仅存本地浏览器、经 HTTPS 请求头透传服务端并做严格公网 SSRF 防御，走 BYOK 时免扣站内 AI 积分。

### 1.3 非目标与反目标（Non-Goals / Anti-Goals）
- **非目标**：
  - 不做 Git 式整库多分支三方 Merge 冲突解决（多套完全平行的大简历通过「复制母库 / 新建母库」满足）；
  - 不在服务端 D1 数据库托管/加密存储用户的第三方 API Key（一期严格采用本地浏览器存储 + 请求头透传方案）；
  - 不内置浏览器 Web Speech 麦克风听写功能、不放宽 `public/_headers` 的 `Permissions-Policy: microphone=()` 安全头（用户口语录入直接打字、粘贴或使用系统/手机自带语音输入法即可）；
  - 不改变现有 160 套模板画布渲染像素与 `CVMD 1.0` 解析语法。
- **反目标（绝不可发生）**：
  - 绝不破坏 `cvkit` 的**免登录本地可用**原则（访客模式下分块管理、大简历预览、本地下载、时间线、以及配合 BYOK 的 AI 功能均可流畅使用）；
  - 绝不在任何 UI 外壳或 CSS 中引入 `shadow-*` / `box-shadow` / `!important` / 硬编码 `mm` 单位（严守 `designSystem.test.ts` 与 `templateAssets.test.ts` 门禁）；
  - 绝不在公共面向普通用户的文案文件（`Landing.tsx`、`index.html`、`brand.ts`、`i18n.tsx`）中写入 `designSystem.test.ts` 禁止的开发者协议术语；
  - 绝不在服务端日志、错误响应或 `ops_events` 中泄露用户 BYOK API Key；
  - 绝不通过 BYOK `baseUrl` 允许 SSRF 探测内网 IP、Cloudflare 元数据地址或重定向绕过。

---

## 2. 架构选型与权衡（Approaches）

### 2.1 分支与派生模型（已选定 **路线 A**）
- **路线 A（采用）· 两级轻量分支模型**：
  - 母库内每条经历含 1 份「原始母本（`origin`）」+ 0..N 份「岗位表达分支（`branch`）」；个人名片头 `header_md` 与标记 `unified=1` 的条目作为通用统一块只维护一份；每次按 JD + 模板生成的投递简历记录 `master_id` 与选用的 `item_id / variant_id`，形成清晰的“1 母库 → N 派生简历”谱系，并支持一键复制整个母库为新母库。
  - **取舍**：零合并冲突心智，完全向下兼容既有 `master_resume / resume_item / item_variant / resume_selection` 表与旧版 MCP 工具；对极少数跨完全无关赛道需要两套完整独立大简历的用户，用「复制母库」即可满足。
- *路线 B（淘汰）· Git 式整库 Branch 树*：维护整库多分支与跨分支同步/合并对普通求职者心智负担过重，修改一次教育或联系方式容易在不同分支间失步。

### 2.2 母库工作台 UI 架构（已选定 **路线 A**）
- **路线 A（采用）· Figma Studio UI3 三态一体工作台 + 可呼出右侧 Agent 坞**：
  - 顶栏提升为一级入口；「我的简历」页顶部展示组件紫语义的大简历枢纽卡；`/master` 重构为高密度扁平工作室，支持 `分块与分支`、`大简历预览`、`修改时间线` 三视图切换（桌面宽屏支持分块与预览并排），顶部常驻口语补充输入条，右侧可随时展开与编辑器同源体验的流式「网页 Agent / 本地 Agent」双引擎坞。
  - **取舍**：比抽屉补丁工程量更大，但能真正体现“个人大简历工作台”的产品核心定位，且与编辑器保持同一套设计语言。
- *路线 B（淘汰）· 沿用旧卡片页 + 弹窗抽屉补丁*：预览、历史和 Agent 被压在窄抽屉里，体验割裂，无法撑起高频核心工作流。

### 2.3 用户自接模型 BYOK 架构（已选定 **策略 A**）
- **策略 A（采用）· 本地浏览器安全存储 + 请求头透传服务端代理**：
  - 配置保存在用户浏览器 `localStorage['cvkit:byok:v1']`，请求时通过专用请求头透传至 Cloudflare Worker，Worker 校验 `https://` 公网域名（禁止裸 IP/内网/重定向）后代发 OpenAI-Compatible 请求；走 BYOK 不扣平台积分。
  - **取舍**：换设备需重新填入 Key，但换来零服务端密钥泄露风险、零托管合规负担、访客免登录即可接自己的模型，且无需额外 KMS 密钥轮换设施。
- *策略 B（淘汰）· 服务端加密入库*：需引入主加密密钥管理与轮换，增加安全攻击面，不作为一期方案。

---

## 3. 详细技术契约

### 3.1 数据库迁移与前后端共享类型契约

#### A. D1 迁移：`migrations/0028_master_workbench.sql`
严格向后兼容既有数据，全部新增列提供安全默认值：

```sql
-- 0028: 大简历母库工作台（默认模板、个人名片头、经历时间段/通用标记、版本分支角色与人生修改时间线）

ALTER TABLE master_resume ADD COLUMN default_template_id TEXT NOT NULL DEFAULT 'plain';
ALTER TABLE master_resume ADD COLUMN header_md TEXT NOT NULL DEFAULT '';
ALTER TABLE master_resume ADD COLUMN default_paper_opts_json TEXT NOT NULL DEFAULT '{}';

ALTER TABLE resume_item ADD COLUMN period TEXT NOT NULL DEFAULT '';
ALTER TABLE resume_item ADD COLUMN unified INTEGER NOT NULL DEFAULT 0;

ALTER TABLE item_variant ADD COLUMN kind TEXT NOT NULL DEFAULT 'branch';
ALTER TABLE item_variant ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0;

-- 历史存量条目的首个版本回填为 'origin'，updated_at 回填为 created_at
UPDATE item_variant
SET updated_at = created_at
WHERE updated_at = 0;

UPDATE item_variant
SET kind = 'origin'
WHERE id IN (
  SELECT v.id
  FROM item_variant v
  WHERE v.rowid = (
    SELECT MIN(v2.rowid) FROM item_variant v2 WHERE v2.item_id = v.item_id
  )
);

-- 为简历表新增显式血缘来源字段，避免历史从模板库创建的独立简历被误判为「母库派生」
ALTER TABLE resume ADD COLUMN origin_kind TEXT NOT NULL DEFAULT 'standalone';

UPDATE resume
SET origin_kind = 'master_derived'
WHERE master_id IS NOT NULL
  AND (
    target_jd != ''
    OR EXISTS (SELECT 1 FROM resume_selection rs WHERE rs.resume_id = resume.id)
  );

CREATE TABLE IF NOT EXISTS master_activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  master_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT 'user',
  action TEXT NOT NULL,
  target_item_id TEXT,
  target_variant_id TEXT,
  target_resume_id TEXT,
  summary TEXT NOT NULL DEFAULT '',
  detail_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_master_activity_master
  ON master_activity(master_id, created_at DESC);
```

> **同步要求**：同步更新 `functions/schema.ts`（`masterResume`、`resumeItem`、`itemVariant` 新增列与新表 `masterActivity`），并在 `migrations/README.md` 登记 `0028`。

#### B. 经历分区枚举与共享类型（`shared/schemas.ts`、`shared/types.ts`、`shared/compose.ts`）
1. **`SECTION_KEYS` 扩充为 9 类**（严格兼容原有 7 类，新增 `work` 与 `research`）：
   ```ts
   export const SECTION_KEYS = [
     'education',   // 教育背景与成绩
     'work',        // 工作经历
     'internship',  // 实习经历
     'research',    // 科研与学术
     'project',     // 项目经历
     'award',       // 荣誉奖项
     'skill',       // 专业技能
     'selfeval',    // 个人总结
     'other',       // 其他经历
   ] as const
   ```
2. **新增/扩展类型（`shared/types.ts`）**：
   - `MasterTemplateId`: `'plain' | string`（`'plain'` 代表内置极简无模板纯文档样式，或任意 160 套皮肤 ID）。
   - `MasterSummary` 新增：`defaultTemplateId: string`（默认 `'plain'`）、`headerMd: string`、`defaultPaperOptsJson?: string`、`itemCount?: number`、`variantCount?: number`、`derivedResumeCount?: number`。
   - `MasterItem` 新增：`period: string`、`unified: boolean`（SQLite `0/1` 在 API 与 repo 层统一映射为 `boolean`）。
   - `ItemVariant` 新增：`kind: 'origin' | 'branch'`、`updatedAt: number`。
   - `MasterActivityActor = 'user' | 'web_agent' | 'mcp_agent'`。
   - `MasterActivityAction = 'create_master' | 'clone_master' | 'update_settings' | 'add_item' | 'update_item' | 'delete_item' | 'add_variant' | 'update_variant' | 'delete_variant' | 'derive_variant' | 'notes_ingest' | 'import_file' | 'generate_resume' | 'save_from_resume'`。
   - `MasterActivityItem`：`{ id, masterId, actor, action, targetItemId?, targetVariantId?, targetResumeId?, summary, detail?: Record<string, unknown>, createdAt }`。
   - `MasterBundle` 扩展为 `{ master?: MasterSummary, items: MasterItem[], variantsByItem: Record<string, ItemVariant[]>, derivedResumes?: Array<{ id: string; title: string; templateId: string; targetJd?: string; updatedAt: number }> }`（向后兼容只读 `items` / `variantsByItem` 的旧调用方）。
   - `ResumeSummary` / `LocalResume` 新增 `originKind?: 'standalone' | 'master_derived'`（默认 `'standalone'`）：
     - **独立简历创建修复（关键决策）**：`EditorPage.tsx` 从模板中心新建独立简历时，**不再**自动写入 `masterId: initMasterId`（保持 `masterId = null, originKind = 'standalone'`），仅当通过 JD 派生、`resume_select`、母库 Agent 或在编辑器左侧 `MasterLibrary` 勾选母库条目时，才绑定 `masterId` 并将 `originKind` 置为 `'master_derived'`；
     - `derivedResumeCount`、`derivedResumes` 与「我的简历」血缘筛选/徽章严格以 `originKind === 'master_derived' && Boolean(masterId)` 判定。
   - `ByokConfig`：`{ enabled: boolean; preset: ByokPresetId; baseUrl: string; apiKey: string; model: string; label?: string }`。

#### C. 访客本地存储与上云同步（`web/src/core/localStore.ts`、`web/src/core/repo.ts`、`web/src/core/sync.ts`）
- `LocalMaster` 增加 `defaultTemplateId`（默认 `'plain'`）、`headerMd`（默认 `''`）、`defaultPaperOptsJson`（默认 `'{}'`）。
- `LocalItem` 增加 `period`（默认 `''`）、`unified`（默认 `false`）；`LocalVariant` 增加 `kind`（默认 `'origin'` 首个 / `'branch'` 后续）、`updatedAt`。
- `GuestStoreData` 增加 `masterActivities?: LocalMasterActivity[]`（每个母库保留最近 200 条，旧备份 JSON 缺失此字段时默认 `[]`，确保老备份导入无损兼容）。
- `localStore` 所有母库写操作自动记录本地 `masterActivities`；`sync.ts` 上云同步时同步母库 `defaultTemplateId`、`headerMd`、条目的 `period`/`unified`、版本的 `kind`（不回传旧本地 activity 噪音或可选批量迁移，此处由实施者选最简幂等方案：同步 `master` 设置 + `items` + `variants` 后在云端自动记一条 `import_file`/`sync` 活动摘要）。

---

### 3.2 「极简无模板」纯文档大简历版式与全库合成引擎

#### A. 内置纯文档样式 `public/css/style_plain.css`
- **定位**：满足“大简历默认是一份不带模板、极简清晰、方便通览一生经历与下载的档案文档”。
- **样式约束**：
  - 严格遵守 `templateAssets.test.ts`：**零 `!important`、零 `mm` 单位**；
  - 纯白纸底、高对比深灰正文字体（`Noto Sans SC` + `Inter`）、极简顶部姓名与联系信息区、清晰的 `1px` 分节下划线、优雅的多栏与列表间距、对多页长文档友好（不做单页强装饰边框）；
  - 放在 `public/css/style_plain.css`，自动随 `services/renderer/scripts/stage-assets.mjs` 同步至 `services/renderer/.assets/css/style_plain.css`。
- **模板校验规则（`functions/api/_ctx.ts` 与 `shared/compose.ts`）**：
  - `isValidTemplateId(id)` 保持仅校验 160 套简历正式模板（不破坏任何模板目录计数或社区筛选）；
  - 新增 `isValidMasterTemplateId(id)`：`id === 'plain' || isValidTemplateId(id)`；
  - `POST /api/export` 与 `POST /api/measure` 允许 `templateId === 'plain'`（用于大简历 PDF/PNG 导出与测量），而 `resume_create / jdGenerate` 仍使用 160 套正式模板（若母库 `defaultTemplateId === 'plain'`，JD 定制面板默认预选一套清爽默认模板如 `fg_26_cn_tech_senior` 并允许用户从 160 套中自由切换）。

#### B. 大简历 Markdown 合成函数（`shared/compose.ts`）
新增 `composeMasterResumeMd(opts)`：
```ts
export function composeMasterResumeMd(opts: {
  masterName: string
  headerMd?: string
  items: Array<{
    id: string
    section: string
    title: string
    period?: string
    unified?: boolean
    sort?: number
  }>
  variantsByItem: Record<string, Array<{
    id: string
    label: string
    kind?: 'origin' | 'branch'
    contentMd: string
  }>>
  mode: 'primary' | 'all_branches'
  selectedVariantByItem?: Record<string, string>
}): string
```
- **顶部名片头**：若 `headerMd` 非空，包裹或规范化为 `::: header\n...\n:::`；若为空，则生成 `# ${masterName}` 作为纯文档标题。
- **分区顺序**：固定按 `SECTION_KEYS` 自然顺序输出（跳过空分区）。
- **条目标题与时间段**：若 `period` 非空且正文首行未自带 `||` / `:::`，自动生成标准 CVMD 1.0 单行多栏 `{72L 28R} **${title}** || ${period}`，使预览和导出排版瞬间整齐专业。
- **双预览模式**：
  - `primary`（默认阅读版）：每条经历优先取用户选定分支 → 否则优先取标记 `origin` 的母本（若无则取第一条），呈现一份干净可读的个人完整“大简历”。
  - `all_branches`（全分支盘点版）：每条经历依次列出全部表达分支（以加粗小标签如 **`[原始母本]`**、**`[后端高并发版]`** 分隔），一眼盘点同一段经历的所有写法。

---

### 3.3 统一服务端母库领域层（`functions/api/_masterService.ts`）

所有手动 REST API、网页云端 Agent 工具、以及本地 MCP v3 工具**必须**通过 `_masterService.ts` 操作母库（遵循 `docs/standards/06-mcp-parity.md` 单一服务层原则），确保权限校验、D1 原子写入与 `master_activity` 历史记录 100% 一致。

核心服务原语（每个写原语均接收 `actor: MasterActivityActor`）：
1. `listMastersWithStats(db, userId)`：返回全部母库及其统计数（`itemCount / variantCount / derivedResumeCount`）。
2. `getMasterFullBundle(db, userId, masterId)`：校验归属后返回 `{ master, items, variantsByItem, derivedResumes }`。
3. `createMaster(db, userId, params, actor)` / `updateMasterSettings(db, userId, masterId, patch, actor)` / `deleteMaster(db, userId, masterId)`。
4. `cloneMaster(db, userId, masterId, newName, actor)`：原子复制母库设置、全部条目与全部表达分支（用于平行多赛道场景），并记一条 `clone_master` 时间线。
5. `upsertMasterItem(db, userId, params, actor)` / `deleteMasterItem(db, userId, itemId, actor)`。
6. `createVariant` / `updateVariant` / `deleteVariant(db, userId, params, actor)`（禁止删除条目的最后一个版本，避免出现空壳条目）。
7. `listMasterActivities(db, userId, masterId, { order, actorFilter, limit, beforeId })`：查询人生修改时间线。
8. `ingestSpokenNotes(env, db, userId, masterId, { notes, mode, targetItemId?, dryRun }, actor, byok?)`：
   - 调用 LLM 将用户一段口语/碎念拆解为结构化经历（支持单条或多条，自动判断 `section`、`title`、`period`、是否应归入已有条目作为新分支、生成专业 STAR/XYZ 要点，严守“不编造数字，缺指标用 `[约 X%]` 占位”）；
   - `dryRun: true` 返回待确认预览草稿；`dryRun: false`（或确认提交）一次性原子入库，并在保留用户原始口语为「原始口语（`origin`）」与生成「专业表达版（`branch`）」之间支持切换，记 `notes_ingest` 时间线。
9. `deriveItemVariant(env, db, userId, itemId, { sourceVariantId?, targetRole, styleHint, label, dryRun }, actor, byok?)`：
   - 基于该经历的原始母本（或指定源版本），按目标岗位/风格（如「后端高并发」「架构管理」「英文版」「一页精简」）由 AI 派生专业表达分支；`dryRun: true` 预览，`dryRun: false` 直接落库并记 `derive_variant`。
10. `generateResumeFromMaster(env, c, userId, masterId, { jd, templateId, title?, targetPages?, includeUnified? }, actor, byok?)`：
    - 从 `ai.ts` 中的 `genResume` 抽离并升级为**两层结构**：
      - **纯合成层 `synthesizeTailoredResumeFromPool(env, pool, opts, byok?)`**：无 D1 依赖，供云端母库与访客/未同步 `local_*` 母库共用；
      - **云端落库层 `generateResumeFromMaster(...)`**：自动继承 `master.headerMd` 作为简历头部、优先保留 `unified=1` 条目、按 JD 挑选并改写条目与分支、校验 `templateId` 为用户所选模板（不再硬编码）；**版式参数继承策略（关键决策）**：仅从 `master.default_paper_opts_json` 继承版式中性偏好（`paperSize`、`atsBlind`、`justify`）写入新简历 `resume_extra (paper_opts)`，避免 `plain` 纯文档的字号/配色/边距覆盖 160 套精选模板的视觉设计；校验简历配额后原子写入 `resume`（`origin_kind = 'master_derived'`）+ `resume_selection` + `master_activity`（`generate_resume`），并返回 `resumeId / title / editorUrl / liveWatchUrl`（`resume_select` 同样同步遵循上述 `origin_kind` 与中性参数继承规则）。
    - 同理，`ingestSpokenNotes` 与 `deriveItemVariant` 也拆为**纯 LLM 合成函数** + **D1 持久化包装函数**，实现云端母库与本地 `local_*` 母库 100% 同源复用。
11. `recordMasterActivity(d1, entry)`：写入 `master_activity`，`detail_json` 截断单字段不超过 4KB，防止 D1 行膨胀。

---

### 3.4 三端操作能力对齐矩阵（REST / 网页云端 Agent / 本地 MCP v3）

#### A. REST API 路由扩展（`functions/api/_routes/master.ts` + `ai.ts`）

> **双模架构（关键决策，彻底贯通免登录访客与未同步 `local_*` 母库）**：
> - 所有 D1 持久化母库 CRUD 位于鉴权闸之后（`/api/master/*`）；
> - 所有母库 AI 合成与流式 Agent 路由均以双模注册在 `functions/api/[[route]].ts` 鉴权闸之前（`registerPublicAiRoutes`），统一经 `guardAiOptional`（支持访客每日免费体验 / 登录额度 / BYOK 免扣积分）：
>   - **云端母库（已登录 + 非 `local_*` ID）**：服务端直接读写 D1 并写 `master_activity`；
>   - **访客或未同步 `local_m_*` 母库**：前端传入轻量母库快照（`snapshot`），服务端执行纯 LLM 合成后回传结构化结果或 `master_mutation`（含 `create_local_resume`），由前端原子写入 `localStore`（生成的本地简历走 `/editor?r=local_r_...`，不依赖云端 `liveWatchUrl`）。

| 方法与路径 | 用途 | 鉴权 / BYOK |
|---|---|---|
| `GET /api/master` | 列出全部云端母库（含条目/分支/派生简历统计与设置） | JWT / `cvk_*` |
| `POST /api/master` | 创建云端母库（支持 `name / defaultTemplateId / headerMd / defaultPaperOptsJson`） | JWT / `cvk_*` |
| `PATCH /api/master/:id` | 更新云端母库名称、默认模板、个人名片头与默认排版参数 | JWT / `cvk_*` |
| `POST /api/master/:id/clone` | 复制整库为新云端母库 | JWT / `cvk_*` |
| `GET /api/master/:id/bundle` | 获取云端母库全量条目、多分支与已派生简历清单 | JWT / `cvk_*` |
| `GET /api/master/:id/preview` | 获取大简历合成 Markdown、生效模板与统计 | JWT / `cvk_*` |
| `GET /api/master/:id/activities` | 获取按时间顺序的母库修改历史（`order=desc\|asc`, `actor`, `limit`） | JWT / `cvk_*` |
| `POST /api/ai/master/ingest-notes` | 口语碎念 AI 结构化拆解 / 一键入库（支持云端 `masterId` 或本地 `snapshot`） | 双模免登录 + BYOK |
| `POST /api/ai/master/derive-variant` | 基于某条经历母本 AI 派生新岗位表达分支（支持云端 `itemId` 或本地 `itemSnapshot`） | 双模免登录 + BYOK |
| `POST /api/ai/master/jd-tailor` | 按 JD 选品 / 单份成稿 / 差距分析（支持云端 `masterId` 落库或本地 `snapshot` 返回本地成稿载荷） | 双模免登录 + BYOK |
| `POST /api/agent/master-chat` | **母库专属网页云端 Agent**（SSE 流式思考 + 多步工具调用；云端直写 D1，本地通过 `master_mutation` 写 `localStore`） | 双模免登录 + BYOK |
| `POST /api/ai/test-byok` | 校验并测试用户 BYOK 模型连通性（最小 `max_tokens: 8` 探活） | 公开（按 IP 限频） |

> 注：保留既有 `/api/jd/select`、`/api/jd/generate`、`/api/jd/batch`、`/api/jd/gap`、`/api/master/import`、`/api/master/chat` 路由完全向后兼容，并全部接入 BYOK 透传与 `_masterService.ts`。

#### B. 网页云端 Agent（母库专属工作坞 + 编辑器同步增强）
- **母库专属流式 Agent（`functions/api/_masterAgent.ts`）**：
  - 复用与编辑器 `AiAgentPanel` 完全一致的 SSE 事件协议（新增 `master_mutation` 事件通知前端无刷刷新母库数据、预览与时间线，且对访客本地母库直接应用本地 mutation）；
  - 配备 **12 项母库与模板工具**：
    1. `master_get_snapshot`（读取当前母库全部条目、分支与已派生简历）
    2. `master_update_settings`（修改母库名、个人名片头 `headerMd`、默认模板 `defaultTemplateId` 与默认排版参数 `defaultPaperOptsJson`）
    3. `master_add_item`（新增分块经历，支持同时建原始母本 + 专业分支）
    4. `master_update_item`（更新条目标题、分区、时间段 `period`、`unified` 标记）
    5. `master_delete_item`（删除条目）
    6. `master_add_variant` / `master_update_variant` / `master_delete_variant`（增改删某条经历的表达分支）
    7. `master_derive_variant`（把口语/原始母本按目标岗位改写派生出专业表达分支）
    8. `master_get_history`（读取人生修改时间线，用于按时间段总结或排查最近更新）
    9. `search_templates`（检索 160 套简历模板）
    10. `master_generate_resume`（结合母库 + JD + 所选 `templateId` + `targetPages` 一键生成定制简历，直接返回可点击跳转的 `editorUrl` 与 `liveWatchUrl`！）
- **编辑器内网页 Agent（`functions/api/_agent.ts`）同步增强**：
  - 在原有 `get_master_library`、`save_to_master` 基础上，新增 `master_list`、`master_derive_variant`（支持把当前简历里改得好的经历直接存成母库已有条目的新分支）与 `master_get_history`，并支持 `masterId` 显式指定。

#### C. 本地 Agent MCP v3 与 Bridge 全链路对齐（`functions/api/_mcp.ts` + `bridge.ts` + `cvkit-bridge.mjs` + 双份 `SKILL.md`）
1. **MCP v3 工具扩展**：保持现有 5 个母库工具（`master_list`、`master_get`、`master_import_structured`、`item_upsert`、`variant_update`）与 `resume_select` 100% 向后兼容，新增与扩展：
   - `item_upsert` 与 `master_import_structured` 增加可选字段 `period`、`unified`、`variantKind`；
   - 新增 **7 个母库 MCP 工具**（总计 39 工具）：
     1. `master_create`（创建新母库，可选 `defaultTemplateId`、`headerMd`、`defaultPaperOptsJson`）
     2. `master_update_settings`（更新母库名、默认模板、个人名片头与默认排版参数）
     3. `master_clone`（复制整库为新母库）
     4. `master_preview`（合成大简历完整 CVMD，支持 `mode: 'primary' | 'all_branches'`，并返回导出参数）
     5. `master_history`（按时间顺序读取母库修改历史，支持正/倒序与操作方筛选）
     6. `item_delete`（删除母库条目并记录历史）
     7. `variant_delete`（删除经历分支，保护最后一条）
2. **本地 Agent Bridge 母库派单对齐（关键决策）**：
   - `functions/api/_routes/bridge.ts`：`CreateTaskSchema.context` 扩展可选字段 `targetKind: z.enum(['resume', 'master']).optional()`、`masterId: z.string().max(128).optional()`、`masterName: z.string().max(120).optional()`（存入既有 `context_json`，零表结构破坏，完全兼容旧客户端）；
   - `packages/cvkit-bridge/bin/cvkit-bridge.mjs`：`buildAgentPrompt()` 检测 `ctx.targetKind === 'master'` 时，生成面向大简历母库的 MCP 指导提示词（指示本机 Agent 调用 `master_get` / `item_upsert` / `variant_update` / `master_history` / `resume_select` 等工具）；
   - `/master` 工作台右侧「本地 Agent」Tab：在线设备可直接一键派发母库任务并轮询 `/api/master/:id/bundle` + `/api/master/:id/activities` 实时同步改动；离线或访客本地母库时无缝降级为「一键复制母库 MCP 提示词 + 一句话安装接入」。
3. **双份 Skill 同步**：同步更新 `.agents/skills/cvkit/SKILL.md` 与 `public/skills/cvkit/SKILL.md`（新增「工作流 B：大简历母库全周期维护、口语入库、多分支派生与时间线回顾」），确保双份完全一致。

---

### 3.5 全站 UI / UX 重构与视觉设计规格

严格遵循 `docs/standards/01-design-system.md`（Figma Studio UI3：**严格零阴影**、1px 极细边线、2–3 阶中性色块层级、品牌电光蓝 `--action-primary-bg` 主 CTA、**组件紫 `--comp-fg` / `--comp-soft`** 标识母库可复用模块、浅色/深色均满足 WCAG 2.2 AA）。

#### A. 全站导航与「我的简历」显眼入口
1. **顶栏导航（`web/src/App.tsx`）**：
   - 桌面端一级 Tab 由 3 项升级为 4 项：`模板中心` | `我的简历` | **`经历复用母库`**（带 `layers` 图标）| `投递记录`；「发现」下拉保留「社区面经 / 精选示例」。
   - 移动端（`<1024px`）底部 56px 导航栏调整为 5 格等宽 Tab（`模板 / 简历 / 母库 / 投递 / 更多`，每格宽 ≥ 72px、高 ≥ 48px，满足触控热区标准）。
2. **「我的简历」页（`web/src/features/resume/ResumeList.tsx`）**：
   - 在页头正下方、简历列表上方放置一块扁平零阴影、高辨识度的 **「经历复用母库 · 个人大简历」主枢纽条**：
     ```text
     +----------------------------------------------------------------------------------+
     | [紫标·母库] 我的大简历（默认模板：极简纯文档）   12 条经历 · 23 个分支 · 派生 4 份简历 |
     | 一处维护全部经历与多版本写法，随时预览下载，结合 JD 一键派生投递简历                    |
     |                                                                                  |
     | [进入大简历母库 →]   [预览与下载]   [口语记一笔]   [按 JD 派生新简历]               |
     +----------------------------------------------------------------------------------+
     ```
   - 若有多个母库，枢纽条左侧提供轻量下拉快速切换当前关注的母库；点击「预览与下载」直接跳 `/master?tab=preview`，点击「口语记一笔」直接跳 `/master?capture=1`，点击「按 JD 派生新简历」直接跳 `/master?jd=1`。
   - 下方「我的简历」列表/网格中，凡是 `masterId` 非空的简历显示组件紫徽章（如 `母库：我的大简历`），并支持在筛选栏按「全部 / 母库派生 / 独立简历」一键过滤。

#### B. 新版「大简历母库工作台」（重构 `web/src/features/master/MasterManagerPage.tsx`）
去掉原先占满首屏的静态新增表单，升级为无阴影高密度三态工作台：

```text
+------------------------------------------------------------------------------------------------+
| [母库选择 ▾] [新建/复制/设置 ⋯] | [ 分块与分支 | 大简历预览 | 修改时间线 ] [分屏] | [默认模板 ▾] [下载 ▾] [按 JD 派生] [AI Agent] |
+------------------------------------------------------------------------------------------------+
| ✦ 口语补充一条新经历：直接输入或粘贴一段大白话（如“去年暑假在腾讯做了推荐召回优化，延迟降了30%…”）  [AI 整理入库] [+ 手动添加] |
+----------------------------------------------------------------------+-------------------------+
| (视图 1: 分块与分支 / 或 宽屏左栏)                                     | (右侧可折叠 AI Agent 坞)  |
| ▸ [通用] 个人名片头（姓名 / 联系方式 / 求职意向） [展开编辑]            | [云端 Agent | 本地 Agent] |
| [全部 12] [教育 2] [工作 1] [实习 2] [科研 2] [项目 3] [技能 1] ...     | 模型：[DeepSeek ▾ | BYOK] |
|                                                                      |                         |
| ┌─ 科研与学术 · 2024.09 - 2025.06 · [通用必带] ─────────────────────┐ | 对话流：                 |
| │ 多模态检索增强框架（顶会一作）           [AI 派生分支] [编辑]       │ | “把我的腾讯实习改写一版  |
| │ 分支：[原始母本*] [算法岗突出实验版] [工程落地版]                   │ | 偏高并发架构的分支，再  |
| │ 摘要：提出分层索引结构，在百万级数据集上召回率提升 14.2%…            │ | 按这份 JD 用极简模板生  |
| └──────────────────────────────────────────────────────────────────┘ | 成一页简历”              |
|                                                                      | ▸ 已完成 3 步操作        |
| (视图 2: 大简历预览 — 完整 PreviewPane 点阵画板，支持切主本/全分支     |   ✓ 读取大简历母库       |
|  & 实时切换极简无模板/160套皮肤 & 导出 PDF/PNG/MD)                     |   ✓ 派生「高并发架构版」  |
|                                                                      |   ✓ 生成定制简历 [去编辑] |
| (视图 3: 修改时间线 — 按月/正倒序回顾一生经历改动与来源筛选)             | [输入指令，Enter 发送…]   |
+----------------------------------------------------------------------+-------------------------+
```

关键细节：
1. **口语 AI 补充条**：
   - 专注零门槛大白话录入：支持随时打字、粘贴一大段口语碎念或通过用户自带的系统/手机语音输入法直接口述输入（保持 `public/_headers` 中 `microphone=()` 最严安全头不变）；
   - 点击「AI 整理入库」先出结构化预览确认卡：显示识别出的模块、标题、时间段、建议生成的专业 STAR 要点，以及一个开关**「同时保留原始口语作为母本」**（默认开启），也可切换“追加为某条已有经历的新分支”，点击「确认入库」即刻落库并写入时间线。
2. **经历卡片与多分支编辑 Drawer**：
   - 每条经历清晰标出**「原始母本（origin）」**与各个**「岗位表达分支（branch）」**；
   - 卡片与 Drawer 内均提供**「AI 派生新分支」**快捷入口（输入目标岗位或点预设标签：`前端大厂 / 后端高并发 / 算法科研 / 架构管理 / 一页精简 / 英文专业版`，立即基于母本生成专业改写分支并可微调保存）；
   - 支持在卡片上切换「通用必带（`unified`）」开关（如教育背景、基础技能），以及编辑起止时间 `period`。
3. **大简历完整预览与下载**：
   - 直接复用 `PreviewPane` 组件的只读画板模式（零闪烁 CSS 缓存 + 点阵背景 + 缩放），完整展示整个母库；
   - 顶部轻量控制条：
     - **版式选择器**：默认「极简无模板（`plain`）」，点击打开可视化的 **模板选择弹窗（支持搜索/标签筛选全部 160 套模板）**，可临时试看，也可一键「设为该母库默认模板」；
     - **版面设置 Popover**：紧凑调整并保存当前母库的 `defaultPaperOptsJson`（纸张规格 A4/US Letter、正文字号、行距、无照片模式 `atsBlind`、正文两端对齐）；
     - **分支展示模式**：`主本阅读版`（干净的个人大简历） / `全分支盘点版`（显示每段经历的所有表达分支）；
     - **下载菜单**：导出高清 **PDF** / **PNG**（走 `useResumeExport` 云端渲染或浏览器矢量打印兜底）与 **Markdown（`.md`）**；
   - 桌面宽屏（`>= 1280px`）支持开启「编辑 + 预览分屏」，左侧改完分支右侧大简历实时更新。
4. **人生修改时间线视图**：
   - 支持切换排序：`最新优先` / `时间正序（回顾成长轨迹）`；
   - 支持按操作方筛选：`全部` / `手动编辑` / `网页 Agent` / `本地 Agent`；
   - 按 `YYYY 年 MM 月` 分组呈现时间轴，每条记录带精确时间、操作方徽章、动作标签（新增经历 / 口语入库 / 派生分支 / 修改表述 / 生成简历）、一句话摘要，点击可展开改前/改后详情或跳转对应条目/派生简历。
5. **按 JD 派生简历抽屉（重构 `JdTailorPanel.tsx`）**：
   - **彻底移除硬编码模板**：增加直观的**「选择目标简历模板」**卡片（默认继承母库的 `defaultTemplateId`；若母库设为 `plain` 则默认预选 `fg_26_cn_tech_senior`，点击可打开与模板库一致的搜索选择器从 160 套模板中任选）；
   - 展示母库内标记为 `通用必带` 的条数，支持选目标页数（自适应 / 1 页 / 2 页），生成成功后可一键打开编辑器或实时观摩页，并在时间线留痕。
6. **编辑器联动增强（`EditorPage.tsx` + `MasterLibrary.tsx`）**：
   - 编辑器左侧「母库组件」面板顶部新增**母库切换下拉** + 「管理大简历母库」直达链接；
   - 编辑器在「填表模式」每个经历块菜单及「源码/画布」选中浮层中，新增**「回存到母库」**弹窗（选择目标母库、选择「新建条目」或「作为已有条目的新表达分支」、填分支名后一键回存并记录 `save_from_resume` 历史）。

---

### 3.6 用户自接模型（BYOK）详细技术与安全契约

#### A. 前端存储与预设（`web/src/core/byok.ts`）
- 存储键：`localStorage['cvkit:byok:v1']`，类型 `ByokConfig`；提供 `loadByokConfig()`、`saveByokConfig()`、`clearByokConfig()`、`buildByokHeaders()`。
- 内置快捷预设（仅预填常用官方 OpenAI-Compatible Base URL 与示例 Model ID，用户可自由覆盖）：
  - `openai`：`https://api.openai.com/v1`（如 `gpt-4o` / `gpt-4.1-mini`）
  - `deepseek`：`https://api.deepseek.com/v1`（如 `deepseek-chat` / `deepseek-reasoner`）
  - `openrouter`：`https://openrouter.ai/api/v1`（如 `anthropic/claude-sonnet-4`）
  - `gemini`：`https://generativelanguage.googleapis.com/v1beta/openai`（如 `gemini-2.5-flash`）
  - `siliconflow`：`https://api.siliconflow.cn/v1`
  - `custom`：任意合规 HTTPS OpenAI-Compatible 端点。
- 透传请求头（仅在 `enabled && baseUrl && apiKey && model` 时附带）：
  - `X-CVKit-LLM-Base-URL`
  - `X-CVKit-LLM-API-Key`
  - `X-CVKit-LLM-Model`
- UI 入口：
  1. `AccountPage.tsx` 新增「我的自定义模型（BYOK）」独立卡片（免登录也能在本地配置，登录用户同样可用），含预设选择、Base URL、API Key（密码框+显隐切换）、Model ID、**「测试连通性」**、**「启用/停用」**与**「清除本地密钥」**；
  2. `AiAgentPanel.tsx` 与母库 Agent 面板的模型选择器中直接展示当前激活的 BYOK 模型（如 `⚡ 自接：deepseek-chat`）与「配置我的模型」快捷弹窗，无需跳离工作台。

#### B. 服务端解析、SSRF 硬防御与计费豁免（`functions/_llm.ts`、`functions/api/_ctx.ts`）
1. **`extractByokOverride(req: Request)`**：
   - 解析上述三个请求头；若均为空返回 `null`（走平台默认模型）；若部分缺失或格式非法返回明确的 `400 validation_error`。
2. **`validateByokBaseUrl(raw: string)`（严格防 SSRF）**：
   - 解析 `new URL(raw)`：
     - 协议**必须**为 `https:`；
     - 禁止 `url.username` 或 `url.password`；
     - 限制 `url.port` 仅为空或 `443`（防内网非标端口探测）；
     - 拒绝所有裸 IPv4（`/^\d+\.\d+\.\d+\.\d+$/`）、IPv6（含 `[` 或 `:`）、`localhost`、`*.localhost`、`*.local`、`*.internal`、`*.arpa`、以及无点号单段主机名；
     - 自动剥离末尾 `/chat/completions` 与尾部 `/`，总长度 ≤ 256。
   - **禁止重定向绕过**：当请求使用 BYOK override 时，`fetchFn` 必须设置 `redirect: 'manual'`；若上游返回 `3xx`，直接拒绝并返回清晰错误（“自定义 API 地址不允许跳转重定向，请填写最终的 HTTPS 接口地址”）。
3. **日志零泄露**：`logAiFail`、结构化 HTTP 日志、`ops_events` 与任何错误响应体严禁包含 `apiKey` 或 `authorization` 头内容。
4. **计费与守卫（`guardAi` / `guardAiOptional`）**：
   - 在 `guardAi` 与 `guardAiOptional` 中先解析 BYOK；
   - 若请求携带合法 BYOK：
     - 即使服务端未配置 `LLM_API_KEY` 也可直接放行；
     - 执行防滥用基础速率限制（每分钟最多 30 次），**不消耗站内 AI 积分，也不扣减访客每日 5 次额度**；
     - 返回 `usingByok: true` 供 `callLlm` / `callLlmStream` 直接使用该覆写配置，并跳过失败退积分逻辑。

---

## 4. 路由与 URL 状态契约

为支持从「我的简历」枢纽卡片直达特定动作，扩展 `web/src/core/router.ts` 中 `/master` 路由的查询参数解析（全部可选，无参数默认打开分块视图）：
- `/master`：默认进入分块与分支视图
- `/master?tab=preview`：直接打开「大简历预览」视图
- `/master?tab=history`：直接打开「修改时间线」视图
- `/master?capture=1`：自动聚焦顶部「口语 AI 补充」输入框
- `/master?jd=1`：自动打开「按 JD 派生简历」抽屉
- `/master?ai=1`：自动展开右侧「网页 AI Agent」工作坞
- `/master?m=<masterId>`：定位切换到指定母库

---

## 5. 分期交付里程碑与验证门禁

本设计作为单一权威蓝图，按 3 个可独立验证、每步均可直接上线的里程碑依次推进：

| 里程碑 | 核心交付范围 | 必过验证标准 |
|---|---|---|
| **M1 · 底座、显眼入口与大简历工作台核心** | `0028` D1 迁移 + `schema.ts` + `SECTION_KEYS` 9 分区 + `localStore`/`sync` 升级 + `_masterService.ts` + `style_plain.css` + `composeMasterResumeMd` + 顶栏一级入口 + 「我的简历」枢纽卡与血缘标记 + `/master` 三态工作台（分块/分支、大简历预览与 PDF/PNG/MD 下载、默认模板设定、修改时间线、口语 AI 补充、AI 派生分支、自选 160 套模板按 JD 派生）+ 编辑器母库切换与成品回存母库 | `migrations/0028` 迁移测试；`composeMasterResumeMd`、`localStore`、`sync`、`_masterService`、REST 路由单测全绿；`npm run gate`（typecheck + biome + vitest + vite build + `designSystem.test.ts` + `templateAssets.test.ts`）全绿 |
| **M2 · 三端 Agent 全面对齐（Web Agent + MCP v3 + Bridge + Skill）** | 母库专属流式云端 Agent（`/api/agent/master-chat` + 12 工具 + 访客本地母库 mutation 同步）+ 工作台右侧「云端 Agent / 本地 Agent」双引擎坞（含 `bridge.ts` + `cvkit-bridge.mjs` 母库派单支持与实时刷新）+ 编辑器 Agent 补齐母库读写派生工具 + MCP v3 补齐 7 项母库工具并复用 `_masterService.ts` + 双份 `SKILL.md` 同步更新 | `agent.test.ts`、`bridge.test.ts`、`mcp_v3.test.ts` 新增母库 Agent、Bridge 与 MCP 完整用例；跨租户 404/隔离测试；双份 `SKILL.md` 一致性测试；`npm run gate` 全绿 |
| **M3 · 自接模型（BYOK）与全站体验精修** | `byok.ts` 本地存储与预设 + `validateByokBaseUrl` SSRF 硬防御 + `POST /api/ai/test-byok` + 全站 AI/Agent 接口 BYOK 透传与免扣积分 + 账号页与 Agent 面板模型配置 UI + 移动端 5-Tab/响应式/暗色模式细节验收 | `_llm.test.ts` 新增 BYOK 合法 URL、内网/IP/重定向拦截、零密钥日志泄露、免扣积分测试；端到端人工/自动化视觉检查浅色与深色模式；`npm run gate` 全绿 |

---

## 6. 留给实施者的边界（Left to the Builder）

以下细节无需反复回问用户，由实施者在编写计划和代码时按项目既有规范直接落定：
- 具体的组件文件拆分粒度（如将新版 `MasterManagerPage` 拆分为 `MasterHeaderBar.tsx`、`MasterSpokenCapture.tsx`、`MasterPreviewPane.tsx`、`MasterTimelinePane.tsx`、`MasterAgentDock.tsx`、`TemplatePickerDialog.tsx`、`SaveToMasterDialog.tsx`、`ByokSettingsModal.tsx` 等子组件）；
- `i18n.tsx` 中对应中/英文词条的命名键与双语翻译（确保不含 `designSystem.test.ts` 禁止词）；
- 现有 `BuilderChat.tsx`（`/builder` 访谈建库）继续保留作为“从零深度访谈建库”入口，并在 `/master` 中作为辅助入口保留兼容；
- `master_activity` 详情展示的微交互样式与时间线分页加载步长（建议默认 30 条 + 加载更多）。
