# cvkit 全栈规范体系与「Warm Paper Atelier」红点奖级重设计规格书

- **日期**：2026-12-20
- **状态**：已通过 Builder Check，待最终审批
- **选定视觉方向**：**方案 B — Warm Paper Atelier（暖纸手作画室）**
- **选定实施路径**：**路径 1 — 全栈一步到位（规范基线 + 设计系统原语 + 全站桌面与移动端红点重设计 + 后端契约与可观测升级 + 多画像复测上线）**

---

## 1. 意图与背景（Intent & Why）

`cvkit` 当前核心能力（本地免登录优先、Z Account 静默 SSO、114 套皮肤同构渲染、大简历母库多版本、MCP 闭环、高阶性能优化）已经完备，但在 **设计系统规范、前端组件工艺、移动端响应式体验、后端接口契约与工程门禁** 上存在明显短板，导致产品观感更像“工程师个人工具原型”而非“红点奖级数字创作产品”。

通过三路独立实机/代码审计（桌面应届生首访 `1440×900`、海投深度用户桌面/移动端 `390×844`、`pro` 全栈代码规范审计），暴露出必须根治的系统性问题：
1. **无三层 Design Token 与基础组件库**：`web/src/index.css` 仅 10 个扁平变量、12 处 `!important` 深色补丁、5 处 WCAG 2.2 AA 对比度不达标、0 个原子 UI 原语、0 个 `<svg>` 图标（全站原生 Emoji）。
2. **严重交互与布局故障**：落地页 12 张封面走 `/api/thumb/*` 而非静态 `/covers/*.webp`；桌面编辑器 `1440×900` 下左侧母库栏被挤压至 ~10px；工具栏 19+ 控件折两行；顶栏 14–15 控件折两行；深色模式出现大面积白块胶囊、纯白 CodeMirror 与失色主按钮；移动端 `390×844` 顶栏 4 行 `164.5px`、编辑器工具栏 6 行 `274px` 且 A4 预览硬裁切右侧 `435px`。
3. **后端契约与可观测性缺口**：26 处 `req.json()` 中 13 处绕过 Zod、4 种错误返回格式混用、6 处 `snake_case`/`camelCase` 混杂、`functions/` 内 0 处 `X-Request-Id` 与结构化日志、多行写入非原子、缺少 OpenAPI 3.1 与 ADR/工程规范文档、无 Biome 与严格 TS（`noImplicitAny: false`，全仓 235 处 `any`）。

本规格书定义一次彻底的全栈规范化与红点级体验重塑。

---

## 2. 目标、非目标与反目标

### Goals
1. **建立精简高信噪比的团队级规范文档与自动化门禁**：`docs/standards/01~06`、`docs/standards/adr/`、`docs/api/openapi.yaml`、`CONTRIBUTING.md`、`SECURITY.md`、`biome.json`，且 Biome + `tsc --noEmit`（`noImplicitAny: true`）纳入 `scripts/gate.mjs` 与 GitHub Actions CI。
2. **落地「Warm Paper Atelier」三层 Design Token 与 14 原语组件库**：彻底清零 `!important` 暗色补丁与原生 Emoji UI 图标；所有文本与控件在亮/暗双主题均满足 **WCAG 2.2 AA（≥4.5:1 / 大字与边框 ≥3:1）**，全局具备 `:focus-visible`、`prefers-reduced-motion`、`ErrorBoundary` 与弹窗焦点陷阱。
3. **重塑红点奖级信息架构、沉浸式编辑器与移动端 `390×844` 体验**：桌面 52px 单行 App Shell + 52px 单行编辑器工作台 + 移动端 52px 顶栏/48px 底部导航 + 移动端编辑器 `[母库 | 编辑 | 预览]` 三段切换与 A4 自动 `fit-to-width` 缩放，彻底修复 10px 挤压侧栏、深色白墙与移动端裁切。
4. **全面重塑 6 大核心页面与清理脏数据**：落地页（`Noto Serif SC` 人文编辑排版 + 静态 WebP 封面）、模板中心（结构化分类筛选 + 筛选同步的深幕布预览弹窗）、我的简历（WebP 缩略图 + 可读模板名 + 关联投递数 + `•••` 菜单 + `+ 新建`）、大简历母库（右侧滑出多版本编辑抽屉 + 修复移动端表单顺序）、投递进度（完整 8 阶段漏斗 + 表格/卡片双视图 + 一键推进下一阶段）、账号与会员（完整权益卡 + 兑换码入口 + 无裸反引号 + 高亮本地 JSON 备份）。
5. **统一后端契约与可观测基线**：RFC 9457 Problem Details 统一错误信封、100% 共享 Zod 校验、全端点统一 `camelCase` JSON、`X-Request-Id` 跨 Service Binding 链路透传 + 结构化 `logJson` + 5xx 落 `ops_events`、`execBatch()` 原子写入、诚实 `404`、MCP `isError: true` 与 OpenAPI 3.1 文档。

