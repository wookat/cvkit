# cvkit 全站前端 UI 设计规范与基础组件体系（Design System v2）

**日期**：2026-12-26  
**状态**：待确认（Draft for Approval）  
**适用范围**：cvkit 全部 SPA 页面（12 个主页面 + 所有抽屉/弹窗/工作台组件）与 5 个 SSR 页面（`/gallery`、`/jianli/*`、`/p/:id`、`/r/:id`、`/t/:id`）。  
**与社区重构的协同顺序**：**Step 1** 落地本规范、共享 Token 与基础组件库 → **Step 2** 全站现有 SPA 页面及 `/r/:id`、`/t/:id` 统一迁移巡检 → **Step 3** 按本规范实施《[社区与简历经验体系重构设计方案](2026-12-26-community-experience-refactor-design.md)》（含 `/gallery`、`/jianli/*`、`/p/:id` 同步对齐）。

---

## 1. 设计理念与美学定位（Intent & North Star）

cvkit 是一个**「文档画布 + 模板社区 + AI 协同工作台」**合一的专业效率工具，而非营销展示站或重后台管理系统。全站采用 **cvkit Studio Flat（演进自 Figma UI3 与 Linear 的精准扁平工作台规范）**：

1. **纸张为主角，Chrome 退居幕后**：所有应用框架坚持**严格零投影（Zero Drop-Shadow）**，通过 5 级明度表面 + 1px 精准边界表达层级，让简历 A4/Letter 白纸、真实模板封面和内容结构成为唯一视觉焦点。
2. **高密度但不拥挤**：采用严格的 **4px 基准空间阶梯** 与 **3 档容器宽度**——工作台与编辑器紧凑高效，阅读页与社区详情留足行距与呼吸感。
3. **彻底告别系统原生丑控件（Zero OS-Native Controls）**：所有下拉框、可搜索选择器、复选框、单选组、滑块、开关、悬浮提示、手风琴、弹窗与抽屉，**100% 基于 `@base-ui/react`（v1.10）无头原语封装**，确保 Windows / macOS / 移动端浅深双主题视觉、圆角、边框、键盘导航与动画完全一致。
4. **可量化、可门禁**：每条规范（色彩 Token、圆角、零原生 `<select>`、零 `shadow-*`、零非法圆角）均配套自动化测试防回归，而不是“写了没人守的 PPT 规范”。

### 非目标与反目标
- **非目标**：不引入 Ant Design / Mantine / HeroUI 等重型预样式 UI 框架（避免 300KB+ 包体膨胀与后台风格冲突）；不修改用户简历内部 `.re-render` 200 套皮肤渲染 CSS。
- **反目标**：禁止在页面上混用系统原生 `<select>` / `<input type="checkbox">` / `<input type="range">`；禁止手写散乱圆角（如 `rounded-[5px]` / `rounded-[7px]` / `rounded-xl`）与裸十六进制颜色（除简历纸张/用户选色数据外）；禁止用装饰性渐变压过内容本身；禁止在无序列表上强行加 `01/02/03` 装饰编号。

---

## 2. 方案对比与技术栈选型（Approaches）

| 维度 | 选定方案 | 备选方案及放弃理由 |
| --- | --- | --- |
| **开源组件底座** | **全面基于仓库已安装的 `@base-ui/react@1.10` + Tailwind CSS v4 + `lucide-react` + `cmdk` + `sonner` + `react-resizable-panels`** | 放弃 AntD/Mantine（包体大、后台风强、与 Tailwind v4 冲突）；放弃额外装 Radix/shadcn（与 `@base-ui/react` 运行时重叠） |
| **视觉语言** | **Studio Flat（零阴影 + 1px 细线 + 柔和色块舞台 + 4/6/8/10px 精准圆角）** | 放弃 Editorial SaaS 微投影大圆角风（降低编辑器/母库工作台信息密度且需重写现有全部编辑器 Chrome） |
| **落地策略** | **规范文档 + 升级设计系统原语 + 全站分模块迁移 + 自动化合规门禁测试** | 放弃仅写文档不改旧页（导致新旧两套风格长期撕裂） |

---

