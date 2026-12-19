# CodeCV v2 工程规范

本文档约定本仓库后续开发的统一规范。

## 1. 唯一主线与归档原则
- **唯一开发目录**：所有新功能、API、SEO 页面与 Bug 修复一律在 `v2/` 下进行。
- **禁止回写旧版**：`legacy/` 仅作历史归档参考，不再新增或修改代码。
- **共享依赖**：`v2/` 当前直引仓库根 `public/`（皮肤 CSS、字体、seeds）以及 `src/lib/mth/render`。后续如有重构，先将 `src/lib/mth/` 迁入 `v2/packages/` 或 `v2/shared/` 并更新 import 与测试后，再清理根 `src/`。

## 2. 包管理与依赖
- 统一在 `v2/` 下使用 **`npm`**（提交 `v2/package-lock.json`），不要混用 `pnpm` / `yarn` 产生多份 lockfile。

## 3. 域名与 Cloudflare 资源规范
- **唯一线上域名**：`https://codecv.zalize.com`（不再新增 `cv-v2.zalize.com`、`cv-replica.pages.dev` 等重复入口）。
- **Pages 项目**：`cv-v2`
- **D1 数据库**：`codecv-db`（所有表结构变更统一通过 `migrations/` 管理，禁止跳过迁移直接改线上表）。
- **KV 命名空间**：`UPSTASH_KV`

## 4. 代码与提交规范
- 使用 TypeScript 编写前端与 Pages Functions，API 入参统一使用 `zod` 校验。
- 新增渲染或解析逻辑必须补充 Vitest 单元测试（`*.test.ts`）。
- 提交信息采用 Conventional Commits：
  - `feat(scope): ...`
  - `fix(scope): ...`
  - `refactor(scope): ...`
  - `docs(scope): ...`
  - `chore(scope): ...`

## 5. 发布前检查
在执行 `wrangler pages deploy` 前确认：
1. `cd v2 && npm test` 通过
2. `cd v2 && npx vite build` 无报错
3. 不包含调试用的临时文件、`.testdb/` 或硬编码密钥