### Non-Goals
- 不引入重型运行时依赖（不引入 React Router、Redux、MUI、Ant Design、Chakra 或第三方图标全量包）。
- 不修改 114 套皮肤 CSS（`public/css/style_*.css`）与 `shared/mth/` 核心 Markdown 渲染逻辑（必须保持 `scripts/verify-render.mjs` **`identical=114 regression=0`**）。
- 不变更 Z Account 认证协议、D1 数据库表结构（零 schema 破坏性迁移）或 Cloudflare 绑定拓扑。
- 不做付费网关或真实定价收银（会员卡片清晰标注权益与官方 `ZAL-*` 兑换码激活方式，明确标示「经 Z Account 权益/兑换码激活」，不捏造虚假价格）。

### Anti-Goals（绝不允许发生）
- 任何页面出现暗色模式下纯白贴纸胶囊、纯白代码编辑器或不可读文字。
- 在任何组件中新增原生 `alert`/`confirm`/`prompt`、裸 Emoji UI 图标或 `!important` 样式覆盖。
- 破坏任何现有功能或使 `index.js` 首屏主包膨胀超过 `90 kB`（未压缩）或 `EditorPage.js` 超过 `60 kB`（未压缩）。

---

## 3. 备选方案与选定决策（Approaches）

- **视觉方向选型**：在「A. 瑞士印刷工作室」「B. 暖纸手作画室（Warm Paper Atelier）」「C. 极客精密单色」中，用户明确选择 **方案 B — Warm Paper Atelier**。为规避 AI 模板化的陶土橘套路，本设计采用 **档案棉纸（Archival Cotton Paper）× 钢笔墨水（Fountain-Pen Espresso & Atelier Indigo）** 配色：暖象牙纸桌 `#F6F3EC`、纯棉白纸卡 `#FFFDF9`、深墨棕主操作 `#1C1917`、克制钢笔靛蓝交互焦点 `#1E40AF`（亮）/ `#93C5FD`（暗）。字体严格复用项目已有自托管资源（零外链、零 CSP 变更）：落地页展示标题采用自托管 `Noto Serif SC`（仅用真实字重 `400`/`700`，避免浏览器合成假字重），工作台 UI 采用 `-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', 'Noto Sans SC', sans-serif`（`400`/`500`/`700`），Markdown 源码区采用原生系统等宽栈 `ui-monospace, 'SFMono-Regular', 'Cascadia Code', Menlo, Consolas, monospace`。
- **实施范围选型**：在「路径 1 全栈一步到位」与「路径 2 先前端后后端」中，用户选择 **路径 1 全栈一步到位**。因目前处于 0 外部用户开发阶段，后端统一 `camelCase` 与 RFC 9457 错误信封直接一次升级到位，同步更新前端 `client.ts` 与全部单测，并保持 `localStore.importBackup` 兼容读取历史 `update_time` 字段避免丢失本地测试备份。

---

## 4. 详细设计规格

### 4.1 工程规范文档与自动化质量门禁

