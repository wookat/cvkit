# 01 · 设计系统规范 — Figma Studio UI3（零阴影高密度创作工作台）

> **权威真源**：`web/src/design-system/tokens.css` 与 `web/src/design-system/index.ts`
> **生效架构决策**：[ADR-0004](adr/0004-figma-studio-ui3-baseui-design-system.md)（取代 ADR-0003 Warm Paper Atelier）

## 1. 核心视觉原则
1. **严格零阴影（Zero Drop-Shadow）**：全站所有常规卡片、顶栏、弹出层、抽屉与 A4 画板均强制 `--shadow-sm/md/lg: none`，依靠 `1px` 极细分割线与 2–3 阶中性色块明度差构建清晰层级。
2. **去卡片堆砌（De-cardification）**：编辑器使用无缝可拖拽分栏；模板社区使用 4 列柔和色块舞台（Tonal Stage）；我的简历与投递进度默认采用紧凑扁平列表。
3. **填充色块控件 + 电光蓝聚焦**：输入框、分段开关与次按钮采用无黑框柔和填充底色（`--surface-subtle`），聚焦或选中时亮出电光蓝边线（`--brand-ring` / `--accent-fg`）。
4. **语义功能色分工**：品牌电光蓝 `#0072E5` / `#0D99FF`（主焦点与主 CTA）、组件紫 `#7B2CBF` / `#D4A6FF`（大简历母库可复用模块）、祖母绿 `#0D7A40` / `#6EE7B7`（ATS 与一页贴合）、珊瑚橙 `#D93818` / `#FFA08C`（溢出警示与删除）。

## 2. 前端 UI 原语底座
- **无头交互**：`@base-ui/react`（`Dialog`、`Drawer`、`Popover`、`Menu`、`Tabs`、`Switch`、`Slider`）
- **线性图标**：`lucide-react`（统一 `strokeWidth={1.65}`，通过 `Icon` 包装导出）
- **拖拽分栏**：`react-resizable-panels` v4（`Group` / `Panel` / `Separator`）
- **命令面板与轻提示**：`cmdk`（懒加载 `⌘K` 全局命令面板）+ `sonner`（零阴影扁平 Toast）

## 3. WCAG 2.2 AA 自动化门禁
由 `web/src/design-system/designSystem.test.ts` 在 `npm run gate` 中持续校验：
- `tokens.css` 与 `index.css` 零 `!important`、零投影（`--shadow-sm/md/lg === 'none'`）
- Light (`:root`) 与 Dark (`html.cv-dark`) 全部正文/辅助字/CTA/强调色对比度 ≥ `4.5:1`，`--border-strong` ≥ `3.0:1`
- 色块取色器强制 `var(--swatch-ring)` 对比圈，确保纯黑取色块在深色面板上清晰可见