## 3. 三层 Design Token 架构（`web/src/design-system/tokens.css` + `shared/designTokens.ts`）

保持并补齐严格的 **Primitive（原子层）→ Semantic（Light/Dark 语义层）→ Component / Tailwind `@theme`（组件层）** 三层结构，所有色彩组合通过 **WCAG 2.2 AA**（正文 `>= 4.5:1`，UI 边界与控件 `>= 3.0:1`）。

> **SPA 与 Workers SSR Token 共享策略（架构决策）**：由于 `tokens.css` 使用 Tailwind v4 指令（`@theme inline` / `@layer base`）无法直接由 Cloudflare Pages Functions 原样下发，Step 1 新增零依赖常量模块 `shared/designTokens.ts` 导出权威 Light Token（色值、圆角、字栈、容器宽、6 色舞台底色）。SSR 页面统一采用 Light 纸感基准（零主题闪烁，契合搜索引擎与简历阅读场景），由 `functions/_seo/render.ts` 引用 `shared/designTokens.ts` 生成统一 `SSR_BASE_CSS` 与 `SSR_NAV_CSS`，保证 5 个 SSR 路由与 SPA 视觉零偏差。

### 3.1 表面与层级系统（5 级无阴影海拔）

| 层级 | Token | Light 值 | Dark 值 | 语义用途 |
| --- | --- | --- | --- | --- |
| L0 画布底 | `--surface-canvas` | `#EEF0F3` | `#1A1A1D` | 编辑器点阵画布、抽屉内嵌底色、页面对比背景 |
| L1 页面主面 | `--surface-card` | `#FFFFFF` | `#262629` | 页面主体、标准卡片、顶栏、侧边栏、表格底 |
| L2 控件填底 | `--surface-subtle` | `#F4F4F6` | `#323236` | 输入框、下拉触发器、次要按钮、Tabs 轨道、表头、柔和色块卡 |
| L3 交互悬停 | `--surface-hover` | `#E9E9EE` | `#3F3F46` | 控件 hover、菜单高亮项、列表悬停底 |
| L4 浮层叠加 | `--surface-card` + `--border-floating` | `#FFFFFF` + `#C8CCD6` | `#262629` + `#545460` | Dropdown / Select / Combobox / Popover / Tooltip / Dialog / Drawer |
| 遮罩层 | `--surface-scrim` | `rgba(24,24,27,0.44)` | `rgba(10,10,12,0.72)` | Modal 与 Drawer 背景遮罩 |

### 3.2 边界与品牌语义色

- **边界 4 阶**：`--border-default`（卡片与分割线）→ `--border-control`（表单与选择器静止边框）→ `--border-floating`（浮层轮廓，替代投影）→ `--border-strong`（悬停强化边框）。
- **文字 3 阶**：`--ink-primary`（主文本/标题）→ `--ink-secondary`（正文描述/导航/标签）→ `--ink-muted`（辅助时间/占位/图标）。
- **主品牌与功能语义色**：
  - 主动作电光蓝：`--action-primary-bg` (`#0072E5`) / `--accent-fg` / `--accent-soft` / `--brand-ring`（统一聚焦环 `2px solid var(--brand-ring)`）。
  - 组件/母库语义紫：`--comp-fg` (`#7B2CBF` / Dark `#D4A6FF`) / `--comp-soft` / `--comp-border`（专用于「大简历母库」、AI 派生、模板组件标识）。
  - 状态色：`success`（通过/已公开/Offer）、`warning`（未保存/待审/超页提醒）、`danger`（删除/错误/雷区）。
- **6 色柔和舞台色（Tonal Stages）**：`--stage-blue / purple / green / neutral / coral / amber`，专用于简历缩略图与展示卡片背景，禁止高饱和纯色直接铺底。

### 3.3 Z-Index 严格阶梯（禁止随意写 `z-[9999]`）