新增/更新以下精简高信噪比文档与工具配置：
1. **`biome.json`**（开发依赖 `@biomejs/biome`）：统一 Lint + Format（2 空格、单引号、无分号、ES2022），开启 `useButtonType`、`noExplicitAny`、`useAriaPropsSupportedByRole`、`noUnusedImports`；纳入 `package.json`（`npm run lint`、`npm run format`）、`scripts/gate.mjs`（在 `typecheck` 前/后执行 `biome check`）与 `.github/workflows/gates.yml`。
2. **`tsconfig.json`**：将 `"noImplicitAny"` 改为 `true`，全仓 `web/src/`、`functions/`、`shared/` 生产代码 `any` 清零（235 → 0）。
3. **规范文档树**：
   - `docs/STANDARDS.md`：更新为总索引入口。
   - `docs/standards/01-design-system.md`：Warm Paper Atelier 品牌语言、3 层 Token 字典、色板与 WCAG 对比度验算表、8 级字阶、4/8pt 间距、12/8/4 栅格、圆角/海拔/层级/动效与 14 原语状态矩阵。
   - `docs/standards/02-frontend-engineering.md`：组件分层、History 路由、状态与 `useRepo`、ErrorBoundary、性能预算、严禁裸 hex/Emoji/`!important` 规则。
   - `docs/standards/03-accessibility.md`：WCAG 2.2 AA 实操清单（对比度、焦点环、弹窗焦点陷阱与回焦、语义标签、44px 触控、减弱动效）。
   - `docs/standards/04-backend-api.md`：RFC 9457 错误信封、错误码注册表、全 `camelCase` 契约、100% Zod、分页、原子 `execBatch`、诚实 404。
   - `docs/standards/05-observability-security.md`：`X-Request-Id` 透传、结构化 `logJson`、`ops_events` 告警、CSP 与沙箱渲染信任边界。
   - `docs/standards/06-mcp-parity.md`：Web UI ↔ `/api/mcp` 能力、配额、水印与 `isError` 对齐矩阵。
   - `docs/standards/adr/0001-template.md`、`0002-local-first-and-zaccount-sso.md`、`0003-warm-paper-atelier-design-system.md`。
   - `docs/api/openapi.yaml`：OpenAPI 3.1 完整接口契约（覆盖全部公开与鉴权 REST 端点、Schema 与 RFC 9457 错误响应）。
   - 根目录 `CONTRIBUTING.md` 与 `SECURITY.md`。

---

### 4.2 「Warm Paper Atelier」三层 Design Token 规范（`web/src/design-system/tokens.css`）

#### Layer 1 — Primitive Tokens（原始标尺）
- **暖中性石阶（Warm Stone）**：`50 #FFFDF9`、`100 #F6F3EC`、`150 #EFEAE0`、`200 #E5DEC9`、`300 #D1C7B2`、`400 #A89F8F`、`500 #6B6358`、`600 #575046`、`700 #3F3A33`、`800 #292522`、`900 #1C1917`、`950 #131110`。
- **钢笔靛青（Atelier Indigo）**：`50 #EEF2FF`、`100 #E0E7FF`、`200 #C7D2FE`、`300 #93C5FD`、`500 #2563EB`、`600 #1E40AF`、`700 #1E3A8A`、`900 #172554`。
- **状态色阶**：Emerald（`#047857` / `#34D399`）、Amber（`#B45309` / `#FBBF24`）、Crimson（`#B91C1C` / `#F87171`）。
- **间距（4px 基准）**：`--space-1: 4px` ~ `--space-16: 64px`。
- **字阶（8 级）**：`display 2.5rem/1.18`、`h1 1.75rem/1.25`、`h2 1.25rem/1.35`、`h3 1rem/1.4`、`body 0.875rem/1.55`、`sm 0.8125rem/1.45`、`xs 0.75rem/1.4`、`micro 0.6875rem/1.35`（正文与可交互文案下限 `12px`，`11px` 仅限次要徽章且高对比度）。
- **圆角**：`--radius-sm: 6px`、`--radius-md: 8px`、`--radius-lg: 12px`、`--radius-xl: 16px`、`--radius-full: 9999px`。
- **阴影**：`--shadow-sm`、`--shadow-md`、`--shadow-lg`（暖石微透影，亮/暗分离定义）。
- **Z-Index 阶梯**：`--z-sticky: 20`、`--z-header: 30`、`--z-popover: 45`、`--z-drawer: 55`、`--z-modal: 65`、`--z-toast: 75`。
- **动效**：`--dur-fast: 150ms`、`--dur-base: 220ms`、`--ease-out: cubic-bezier(0.2, 0.8, 0.2, 1)`，并在 `@media (prefers-reduced-motion: reduce)` 中全部收敛为 `0.01ms` 且禁用位移。

