# Agent-Native cvkit v3 设计规范（MCP v3 + Agent Skill + REST API + Live Watch）

> 状态：已批准（Approach A — Cloudflare Pages + D1 原生实时活动流）
> 日期：2026-12-24

## 1. 目标
让任意支持 MCP / Skill / HTTP API 的 AI Agent（Antigravity、Codex CLI、Claude Code、Cursor 等）都能作为一等公民操作 cvkit：
1. **端到端简历创作与精修**：选模板、从零建简历或从大简历母库按 JD 拼装、精准局部 Patch、安全插入多栏/表格/经历块、调整列对齐/排版字号/配色、上传并拖拽定位头像与正文图片、版本回滚、视觉 PNG 控页自查、导出 PDF/PNG/Markdown。
2. **统一 `cvk_*` 个人 API Key 认证**：同一把 `cvk_*` 令牌同时解锁 `/api/mcp` 与全部业务 REST API（`/api/resumes/*`、`/api/master/*`、`/api/export`、`/api/measure` 等）；严格限制 `/api/mcp-tokens*` 与 `/api/admin/*` 仅允许网页登录的 Z Account JWT，防止密钥自繁殖或越权。
3. **零登录实时观摩页面（`/live/:id?t=<watchToken>`）+ 编辑器内热同步**：
   - 每个 MCP 写/读/查操作自动返回稳定的 24 小时签发只读链接 `liveWatchUrl` 与编辑器接管链接 `editorUrl`。
   - 用户点击 `liveWatchUrl` 即可在浏览器零登录实时观看 Agent 修改简历：A4 画布自动更新、刚改动的行触发电光蓝高亮脉冲、右侧可折叠时间线展示 Agent 每一步操作轨迹，并支持一键「进入编辑器接管」或导出 PDF/PNG。
   - 若用户已经在 `/editor?r=<id>` 打开同一份云端简历，编辑器也会按可见性低频轮询并在无本地未保存脏改动时平滑热同步 Agent 的修改。

## 2. D1 数据模型与实时同步架构（Approach A）
新增迁移 `migrations/0025_agent_live_activity.sql`：
- `resume_activity (id AUTOINCREMENT, resume_id, actor, action, summary, changed_lines_json, created_at)` + 索引 `(resume_id, id DESC)`，单份简历仅保留最近 50 条操作轨迹。
- 复用 `UPSTASH_KV` 签发稳定 24 小时只读 Watch Token：
  - `livewatch:<lwt_token>` -> `{"resumeId","userId"}`（TTL 86400s）
  - `livewatch_ref:<resumeId>` -> `<lwt_token>`（TTL 86400s，同份简历 24h 内复用同一链接）
- 轻量轮询接口 `GET /api/live/:id?t=<token>&since=<rev>&u=<updatedAt>`：
  - 支持免登录有效 `watchToken` 或已登录简历所有者（JWT / `cvk_*`）。
  - 版本未变化时短路返回 `{ changed: false, rev, updatedAt }`（约 45 字节，零正文传输）；有变化时返回完整简历快照、`opts`、`photo` 与最近 30 条 `activities`。

## 3. MCP Server v3（27 工具全景）
- 发现与素材：`template_list`、`snippet_list`
- 大简历母库：`master_list`、`master_get`、`master_import_structured`、`item_upsert`、`variant_update`
- 简历生命周期：`resume_list`、`resume_create`、`resume_get`、`resume_select`、`resume_update_meta`、`resume_set_pages`、`resume_delete`
- 精准正文/排版/媒体编辑：`resume_md_get`、`resume_md_set`、`resume_patch`、`resume_insert_block`、`resume_layout_edit`、`resume_style_set`、`resume_avatar_set`、`resume_image_insert`
- 分享/历史/自查/导出：`resume_share_set`、`resume_versions`、`resume_restore_version`、`resume_inspect`、`resume_export`

## 4. 跨客户端 Agent Skill 分发与账户接入中心
- 仓库 `.agents/skills/cvkit/SKILL.md` + `references/syntax.md` 与静态托管 `public/skills/cvkit/*` 保持单一事实源同步。
- `/account` 页面提供面向 Antigravity、Codex CLI、Claude Code、Cursor 与 REST `curl` 的一键配置复制与 Skill 安装脚本。
