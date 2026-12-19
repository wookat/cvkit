# 02 · 前端工程规范

## 1. 目录职责与依赖方向
```text
web/src/
├── design-system/   # 纯视觉与交互原语（禁止依赖 core/api、core/auth 或业务 features）
├── components/      # 跨业务组合壳（Feedback、LoginPromptModal，复用 design-system）
├── core/            # 路由(router)、认证(auth)、混合仓库(repo/useRepo)、localStore、sync、api/client、mdImport、useMasterImport
└── features/        # 按业务域划分的页面与模块（landing/templates/resume/master/progress/account/community/admin/builder）
```

## 2. 路由与导航纪律
- 使用轻量 History API 路由器 `web/src/core/router.ts`（`/templates`、`/resumes`、`/master`、`/progress`、`/community`、`/account`、`/admin`、`/builder`、`/editor`），兼容 `/?r=` 与 `/?tpl=`。
- 站内跳转一律使用 `navigate()`，**禁止使用 `location.href = '...'` 触发整页重载**。

## 3. 类型安全与代码质量（Biome + Strict TS）
- `tsconfig.json` 开启 `"strict": true` 与 `"noImplicitAny": true`，生产代码严格 **0 `any`**。
- 领域实体一律引用 `shared/types.ts`，接口入参遵循 `shared/schemas.ts`。
- 使用 `biome.json` 统一 Lint 与格式化（`npm run lint` / `npm run format`），强制：
  - 所有 `<button>` 显式声明 `type="button"`（表单提交除外）
  - 禁止显式 `any` 与未使用导入
  - 禁止原生 `alert` / `confirm` / `prompt`（统一走 `useFeedback()`）

## 4. 性能与弹性预算
- 首屏主入口 `index.js <= 90 kB`（未压缩），编辑器入口 `EditorPage.js <= 60 kB`（未压缩）。
- `ContentEditor`（Milkdown）、`AiPanel` 与全部二级页面保持 `React.lazy` 懒加载。
- 所有 114 套模板封面统一使用 `coverHref()` 直连静态 `/covers/*.webp`，禁止走 `/api/thumb/*`。
- 根应用与懒加载路由必须包裹在 `<ErrorBoundary>` 内，且所有异步按钮操作必须捕获异常并给出 Toast 反馈。
- 列表过滤与派生状态必须使用 `useMemo`，状态更新优先使用函数式 updater 避免陈旧闭包。
