# CVMD 1.0 简历 Markdown 语法与媒体排版手册

在调用 `resume_create`、`resume_md_set`、`resume_patch`、`resume_insert_block` 或 `resume_image_style` 时，严格遵循 **CVMD 1.0**（95% 标准 CommonMark + GFM，加 5 项最小简历排版扩展），即可确保「填表编辑 / 画布直改 / MD 预览 / 原始源码 / 云端 PDF·PNG 导出」全端 100% 像素级一致。

> 唯一规范说明：**CVMD 1.0 是 cvkit 唯一的官方简历语法**。如需从其他简历工具（如 CodeCV 导出 `.md`、Notion、Typora）或 PDF / Word 迁入，请通过「导入简历」在导入阶段自动映射转换为标准 CVMD 1.0。

---

## 1. 单行多栏对齐（`||` 与 `{宽+对齐}` · 支持 1–6 列与 `L/C/R/J`）
用于同一行内并排显示「公司（左）· 职位（中）· 时间（右）」或 **2 / 3 / 4 / 5 / 6 栏动态布局**。**同一简历的多段经历使用相同列宽与对齐即可垂直严格对齐**，对齐标记支持 `L`（左）、`C`（中）、`R`（右）、**`J`（两端对齐 / `justify`）**：

```markdown
// 默认两栏（自动左对齐 + 右对齐）
**浙江大学** · 计算机科学与技术（本科） || 2022.09 - 2026.06

// 显式指定百分比宽度与 L/C/R/J 对齐（推荐使用统一比例）
{46L 30C 24R} **字节跳动 · 飞书** || Web 前端开发实习生 || 2025.06 - 2025.09
{68L 32R} **星辰科技 · 核心平台部** || 2023.07 - 至今

// 四/五/六栏信息行与两端对齐示例（`-` 表示该列自动宽度）
{25L 25C 25C 25R} 姓名：林见微 || 学历：硕士 || 意向：全栈 || 城市：上海
{20J 20J 20J 20J 20J} 政治面貌：党员 || GPA：3.9/4.0 || 英语：CET-6 || 意向：上海 || 到岗：随时
```

- 字面双竖线：放在反引号 `` `a || b` `` 中自动免疫，普通文本中写 `\||` 即可原样输出 `||`。
- 也可直接调用 `resume_layout_edit` 动态修改已有单行/块级多栏的列对齐（含 `justify`）、列宽或增删列（最多 6 列）。

---

## 2. 块级容器（`::: header` / `::: main` / `::: cols`）
全部容器统一使用单栈闭合 `:::`，多栏块内使用 `|||` 分隔各列（适合列内含多行段落、列表或头像图片的复杂布局）：

```markdown
::: header
::: cols 76L 24R
# 林见微
:phone: 138-0000-0000 · :email: lin@example.com · :github: [github.com/lin](https://github.com/lin)
|||
![个人头像](/images/avatar-placeholder.svg)
:::
:::

::: main
## 实习经历
{46L 30C 24R} **字节跳动 · 飞书** || 前端开发实习生 || 2024.06 - 2024.09
- 优化核心文档首屏 LCP 指标由 2.8s 降至 1.1s（==-61%==）。
:::
```

- 整文改写前请先 `resume_md_get` 查看当前模板的页眉容器结构并保留其边界。

---

## 3. 主题分割线（`---`）与 GFM 标准表格
- 单独成行写 `---`（前后留空行）渲染为与当前模板主题色一致的精细横线。
- GFM 表格支持列对齐（`:---` / `:---:` / `---:`）与单元格内混排 `**加粗**`、`` `代码` ``、`[链接](https://...)`：

```markdown
| 维度 | 核心能力 | 熟练度 |
| :--- | :---: | ---: |
| 前端工程 | **React 19** / `TypeScript` / Vite | 精通 |
| 云原生后端 | Node.js / Cloudflare Workers / SQL | 熟练 |
```

---

