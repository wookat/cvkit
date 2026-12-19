# 04 · 后端工程与 REST API 契约规范

## 1. 路由组织与单一事实源
- `functions/api/[[route]].ts` 仅保留全局中间件（`X-Request-Id`、鉴权闸、`Cache-Control: no-store`、统一 `onError`）与 7 个内部领域模块挂载（`functions/api/_routes/*.ts`，下划线前缀防止 Pages 文件路由误暴露）。
- 共享权限/查询逻辑集中于 `functions/api/_ctx.ts`；外部入参 Schema 集中于 `shared/schemas.ts`。

## 2. 100% Zod 校验与字段白名单
- **所有 `POST` / `PUT` / `PATCH` 路由必须通过 `shared/schemas.ts` 中的 Zod Schema 校验**，严禁 `await c.req.json() as any` 手工拆解。
- 枚举字段（如 `section`、`status`）、模板 ID（`TPL_SET` 白名单）、URL（仅允许空串或 `https?://`）与 `resume_extra`（仅允许 `photo <= 512_000` 字符、`paper_opts <= 4_096` 字节、`share_on in ['0','1']`）必须在服务端强制收口。

## 3. 统一 `camelCase` JSON 命名
- 对外 API 响应与请求体 **100% 使用 `camelCase`**（如 `updatedAt`、`createdAt`、`contentMd`、`companyName`、`authorName`），SQL 层列别名负责将 D1 的 `snake_case` 映射为标准 `camelCase`。

## 4. RFC 9457 Problem Details 统一错误信封
所有 4xx / 5xx 错误由 `functions/api/_errors.ts` 的 `problem()` 生成，响应头 `Content-Type: application/problem+json; charset=utf-8`：
```json
{
  "type": "https://codecv.zalize.com/errors/validation_error",
  "title": "请求参数无效",
  "status": 400,
  "code": "validation_error",
  "detail": "templateId 不在有效模板列表中",
  "requestId": "req_...",
  "errors": [{ "field": "templateId", "message": "invalid templateId" }]
}
```

### 标准错误码注册表
| HTTP | `code` | 场景 |
|---|---|---|
| `400` | `validation_error` | Zod 校验或业务入参非法 |
| `401` | `unauthorized` | 缺少/失效的 Z Account JWT 或 MCP 令牌 |
| `403` | `forbidden` / `quota_exceeded` | RBAC 权限不足、跨租户越权或简历/AI 额度触顶 |
| `404` | `not_found` | 资源不存在或不属于当前用户 |
| `429` | `rate_limited` | 超过频控窗口 |
| `502` | `llm_upstream_error` / `render_failed` | 上游 LLM 或 `cvkit-render` 异常（绝不透出内部详情） |
| `503` | `llm_not_configured` | 未配置 `LLM_API_KEY` |
| `504` | `timeout` | 上游超时 |
| `500` | `internal_error` | 未预期服务端错误（详情仅写结构化日志与 `ops_events`） |

## 5. 数据一致性与诚实状态码
- 多行/多表写入（如 `POST /api/master/import`、`genResume`、selections/extras 替换）必须使用 `execBatch()` 保证原子提交。
- `PATCH` / `DELETE` 操作受影响行数为 `0` 时必须返回 `404 not_found`，不得静默返回 `200 { ok: true }`。
- D1 `IN (...)` 绑定参数必须经 `chunkIds(..., 90)` 分片，遵守单查询 `<= 100` 参数上限。
