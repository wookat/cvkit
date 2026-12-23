# cvkit Figma Studio UI3 全站视觉与前端 UI 架构重设计规范

- **日期**: 2026-12-24
- **状态**: 已基于 V3.1 交互原型定稿，待用户确认实施计划后进入执行
- **交互原型依据**: [cvkit_figma_prototype.html](file:///C:/Users/yotal/.gemini/antigravity/brain/d724162c-f6ff-4d51-a1a1-86d86890f89d/cvkit_figma_prototype.html)（经 3 轮桌面实拍复查，工作台 8.0/10、模板与文件浏览器 8.3/10）
- **取代文档**: `docs/standards/adr/0003-warm-paper-atelier-design-system.md`（废弃 Warm Paper Atelier 暖黄底色、粗棕边框、卡片投影与手搓原语）

---

## 1. 设计目标与反模式约束

### 1.1 视觉定位：Figma Studio UI3 × Figma Community × Figma File Browser
面向高信息密度的 Markdown 简历与多版本投递工作台，采用**零阴影扁平 + 浅灰填充控件（Tonal Controls）+ 点阵画布 + 语义功能色标**体系：
1. **严格零投影（Zero Drop-Shadow）**：全站常规界面与弹出层均采用 `box-shadow: none`，依靠 `1px` 极细分割线与 2–3 阶中性色块明度差构建清晰层次。
2. **去卡片堆砌（De-cardification）**：抛弃“灰底套白圆角大卡片 + hover 阴影上浮”的旧式后台模板套路；工作台用无缝贴边多栏，模板中心用柔和色块舞台（Tonal Stage），我的简历与投递进度默认采用紧凑扁平列表（支持切缩略图视图）。
3. **填充色块控件 + 电光蓝精准聚焦**：输入框、分段开关、次级按钮采用无黑框柔和填充底色（`--surface-subtle`），hover 轻加深，聚焦或选中时呈现标志性电光蓝边框（`--brand-ring` / `--accent-fg`）。
4. **语义功能色打破素坯死板**：工作区主体保持干净中性，仅在明确语义处使用 4 组功能色——品牌电光蓝（交互主焦点）、组件紫 `#9747FF`（大简历母库可复用模块）、祖母绿 `#14AE5C`（ATS/一页贴合/Offer）、珊瑚橙 `#F24822`（溢出警示/删除）与琥珀黄（草稿/筛选中）。
5. **全站统一高密度标尺**：桌面顶栏 `48px`（编辑器 `44px`），工作台控件 `28px`，常规按钮/输入 `32px`，圆角收敛至 `4px / 6px / 8px / 10px`。

### 1.2 全局不变量（严禁破坏）
- **品牌与域名**：保持 `cvkit` 与 `https://codecv.zalize.com`，仅使用 `npm`。
- **渲染与序列化零回归**：`scripts/verify-render.mjs` 保持 `114/114 identical, regression=0`，不修改 `shared/mth/` 或 114 套皮肤 CSS。
- **工程门禁**：`npm run gate`（Biome 0 errors、`tsc --noEmit` 0 errors、Vitest 全绿、渲染比对 114/114）与 `npm run build` 必须全通。
- **性能与字体**：禁止引入外部 Google Fonts CDN，保留自托管字体与静态 WebP 封面；`cmdk` 命令面板按需懒加载，新增 UI 库统一归入独立 `vendor-ui` chunk，保持入口包轻量（`index.js <= 95 kB` gzip 友好）。
- **免登录与 Z Account 兼容**：本地草稿、云端同步、MCP、AI 与移动端 `390×844` 零横向溢出全部保留。

---

## 2. 前端 UI 技术栈升级（零妥协替换手搓层）

彻底淘汰手搓的 342 行 `Icon.tsx`、手写 `focusTrap.ts`、手写 Portal/定位 `Popover.tsx` / `Dialog.tsx` / `Drawer.tsx` / `Tabs.tsx` 与手写 Toast 栈，引入行业标准现代 React 19 + Tailwind v4 工具栈：

| 层次 | 选型 | 职责 |
| --- | --- | --- |
| 无头交互底座 | `@base-ui/react` (`^1.10`) | 驱动 `Dialog`、`Drawer`（Base UI Dialog 侧抽形态）、`Popover`、`DropdownMenu`（Base UI Menu）、`Tabs`、`Switch`、`Slider`，原生负责焦点陷阱、Escape 栈、ARIA 与回焦 |
| 图标系统 | `lucide-react` (`^1.96`) | 统一 `strokeWidth={1.65}` 精细线性图标，取代手搓 SVG path 与所有残留 Emoji |
| 可拖拽分栏 | `react-resizable-panels` (`^4.28`) | 桌面编辑器左右侧栏与源码/画布的平滑拖拽调宽与折叠 |
| 全局命令面板 | `cmdk` (`^1.1`) | 懒加载 `⌘K` / `Ctrl+K` 全局命令框：跳转页面、切换模板、新建简历、切浅/深画布 |
| 扁平通知 | `sonner` (`^2.0`) | 取代手写 Toast 队列，经 `FeedbackProvider` 统一封装为全站零阴影扁平样式 |
| 样式引擎 | `Tailwind CSS v4`（已有） | 配合 `tokens.css` 语义 CSS 变量直通浅色/深色双主题 |

---

## 3. 语义 Token 体系（WCAG 2.2 AA 实算校验）

统一在 `web/src/design-system/tokens.css` 中定义三层 Token，**全站禁止 `!important` 与非零 `box-shadow`**：

| Token | Light（Figma Studio Light） | Dark（Figma Studio Dark，`html.cv-dark`） | 用途与对比度基线 |
| --- | --- | --- | --- |
| `--surface-canvas` | `#EEF0F3` | `#1A1A1D` | 点阵画布与浅背景槽 |
| `--surface-dot` | `#D3D6DD` | `#2C2C32` | 点阵画布 `20px` 极细圆点 |
| `--surface-card` | `#FFFFFF` | `#262629` | 面板、顶栏、列表、弹窗主表面 |
| `--surface-subtle` | `#F4F4F6` | `#323236` | 填充色块控件（输入/分段/次按钮） |
| `--surface-hover` | `#E9E9EE` | `#3F3F46` | 填充控件 hover 与轻高亮 |
| `--border-default` | `#E5E6EB` | `#3A3A40` | 1px 建筑极细分割线 |
| `--border-strong` | `#8E929E` | `#767682` | 控件强调边（对比度 ≥ 3.0:1） |
| `--swatch-ring` | `rgba(0,0,0,0.14)` | `rgba(255,255,255,0.28)` | 色块取色圈（确保黑块在暗色下可见） |
| `--ink-primary` | `#18181B` | `#F8F8FA` | 主文字（≥ 14:1） |
| `--ink-secondary` | `#52525B` | `#D4D4D8` | 次文字（≥ 6.5:1） |
| `--ink-muted` | `#5E5E68` | `#A1A1AA` | 辅助文字与元数据（≥ 5.5:1） |
| `--action-primary-bg` | `#0072E5` | `#0072E5` | 电光蓝主 CTA（白字对比度 4.64:1 ≥ 4.5） |
| `--action-primary-hover` | `#005EC4` | `#0063CC` | 主 CTA hover |
| `--action-primary-fg` | `#FFFFFF` | `#FFFFFF` | 主 CTA 文字 |
| `--accent-fg` | `#005EC4` | `#66C2FF` | 蓝字/选中文字/焦点高亮（≥ 5.2:1） |
| `--accent-soft` | `#E6F3FF` | `#163047` | 选中浅蓝底 |
| `--brand-ring` | `#0D99FF` | `#249DF7` | 聚焦外框与 A4 蓝框选线 |
| `--comp-fg` / `--comp-soft` | `#7B2CBF` / `#F3EBFF` | `#D4A6FF` / `#2E2040` | 大简历母库可复用组件紫 |
| `--shadow-sm / md / lg` | `none` | `none` | 强制零阴影 |

---

## 4. 全站页面与工作台改造蓝图

### 4.1 顶栏外壳与 `⌘K` 命令面板（`App.tsx` + `CommandPalette.tsx`）
- 桌面顶栏统一为 **`48px` 扁平条**：左侧 4 色几何块 `cvkit` 标志 + 4 核心入口（`模板中心` / `我的简历` / `大简历母库` / `投递进度`）+ `发现` 下拉（Base UI Menu）；右侧 `⌘K 搜索` 按钮 + `继续编辑`（按需）+ 浅/深画布切换 + 简洁账号胶囊。
- 全局监听 `Cmd/Ctrl + K` 懒加载打开 `CommandPalette`，支持直达全部路由、搜索 114 套模板直开编辑器、切换浅/深色。
- `<1024px` 保留底部 `56px` 扁平 4-Tab 导航（去模糊重投影，改 `1px` 顶线）。

### 4.2 落地页（`Landing.tsx`）
- 48px 独立营销顶栏（不泄漏编辑器内部控件）：4 色几何 `cvkit` 标 + `简历广场` + 浅/深切换 + `登录` + `免费打开工作台`。
- 两行清晰无碰撞 Hero：第一行 `像在 Figma 里一样，打磨`，第二行留足间距放置 Figma 蓝框选中框（`Frame · A4 像素级排版` 标 + 4 个 `6×6` 白底手柄包裹 `每一份精准简历`）。
- 交互式点阵画布展示窗：左侧紧凑母库组件开关（真实可切）、中间真实 `210:297` 比例精选简历预演、右侧实时主题色点选与一键进入工作台；下方 4 格语义色图标能力带 + 8 套静态 WebP 柔和色块舞台预览 + 简洁 SEO 页脚。

### 4.3 模板社区（`TemplateGallery.tsx`）
- 去掉外层带框三行大盒子与 6 列邮票阴影卡；改为 Figma Community 扁平布局：
  - 顶部标题 + 数量徽章 + 填充色块搜索框（带搜索图标与一键清空 `×`）+ 收藏筛选 + 紧凑无边框三轴浅灰胶囊筛选（选中呈浅蓝底 `--accent-soft` + 蓝字 `--accent-fg`）。
  - 4 列（`xl:grid-cols-4` / `2xl:grid-cols-5`）**柔和色块舞台（Tonal Stage）**展示 `aspect-[210/297]` WebP 封面，零投影，hover 时出现 `1.5px` 电光蓝边框，下方直接呈现干净标题、标签与扁平 `套用` 按钮。
  - 点击卡片打开 Base UI `Dialog` 预览窗，左侧筛选列表 + 右侧点阵画布与 `A4 · 210 × 297 mm` 画板头。

### 4.4 Figma UI3 编辑器工作台（`EditorPage.tsx` + `EditorToolbar.tsx` + `InspectorPanel.tsx` + `PreviewPane.tsx`）
- **44px 紧凑工作室顶栏**：返回 + 填充态行内标题 + 居中三段布局切换（`双栏` / `源码` / `纯净画布`）+ `内容模式` 切换 + 页数与真实缩放步进器 + 左/右侧栏折叠按钮 + 历史 / AI / 明暗切换 + **唯一蓝色主按钮 `导出 ▾`**（Base UI Menu）。
- **桌面 `>=1024px` 真实可拖拽分栏（`react-resizable-panels`）**：
  1. **左侧可折叠面板（`大纲图层` / `母库组件 ◆` 双 Tab）**：`大纲图层` 实时解析当前 Markdown 的 `#` / `##` 标题点击跳转到对应行；`母库组件` 复用既有 `MasterLibrary` 拖拽/多版本/JD 裁剪能力，换用中性底 + 左侧紫色竖条样式。
  2. **中间源码/内容区**：升级 `studioCmTheme.ts`（中性白/暗石墨底 + 电光蓝光标与选区 + CodeMirror 原生精准软换行行号）。
  3. **中间主画布（`PreviewPane.tsx`）**：点阵画布背景（`.canvas-stage`）+ Figma 风格蓝字 `A4 画板 · {tplName}` + `210 × 297 mm · {zoom}%` 顶栏 + **零阴影 `1px` 蓝边/灰边纯白 A4 纸** + 清晰虚线分页提示线。
  4. **右侧可折叠属性检查器（`InspectorPanel.tsx`）**：取代原本藏在弹窗里的排版设置，桌面常驻可折叠——包含版式快切入口、正文字号/行距 `28px` 步进器、字体选择、带深色对比圈的 8 色点缀色板 + 自选器、目标页数与 Base UI `Switch` 智能一页收敛、实时 A4 填充健康度进度条、头像上传、快捷复制源码/导出长图。移动端 `<768px` 自动收进底部抽屉/Popover，确保 `390×844` 零裁切。

### 4.5 文件浏览器、投递追踪与其余二级页
- **`ResumeList.tsx`**：支持「扁平列表（默认）/ 柔和色块缩略图」切换 + 实时搜索 + 文档线性图标 + `1P` 页数徽章 + 行内 hover 快捷操作（`编辑` / `上云` / `•••` Base UI Menu），彻底去除卡片投影。
- **`ProgressPage.tsx`**：顶部新增 3 格扁平漏斗汇总条（总投递 / 面试推进中 / 已获 Offer）+ 扁平阶段筛选胶囊 + 紧凑可折叠录入条 + 带公司缩写色标与行内彩色阶段下拉的扁平表格。
- **全站清扫**：`MasterManagerPage.tsx`、`MasterItemCard.tsx`、`JdTailorPanel.tsx`、`AccountPage.tsx`、`CommunityPage.tsx`、`AdminPage.tsx`、`BuilderChat.tsx`、`AiPanel.tsx`、`VersionHistoryDrawer.tsx`、`LoginPromptModal.tsx` 全面移除 `Warm Paper Atelier` 文案、`font-atelier-serif`、`shadow-[var(--shadow-*)]` 与粗棕边框，统一落到 Figma Studio UI3 原语与 Token。
- **文档同步**：更新 `docs/standards/01-design-system.md`，新增 `docs/standards/adr/0004-figma-studio-ui3-baseui-design-system.md`。
