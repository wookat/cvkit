# cvkit 工程规范

## 1. 唯一基线与命名纪律
- 项目正式名称统一为 **`cvkit`**，不再使用 `replica` 或 `v2` 作为品牌名或文档称谓。
- **根目录即主工程**：所有开发统一在 `web/`、`functions/`、`shared/`、`services/renderer/`、`scripts/` 下进行，不保留历史归档代码在 git 主树内。
- **统一身份源**：一律接入 Z Account（`https://account.zalize.com`），禁止在业务库自建密码表、会话表或前端模拟支付；所有用户表统一以 Z Account `sub`（`TEXT`）作为 `user_id`。
- **免登录优先原则**：核心模板浏览、简历编辑、母库管理与导出路径禁止强制跳转登录；仅在触发云端 AI / 云同步 / 公开分享 / 互动等服务端能力时展示轻量登录引导。

## 2. 包管理与技术栈
- 统一在仓库根目录使用 **`npm`**（唯一 lockfile：`package-lock.json`），禁止混用 `pnpm` / `yarn`。
- 前端：React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + CodeMirror 6 + Milkdown + dnd-kit。
- 后端：Cloudflare Pages Functions + Hono 单体路由 + Drizzle ORM + Zod + `shared/zalize-auth`（零依赖 Web Crypto）。
- 渲染：独立 Worker `services/renderer`（Cloudflare Browser Rendering），严禁将客户端原始 HTML 直接传入无头浏览器。
- 测试：Vitest + jsdom + `scripts/gate.mjs` 三道验收门。

## 3. 域名与 Cloudflare 资源规范
- **唯一对外域名**：`https://codecv.zalize.com`（水印、canonical、文档一律使用该域名）。
- **Pages 项目**：`cvkit`（Service Bindings：`RENDERER -> cvkit-render`、`ZACCOUNT -> zalize-account`）。
- **D1 数据库**：`codecv-db`（所有 schema 变更必须新增 `migrations/*.sql` 并同步 `functions/schema.ts`）。
- **KV 命名空间**：`UPSTASH_KV`。

## 4. 同构共享与 MCP 契约规范
- Markdown 渲染引擎（`shared/mth/`）、简历合成器（`shared/compose.ts`）与 Z Account SDK（`shared/zalize-auth/`）作为前后端唯一事实源，禁止复制双份维护。
- 新增简历或母库能力时同步评估 `functions/api/_mcp.ts`，确保 Web UI 与 Agent 遵守同一套数据模型、会员配额与水印规则。
- 所有外部入参校验统一使用 `zod`。

## 5. 提交与发布前检查
- Commit 遵循 Conventional Commits：`feat(scope):` / `fix(scope):` / `refactor(scope):` / `docs(scope):` / `chore(scope):`。
- 发布前必须通过：
  1. `npm run gate`（含 Vitest 全套与 114 套模板渲染零回归）
  2. `npm run build` 与 `npx wrangler pages functions build --outdir=.cache/functions-bundle`
  3. `cd services/renderer && npm run typecheck`
  4. 确认工作区无调试缓存、临时数据库或硬编码密钥。