```css
--z-base: 0;       /* 常规文档流 */
--z-sticky: 20;    /* 页内吸顶工具条 / 表头 / 侧栏 */
--z-header: 30;    /* 全局 48px 顶栏 & 移动端 56px 底栏 */
--z-drawer: 55;    /* 侧滑抽屉（Base UI Portal） */
--z-modal: 65;     /* 居中弹窗 Dialog & CommandPalette */
--z-popover: 70;   /* Select / Combobox / DropdownMenu / Popover（高于 Dialog 确保弹窗内下拉框不被遮挡） */
--z-tooltip: 75;   /* Base UI Tooltip */
--z-toast: 80;     /* Sonner 全局轻提示（与 Feedback.tsx 统一走 var(--z-toast)） */
```
*(配合 `#root { isolation: isolate; }`，所有 Portal 浮层均自然高于主文档流；修复 `Feedback.tsx` 硬编码 `zIndex: 9999` 改为统一引用 `var(--z-toast)`)*

---

## 4. 字体、字阶与排版规范（Typography）

### 4.1 字体族
- **UI 正文字体（`--font-sans-stack`）**：`'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', 'Noto Sans SC', sans-serif`（中英混排字重均衡，零外部字体阻塞首屏）。
- **等宽数据字体（`--font-mono-stack` + `.font-studio-mono`）**：`'JetBrains Mono', ui-monospace, 'SFMono-Regular', 'Cascadia Code', Menlo, Consolas, monospace`，强制开启 `font-variant-numeric: tabular-nums`，仅用于页码、字数统计、日期时间、版本号、快捷键 `kbd`、模板 ID 与代码片段。

### 4.2 7 级字阶与行高契约（严守 `>= 11px` 下限）

| 级别 Token | 字号 | 字重 | 行高 | 字距 | 严格使用场景 |
| --- | --- | --- | --- | --- | --- |
| `--text-display` | `36px` (Mobile `28px`) | `700` | `1.18` | `-0.03em` | 仅限官网 Landing Hero 主标题 |
| `--text-h1` | `22px` (Mobile `20px`) | `600` | `1.3` | `-0.02em` | 所有业务页面 `PageHeader` 主标题 |
| `--text-h2` | `16px` | `600` | `1.4` | `-0.01em` | 页面二级分区标题 `SectionHeader`、文章 H2 |
| `--text-h3` | `14px` | `600` | `1.45` | `0` | 卡片标题、弹窗/抽屉标题、品牌名 |
| `--text-body` | `13px` | `400/500` | `1.55` | `0` | 标准正文、中号控件（`md` Button / Input / Select） |
| `--text-dense` | `12px` | `400/500` | `1.5` | `0` | 顶栏导航、紧凑控件（`sm`）、表格单元格、卡片摘要、次要描述 |
| `--text-micro` | `11px` | `500` | `1.35` | `0` | 表单 Field Label、Badge、时间戳、辅助提示、表头列标题 |

- **阅读行宽上限**：文档/文章/指南详情正文容器严格限制在 `max-w-[72ch]`（`reading` 壳 `800px`），段落行高 `1.7`，段距 `12px`。
- **禁用 AI 模板味排版**：禁止英文小标题强行全大写 + 超大字距；禁止标题内无意义单字高亮；业务正文与普通控件严守 `>= 11px` 下限。
- **高密度画布微缩例外（架构决策）**：`10px–10.5px` 仅允许用于高密度工作室专业控件角标、快捷键 `kbd` 与迷你 A4 纸张线框示意图（`Landing` / `TemplatePickerDialog` / `PreviewPane` 标尺），不强制推高导致窄侧栏换行破裂。

---

## 5. 间距、栅格与空间节奏（Spacing & Grid）

### 5.1 4px 基准间距阶梯（全部新增至 `tokens.css` 语义变量）