## 4. 荧光高亮与彩色重点文字
- 暖黄默认高亮：`==核心指标提升 61%==`
- 自定义背景高亮：`==高并发架构==(#e7f3f8)`
- 自定义文字颜色：`[国家奖学金]{#0072e5}`
- 代码块与行内代码内自动免疫，不会误解析。

---

## 5. 内置矢量图标（`:name:` 白名单）
内置 21 种原创内联 SVG 矢量图形、64 个严格白名单别名（不误伤 `12:30` 或 `http://`，PDF 矢量永不缺字）：
- 联系与社交：`:email:`（`:mail:`）、`:phone:`（`:mobile:`）、`:location:`（`:city:`）、`:github:`、`:linkedin:`、`:globe:`（`:web:` / `:blog:`）、`:link:`、`:wechat:`、`:home:`、`:user:`
- 经历与职业：`:school:`、`:work:`（`:business:` / `:practice:`）、`:project:`、`:calendar:`、`:code:`（`:technology:`）、`:book:`、`:google:`（`:bytedance:` / `:tencent:` / `:alibaba:`）
- 亮点与装饰：`:trophy:`（`:award:`）、`:star:`、`:spark:`

---

## 6. 头像边框阴影、R2 短链图床与正文插图/水印
- **R2 同源短链 `/i/<hex12>.<ext>`**：调用 `resume_avatar_set` 或 `resume_image_insert` 时，若传入 PNG/JPEG/WebP Base64 data URL，服务端会自动转存 Cloudflare R2 图床并改写为整洁短链 `/i/<hex12>.<ext>`；也可先调 `POST /api/media` 获取短链后再引用。
  - **隐私提醒**：`/i/<key>` 为内容寻址公开短链，请勿上传身份证件原件。
- **简历头像（`resume_avatar_set`）**：
  - 支持 `photoDataUrl`（`/i/...` 或 `data:image/...`）、`width`（48–220px）、`shape`（`circle` / `round-square` / `square`）、`hidden`、`floating` + `left`/`top`（A4 794×1123px 坐标系）。
  - 支持质感边框与阴影：`borderWidth`（0–6px）、`borderColor`（`"accent"` 跟随主题色或 `#hex`）、`shadow`（`none` / `soft` / `strong`）。
- **正文插图与底层水印（`resume_image_insert` + `resume_image_style`）**：
  - `placement: "inline"`（正文流，支持 `align: "left" | "center" | "right"` 与 `width: 40..720`）
  - `placement: "floating"`（自由浮动，覆盖于正文上方，支持 `left: 0..780`、`top: 0..3300`、`opacity: 0.05..1`）
  - `placement: "watermark"`（底层水印，置于全部文字底层 `z-index: 0`，推荐 `opacity: 0.08..0.2`，导出 PDF/PNG 与画布预览 100% 一致；带不透明深色页眉横幅的模板建议将水印 `top` 摆在正文白色区域）。
  - 支持 `radius`（0–32px）、`borderWidth`（0–4px）、`borderColor`、`shadow`（`none` / `soft` / `strong`）以及 `remove: true` 删除图片并自动位移重编号配置。

---

## 7. A4 / US Letter 控页与自定义 CSS 局部样式
- 1 页 A4 有效尺寸 `794 × 1123px`（US Letter 为 `816 × 1056px`）。
- 推荐默认字号 `13px–14px`，行距 `1.4–1.55`；每段经历保持 2–4 条量化成果（动词 + 方案 + 量化指标）。
- **自定义局部样式（`customCss`）**：可通过 `resume_style_set({ customCss })` 或编辑器「Markdown → 自定义 CSS」编写仅作用于纸张内部的 CSS 选择器（如 `h2`、`code`、`li`、`.head-layout`），系统自动隔离作用域并剥离不安全规则（如 `@import` / 外链），实时同步至 PDF/PNG 导出。
- 超页排查闭环：先调 `resume_inspect` 看 `overflowPx` → 小于 90px 用 `resume_style_set` 微调字号/行距/页边距 → 大于 90px 用 `resume_patch` 精简冗长表述 → 复查直到 `fits === true`。
