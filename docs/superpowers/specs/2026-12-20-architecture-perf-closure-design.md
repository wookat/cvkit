# cvkit 架构规范化、10x–100x 性能重构与功能闭环设计文档

- **日期**：2026-12-20
- **状态**：已批准（方案 A：4 个敏捷 Sprint 全量交付）
- **基线**：`main` (`be16d7b`)，唯一线上域名 `https://codecv.zalize.com`

---

## 1. 意图与背景（Why）

Z Account 接入与免登录本地优先主干已上线，但在全仓库源码审计与生产构建分析中暴露出四类影响长期演进与体验的工程债务：
1. **安全与一致性缺口**：SSR 路由 `/p/:id` 异常泄露堆栈、`/t/:id` 未做 `TPL_IDS` 白名单校验与转义、SPA `/*` 缺顶层 CSP；`/r/:id` 与 `/gallery` 在 SSR 与前端 SPA 间存在双份割裂实现，且 SSR `/r/:id` 丢掉真实皮肤布局；分享开启后无法取消；编辑器排版样式 `opts` 未持久化、存在 3 处 Blob URL 泄漏与 `App.tsx` 前置 `return` 违反 Hooks 规则。
2. **数量级性能瓶颈**：`EditorPage` 生产包高达 **1,150 kB**（默认 `md` 模式也同步下载 Milkdown 全家桶）；`PreviewPane` 每次按键与调样式都全量销毁重建 Shadow DOM 与 `ResizeObserver`；模板中心 114 张图全部打动态 `/api/thumb/:id`（而 `public/covers/*.webp` 早已静静躺着 114/114 套静态 WebP 封面未被使用！）；母库加载存在 1+N HTTP 与 2N D1 查询瀑布；`localStore.read()` 无内存缓存；D1 缺 4 个高频复合索引。
3. **架构臃肿与冗余**：`functions/api/[[route]].ts` 单文件 1,020+ 行且与 `_mcp.ts` 复制归属校验；`EditorPage.tsx`（538 行）与 `MasterLibrary.tsx`（502 行）职责过载；7 个页面重复实例化 `createRepo`；12+ 处阻塞式原生 `alert`/`confirm`/`prompt`；根仓库无统一 `tsconfig.json` / `npm run typecheck`；`public/` 内遗留 220 个（~10.7 MB）零引用死资产与多处注释死代码。
4. **未闭合的高价值体验（1+1 > 2）**：缺排版样式跨端持久化（Web ↔ MCP 共享）、超页一键 AI 语义精简闭环、独立大屏母库管理与免登录 MD/TXT 本地导入、本地 JSON 一键备份恢复、投递状态流转时间线/漏斗/链接备注、以及编辑器行内改标题与 `Ctrl/Cmd+S`。

---

## 2. 目标、非目标与约束

### 目标（Goals）
1. **安全清零与严格类型防线**：消除全部 SSR 泄露/注入隐患，补齐 SPA CSP 与 `/api/*` `no-store`，建立根 `tsconfig.json` + `npm run typecheck` 并纳入 `scripts/gate.mjs`。
2. **清晰模块边界与零冗余**：后端拆为 `[[route]].ts`（极薄入口）+ `_ctx.ts`（共享校验）+ `routes/*.ts`（7 个领域路由）；前端抽取 `useRepo()`、全局 `<ToastProvider>` + `<ConfirmDialog>`、`shared/types.ts` 强类型契约，拆分 `EditorPage` 与 `MasterLibrary`；用真实皮肤 SSR 统一 `/r/:id` 并删除孤立死代码及 220 个无用静态资产。
3. **10x–100x 性能实测提升**：
   - 编辑器首包从 `1,150 kB` 降至 `<= 350 kB`（`ContentEditor`/`AiPanel` `React.lazy` + Vite 合理分包）；
   - 模板中心与 SEO 全部直连静态 `/covers/${slug}.webp`（114/114 完整覆盖）+ `immutable` 长缓存，`/api/thumb/:tpl` 走静态资产直出/Edge Cache；
   - `PreviewPane` 拆分解析与样式双轨更新（调样式 0ms 零重解析，打字 `useDeferredValue` + 原地更新 + 单例 `ResizeObserver`）；
   - 新增 `GET /api/master/:id/bundle` 与 MCP `master_get` 批量查询消除 N+1；
   - `localStore` 内存快照缓存 + 跨标签页失效；
   - 新增 `migrations/0024_perf_indexes.sql` 补齐复合索引，公开列表加边缘缓存头。