| 语义变量 | 像素 | Tailwind 对应 | 强制适用场景 |
| --- | --- | --- | --- |
| `--space-1` | `4px` | `gap-1` / `p-1` | 图标与徽标微间距、下拉菜单内边距、紧邻标签组 |
| `--space-1-5` | `6px` | `gap-1.5` | 按钮图标与文字间距、紧凑筛选芯片间距 |
| `--space-2` | `8px` | `gap-2` | 同组控件间距（按钮组、输入框组、表单项 label 与控件） |
| `--space-3` | `12px` | `gap-3` / `p-3` | 紧凑卡片内边距（`Card padding="sm"`）、表单网格槽距、密集双栏卡片间距 |
| `--space-4` | `16px` | `gap-4` / `p-4` | 标准卡片内边距（`Card padding="md"`）、移动端页边距 `px-4`、标准卡片网格槽距 |
| `--space-5` | `20px` | `gap-5` / `p-5` | 宽松卡片/弹窗正文（`Card padding="lg"`）、主内容纵向区块间距 |
| `--space-6` | `24px` | `gap-6` / `py-6` | 桌面端页边距 `sm:px-6`、页面主容器垂直留白、独立大板块间距 |
| `--space-8` | `32px` | `gap-8` / `py-8` | 详情页章节大分隔、落地页内容块缓冲 |
| `--space-12` | `48px` | `py-12` | 仅限官网 Landing 章节大呼吸留白 |

### 5.2 4 档容器宽度与 12 栏响应栅格

| 容器档位 (`PageShell tier`) | 最大宽度 | 页边距 | 适用页面 |
| --- | --- | --- | --- |
| `reading` | `800px` | `px-4 sm:px-6 py-6` | 帖子详情、面经详情、简历经验正文、单栏聚焦阅读页 |
| `workspace` | `1200px` | `px-4 sm:px-6 py-6` | 我的简历、投递进度、账号中心、管理后台、社区广场、Docs |
| `gallery` | `1360px` | `px-4 sm:px-6 py-5` | 模板中心、大简历母库工作台、官网 Landing 主体 |
| `studio` | `100%` (`h-screen overflow-hidden`) | `0` | 简历编辑器（`EditorPage`）、实时观摩导演台（`LiveWatchPage`） |

**标准内容栅格规则**：
- **模板 / 作品缩略图栅格**：`grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-6`（固定 `210/297` 比例）。
- **业务卡片栅格（母库条目 / 投递卡片 / 经验宝典）**：`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4`（当右侧分屏或 Agent 坞展开时自动收缩为 1 栏，杜绝卡片挤扁）。
- **KPI 指标条**：固定 `grid-cols-2 sm:grid-cols-3` 或 `sm:grid-cols-4`，`gap-3`，统一单行紧凑高度。
- **表单多列布局**：移动端 1 列，平板 2 列（`sm:grid-cols-2`），桌面宽表最多 3 列（工具筛选条例外最多 6 格），所有输入项统一底部对齐。

---

## 6. 圆角规范（Precision Radius — 严格 5 档）

彻底收口全站 195 处散落手写圆角，仅允许使用以下 5 个语义圆角 Token（且严格遵守**「外圆角 = 内圆角 + 内边距」**视觉同心原则，如 `Dialog` 外 `10px`、`Card` 外 `8px` → 内控件 `6px` → 内小徽标 `4px`）：

| Token | 像素 | 允许使用对象 |
| --- | --- | --- |
| `--radius-sm` | `4px` | `Badge`、小标签、`Checkbox`、`kbd`、Segmented `Tabs` 内滑块、行内代码 |
| `--radius-md` | `6px` | `Button` (`sm`/`md`)、`IconButton`、`Input`、`Select`、`Combobox`、`Textarea`、`SearchInput`、菜单项、筛选胶囊 |
| `--radius-lg` | `8px` | `Card`、`Alert`、`DataTable` 外框、`Popover`、`DropdownMenu`、`Select` 弹层、`Button size="lg"`、横幅条 |
| `--radius-xl` | `10px` | `Dialog`、`MediaFrame` 柔和舞台外框、官网 Hero 展示框 |
| `--radius-full` | `9999px` | `Avatar` 圆形头像、`Switch`、`Slider` 轨道与圆点、状态呼吸点 |

---

## 7. 开源无头底座与完整基础组件规范（`web/src/design-system/`）

### 7.1 控件统一尺寸与交互态规范

