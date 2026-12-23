# cvkit 简历 Markdown 与多栏排版语法手册

在调用 `resume_create`、`resume_md_set`、`resume_patch` 或 `resume_insert_block` 时，严格遵循以下语法即可确保「原始源码 / 标准 MD / 完整画布 / 云端 PDF 导出」四端 100% 像素级一致。

## 1. 多栏水平对齐排版（`:::` 语法）
用于同一行内并排显示「公司（左）· 职位（中）· 时间（右）」或 2/3/4 栏布局，**同一简历的多段经历使用相同列宽与对齐即可保证上下垂直严格对齐**：

```markdown
::: start 34 left
**字节跳动 · 飞书**
::: 33 center
Web 前端开发实习生
::: 33 right
2024.06 - 2024.09
::: end
```

- 语法格式：`::: start [宽度百分比10-90] [left|center|right]`，后续列 `::: [宽度] [对齐]`，结束 `::: end`。
- 两栏常用：`::: start 65 left` + `::: 35 right`。
- 三栏常用：`::: start 34 left` + `::: 33 center` + `::: 33 right`。
- 四栏常用：`::: start 25 left` + `::: 25 center` + `::: 25 center` + `::: 25 right`。
- 也可直接调用 `resume_layout_edit` 调整已有列的 `align`/`width` 或动态增删列，无需手算百分比。

## 2. 顶部个人名片区域（`::: headStart` / `!bg[...]`）
不同皮肤的页眉分为两种常见容器，整文改写前请先用 `resume_md_get` 查看模板示例并保留其页眉边界：

**形式 A · `::: headStart` ... `::: headEnd`（如默认皮肤 `22` 等多数中文皮肤）**
```markdown
::: headStart
::: start 16 left
![个人头像](/images/avatar-placeholder.svg)
::: 52 left
## 林见微  资深前端工程师
求职意向：前端架构师
::: 32 right
icon:phone 138-0000-0000
icon:email lin@example.com
::: end
::: headEnd
```

**形式 B · `!bg[...]` 顶部色块横幅**
```markdown
!bg[
::: start 75 left
# 林见微
icon:phone 138-0000-0000 · icon:email lin@example.com · icon:github github.com/lin
::: 25 right
![个人头像](/images/avatar-placeholder.svg)
::: end
]
```

## 3. 主题分割线（`---`）
- 单独成行写 `---`（或 `***`、`___`），前后留空行即可渲染为与当前模板主题色一致的精细横线。
- 避免把 `---` 紧贴在正文上一行（否则标准 Markdown 会将其解释为 Setext 标题）。

## 4. GFM 标准表格与列对齐
支持在单元格内混排 `**加粗**`、`` `代码标签` `` 与 `[链接](https://...)`：

```markdown
| 维度 | 核心能力 | 熟练度 |
| :--- | :---: | ---: |
| 前端工程 | **React 19** / `TypeScript` / Vite | 精通 |
| 云原生与后端 | Node.js / Cloudflare Workers / SQL | 熟练 |
```

## 5. 内置矢量图标（`icon:<name>`）
常用图标关键字：`icon:phone`、`icon:email`、`icon:wechat`、`icon:github`、`icon:link`、`icon:school`、`icon:work`、`icon:city`、`icon:user`、`icon:calendar`。

## 6. 头像与正文图片
- **简历头像**：优先用 `resume_avatar_set` 上传 `photoDataUrl`（PNG/JPEG/WebP Base64，<= 512KB），支持 `width`（40–260px）、`shape`（`circle` / `round-square` / `square`）与 `hidden: true`。
  - **原地嵌入模式（`floating: false`，推荐）**：自动替换正文中的 `![个人头像](/images/avatar-placeholder.svg)` 占位槽位，不会遮挡文字；使用 `resume_md_set` 重写时请保留该标记。
  - **自由浮动定位模式（`floating: true` + `left`/`top`）**：若模板正文不含头像槽位，可传 `left`/`top`（A4 794×1123px 坐标系）自由摆放，并在 `resume_inspect` 中核对不与文字重叠。
- **正文插图**：优先用 `resume_image_insert` 插入安全 `https://` 图片链接或 <= 90KB 的压缩 data URL。

## 7. A4 控页排版最佳实践
- 1 页 A4 有效高度为 `1123px`（宽度 `794px`）。
- 推荐默认字号 `13px–14px`，行距 `1.4–1.55`；每段经历保持 2–4 条量化成果（动词 + 方案 + 量化指标）。
- 超页排查优先级：先看 `resume_inspect` 的 `overflowPx` -> 小于 90px 调 `resume_style_set` -> 大于 90px 用 `resume_patch` 精简冗长句子 -> 复查直到 `fits === true`。