#### Layer 2 — Semantic Tokens（明暗双主题全量 WCAG 2.2 AA 验算）
| Semantic Token | Light（Warm Paper） | Dark（Warm Obsidian） | 实测对比度（前/后） |
|---|---|---|---|
| `--surface-canvas` | `#F6F3EC` | `#131110` | 底层画布 |
| `--surface-card` | `#FFFDF9` | `#1C1917` | 浮起纸卡 |
| `--surface-subtle` | `#EFEAE0` | `#24201D` | 次级底板 / 输入框 |
| `--surface-hover` | `#E9E2D4` | `#2D2824` | 悬停态 |
| `--border-default` | `#E2DACB` | `#2E2A26` | 卡片装饰分割线 |
| `--border-strong` | `#958A7B` | `#6E655B` | 控件描边 **3.36:1 / 3.17:1（严格 ≥ 3:1）** |
| `--ink-primary` | `#1C1917` | `#F5F2EB` | **16.5:1 / 15.8:1** |
| `--ink-secondary` | `#575046` | `#BEB5A7` | **7.1:1 / 8.7:1**（取代旧 `#6b7280` 4.47:1） |
| `--ink-muted` | `#6B6358` | `#A39A8C` | **5.4:1 / 6.2:1**（彻底消灭 `#9ca3af` 2.54:1） |
| `--action-primary-bg` | `#1C1917` | `#F5F2EB` | 主按钮底 |
| `--action-primary-fg` | `#FFFDF9` | `#131110` | **17.4:1 / 16.5:1** |
| `--accent-fg` | `#1E40AF` | `#93C5FD` | **8.4:1 / 9.8:1**（在 `--accent-soft` 上亦 ≥ 6.8:1） |
| `--accent-soft` | `#E6ECFA` | `#1E2A44` | 选中态/聚焦柔底 |
| `--status-success-*` | bg `#ECFDF5` / fg `#065F46` | bg `#122920` / fg `#6EE7B7` | ≥ 7.0:1 |
| `--status-warning-*` | bg `#FFFBEB` / fg `#92400E` | bg `#2D2111` / fg `#FCD34D` | ≥ 6.5:1 |
| `--status-danger-*` | bg `#FEF2F2` / fg `#991B1B` | bg `#2E1616` / fg `#FCA5A5` | ≥ 6.8:1 |

- **全局焦点环**：`*:focus-visible { outline: 2px solid var(--accent-fg); outline-offset: 2px; }`。
- **彻底清零 12 处 `!important` 暗色覆盖与 `.cv-light-zone` 黑魔法**：除 A4 预览纸张容器（`.re-render` 内部 Shadow DOM 保持白纸印刷本色）外，全站所有面板（含 CodeMirror 编辑器、工具栏、筛选胶囊、收藏按钮、弹窗）100% 走 Semantic Token 原生响应亮/暗双主题。

---

### 4.3 原子 UI 原语库与零依赖 SVG 图标体系（`web/src/design-system/`）

