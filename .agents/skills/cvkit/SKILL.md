---
name: cvkit
description: Create, edit, layout, visually inspect, live-watch, ATS-audit, and export professional A4/US Letter resumes via cvkit MCP v3 (/api/mcp) or REST API (/api/*) using a cvk_* token. Supports 160 templates, CVMD 1.0 Markdown, Cloudflare R2 /i/ image hosting, master resume libraries, surgical line/text patching, multi-column & table alignment, avatar border/shadow & inline/floating/watermark image controls, ATS keyword audits (29 MCP tools), real-time browser live-watch links, local-agent bridge, and PDF/PNG/Markdown export.
---

# cvkit Agent Skill（CVMD 1.0 · 29 工具通用编排规范）

当用户希望**从零制作简历、修改已有简历、按目标岗位 JD 定制简历、微调多栏/表格排版、控页适配（如严格 1 页 / 2 页）、替换头像与调节边框/阴影、插入正文插图或底层水印、实时观摩修改过程或导出 PDF/PNG/MD** 时，使用 `cvkit` MCP Server（`https://codecv.zalize.com/api/mcp`）。

- **鉴权方式**：`Authorization: Bearer cvk_...`（用户在 `https://codecv.zalize.com/account#agent` 一键签发；同一把密钥同时兼容 MCP `/api/mcp` 与全部简历业务 REST API `/api/resumes/*`、`/api/master/*`、`/api/media`、`/api/export`、`/api/measure`）。
- **详细语法与排版参考**：编辑正文、编写 CVMD 1.0 多栏或设置插图/水印前，按需阅读 `references/syntax.md`（网页版完整指南与 64 别名图标速查墙见 `https://codecv.zalize.com/docs/cvmd-syntax`）。

---

## 核心黄金法则（必读）

1. **第一时间把实时观摩链接交给用户**：
   - `resume_get` 以及全部简历写/查/导出工具（`resume_create` / `resume_select` / `resume_patch` / `resume_insert_block` / `resume_layout_edit` / `resume_style_set` / `resume_avatar_set` / `resume_image_insert` / `resume_image_style` / `resume_inspect` / `resume_export` 等）都会返回结构化 JSON，包含稳定的 24 小时免登录只读链接 `liveWatchUrl`（`/live/:id?t=lwt_...`）和编辑器接管链接 `editorUrl`（`/editor?r=:id`）；仅 `resume_md_get` 为节省 Token 直接返回纯 CVMD 1.0 Markdown（或带 `L1:` 行号）文本。
   - **创建或定位到目标简历后，立刻把 `liveWatchUrl` 发给用户**——用户无需登录即可在浏览器打开该链接，实时看到你的每一次修改、蓝光定位改动行与右侧操作轨迹，随时可点「进入编辑器接管」亲自微调。
2. **局部修改优先用 `resume_patch` / `resume_insert_block` / `resume_layout_edit`**：
   - 先调用 `resume_md_get({ resumeId, withLineNumbers: true })` 获取带 `L1:` 行号的原文。
   - **禁止为了改一两句话而整文重写**（既浪费 Token 又容易丢失模板的 `::: header` / `::: cols` / `==高亮==` 结构）；仅在整份简历从零重写时使用 `resume_md_set`。
   - 每次修改请写清简洁中文 `summary`（如 `"量化字节跳动实习业绩指标"`），该摘要会实时显示在用户的实时观摩时间线上。
3. **每次大改或控页后必须跑视觉自查闭环（`resume_inspect`）**：
   - 调用 `resume_inspect({ resumeId })` 获取无水印高清 PNG 与真实 A4 / US Letter 指标（`pageCount`、`contentHeightPx`、`overflowPx`、`fits`）。
   - 若用户要求严格 1 页（或 N 页）而 `fits === false`：
     - 轻微溢出（`< 90px`）：先用 `resume_style_set` 微调字号（最低不低于 `12px`）、行距（最低不低于 `1.3`）或上下页边距（`marginY`）。
     - 较大溢出（`>= 90px`）：用 `resume_patch` 精简低相关描述或删减冗余条目，再次 `resume_inspect` 直至 `fits === true` 且留白均衡。
4. **所有写操作自动留档可回滚**：
   - 每次改写正文前服务端自动存进 `resume_version`（保留最近 30 版）；若改坏可随时用 `resume_versions` + `resume_restore_version` 秒级回滚。

---

## 两条标准工作流

### 工作流 A：快速新建 / 修改单份简历（无需母库）
1. **选皮肤**：调用 `template_list({ query })` 从 **160 套**中英文全行业皮肤中挑选合适 `templateId`（如中文前端常用 `22`、旗舰英文 `fg_01_ivy_classic` / `fg_02_silicon_mono`、带头像模板可搜 `头像`）。
2. **创建简历**：调用 `resume_create({ templateId, title, targetPages, useTemplateSeed: true })`（或直接传入完整 CVMD 1.0 `contentMd`），**立刻向用户提供 `liveWatchUrl` 以便实时观摩**。
3. **结构化编辑**：
   - 读取行号：`resume_md_get({ resumeId, withLineNumbers: true })`
   - 精准改文：`resume_patch({ resumeId, edits: [...], summary })`
   - 插入新经历/多栏/表格/分割线：先 `snippet_list()` 查内置模块，再用 `resume_insert_block({ resumeId, snippetId, afterLine, summary })`
   - 调整单行 `||` / 块级 `::: cols` 多栏列宽对齐或 GFM 表格对齐：`resume_layout_edit({ resumeId, line, action, ... })`
   - 调整配色/字号/行距/字距/段距/模块距/页边距/纸张/ATS 无照片模式：`resume_style_set`
   - 设置/移动头像及边框阴影：`resume_avatar_set`（传入 Base64 data URL 会自动转存 R2 短链 `/i/<hex12>.<ext>`）
   - 插入正文插图并调控对齐/浮动/底层水印：`resume_image_insert` + **`resume_image_style`**
4. **视觉自查与导出**：
   - `resume_inspect({ resumeId })` 确认视觉美观与 `fits === true`
   - `resume_export({ resumeId, format: 'pdf' | 'png' | 'md', filename })` 导出定稿（`md` 导出会自动将 `/i/<key>` 展开为绝对 URL），并返回最终页数、`liveWatchUrl` 与 `editorUrl`（如需公开分享再调 `resume_share_set({ resumeId, enabled: true })`）。

### 工作流 B：维护大简历母库并按 JD 批量定制
1. 调用 `master_list` 获取 `masterId`；如尚未建库且用户给了旧简历，用 `master_import_structured` 一次性按 `section`（`education` / `internship` / `project` / `award` / `skill` / `selfeval` / `other`）与多版本 `variants` 结构化入库。
2. 调用 `master_get({ masterId })` 浏览全部经历与写法版本；必要时用 `item_upsert` / `variant_update` 为目标岗位补充定制写法。
3. 调用 `resume_select({ masterId, templateId, title, targetJd, targetPages, selections })` 拼装成稿并落库，向用户展示 `liveWatchUrl`。
4. 进入视觉自查与局部精修循环（`resume_inspect` -> `resume_patch` / `resume_style_set` -> `resume_inspect`）直至达标后 `resume_export`。

---

## 29 个 MCP 工具速查

| 分类 | 工具名 | 用途 |
|---|---|---|
| 发现与模板（2） | `template_list`、`snippet_list` | 检索 160 套全行业皮肤模板与 10 种内置 CVMD 1.0 结构化模块 |
| 大简历母库（5） | `master_list`、`master_get`、`master_import_structured`、`item_upsert`、`variant_update` | 维护跨岗位经历母库与多版本写法 |
| 简历生命周期（7） | `resume_list`、`resume_create`、`resume_get`、`resume_select`、`resume_update_meta`、`resume_set_pages`、`resume_delete` | 创建、查询、按 JD 拼装、改名/换肤/控页与删除 |
| 精准编辑与排版（9） | `resume_md_get`、`resume_md_set`、`resume_patch`、`resume_insert_block`、`resume_layout_edit`、`resume_style_set`、`resume_avatar_set`、`resume_image_insert`、`resume_image_style` | 带行号读取、外科手术 Patch、安全插块、多栏/表格编辑、全量样式、头像边框阴影、正文插图与底层水印调控 |
| 体检/分享/历史/交付（6） | `resume_ats_audit`、`resume_share_set`、`resume_versions`、`resume_restore_version`、`resume_inspect`、`resume_export` | ATS 评分与 JD 缺词检测、公开链接、30 版快照回滚、PNG 视觉自查、PDF/PNG/MD 导出 |

---

## 无 MCP 客户端时的 REST API 兜底
若运行环境仅支持 HTTP 请求（如脚本/CI），同样使用 `Authorization: Bearer cvk_...`：
- `POST /api/media`（multipart `file` 上传 PNG/JPEG/WebP/GIF 至 R2，返回 `{ path: "/i/<hex12>.<ext>" }`）
- `GET /api/resumes` / `POST /api/resumes` / `PATCH /api/resumes/:id` / `DELETE /api/resumes/:id`
- `POST /api/resumes/:id/live-token`（签发 24h 实时观摩链接）
- `GET /api/live/:id?t=<watchToken>&since=<rev>`（免登录轻量轮询）
- `POST /api/measure`（测量页数与溢出像素）
- `POST /api/export`（导出 PDF / PNG 二进制）
- 注：令牌管理 `/api/mcp-tokens*` 与管理后台 `/api/admin/*` 严格限制仅允许网页登录 JWT，不可用 `cvk_*` 访问。
