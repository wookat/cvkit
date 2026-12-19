# Contributing to cvkit

感谢参与 `cvkit` 开发。请在提交代码前阅读 [docs/STANDARDS.md](./docs/STANDARDS.md)。

## 开发环境
```bash
npm install
npm run dev      # 本地免登录模式即刻启动（http://127.0.0.1:5173）
```

## 提交规范（Conventional Commits）
- `feat(scope):` 新功能
- `fix(scope):` 缺陷修复
- `refactor(scope):` 重构（不改变外部行为）
- `perf(scope):` 性能优化
- `docs(scope):` 文档与规范更新
- `chore(scope):` 工具链与构建配置

## PR 合并前检查清单
1. 新接口已同步更新 `shared/schemas.ts`、`shared/types.ts` 与 `docs/api/openapi.yaml`；
2. 新 UI 组件复用 `web/src/design-system` 原语与语义 Token，零裸 hex、零 `!important`、零原生 Emoji UI 图标、零原生 `alert`/`confirm`/`prompt`；
3. 亮色与暗色模式、桌面端（`1440px`）与移动端（`390px`）均已自查；
4. 全部自动化门禁通过：
   ```bash
   npm run gate
   npm run build
   npx wrangler pages functions build --outdir=.cache/functions-bundle
   cd services/renderer && npm run typecheck
   ```
