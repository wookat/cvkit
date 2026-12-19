# 05 · 可观测性与安全基线规范

## 1. 全链路 Request ID 与结构化日志
- `functions/api/[[route]].ts` 最外层中间件读取或生成 `X-Request-Id`（`req_<uuid>`），写入上下文变量与响应头 `X-Request-Id`。
- 统一使用 `logJson(level, event, fields)` 输出单行 JSON 日志（包含 `ts`、`level`、`event`、`requestId`、`method`、`path`、`status`、`durationMs`、`userId`），与 `services/renderer` 格式保持一致。
- 调用 `RENDERER` Service Binding 时必须透传 `X-Request-Id`，实现主站与无头渲染 Worker 跨进程日志关联。
- 未捕获 `5xx` 异常在 `app.onError` 中经 `safeWaitUntil` 异步写入 D1 `ops_events`，对外仅返回脱敏 RFC 9457 `internal_error`。

## 2. 安全边界与输入清洗
- **服务端渲染单一安全源**：客户端禁止提交原始 HTML 给渲染器；所有 PDF/PNG/SSR 页面均由 `renderPaper` 经 `markdownToHTML({ xss: true })` 生成，并由禁用 JS、同源静态白名单且 `workers_dev: false` 的 `cvkit-render` 渲染。
- **参数白名单**：`/t/:id`、`/r/:id`、`/api/thumb/:tpl` 与全部 `templateId` 入参严格校验 `TPL_SET`；`/r/:id` 皮肤链接须满足 `/^\/css\/style_[A-Za-z0-9_-]+\.css$/`。
- **防泄漏**：严禁在任何 HTTP 响应中输出 `Error.stack`、SQL 原文或 `__render_err`；SSR 异常统一返回脱敏 `500` + `x-content-type-options: nosniff`。
- **CSP 与缓存策略**：
  - 静态页面遵循 `public/_headers` CSP（`script-src 'self'`、`font-src 'self' data:`、`frame-ancestors 'none'`、`object-src 'none'`），前端打印弹窗禁止写入 inline `<script>`。
  - 公开分享 `/r/:id` 使用 `PUBLIC_RESUME_CSP` 允许正文内嵌 `https:` 图片；所有鉴权 `/api/*` 默认下发 `Cache-Control: no-store`。

## 3. 隐私与密钥红线
- 日志禁止打印 JWT、MCP 明文 `cvk_*` 令牌、用户简历正文或 `LLM_API_KEY`。
- 所有密钥通过 Cloudflare Pages Secrets 注入，仓库内禁止提交任何真实密钥或 `.dev.vars`。
