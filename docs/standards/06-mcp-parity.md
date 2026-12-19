# 06 · Web UI 与 MCP Server（`/api/mcp`）对齐规范

## 1. 单一服务层原则
`functions/api/_mcp.ts` 与 REST 路由共同复用 `functions/api/_ctx.ts` 与 `shared/schemas.ts`（`own*By`、`validateOwnedSelections`、`loadMasterBundle`、`isValidTemplateId`、`parsePaperOptsJson`、`enforceResumeQuota`、`isPaidTier`），禁止在 MCP 内复制权限或数据逻辑。

## 2. 能力与权益对齐矩阵
| 维度 | Web REST API | MCP (`/api/mcp`) |
|---|---|---|
| 身份源 | Z Account Ed25519 JWT | Z Account JWT 或个人 `cvk_*` 长期令牌（SHA-256 存 `mcp_tokens`） |
| 会员配额 | `enforceResumeQuota`（Free 3 / Pro 20 / Max ∞） | `resume_select` 执行完全一致配额 |
| 水印规则 | Free 导出带轻水印，Pro/Max 无水印 | `resume_inspect`（自查无水印）；`resume_export` 严格按会员等级加水印 |
| 排版参数继承 | Web 保存 `paper_opts` + `photo` 到 `resume_extra` | `resume_inspect` / `resume_export` 自动继承并清洗 `paper_opts` + `photo` |
| 模板白名单 | `isValidTemplateId(templateId)` | `resume_select` / `resume_inspect` / `resume_export` 同等校验 |
| 失败语义 | RFC 9457 `application/problem+json` | 工具失败统一返回 `{ isError: true, content: [{ type: 'text', text: JSON.stringify({ code, detail }) }] }` |
| 跨租户隔离 | 非本人资源返回 `404 not_found` | 非本人 `masterId`/`resumeId`/`itemId` 显式返回 `isError: true` + `not_found` |