| 尺寸 (`size` / `controlSize`) | 高度 | 字号 | 水平内边距 | 圆角 | 适用位置 |
| --- | --- | --- | --- | --- | --- |
| `xs`（工作室微紧凑） | `24px` (`h-6`) | `11px` | `8px` (`px-2`) | `--radius-sm` | 专用于高密度工作室行内工具条（`InspectorPanel` / `StructuredFormEditor` / `AiAgentPanel` / `MasterLibrary` 拖拽行），普通业务表单禁用 |
| `sm` | `28px` (`h-7`) | `12px` | `10px` (`px-2.5`) | `--radius-md` | 顶栏、工具条、表格行内、侧边属性面板、紧凑抽屉 |
| `md`（默认） | `32px` (`h-8`) | `13px` | `12px` (`px-3`) | `--radius-md` | 常规表单、页面顶栏主动作、搜索框、弹窗内控件 |
| `lg` | `40px` (`h-10`) | `13px` | `16px` (`px-4`) | `--radius-lg` | 官网 Hero CTA、登录/空状态主按钮、宽大表单主操作 |

**统一交互状态矩阵**：
- **Default**：浅填底 `--surface-subtle` + `--border-control`（按钮主动作除外）。
- **Hover**：`--surface-hover` + `--border-strong`，过渡 `100ms ease`。
- **Focus-Visible**：`2px solid var(--brand-ring)`（`outline-offset: 1px`），表单输入框聚焦切为 `--surface-card` 白底 + `--brand-ring` 边框。
- **Active / Selected**：`--accent-soft` 底 + `--accent-fg` 字（或菜单内勾选图标 `check`）。
- **Disabled**：`opacity-50 cursor-not-allowed`，禁止响应点击。
- **Error**：边框切为 `--status-danger-fg`，下方展示 `11px` `role="alert"` 明确修复建议。

### 7.2 完整组件目录与改造清单（全部走 `@base-ui/react@1.10`）

| 组件 | 状态 | 底层原语 | 核心职责与改造点 |
| --- | --- | --- | --- |
| **`Select`** | **重做（核心）** | `@base-ui/react/select` | **100% 替换全站 31 处原生 `<select>`**！支持 `options: SelectOption[]`（含分组 `group`、副标题 `description`、图标、禁用态）、`value` / `onValueChange`、Portal 碰撞定位（`z-[var(--z-popover)]` 绝不被弹窗/溢出裁剪）、键盘上下/字母检索、选中勾号、浅深双色统一外观 |
| **`Combobox`** | **新增** | `@base-ui/react/combobox` | 可搜索下拉选择器（同时支持**封闭列表检索**与 `allowCustomValue` **自由输入自定义值**）：Step 2 落地至 `ByokSettingsCard`（任意模型 ID + 推荐项速选）、`AiAgentPanel` / `StructuredFormEditor`（22 场景分组检索）与 `InspectorPanel`（字体检索） |
| **`Checkbox`** | **新增** | `@base-ui/react/checkbox` | **100% 替换全站原生 `<input type="checkbox">`**！16×16px，`--radius-sm`，内置可点击 `<label>` 与 `indeterminate` 半选态（支持我的简历批量全选） |
| **`RadioGroup`** | **新增** | `@base-ui/react/radio` + `radio-group` | 卡片式 / 行内式单选组：Step 1 建成并单测完备，Step 3 优先落地至社区发帖类型、举报原因与导出/展示选项 |
| **`Slider`** | **升级推广** | `@base-ui/react/slider` | 复用现有 `Slider`，增加可选 `label` + 右侧等宽数值读数；**100% 替换 `MasterPreviewPane` / `LiveWatchPage` 残留的原生 `<input type="range">`** |
| **`ColorField`** | **新增** | `Popover` + 2D HSV 色盘 + `SwatchPicker` + `Input` | **100% 替换 `InspectorPanel` 残留的 2 处系统原生 `<input type="color">`**！浮层内置预设色板、纯前端 2D 饱和度/明度色盘 + 色相滑条（保留非技术用户可视化自由选色体验，零系统弹窗）、`#RRGGBB` 校验输入，并支持语义特殊值（如头像边框 `'accent'`） |
| **`Tooltip` & `TooltipProvider`** | **新增** | `@base-ui/react/tooltip` | 根组件包裹全局 `TooltipProvider`（300ms 延迟）；`IconButton` 自动升级为自定义扁平深色 Tooltip（替代系统原生延迟丑提示） |
| **`Accordion`** | **新增** | `@base-ui/react/accordion` | Step 1 建成并单测完备；保留 `InspectorPanel` 现有默认展开工作流，Step 3 落地至社区经验 FAQ 与折叠章节，及 `DocsPage` 常见问题 |
| **`Divider`** | **新增** | `@base-ui/react/separator` | 水平/垂直 `1px` 分割线，支持可选居中文字标签 |
| **`Avatar`** | **新增** | `@base-ui/react/avatar` | 基于 Base UI Avatar，支持 `xs(24)/sm(28)/md(36)/lg(44)` 与证件照竖版模式，自动图片加载失败回退首字母彩块（确定性哈希配色） |
| **`MediaFrame`** | **新增** | 纯原语 | **图文与展示空间统一容器**（见第 8 节详细规范） |
| **`Card`** | **升级** | 纯原语 | 扩展 `variant?: 'default' \| 'tonal' \| 'accent' \| 'component' \| 'danger'` + `interactive` + 可选 `CardHeader` / `CardFooter` 槽位 |
| **`SectionHeader`** | **新增** | 纯原语 | 统一二级分区标题栏（图标 + 16px 标题 + 可选 Badge 计数 + 右侧操作槽） |
| **`DataTable`** | **新增** | 纯原语 | **轻量结构化表格壳组件**（`--radius-lg` + `border-default` + `surface-subtle` 11px 表头 + `divide-y` + 横向滚动防溢出 + `loading` / `empty` 态 + 可选 `mobileCards?: ReactNode` 槽位）：`ProgressPage` 与社区面经传入 `mobileCards` 实现 `< md` 自动切换卡片；`AdminPage` / `AccountPage` 密钥表走标准横向滚动表格；`ResumeList` 保留更适合文件浏览的 12 栏响应式列表 + 网格双视图 |
| **`Button` / `IconButton` / `Input` / `Textarea` / `SearchInput` / `Tabs` / `Switch` / `Dialog` / `Drawer` / `Popover` / `DropdownMenu` / `Badge` / `Alert` / `Skeleton` / `EmptyState` / `PageShell` / `PageHeader` / `FilterBar`** | **审计收口** | 现有原语 | 统一全部圆角 Token、`z-[var(--z-toast)]`、`PageShell` 补齐 `studio` 档、清理一切遗留裸像素圆角 |

