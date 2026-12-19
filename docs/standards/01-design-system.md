# 01 · cvkit 设计系统规范（Warm Paper Atelier）

## 1. 品牌语言与视觉隐喻
- **核心主题**：**Warm Paper Atelier（暖纸手作画室）**——以档案棉纸与钢笔墨水的温润秩序，托举 114 套风格各异的 A4 简历皮肤。
- **克制原则**：工具壳永远退后半步，让简历纸张成为舞台主角。禁止花哨渐变贴纸、裸 Emoji 图标与无意义的卡片装饰边框。

## 2. 三层 Design Token 架构（`web/src/design-system/tokens.css`）
1. **Layer 1 Primitive（原始标尺）**：`--stone-*`、`--indigo-*`、`--emerald-*`、`--amber-*`、`--crimson-*`、`--space-*`、`--radius-*`、`--z-*`、`--dur-*`。
2. **Layer 2 Semantic（语义别名，承载亮/暗双主题）**：`--surface-*`、`--border-*`、`--ink-*`、`--action-*`、`--accent-*`、`--status-*`。
3. **Layer 3 Component（组件令牌）**：`--btn-*`、`--input-*`、`--card-*`、`--header-h: 52px`。

> **硬性禁令**：组件内禁止写裸十六进制色值与 `!important` 暗色覆写。除 A4 预览纸张容器（`.re-render` 内部 Shadow DOM）外，所有面板必须 100% 通过语义令牌响应 `html.cv-dark`。

## 3. 配色与 WCAG 2.2 AA 实测对比度
| 语义令牌 | Light (Warm Paper) | Dark (Warm Obsidian) | 对比度要求 & 实测 |
|---|---|---|---|
| `--surface-canvas` | `#F6F3EC` | `#131110` | 全局底层画布 |
| `--surface-card` | `#FFFDF9` | `#1C1917` | 浮起纸卡 / 弹层 |
| `--surface-subtle` | `#EFEAE0` | `#24201D` | 次级底板 / 输入框 |
| `--border-default` | `#E2DACB` | `#2E2A26` | 装饰分割线 |
| `--border-strong` | `#958A7B` | `#6E655B` | 交互控件描边：**3.36:1 / 3.17:1（≥ 3:1）** |
| `--ink-primary` | `#1C1917` | `#F5F2EB` | **16.5:1 / 15.8:1** |
| `--ink-secondary` | `#575046` | `#BEB5A7` | **7.1:1 / 8.7:1** |
| `--ink-muted` | `#6B6358` | `#A39A8C` | **5.4:1 / 6.2:1** |
| `--action-primary-bg/fg` | `#1C1917` / `#FFFDF9` | `#F5F2EB` / `#131110` | **17.4:1 / 16.5:1** |
| `--accent-fg` / `--accent-soft` | `#1E40AF` / `#E6ECFA` | `#93C5FD` / `#1E2A44` | **≥ 6.8:1** |
| `--status-success` | `#065F46` on `#ECFDF5` | `#6EE7B7` on `#122920` | **≥ 7.0:1** |
| `--status-warning` | `#92400E` on `#FFFBEB` | `#FCD34D` on `#2D2111` | **≥ 6.5:1** |
| `--status-danger` | `#991B1B` on `#FEF2F2` | `#FCA5A5` on `#2E1616` | **≥ 6.8:1** |

## 4. 字体与排印字阶（100% 自托管，零外链）
- **展示衬线（落地页 Hero 与字标）**：`'Noto Serif SC', Georgia, 'Songti SC', serif`（仅使用自托管真实字重 `400`/`700`）。
- **工作台无衬线**：`-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', 'Noto Sans SC', sans-serif`（`400`/`500`/`700`）。
- **源码等宽**：`ui-monospace, 'SFMono-Regular', 'Cascadia Code', Menlo, Consolas, monospace`。
- **8 级字阶**：`display(40px/1.18)`、`h1(28px/1.25)`、`h2(20px/1.35)`、`h3(16px/1.4)`、`body(14px/1.55)`、`sm(13px/1.45)`、`xs(12px/1.4)`、`micro(11px/1.35 仅限高对比徽章)`。数字计数统一加 `tabular-nums`。

## 5. 间距、栅格、圆角、阴影与层级
- **4px 基准间距**：所有外边距与内边距取 `4px` 倍数（页面容器以 `8px` 步进）。
- **响应式栅格**：桌面 `≥1280px`（`max-w-7xl`，12 列，`24px` gutter）；平板 `768–1279px`（8 列，`20px` gutter）；移动 `<768px`（4 列，`16px` gutter）。
- **圆角**：`sm 6px` / `md 8px` / `lg 12px` / `xl 16px` / `full 9999px`。
- **Z-Index 阶梯**：`sticky 20` / `header 30` / `popover 45` / `drawer 55` / `modal 65` / `toast 75`。
- **动效**：`150ms` 微交互 / `220ms` 弹层，`cubic-bezier(0.2, 0.8, 0.2, 1)`，严格遵守 `prefers-reduced-motion: reduce`。

## 6. 14 原子原语与 SVG 图标体系（`web/src/design-system/`）
所有业务页统一从 `web/src/design-system` 导入：`Icon`（1.5px 线性 SVG，禁止原生 Emoji）、`Button`、`IconButton`、`Input`、`Textarea`、`Select`、`Badge`、`Card`、`Dialog`、`Drawer`、`Popover` / `DropdownMenu`、`Tabs`、`Alert`、`EmptyState`、`Skeleton`、`ErrorBoundary`。
