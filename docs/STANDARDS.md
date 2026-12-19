# cvkit 工程规范

## 1. 唯一基线与命名纪律
- 项目正式名称统一为 **`cvkit`**，不再使用 `replica` 或 `v2` 作为品牌名或文档称谓。
- **根目录即主工程**：所有开发统一在 `web/`、`functions/`、`shared/`、`scripts/` 下进行。
- **`legacy/` 只读归档**：旧版代码、历史快照与外部旧仓库（`legacy/archived-repos/`，不提交 git）仅作归档备查，严禁回写。

## 2. 包管理与技术栈
- 统一在仓库根目录使用 **`npm`**（唯一 lockfile：`package-lock.json`），禁止混用 `pnpm` / `yarn`。
- 前端：React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + CodeMirror 6 + Milkdown。
- 后端：Cloudflare Pages Functions + Hono 单体路由 + Drizzle ORM + Zod。
- 测试：Vitest + jsdom + `scripts/gate.mjs` 三道验收门。

## 3. 域名与 Cloudflare 资源规范
- **唯一对外域名**：`https://codecv.zalize.com`（`resume.zalize.com` 已配置 301 重定向，其 D1 数据只读保留不删）。
- **Pages 项目**：`cvkit`（已绑定唯一域名 `https://codecv.zalize.com`；旧 `cv-v2`、`codecv-mcp-do`、`honestcv`、`cv-render` 隧道已全部删除清理）。
- **D1 数据库**：`codecv-db`（所有 schema 变更必须新增 `migrations/*.sql`）。
- **KV 命名空间**：`UPSTASH_KV`。

## 4. MCP / Skill / Agent 契约规范
- 新增简历或母库能力时，优先同步评估是否需要暴露到 `functions/api/_mcp.ts`，确保 Web UI 与 Agent 走同一套数据模型和合成逻辑（`functions/_compose.ts` / `web/src/features/resume/composer.ts`）。
- 所有涉及入参校验的 API 与 MCP tool 统一使用 `zod`。

## 5. 提交与发布前检查
- Commit 遵循 Conventional Commits：`feat(scope):` / `fix(scope):` / `refactor(scope):` / `docs(scope):` / `chore(scope):`。
- 发布前必须通过：
  1. `npm run gate`（含 Vitest 全套与 114 套模板渲染零回归）
  2. `npm run build`
  3. 确认工作区无调试缓存、临时数据库或硬编码密钥。
