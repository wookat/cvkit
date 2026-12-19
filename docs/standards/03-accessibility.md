# 03 · 无障碍规范（WCAG 2.2 AA）

## 1. 色彩与对比度
- 常规正文（`<18px`）与背景对比度 **≥ 4.5:1**；大号标题（`≥24px` 或 `≥18.6px` 粗体）及表单边框/图标对比度 **≥ 3.0:1**。
- 严禁仅靠颜色表达状态：成功/告警/失败徽章与横幅必须同时包含明确文字或图标。

## 2. 键盘导航与焦点管理
- 全局统一 `:focus-visible { outline: 2px solid var(--accent-fg); outline-offset: 2px; }`，严禁无替代样式地 `outline: none`。
- **所有 `Dialog` 与 `Drawer` 必须**：
  1. 标注 `role="dialog" aria-modal="true"` 并通过 `aria-labelledby` 绑定标题 ID；
  2. 打开时将焦点移入弹层内首个可聚焦元素，并锁定 `Tab` / `Shift+Tab` 焦点循环；
  3. 响应 `Escape` 键关闭；
  4. 关闭时把焦点归还给打开前的触发元素。
- 分段切换与多 Tab 页面使用 `role="tablist"` / `role="tab"` / `aria-selected`。

## 3. 语义化与屏幕阅读器
- 所有纯图标按钮使用 `<IconButton label="..." />`（自动输出 `aria-label` 与 `title`），装饰性 `<Icon />` 默认 `aria-hidden="true"`。
- 所有表单输入框必须具备可见 `<label>` 或明确 `aria-label`，校验错误通过 `aria-invalid="true"` 与就近错误文案关联。
- 拖拽手柄必须是语义 `<button type="button" aria-label="拖拽排序">`，禁止用无语义 `<span>`。
- Toast 队列容器使用 `aria-live="polite"`，关键报错横幅使用 `role="alert"`。

## 4. 触控目标与减弱动效
- 移动端（`<768px`）主导航与核心操作触控热区 **≥ 44×44px**；桌面端紧凑工具栏按钮 **≥ 32×32px**。
- 全局样式提供 `@media (prefers-reduced-motion: reduce)` 规则，关闭过渡位移动画与脉冲效果。