> **关键向后兼容与迁移原则**：新 `Select` 独立文件 `web/src/design-system/primitives/Select.tsx` 导出，同时将全站全部 31 处（含 `Field.tsx` 调用点与页面内裸 `<select>`）一次性干净迁移为强类型 `options` + `onValueChange` 调用，彻底移除原生 `<select>` 封装，避免新旧两套并存。

---

## 8. 图片、简历纸张与空间结合规范（Image & Spatial Composition）

cvkit 是视觉文档产品，**图片与空间的结合直接决定产品高级感**。所有页面遵循以下 4 条硬规范（封装为 `MediaFrame` 原语）：

1. **4 种标准画幅比例（强制锁比例，确保 CLS = 0）**：
   - **简历 A4 纸张（`ratio="a4"`，`aspect-[210/297]`）**：用于模板中心、我的简历网格、公开简历广场、社区经验配套模板。纸面本身始终保持纯白 `#FFFFFF` + `1px solid var(--border-default)` 细边 + `object-contain object-top`，绝不裁剪头部姓名区。
   - **证件/形象竖照（`ratio="portrait"`，`aspect-[3/4]`）**：用于大简历个人档案头像上传预览与简历头像面板，`object-cover object-top`。
   - **用户圆形头像（`Avatar`，`1:1 rounded-full`）**：用于顶栏账号、社区发帖/评论作者、管理后台列表。
   - **案例/专题封面（`ratio="landscape"`，`aspect-[16/10]` 或 `4/3`）**：用于社区专题预览、画布局部截图（`LiveWatchPage` 指导钉），统一 `object-cover` + `1px` 内框边。
