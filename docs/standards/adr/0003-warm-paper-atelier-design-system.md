# ADR-0003: 采用「Warm Paper Atelier」三层设计系统与零依赖原语库

- **状态**：Accepted
- **日期**：2026-12-20
- **决策人**：cvkit 产研团队

## 背景（Context）
旧版 `web/src/index.css` 仅含 10 个扁平变量与 12 处 `!important` 暗色覆写，存在 5 处 WCAG 2.2 AA 对比度不达标、原生 Emoji 充当 UI 图标、暗色模式大面积白块与移动端编辑器不可用等问题。

## 决策（Decision）
1. 确立 **Warm Paper Atelier（暖纸手作画室）** 为官方视觉语言：档案棉纸画布（`#F6F3EC` / `#131110`）、深墨棕主操作（`#1C1917` / `#F5F2EB`）、钢笔靛青焦点（`#1E40AF` / `#93C5FD`），控件描边 `--border-strong` 严格校准至 `≥ 3:1`（`#958A7B` / `#6E655B`）。
2. 全部字体沿用项目已有自托管 `Noto Serif SC`（`400`/`700`）与 `Noto Sans SC`（`400`/`500`/`700`）+ 原生系统拉丁/等宽栈，零外链、零 CSP 变更。
3. 在 `web/src/design-system/` 自建 14 个零依赖原语组件与 ~36 个 1.5px 线性 SVG 图标，不引入重型 UI 组件库，严格守护 `index.js <= 90kB` 性能预算。

## 后果（Consequences）
### 正向收益
- 彻底清零 `!important` 与明暗双主题割裂，达到 WCAG 2.2 AA 与红点奖级工艺一致性；
- 首屏主包保持轻量可控，零第三方 UI 框架升级包袱。

### 代价与缓解措施
- 弹窗焦点陷阱、抽屉与下拉定位需自主维护；通过 `web/src/design-system/designSystem.test.ts` 锁定无障碍与对比度契约。
