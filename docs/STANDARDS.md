# cvkit 工程与设计规范总纲

本文件是 `cvkit` 前后端工程规范、设计系统与接口契约的单一入口。任何新增功能、组件改动或接口演进，开工前须对照对应子规范并遵守自动化门禁（`npm run gate`）。

## 核心基线
- **唯一品牌与线上域名**：`cvkit` / `https://codecv.zalize.com`
- **唯一包管理器**：根目录 `npm`（`package-lock.json`），禁止混用 `pnpm`/`yarn`
- **唯一身份源**：Z Account（`https://account.zalize.com`，Ed25519 JWKS 无状态验签）；核心路径坚持 **免登录本地优先（Local-First）**
- **同构单一事实源**：`shared/mth/`、`shared/compose.ts`、`shared/types.ts`、`shared/schemas.ts`、`shared/zalize-auth/`

## 子规范目录
| 规范 | 文档 | 覆盖范围 |
|---|---|---|
| **01 设计系统** | [docs/standards/01-design-system.md](./standards/01-design-system.md) | Warm Paper Atelier 设计语言、3 层 Token、色彩对比度、字阶、栅格、14 原语与 SVG 图标 |
| **02 前端工程** | [docs/standards/02-frontend-engineering.md](./standards/02-frontend-engineering.md) | 目录边界、History 路由、严格 TS（0 `any`）、Biome、性能预算、`ErrorBoundary` |
| **03 无障碍** | [docs/standards/03-accessibility.md](./standards/03-accessibility.md) | WCAG 2.2 AA 对比度、`:focus-visible`、弹窗焦点陷阱、44px 触控、减弱动效 |
| **04 后端与 API** | [docs/standards/04-backend-api.md](./standards/04-backend-api.md) | RFC 9457 错误信封、错误码字典、全 `camelCase`、100% Zod、`execBatch` 原子写入 |
| **05 可观测与安全** | [docs/standards/05-observability-security.md](./standards/05-observability-security.md) | `X-Request-Id` 透传、`logJson`、`ops_events`、CSP、沙箱渲染、隐私红线 |
| **06 MCP 对齐** | [docs/standards/06-mcp-parity.md](./standards/06-mcp-parity.md) | Web UI ↔ `/api/mcp` 能力、配额、水印、`paper_opts` 与 `isError` 契约 |
| **API 契约** | [docs/api/openapi.yaml](./api/openapi.yaml) | OpenAPI 3.1 全量 REST 接口与错误模型 |
| **架构决策 (ADR)** | [docs/standards/adr/](./standards/adr/) | 重大技术与视觉决策不可变记录 |

## 发布前强制门禁
1. `npm run gate`（esbuild 渲染包 + Biome 静态校验 + `tsc --noEmit` [`noImplicitAny: true`] + Vitest 全套 + 114/114 `verify-render.mjs` 零回归）
2. `npm run build`（主包预算 `index.js <= 90kB`、`EditorPage.js <= 60kB`）
3. `npx wrangler pages functions build --outdir=.cache/functions-bundle`
4. `cd services/renderer && npm run typecheck`