2. **柔和舞台（Tonal Stage）画框法**：
   - 所有简历缩略图必须置于 6 色柔和舞台中（`MediaFrame stage="blue|purple|green|neutral|coral|amber"`），外框 `--radius-xl`（`10px`）、内衬 `p-3.5 pb-2.5`、悬停仅边框平滑亮起 `border-[var(--brand-ring)]`（`110ms`），**禁用夸张缩放动效（会模糊简历精细文字）与花哨阴影**。
   - 信息与图片分离：标题、标签、模板名与操作菜单一律放在舞台**下方**（间距 `mt-2.5`，左主信息右操作按钮），**禁止在简历纸张上方堆叠半透明文字遮罩**（仅允许右上角放 1 个克制的选择框或精选角标）。
3. **图文混排间距与留白比例**：
   - 左图右文卡片（如社区帖子挂载简历卡片、经验专题主推卡）：缩略图固定窄宽（`w-16` 到 `w-24`），图文间距 `gap-3.5` 或 `gap-4`，右侧正文 `min-w-0 flex-1` 防止长标题撑破布局。
   - 图床与容错：统一走加载中 `Skeleton`（同比例占位）→ 加载成功淡入 → 失败优雅降级为居中图标占位，杜绝破图图标与高度跳动。

---

## 9. 全站 5 档响应式与自适应布局矩阵

| 断点 | 典型设备 | 顶栏 / 导航 | 页面网格与容器 | 抽屉 / 弹窗 / 表格自适应策略 |
| --- | --- | --- | --- | --- |
| **`< 640px`（`xs`）** | 390px 手机 | 48px 精简顶栏 + 56px 底部固定导航（含 `safe-pb`） | `px-4`，所有卡片与表单 1 列；模板缩略图 2 列；`FilterBar` / `Tabs` 横向滚动 + 右侧淡出提示 | 表格自动降级为 `Card` 堆叠视图；侧边抽屉满宽 `w-full`；编辑器/母库 AI 坞转为抽屉模式；弹窗 `92vw` |
| **`640–767px`（`sm`）** | 大屏手机/横屏 | 同上 | `px-6`，表单 2 列，卡片 2 列 | 搜索框与操作按钮自动换行不溢出 |
| **`768–1023px`（`md`）** | 平板 / 窄窗 | 精简顶栏 + 底部导航 | 模板 3 列，`DataTable` 表格视图解锁 | 抽屉 `max-w-[440px]` |
| **`1024–1279px`（`lg`）** | 13 寸笔记本 | 完整 48px 桌面顶栏（底部导航隐藏） | 模板 4 列；大简历母库右侧内联 AI 坞（`380px`）开启；编辑器左侧大纲默认折叠以保证 A4 画布充足宽度 | 编辑器支持「编辑 / 预览」或双栏分屏 |
| **`>= 1280px`（`xl`/`2xl`）** | 1280 / 1440+ 桌面 | 完整 48px 顶栏 + ⌘K 搜索框展开 | 全宽度 `gallery` (`1360px`)；`>= 1440px` 编辑器三栏（大纲 + 源码/表单 + 预览 + 右侧检视/AI 坞）全展开；母库分屏预览可用 | 完整工作室多窗格协作 |

---

## 10. 全站页面统一落地映射与自动化门禁