在 `web/src/design-system/primitives/` 下构建 14 个轻量零依赖 React 19 + Tailwind v4 原语，经 `web/src/design-system/index.ts` 统一导出：
1. **`Icon`**：~36 个 1.5px 线性 SVG 图标（`sun`, `moon`, `sparkles`, `heart`, `heart-filled`, `edit`, `trash`, `copy`, `share`, `link`, `check`, `x`, `chevron-down`, `chevron-left`, `chevron-right`, `arrow-left`, `arrow-right`, `external-link`, `plus`, `search`, `sliders`, `download`, `printer`, `file-text`, `image`, `history`, `layers`, `briefcase`, `folder`, `user`, `upload`, `cloud`, `grip`, `more-horizontal`, `book-open`, `layout-grid`, `table`, `alert-circle`），默认 `aria-hidden="true"`，全站彻底清除原生 Emoji UI 图标。
2. **`Button`**：`variant: 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent'`、`size: 'sm' | 'md' | 'lg'`、`loading`（`aria-busy`）、默认 `type="button"`、统一 36px/40px/44px 高度。
3. **`IconButton`**：必传 `label`（映射 `aria-label` 与 `title`），移动端触控区 ≥ `44×44px`。
4. **`Input` / `Textarea` / `Select`**：支持显式 `label`、`hint`、`error`（`aria-invalid` + 就近错误提示），统一令牌底色与焦点环。
5. **`Badge`**：`tone: 'neutral' | 'accent' | 'success' | 'warning' | 'danger'`。
6. **`Card`**：`interactive`、`padding: 'none' | 'sm' | 'md' | 'lg'`。
7. **`Dialog`**：统一封装遮罩（`rgba(19, 17, 16, 0.56)` 深暖幕布）、`role="dialog" aria-modal="true"`、`aria-labelledby`、`Escape` 关闭、**键盘 `Tab`/`Shift+Tab` 焦点陷阱**与**关闭后回焦触发元素**。重构 `Feedback.tsx`、`LoginPromptModal.tsx` 与模板预览窗全部复用它。
8. **`Drawer`**：左右滑出面板（含焦点陷阱与 `Escape`），服务 `MasterManagerPage` 条目多版本编辑、`EditorPage` 换模板抽屉、版本历史抽屉与移动端设置抽屉。
9. **`Popover` / `DropdownMenu`**：点击触发、点击外部或 `Escape` 关闭、自动定位，服务顶栏 `发现 ▾`、编辑器 `排版 ▾`、`导出 ▾` 与卡片 `•••` 操作菜单。
10. **`Tabs`**：支持 `role="tablist"` / `role="tab"` / `aria-selected`，服务编辑器 `源码 / 内容模式`、移动端 `母库 / 编辑 / 预览`、管理后台、社区与投递视图切换。
11. **`Alert`**：语义横幅（替代分散的 `bg-blue-50` / `bg-amber-50` / `bg-red-50`）。
12. **`EmptyState`**：图标 + 标题 + 引导说明 + 主行动按钮。
13. **`Skeleton`**：脉动骨架占位（替代所有纯文本 `加载中…`）。
14. **`ErrorBoundary`**：包裹 `main.tsx` 根应用与懒加载路由，异常时展示柔和的 Warm Paper 恢复卡片与重试按钮。

---

### 4.4 轻量 URL 路由与响应式 App Shell（`web/src/core/router.ts` + `web/src/App.tsx`）

1. **轻量 History API 路由器（`web/src/core/router.ts`，零外部依赖）**：
   - 映射路径：`/`（新访客 Landing，有草稿/已登录直接进 `/templates`）、`/templates`、`/resumes`、`/master`、`/progress`、`/community`、`/account`、`/admin`、`/builder`、`/editor`（配合 `?r=` / `?tpl=` / `?ex=`），同时向下兼容旧 `/?r=` 与 `/?tpl=` 链接自动进入编辑器。
   - 监听 `popstate` 支持浏览器前进/后退与书签分享；彻底删除 `JdTailorPanel` 与 `ProgressPage` 里的 `location.href = '/?r=...'` 整页刷新。
2. **桌面端 52px 单行 App Shell**：
   - 左侧：`cvkit` 衬线字标 + 4 个核心工作台 Tab（`模板中心`、`我的简历`、`大简历母库`、`投递进度`）+ `发现 ▾` 下拉（`社区讨论`、`简历广场 ↗`）+ 管理员可见 `后台`。
   - 右侧：若存在最近编辑会话则显示紧凑 `继续编辑` 按钮 + SVG 明暗切换 `IconButton` + 单一账号/同步胶囊（未登录显示「本地模式 · 登录」打开登录或进账号页，已登录显示用户头像首字母 + 会员徽章）。
   - **从顶栏移除**：「我的大简历」下拉框、`AI 建库`、`导入简历建库` 全部归位到「大简历母库」页与编辑器母库抽屉，顶栏在 `1024px–1440px+` 永远保持清爽单行。
3. **移动端（`<768px`）App Shell**：
   - 顶部仅保留 `52px` 单行（品牌 + 当前页名 + 主题切换 + 账号入口）。
   - 底部固定 `56px` 4-Tab 导航栏（`模板`、`简历`、`母库`、`投递`，每项触控区 `≥ 48×48px`，尊重 `env(safe-area-inset-bottom)`）。

---

### 4.5 编辑器工作台与移动端重设计（`EditorPage` / `EditorToolbar` / `PreviewPane` / `ContentEditor`）

