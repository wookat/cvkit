# ADR-0004: 采用 Figma Studio UI3 零阴影扁平设计系统与 Base UI 前端原语栈

- **状态**：Accepted（取代 ADR-0003 `Warm Paper Atelier`）
- **日期**：2026-12-24

## 背景与痛点
旧版 Warm Paper Atelier 存在四项根源性体验与工程问题：
1. 偏黄暖底色 `#F6F3EC` + 粗棕边框 `#958A7B` + 冷蓝 `#1E40AF` 视觉互相冲突，全站大量卡片与 `box-shadow` 投影显得臃肿陈旧。
2. 14 个 UI 原语（含 342 行手写 SVG `Icon.tsx`、手写 `focusTrap.ts`、手写 Portal/定位 `Popover.tsx` 与 Toast 队列）全部手工维护，交互精度与扩展成本失衡。
3. 编辑器排版控件隐藏在二级 Popover 内，且三栏宽度固定不可拖拽，不符合高信息密度简历创作工具的操作习惯。

## 决策
1. **设计语言升级为 Figma Studio UI3 零阴影扁平体系**：中性纯白/深石墨面板 + 点阵画布 + 柔和色块填充控件 + 标志性电光蓝聚焦与紫/绿/珊瑚功能色标；全站强制零投影，通过自动化测试锁死 WCAG 2.2 AA 对比度。
2. **零妥协替换 UI 原语底座**：引入 `@base-ui/react`、`lucide-react`、`react-resizable-panels`、`cmdk` 与 `sonner`，并在 `vite.config.ts` 独立拆分 `vendor-ui` chunk、按需懒加载 `CommandPalette`。
3. **工作台升级**：桌面端引入可拖拽四栏（实时 AST 大纲 / 紫色组件化母库 + CodeMirror + 点阵 A4 画板 + 右侧常驻可折叠 `InspectorPanel`）；我的简历与投递进度升级为扁平列表/缩略双视图与 3-KPI 漏斗追踪。

## 后果与约束
- `shared/mth/` 与 114 套皮肤 CSS 完全隔离不受影响，确保 `verify-render.mjs` 114/114 零回归。
- 全站所有新增交互组件必须基于 `@base-ui/react` 与 `lucide-react` 构建，禁止回退手写无障碍原语或引入阴影卡片。