4. **6 项 1+1 > 2 功能闭环**：
   - `extras.paper_opts` 样式持久化（本地 + 云端 + MCP 导出自动继承）；
   - 超页提示条一键「AI 语义精简至 N 页」（`action: 'condense'`）；
   - 独立「母库」大屏管理页（含重命名、删除 `DELETE /api/master/:id`、搜索筛选）+ 免登录 `.md`/`.txt` 本地结构化导入 + 本地 JSON 一键备份/恢复；
   - 投递看板补全阶段漏斗统计、搜索筛选、`link`/`mark` 编辑与 `GET /api/progress/:id/events` 状态流转时间线；
   - 简历分享状态可视化 + 一键取消分享 + 真实皮肤 SSR `/r/:id`；
   - 编辑器行内标题编辑 + `Ctrl/Cmd+S` 即刻保存 + 未配 LLM 友好提示。

### 非目标（Non-Goals）
- 不引入 React Router、Redux/Zustand 或任何新增重型运行时依赖（保持轻量、零不必要实体）。
- 不改变 Z Account 鉴权协议、会员配额矩阵或 `shared/mth` 对 114 套模板的既有渲染契约（保持 `verify-render.mjs` 114/114 `regression=0`）。

### 约束（Global Constraints）
- 品牌名统一 `cvkit`，唯一线上域名 `https://codecv.zalize.com`，包管理器仅使用 `npm`。
- 所有 114 套模板渲染零回归（`identical=114 regression=0`），所有历史测试保持全绿并补充新测试。
- 严格遵循 `workers.md` 与安全红线：服务端 `renderPaper` 唯一渲染、`cvkit-render` 禁用 JS 与 `workers_dev: false`、所有外部入参经 Zod 校验。

---

## 3. 选定方案与演进（Approaches）

评估了三种实施路径：
- **方案 A（已选定）**：4 个敏捷 Sprint 一次交付全量重构、性能优化与 6 项功能闭环。优点是前后端路由拆分、强类型契约、UI 原语与功能闭环一次性协同落地，避免二次返工。
- **方案 B**：仅先做安全、重构与性能，延后功能闭环。
- **方案 C**：仅修关键安全与体验 Bug，不动现有结构。

---

## 4. 核心工程决策

1. **静态缩略图零冗余方案**：实测 `public/covers/` 已完整包含 114/114 套模板的 `.webp` 封面（命名规则 `coverHref(id, slug)` = `/covers/${(slug || 'cv-' + id).replace(/_/g, '-')}.webp`）。全部模板卡片、SEO 模板卡与 `/t/:id` 直接使用 `/covers/*.webp`（`_headers` 配 `max-age=31536000, immutable`）；`GET /api/thumb/:tpl` 改为优先直接代理返回同源 `/covers/*.webp` 并走 `caches.default` Edge Cache，彻底消除 Chromium 冷启动与破图，同时零新增仓库体积。
2. **清理 220 个零引用死资产**：经源码全量检索与远端 D1 `posts` 实测（0 命中），删除 `public/ads/`、`public/advertise_cover/`、`public/codecv-assets/`、`public/prod-assets/`、`public/resume_cover/` 与 `public/seeds-feedbacks.json`（减重 ~10.7 MB）。
3. **同构真实皮肤 SSR `/r/:id`**：`functions/r/[id].ts` 直接调用 `renderPaper` + `templateSeed` + 持久化 `paper_opts` 渲染带真实皮肤 CSS 的公开简历页，并移除永远无法被直链触达的前端冗余 `PublicResume.tsx` 与 `GalleryPage.tsx`（顶部导航「简历广场」直接跳转 `/gallery` SSR 页）。
4. **轻量无依赖 UI 原语**：新增 `web/src/components/Feedback.tsx`（集成 `<FeedbackProvider>`、Toast 队列、异步 `confirm()` / `prompt()` 模态框，~120 行），替换全部 12 处原生阻塞弹窗，保持设计 token 一致且兼容深色模式。
