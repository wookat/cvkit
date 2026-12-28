# 06 · Web UI、Open REST API 与 MCP v3（`/api/mcp`）对齐规范

## 1. 单一服务层原则
`functions/api/_mcp.ts` 与 REST 路由共同复用 `functions/api/_ctx.ts`、`functions/api/_live.ts`、`functions/api/_mcpPatch.ts` 与 `shared/schemas.ts`（`own*By`、`validateOwnedSelections`、`loadMasterBundle`、`isValidTemplateId`、`parsePaperOptsJson`、`enforceResumeQuota`、`isPaidTier`、`snapshotResumeVersion`、`recordResumeActivity`、`getOrCreateLiveWatchToken`），禁止在 MCP 内复制权限、快照或数据逻辑。

## 2. 能力与权益对齐矩阵
| 维度 | Web / Open REST API | MCP v3 (`/api/mcp`) |
|---|---|---|
| 身份源 | Z Account Ed25519 JWT 或个人 `cvk_*` API 密钥（`/api/mcp-tokens*` 与 `/api/admin/*` 严格限 JWT） | Z Account JWT 或个人 `cvk_*` 长期令牌（SHA-256 存 `mcp_tokens`） |
| 会员配额 | `enforceResumeQuota`（Free 3 / Pro 20 / Max ∞） | `resume_create` 与 `resume_select` 执行完全一致配额 |
| 水印规则 | Free 导出带轻水印，Pro/Max 无水印（`/api/export` 支持 `cvk_*`） | `resume_inspect`（自查无水印）；`resume_export`（PDF/PNG 严格按会员等级加水印，MD 纯文本） |
| 排版与媒体继承 | Web 保存 `paper_opts` + `photo` 到 `resume_extra` | `resume_style_set` / `resume_avatar_set` / `resume_inspect` / `resume_export` 统一清洗并继承 |
| 结构化布局编辑 | 画布复用的 `insertSnippets.ts` / `canvasLayoutEdit.ts` / `imageMarkdown.ts` | `snippet_list` / `resume_insert_block` / `resume_layout_edit` / `resume_image_insert` 直接复用同一模块 |
| 版本快照与实时观摩 | `PATCH /resumes/:id` 自动存 30 版快照 + 写 `resume_activity` + `POST /resumes/:id/live-token` | 全部正文/排版/样式/头像修改自动存快照、写活动流并返回稳定 24h `liveWatchUrl` 与 `editorUrl` |
| 投递记录追踪 | `GET/POST/PATCH/DELETE /api/progress*` + `GET /api/progress/:id/events`（复用 `_progressService.ts`） | `progress_list` / `progress_get` / `progress_log`（支持同公司+岗位智能去重推进）/ `progress_update` / `progress_delete` |
| 失败语义 | RFC 9457 `application/problem+json` | 工具失败统一返回 `{ isError: true, content: [{ type: 'text', text: JSON.stringify({ code, detail }) }] }` |
| 跨租户隔离 | 非本人资源返回 `404 not_found`；`/api/live/:id` 严格校验 `watchToken` 绑定 `resumeId` 或本人身份 | 非本人 `masterId`/`resumeId`/`itemId` 显式返回 `isError: true` + `not_found` |