1. **52px 单行编辑器顶栏（`EditorToolbar.tsx`）**：
   - 左区：`←` 返回 `IconButton` + 行内可编辑简历标题 + `换模板` 按钮（打开左侧/右侧可筛选的模板切换 `Drawer`，替换易折行的 `<select>`）。
   - 中区：`母库` 折叠开关按钮 + `源码 / 内容模式` 分段 `Tabs` + `排版 ▾` Popover（内部有序分组：字号 `- / 数值 / +` 步进器、行距、字体、手工精选 8 色主题色圆点 + 自定义取色器、目标页数 `自适应 / 1 / 2 / 3 页`、一键适配 N 页、预览缩放含「自适应宽度」）。
   - 右区：静默保存态指示 + 照片上传（有头像模板时）+ `历史` `IconButton` + `AI` 按钮 + 主题切换 `IconButton` + 若本地已登录显示 `同步云端` + 唯一主按钮 **`导出 ▾`** Dropdown（`打印 / 导出 PDF`、`云端高清 PDF`、`导出高清 PNG`、`下载 Markdown (.md)`）。
2. **修复桌面三栏挤压与深色模式**：
   - 撤掉包裹三栏的 `.cv-light-zone`；仅 `PreviewPane` 内的 A4 纸张（Shadow DOM）保持白纸底色。
   - 左侧 `MasterLibrary` 改为可折叠固定宽度 `w-[296px] shrink-0`（默认在 `>=1280px` 展开，`<1280px` 折叠可通过工具栏「母库」一键呼出），绝不再被挤压至 10px。
   - 中间编辑器面板设为 `min-w-0 flex-1`（CodeMirror 启用 `EditorView.lineWrapping` 消除横向滚动裁切，并配置随 `cv-dark` 自动切换的 **Warm Paper Light / Obsidian Dark** CodeMirror 主题）。
   - 右侧 `PreviewPane` 设为 `min-w-0 flex-1`，在容器宽度变化时若开启「自适应缩放（默认）」自动按 `Math.min(1, (panelWidth - 40) / 794)` 平滑贴合容器。
3. **修复 `内容模式`（`ContentEditor.tsx`）**：
   - 为 Milkdown 内嵌图片强制约束样式（`max-height: 96px; max-width: 96px; object-fit: cover; border-radius: 8px`），彻底解决头像暴涨至 350px 巨块。
   - 顶部增加轻量富文本微工具栏（`加粗`、`斜体`、`二级标题`、`无序列表`）与提示条（说明 `:::` 布局指令行受保护，避免误删），并对 `:::` 行提供低干扰样式。
4. **移动端（`<768px`）编辑器体验**：
   - 顶部单行 `52px`（`←` + 标题 + `排版 ▾` + `导出 ▾`），次行紧凑 `[母库 | 编辑 | 预览]` 三段 `Tabs`，单屏一次只展示当前激活面板（彻底消除三层嵌套滚动），`预览` 面板默认 `fit-to-width` 完整展示整张 A4 纸张零裁切。
5. **代码拆分**：将 `EditorPage.tsx`（原 638 LOC）中的持久化、自动控页、导出打印与照片压缩拆为清晰聚焦的 `useResumePersistence` / `useResumeExport` 等内部 Hook，同时共享 `useMasterImport` Hook 消除 `App.tsx` 与 `MasterManagerPage.tsx` 的导入逻辑重复。

---

### 4.6 业务页面升级与模板目录清洗

1. **`Landing.tsx`（Warm Paper Atelier 杂志级首屏）**：
   - 全部 12 张模板展示卡改用 `coverHref(id, t.slug)` 直连静态 `/covers/*.webp`（零裂图、零 Worker 延迟）。
   - 标题使用自托管 `Noto Serif SC` + 精炼去黑话中文文案（面向应届生/社招求职者讲清“免登录即写、114 套皮肤、母库多版本、一键控页导出”，把 AI/MCP 作为清晰加分能力而非首屏门槛），消除 3 行末尾孤字。
2. **`TemplateGallery.tsx` + `web/src/features/templates/taxonomy.ts`**：
   - 构建结构化标签归并层，把 24 个杂乱标签整理为「阶段场景（校招/社招/实习/考研复试）」「岗位方向（前端/后端/算法AI/产品运营/设计/金融财务/通用）」「版面风格（极简/双栏/带头像/英文/暗黑）」，合并同义词（`应届`/`应届生` → `校招/应届`，`简洁`/`简约`/`极简` → `极简`），移动端采用横向可滚动单行胶囊（不再堆 5 行）。
   - 预览弹窗基于 `Dialog` 原语重构：左侧模板列表严格同步当前筛选结果 `shown`，打开时自动高亮并滚动定位当前 `pv.id`，配备深暖幕布与键盘 `↑/↓` 切换。
   - 收藏按钮改为 SVG `heart`/`heart-filled` + 函数式 `setFavs` 状态更新并在接口失败时回滚。