### 10.1 现有全部页面改造清单（Step 2）
- **全局壳层（`App.tsx`、`Feedback.tsx`、`CommandPalette.tsx`）**：挂载全局 `<TooltipProvider>`；`Feedback.tsx` 改用 `z-[var(--z-toast)]`；修复 `EditorPage` 缺少 `route.communityTemplateId` 守卫。
- **官网与模板中心（`Landing.tsx`、`TemplateGallery.tsx`、`TemplateSubmitDialog.tsx`、`TemplatePickerDialog.tsx`）**：统一 `PageShell` / `PageHeader` / `MediaFrame` / 新 `Select` / 圆角 Token 收口。
- **我的简历与投递进度（`ResumeList.tsx`、`ProgressPage.tsx`）**：迁移至 `PageShell` + `PageHeader` + 新 `Select`（5 处）+ 新 `Checkbox`（2 处）+ `MediaFrame`；`ProgressPage` 使用 `DataTable`（配 `mobileCards` 槽位），`ResumeList` 保留响应式文件列表与网格双视图并统一边框/圆角 Token。
- **大简历母库全家桶（`MasterManagerPage.tsx`、`MasterProfileHeaderCard.tsx`、`MasterPreviewPane.tsx`、`MasterTimelinePane.tsx`、`MasterAgentDock.tsx`、`MasterItemCard.tsx`、`MasterSpokenCapture.tsx`、`SaveToMasterDialog.tsx`、`MasterLibrary.tsx`）**：迁移全部 12 处原生 `<select>`（含 `MasterLibrary` 拖拽行走 `Select controlSize="xs"`）、1 处原生 checkbox、2 处原生 `<input type="range">` 至新原语，统一圆角与 `MediaFrame` 证件照框。
- **编辑器与实时导演台（`EditorPage.tsx`、`EditorToolbar.tsx`、`InspectorPanel.tsx`、`StructuredFormEditor.tsx`、`AiAgentPanel.tsx`、`LiveWatchPage.tsx`、`LiveVisualCompare.tsx`）**：迁移全部 9 处原生 `<select>`（其中 22 场景分组与字体选择升级为可搜索 `Combobox`，紧凑栏走 `xs`）、2 处原生 `<input type="color">`（升级为带 2D 色盘的 `ColorField`）、1 处原生 `<input type="range">`（升级为 `Slider`），全量采用 `Tooltip` 替换工具栏原生 `title`。
- **文档、账号、后台、访谈与 SSR 简历/模板页（`DocsPage.tsx`、`AccountPage.tsx`、`AgentIntegrationHub.tsx`、`ByokSettingsCard.tsx`、`AdminPage.tsx`、`BuilderChat.tsx`、`functions/r/[id].ts`、`functions/t/[id].ts`）**：迁移剩余原生 `<select>`（`DocsPage`）、`ByokSettingsCard` 升级为可自由输入的 `Combobox`、统一 `DataTable`（`AccountPage` 密钥表 & `AdminPage`）与圆角 Token；`/r/:id` 与 `/t/:id` 切换引用 `shared/designTokens.ts` 统一 SSR 样式。
- **社区与简历经验重构（Step 3，`CommunityPage.tsx` 及 4 个新子视图 + SSR `/jianli/*` & `/p/:id` & `/gallery`）**：直接 100% 按本规范与 `shared/designTokens.ts` 全新构建。

### 10.2 自动化规范门禁（`web/src/design-system/compliance.test.ts`）
在现有 `npm run gate` 的 Vitest 套件中新增全仓静态扫描单测，任何 PR 违反即直接红灯拦截：
1. **零原生下拉框**：扫描 `web/src/**/*.tsx`，断言 `<select\b` 数量 === `0`。
2. **零原生零散表单控件**：扫描 `web/src/**/*.tsx`（排除 `web/src/design-system/primitives/`），断言 `type="(checkbox|radio|range|color)"` 数量 === `0`。
3. **零应用阴影**：扫描 `web/src/**/*.tsx` 与 `web/src/design-system/tokens.css`，断言无 Tailwind `shadow-sm/md/lg/xl/2xl` 类。
4. **圆角收敛**：扫描 `web/src/**/*.tsx`，禁止出现应用级非规范圆角 `rounded-[Npx]`（要求全部收敛到 `rounded-[var(--radius-sm|md|lg|xl)]`、`rounded-full` 或 `rounded-none`；仅明确豁免迷你 A4 纸张线框示意图与画布拖拽微手柄使用的 `rounded-[2px]` / `rounded-[3px]`）。
5. **无旧站残留**：扫描 `shared/`、`functions/`、`web/src/`，断言无 `codecvcv.com` 与 `tcb.qcloud.la`。

---

## 11. 留给实现阶段的细节（Left to Builder）
- 单个 Base UI 组件内部的动画关键帧参数微调与 `Select` 滚动阴影处理；
- `Combobox` 模糊匹配的具体评分权重；
- 各业务页面分批重构的 Commit 拆分粒度与 Vitest jsdom 交互测试用例组织。