3. **`ResumeList.tsx`（我的简历）**：
   - 卡片顶部展示静态 WebP 皮肤微缩封面（`coverHref(r.templateId)`）+ 右上角本地/公开 `Badge`，正文展示标题 + 可读模板名称（查 `catalog.json`）+ 更新时间 + 关联投递数，底部为主按钮「继续编辑」+ `•••` 溢出 `DropdownMenu`（改名/复制/开启或取消分享/复制链接/删除），顶栏增加 `+ 从模板新建` 按钮。
4. **`MasterManagerPage.tsx`（大简历母库）**：
   - 成为母库管理唯一主控台（母库下拉切换 + 新建/重命名/删除 + `AI 访谈建库` + `导入 .md/.txt/PDF`）。
   - 移动端/桌面端修复表单顺序（`分类 + 标题` → `Markdown 要点` → 底部 `+ 添加条目`）。
   - 条目列表保持清爽卡片概览，点击任一条目从右侧滑出宽敞的 **`Drawer`**（桌面 `560px` / 移动全宽），舒服编辑多版本写法与新增版本，不再被困在左半列 50% 宽度。
5. **`ProgressPage.tsx`（投递进度）**：
   - 漏斗条展示全部 8 个阶段（`全部` + `已投递/筛选中/笔试/一面/二面/三面/Offer/流程终止`）。
   - 桌面端默认提供 **高密度可扫描表格视图**，并可一键切换 **卡片视图**（移动端默认卡片视图）；每条记录提供一键「推进 → 下一阶段」快捷操作；创建表单全部配显式字段标签；点击绑定简历走 SPA 路由跳转。
6. **`AccountPage.tsx`（账号与会员）**：
   - 清晰展示当前方案 `Badge`、三档权益对比（注明通过 Z Account 权益或官方 `ZAL-*` 兑换码激活，清除原始反引号 `` `ZAL-*` ``），未登录页也提供清晰的「去登录并兑换 `ZAL-*`」引导，突出本地 JSON 备份与恢复模块；复制剪贴板在失败时准确提示而非误报成功。
7. **模板 Seed 品牌残留与外链头像清理（安全范围明确）**：
   - 新增自托管矢量头像占位图 `public/images/avatar-placeholder.svg`，将 19 份模板 seed 中的第三方 CloudBase 外链头像（`https://636f-codecv-...tcb.qcloud.la/images/avatar.jpg`）替换为 `/images/avatar-placeholder.svg`（零外链依赖、离线可用）。
   - 仅定向替换展示品牌词与 `codecv*` 示例邮箱（`CodeCV简历`/`CodeCV Resume`/`CodeCV XiaoC`/`CodeCV Investment Bank` → `cvkit` / `小C` / `星海投行`，`codecv*@163.com`/`qq.com` → `hello@cvkit.example`），并清理 `github.com/acmenlei/codecv` 示例链接为 `https://github.com/example/portfolio`，保留其余模板结构；不重新渲染 114 张 `/covers/*.webp` 缩略图以保持零缓存抖动；执行 `npm run gate` 确保 `verify-render.mjs` 维持 `identical=114 regression=0`。

---

### 4.7 后端契约统一、100% Zod、可观测性与原子化

1. **统一 RFC 9457 错误信封与错误码字典（`functions/api/_errors.ts`）**：
   - 所有 4xx / 5xx 统一响应 `application/problem+json`：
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
   - 统一错误码集合：`unauthorized`, `forbidden`, `not_found`, `validation_error`, `quota_exceeded`, `rate_limited`, `llm_not_configured`, `llm_upstream_error`, `render_failed`, `timeout`, `internal_error`。
   - 严禁对外返回 `__render_err`、解析器异常原文或 SQLite 错误；`ZodError` 在 `app.onError` 中提取结构化 `errors: [{ field, message }]`；`_mcp.ts` 所有业务失败返回 `{ isError: true, content: [...] }`。
2. **前后端共享 Zod Schema（`shared/schemas.ts`）**：
   - 100% 覆盖全部 26 处 `req.json()`（补齐 `ai.ts` 全部 6 路由、`workspace.ts` 全部 4 路由、`master.ts` 全部 3 路由）。
   - 收紧校验：`SectionEnum`（7 类固定枚举）、`ProgressStatusEnum`（8 阶段枚举）、`link` 强制空字符串或 `https?://`、`PUT /resumes/:id/extras` 仅放行 `{ photo, paper_opts, share_on }` 并与 `functions/_paper.ts` `MAX_PHOTO_CHARS` 严格对齐（`photo <= 512_000` 字符、`paper_opts <= 4_096` 字节、`share_on in ['0','1']`）。
3. **全端点统一 `camelCase` JSON 契约**：
   - `GET /api/progress`：`update_time` → `updatedAt`；
   - `GET /api/resumes/:id/versions`：`created_at` → `createdAt`；
   - `GET /api/posts` & `GET /api/posts/:id`：`content_md` → `contentMd`、`created_at` → `createdAt`、评论 `authorName`；
   - `GET /api/mianjing` & `POST /api/mianjing`：`company_name` → `companyName`、`content_md` → `contentMd`、`created_at` → `createdAt`；
   - `GET /api/admin/events`：`created_at` → `createdAt`。
   - 同步更新 `shared/types.ts`、`web/src/core/api/client.ts`（修复 `GET/DELETE` 误发 `content-type: application/json`，让 `exportFile` 共用 401 刷新重试逻辑，全量强类型零 `any`）、`localStore.ts`（支持 `updatedAt` 并兼容导入历史 v1 备份中的 `update_time`）与全部前端页面（彻底删除双键兜底代码）。
4. **全链路可观测性（`X-Request-Id` + `logJson`）**：
   - `functions/api/[[route]].ts` 最外层中间件为每个请求分配/继承 `X-Request-Id`（回写响应头 `X-Request-Id`），记录请求完成/异常结构化 JSON 日志（含 `requestId`, `method`, `path`, `status`, `durationMs`, `userId`），未捕获 5xx 经 `safeWaitUntil` 写入 `ops_events` 表。
   - `functions/api/_export.ts` 调用 `env.RENDERER.fetch` 时透传 `X-Request-Id`，`services/renderer/src/index.ts` 将该 `requestId` 写入渲染日志。
5. **数据一致性与安全收口**：
   - `POST /api/master/import` 与 `genResume()` 的多行写入全部改为 `execBatch()` 原子批处理，消除半写入孤儿行。
   - `PATCH /resumes/:id`、`DELETE /resumes/:id`、`DELETE /progress/:id`、`DELETE /mcp-tokens/:id` 与 MCP `resume_inspect` 对不存在或非本人资源显式返回 `404` / `isError: true`。
   - `PATCH /progress/:id` 仅在 `status` 实际变更时写入 `job_progress_events`；`_export.ts` 复用 `_ctx.ts` `rateLimit()`；`public.ts` 复用 `_catalog.ts` `TPL_SET`；`_ctx.ts` 补齐显式 `await`；`functions/p/[id].ts` 与 `functions/sitemap.xml.ts` 补 `nosniff` 与 XML 转义/JOIN 过滤；`web/src/core/mdImport.ts` 保留首个 `##` 之前的序言信息；`web/src/core/sync.ts` 删除重复 `updateResume` 请求。

---

## 5. 验证与收尾验收标准

1. **自动化门禁全绿**：`npm run gate`（Biome lint/format + `tsc --noEmit` [`noImplicitAny: true`, 0 `any`] + Vitest 全部单测 + `verify-render.mjs` `identical=114 regression=0`）+ `npm run build`（`index.js <= 90kB`、`EditorPage.js <= 60kB`）+ `wrangler pages functions build` + `services/renderer` `typecheck`。
2. **整分支 `pro` 代码审查 + 一轮 TDD 修复**。
3. **二次多画像浏览器实机视觉验收**：再次派出桌面（`1440×900` 亮/暗双模式）与移动端（`390×844`）浏览器子智能体走查 Landing / Gallery / Editor / Master / Resumes / Progress / Account，确认截图中 0 裂图、0 白块、0 压扁侧栏、0 移动端裁切、0 横向溢出。
4. **合并 `main`、推送远端、部署 `cvkit-render` 与 `cvkit` Pages，并执行线上 `https://codecv.zalize.com` 实测探针。**
