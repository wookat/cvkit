# cvkit 全链路升级设计方案：自研 CVMD 1.0 语言规范、R2 短链图床与全能图片/水印系统、标准 MD 画板对齐及官方使用指南中心

> **日期**：2026-12-25  
> **状态**：已通过独立架构评审（Builder Check & 全仓 160 模板对抗审计），所有 P0/P1 边界契约已收口，待用户最终确认进入实施计划  
> **适用仓库**：`cvkit`（`https://codecv.zalize.com` · Cloudflare Pages + D1 + KV + R2 + `cvkit-render`）

---

## 1. 背景、意图与成功标准

### 1.1 核心痛点（基于用户 7 项反馈、5 张实测截图与全仓审计）
1. **图片源码污染与渲染爆炸**：上传正文图片直接将 ~50KB `data:image/jpeg;base64,...` 写入 Markdown，污染源码且在多图或换行时触发 `parseImage` 解析失效，整份简历炸成 10 页 Base64 乱码。
2. **正文图片缺少排版与层级能力**：插入图片默认撑满 500px 破坏页数；无法调尺寸、位置、左/中/右对齐、自由拖拽浮动或置于文字底层做水印（含透明度）；在「填表编辑」里不可见且无法核对像素尺寸；更隐藏的是现有 `shared/resumeBlocks.ts` 填表序列化会静默吞掉页眉/表格/列表内的非头像图片。
3. **头像质感可扩展**：用户肯定现有头像位置/尺寸/形状控制，希望增加**边框粗细、边框颜色（支持主题色与自定义）及阴影**设计。
4. **标准 MD 模式观感割裂**：`ContentEditor`（Milkdown）把 `icon:*` 暴露成蓝色源码胶囊、把 `headStart/headEnd` 显示成扎眼紫色长横线、把图片锁死为 `96px` 缩略图且无定位/对齐控制，与右侧画板观感脱节。
5. **简历 Markdown 语法遗留旧开源项目痕迹**：当前 `::: start / ::: / ::: end`、`::: headStart / headEnd / mainStart / mainEnd`、`icon:xxx`、`!bg[...]`、`!c[...]` 均沿袭旧 CodeCV，单行经历占 7 行，写法冗长且非标准。
6. **缺少官方站内《使用指南》文档中心**：需要一套媲美并超越 CodeCV 语雀指南的站内文档（`/docs`），覆盖简历制作、自研 CVMD 1.0 语法、图片/水印/排版、**MCP & Skill 接入**、**Agent 操作记录与实时观摩**、以及**如何用 Agent 精准控制和制作简历**。

### 1.2 核心目标（Goals）
- **G1 · 自研 `cvkit Markdown (CVMD 1.0)` 规范**：85% 严格遵循 CommonMark + GFM 标准，仅保留 3 类极简原创/社区通用扩展（单行 `||` 与栈式 `::: cols` 多栏、`::: header / ::: main` 语义区、白名单 `:icon:` 矢量短码与 `==高亮==` / `[字]{#hex}`）；全部 **160 套模板种子 + `public/seeds/ex/*.json` 范文**、4 种编辑模式、Word/PDF/PNG/SSR 导出与 MCP 全面切换为 CVMD 1.0；云端历史数据与旧草稿/外部 `.md` 导入通过 O(1) 快速通道 `migrateLegacyCodeCvMd()` 无感兼容。
- **G2 · Cloudflare R2 同源图床 + 极简短链**：新建 R2 桶 `cvkit-media`，同时绑定至 **Pages 主站**与 **`cvkit-render` 渲染 Worker**；上传端点 `POST /api/media`（支持免登录访客限频上传 + 登录用户长期保存，严格二进制魔数校验）；站内源码与头像统一存放极简相对短链 **`/i/<12位小写十六进制>.<ext>`**（无冗长路径、无本地路径、无 Base64），导出 `.md` 文件时自动补全为完整 `https://<origin>/i/<key>`，确保 Typora/VSCode/Obsidian 打开直出。
- **G3 · 头像边框阴影 + 全能正文图片与水印排版系统**：
  - 头像新增 `borderWidth`（`0..6px`，UI 预设 `0/1/2/3/4px`）、`borderColor`（`accent` 映射到 `var(--markdown-primary-bg-color)` / 白 / 灰 / 黑 / 自定义 `#hex`）、`shadow`（`none | soft | strong`，仅作用于简历纸张内 `<img>`）。
  - 正文图片通过 `paper_opts.images[canonicalKey]` 管理：插入时显式写入默认 `width: 160`（居中，不误伤模板自带 `/images/*.svg` 如 `29.json` 校徽），支持宽度（`40..720px`）、对齐（`left | center | right`）、定位与层级（`inline` 正文流 / `floating` 顶层自由拖拽 / `watermark` 底层水印）、多页坐标（`left: 0..780`, `top: 0..3300`，兼容 A4 794px 与 US Letter 816px 及多页简历）、透明度（`0.05..1`）、圆角、边框与阴影；画布、填表、标准 MD、检查器、MCP（含新增第 28 工具 `resume_image_style`）与四端导出 100% 同构。
- **G4 · 标准 MD 模式画板级视觉对齐**：重构 `ContentEditor.tsx`——Obsidian Live Preview 风格行内真实 SVG 图标、极简淡框页眉/主区边界、单行 `||` 与 `::: cols` 统一比例卡片、图片真实宽度/对齐/层级可视化 NodeView（自带宽/对齐/层级/上下移/替换/删除快捷条）、清晰居中的纸幅排版。
- **G5 · 站内官方《使用指南》文档中心（`/docs`）+ 双份 Skill 同步**：内置双主题文档站（6 大核心章节 + 交互式图标速查墙 + 实战 Prompt 模板库 + 一键复制），同步更新 `.agents/skills/cvkit/` 与 `public/skills/cvkit/`（测试校验双份一致）。

### 1.3 非目标与反目标（Non-Goals / Anti-Goals）
- **非目标**：不做在线图片裁剪/滤镜 PS 编辑；不引入第三方外链图床依赖；`.docx` 导出保持轻量化文本/排版保真（正文图片在文档中明确说明以 PDF/PNG 导出为准）。
- **反目标**：
  - 绝不向 Markdown 源码写入 Base64 或冗长 HTML `<div>` 样式；
  - 绝不破坏「免登录即可完整使用」原则；
  - 绝不在 cvkit 工作台 UI 外壳（`tokens.css` / `index.css` / SSR 壳）引入 `shadow-*` / `box-shadow` 或 `!important`；
  - 绝不触发 `designSystem.test.ts` 禁止词（官网首页、`index.html`、`brand.ts`、`i18n.tsx` 保持用户通俗语言，开发者协议细节与 MCP 配置集中在 `/docs` 与 `/account#agent`）；
  - 绝不让底层水印掉到白色背景后不可见，或遮挡正文文字与 PDF 文本复制。

---

## 2. 架构选型与权衡（Approaches）

### 2.1 简历 Markdown 规范（已选定 **方案 A**）
- **方案 A（采用）**：单行 `||`（可选行首 `{68L 32R}`）+ 栈式块级 `::: cols` / `::: header` / `::: main` + 白名单 `:icon:` + `==高亮==` / `[字]{#hex}`。单行经历从 7 行减至 1 行，160 套模板中 `||` 与 `==` 零冲突，AI 与人类编写门槛最低。
- *方案 B（淘汰）*：全块级 `::: cols`（单行经历仍占 5 行源码，冗长）。
- *方案 C（淘汰）*：保留旧 CodeCV 语法（残留第三方非标准命名）。

### 2.2 图片托管与链接形式（已选定 **方案 A**）
- **方案 A（采用）**：Cloudflare R2（`cvkit-media`）同时绑定 Pages 主站与 `cvkit-render` Worker，源码统一使用极简相对短链 `/i/<12位hex>.<ext>`，导出 `.md` 自动补全为 `https://<origin>/i/<key>`。零出站费、零跨源阻断、零 Base64 膨胀。
- *方案 B（淘汰）*：存 D1 BLOB 或 KV（行膨胀/写入成本高）。

### 2.3 正文图片样式元数据（已选定 **方案 A**）
- **方案 A（采用）**：Markdown 保持纯净 `![描述](/i/<key>)`，样式参数存入 `paper_opts.images[canonicalKey]`（与 `paper_opts.avatar` 统一），60fps 拖拽不污染源码与撤销栈。
- *方案 B（淘汰）*：URL `#w=...&x=...` 查询参数（污染源码且拖动频繁改写 Markdown）。

---

## 3. 详细技术契约（Builder-Ready Specification）

### 3.1 自研语言规范：cvkit Markdown (`CVMD 1.0`)

#### A. 纯标准 Markdown（CommonMark + GFM）
`#`、`##`（自动包裹 `.resume-module`）、`###`、`**粗体**`、`*斜体*`、`` `代码标签` ``、`~~删除线~~`、`[链接](url)`、`![图片](/i/<key>)`、`-` / `1.` 列表、`>` 引用、`---` 主题分割线、`| GFM 表格 |`、```` ``` ```` 代码块。

#### B. 3 项精准扩展与严格解析边界
1. **水平多栏（统一列规格：`{width}{L|C|R}`，如 `68L 32R`、`46L 30C 24R`）**
   - **单行多栏（仅作用于普通段落行）**：
     - 语法：`A || B`（2–4 栏）或 `{68L 32R} A || B`；行首列规格正则严格为 `/^\{((?:\s*(?:\d{1,2}[LCR]?|[LCR])){2,4})\}\s+/i`（规格数与列数不一致时忽略多余规格并按默认补齐）。
     - **零误伤守卫**：
       - **绝不**对以 `#`、`- `、`1. `、`>`、`|`、```` ``` ````、`:::` 开头的行触发单行 `||`（保护标题、列表、表格、代码块与 `35`/`8general`/`18art` 等含列表/标题列的模板）；
       - 切分 `||` 时跳过反引号 `` `...` ``、链接 `[...](...)`、图片 `![...](...)` 内部；支持 `\||` 转义输出字面 `||`（如技术栈中写 `&& / \||`）；
       - **未写 `{...}` 规格的 `A || B` 不注入内联 `width`**（保持 `.flex-layout { justify-content: space-between }` 与现有 160 套皮肤 100% 像素级一致）；仅显式带 `{68L 32R}` 时写入百分比 `width` 与 `text-align`。
     - **画布直改与 MCP 契约**：
       - 单行多栏的每列 DOM 标记 `data-md-line="<line>"` + `data-md-flex-col="<0..N-1>"`；
       - `PreviewPane`、`canvasEdit.ts`（`applyCanvasLineEdit`、`moveCanvasBlock`、`duplicateCanvasLine`、`deleteCanvasEmptyLine`、`stripCanvasEditorAttrs`）、`canvasLayoutEdit.ts`（全部 7 个 flex 函数）及 MCP `resume_layout_edit` 统一支持单行 `||`（按 `col` 0-based 定位列）与块级 `::: cols` 双形态；
       - 在单行 `||` 单元格内按 `Enter` 在该多栏行**下方**插入新行，不撕裂 `||` 语法；按 `Tab` / `Shift+Tab` 在同行各列间顺滑跳转。
   - **块级多栏与语义区域（统一单栈解析器）**：
     - 废弃分离的 `parseHeadLayout` / `parseMainLayout` / `parseLayout` 各自找闭合符的旧逻辑，统一改为**单栈容器解析器**（栈元素：`'header' | 'main' | 'cols'`）：
       - `::: header` 压栈 `'header'` → `<div class="head-layout">...</div>`
       - `::: main` 压栈 `'main'` → `<div class="main-layout">...</div>`
       - `::: cols [68L 32R ...]` 压栈 `'cols'` → `<div class="flex-layout">...</div>`，仅在当前栈顶为 `'cols'` 时识别独立行 `|||` 切列；
       - `:::` 弹出栈顶容器（完美支持 `18art`、`35`、`8general`、`9business`、`29` 全部嵌套组合）。
2. **严格行内解析流水线（`shared/mth/lib/core/parseText.ts`）**
   按精确顺序执行，彻底消除贪婪正则与代码段误解析：
   1. **保护行内代码**：先提取 `` `...` `` 为占位令牌，后续正则全部跳过代码内部；
   2. **图片解析（`parseImage.ts`）**：改用非贪婪 `/!\[([^\]]*)\]\(([^\s)]+)\)/g`，当整行仅含图片时不产生双层 `<p><p><img/></p></p>`；
   3. **超链接解析（`parseSuperLink.ts`）**：改用非贪婪平衡匹配 `/\[([^\[\]\n]+)\]\(([^\s)]+)\)/g`，不再吞掉同行的 `[文字]{#hex}`；
   4. **高亮与配色标记**：
      - `==text==(#hex)` / `==text==` → `<span class="font-bg" style="background:${hex}">text</span>`（默认 `#fef08a`）
      - `[text]{#hex}` → `<span style="color:${hex}">text</span>`（严格匹配 `#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})`）
   5. **标准强调**：`**bold**`、`*italic*`、`~~del~~`；
   6. **白名单矢量图标 `:name:`**：
      - 跳过所有 HTML 标签内部；
      - 仅当 `ICON_NAME_SET.has(name)`（完整保留现有 65 个图标别名 / 21 组内联 SVG 矢量图形）且前后满足非词/非路径边界（前为行首/空白/CJK/标点，后为行尾/空白/`<`/CJK/标点，严禁 `[A-Za-z0-9_/-]`），才替换为 `<span class="cv-ic-grp" style="white-space:nowrap"><i class="cv-ic iconfont icon-${name}" aria-hidden="true"><svg>...</svg></i> ...</span>`（彻底杜绝 `org.apache:spark:3.5`、`user:profile:123`、`12:30:00` 误触发）；
   7. **还原行内代码**为 `<code class="single-code">...</code>`。
3. **Milkdown / Remark 往返防转义**
   - 在 `ContentEditor.tsx` 的 `unwrapDirectives()` 与 `web/src/core/serial/surgical.ts` 的 `normalizeChunk()` 中显式反转义 Remark 自动注入的反斜杠（跳过代码块与行内代码）：
     - `\\\[([^\]]+)\]\{(#[0-9a-fA-F]{3,6})\}` → `[$1]{$2}`
     - `\\==((?:(?!==).)+?)==(?:\((#[0-9a-fA-F]{3,6})\))?` → `==$1==$2`
   - 在 `web/src/core/serial/blocks.ts` 中将 `|||` 与 `:::` 均识别为结构指令行。

#### C. 160 套模板 + 范文全量迁移与云端历史无缝兼容
- 编写 `scripts/migrate-seeds-cvmd.mjs`，一次性迁移 **`public/seeds/tpl/*.json`（160 套）+ `public/seeds/ex/*.json`（含 `nurse.json`）**：
  - 仅当 `::: start` 各列均为**单行无块级前缀的纯文本**时折叠为 1 行 `||`（保留宽度/对齐写 `{...}`）；含列表/标题/头像/多行/嵌套的迁移为 `::: cols ... ||| ... :::`；
  - 迁移脚本自带自动化 DOM 守恒校验（160 套模板迁移前后 `h1`/`h2`/`.resume-module`/`.head-layout`/`.main-layout`/`.flex-layout`/`.flex-layout-item`/`img`/`svg` 数量与纯文本 100% 一致）。
- `shared/cvmdMigrate.ts` 导出 O(1) 快速通道 `migrateLegacyCodeCvMd(md)`（先用 `/^\s*:::\s*(?:start|end|headStart|headEnd|mainStart|mainEnd)\b|\bicon:\w+|!(?:bg|c)\[/im` 检测，新语法零开销直通），接入所有历史读取入口：
  - `localStore.ts`（旧本地草稿）、`mdImport.ts`（外部旧 `.md` 导入）；
  - 云端读路径（`GET /resumes/:id`、`/r/:id`、`getResumeLiveState`、版本回滚 `restore`、`composeResumeMd`、MCP `resume_get`/`resume_md_get`），确保已有云端简历和 30 版历史快照 100% 无损渲染。
- 全仓同步更新所有二级扫描消费方：`shared/resumeBlocks.ts`、`shared/compose.ts`、`shared/resumeParse.ts`、`web/src/features/resume/docxExport.ts`、`atsAnalyzer.ts`、`outline.ts`、`insertSnippets.ts`、`slashCommands.ts`、`sectionPresets.ts`、`functions/api/_routes/ai.ts`、`scripts/verify-render.mjs`。

---

### 3.2 Cloudflare R2 图床与同源短链全链路打通

#### A. 双侧 R2 绑定（主站 Pages + 渲染 Worker `cvkit-render`）
1. 创建 R2 桶：`npx wrangler r2 bucket create cvkit-media`
2. 主站 `wrangler.toml` 添加：
   ```toml
   [[r2_buckets]]
   binding = "MEDIA"
   bucket_name = "cvkit-media"
   ```
3. **关键闭环 — `services/renderer` 同步改造与部署**：
   - `services/renderer/wrangler.jsonc` 绑定同一 R2 桶 `MEDIA`（`bucket_name: "cvkit-media"`）；
   - `services/renderer/src/assets.ts` 白名单放行 `/^\/i\/[a-z0-9]{10,20}\.(?:webp|jpg|png|gif)$/`；
   - `services/renderer/src/index.ts` 请求拦截器在命中 `/i/<key>` 时直接从 `env.MEDIA.get(key)` 内存回包（零公网出站、零 WAF 拦截、零 CORS 失败），并在发布主站前先执行 `cd services/renderer && npx wrangler deploy`！

#### B. 上传端点 `POST /api/media` 与读取端点 `GET /i/:key`
- **上传（`POST /api/media`，挂在公开路由，可选鉴权）**：
  - 限频：已登录用户 `30 次/分钟`，免登录访客按 IP `10 次/分钟`；
  - 支持 `multipart/form-data`（`file` 字段）与 `application/json`（`{ dataUrl }`，供 MCP/Agent 使用）；
  - 修复 `web/src/core/api/client.ts`：当 `init.body instanceof FormData` 时**不**强行写入 `content-type: application/json`；
  - 严格二进制魔数校验（仅允许真实 `WebP` / `JPEG` / `PNG` / `GIF`，彻底拒绝 SVG/HTML 防止 Stored XSS），硬上限 `2 MB`；
  - 内容寻址键：计算 `SHA-256` 取前 **12 位小写十六进制 `[0-9a-f]{12}`**，R2 Key 为 `<hex12>.<ext>`（如 `a8f20c94e1b7.webp`），相同图片去重复用；
  - 返回 `{ id, path: "/i/<key>", url: "<origin>/i/<key>", bytes, contentType }`。
- **读取（`functions/i/[key].ts` → `GET /i/:key`）**：
  - 校验 `/^[0-9a-f]{12,20}\.(?:webp|jpg|png|gif)$/`；
  - Edge Cache 优先，未命中读 `env.MEDIA.get(key)`；
  - 强制安全头：`Cache-Control: public, max-age=31536000, immutable`、`X-Content-Type-Options: nosniff`、`Content-Security-Policy: default-src 'none'; sandbox`、`Cross-Origin-Resource-Policy: cross-origin`。
- **路径与压缩规范**：
  - 站内 Markdown 与 `photo` 统一写极简相对路径 **`/i/<hex12>.<ext>`**（本地 `vite.config.ts` 同步代理 `/i` 到 `http://localhost:8788`）；导出 `.md`（前端 `exportMarkdown` 与 MCP `resume_export(format='md')`）自动重写为 `https://<origin>/i/<key>`；
  - 前端上传压缩升级：`uploadImageToMedia(file)` 使用 `maxSide: 1400px` 导出 **WebP（保留 PNG 透明通道，水印效果完美！）**，无 Worker 的纯离线本地环境优雅回退为 `380px / 65KB` 压缩 data URL；
  - 统一更新 `sanitizePhotoSrc`（`functions/_paper.ts` 及 7 处调用方）、`sanitizeInlineImageSrc`（`functions/api/_mcpPatch.ts`）与 `sanitizeImageSrc`（`shared/mth/utils/index.ts`），全面允许 `/i/<key>`；
  - 上传区与文档明确提示：`/i/<key>` 为不可猜测的公开访问短链，请勿上传身份证、银行卡等敏感证件原件。

---

### 3.3 头像边框/阴影 + 全能正文图片与底层水印系统

#### A. 规范化数据契约（`renderContract.ts`、`paperOpts.ts`、`shared/schemas.ts`）
```ts
export type ImageShadow = 'none' | 'soft' | 'strong'
export type ImageAlign = 'left' | 'center' | 'right'
export type ImagePlacement = 'inline' | 'floating' | 'watermark'

export interface AvatarConfig {
  hidden?: boolean
  floating?: boolean
  left?: number           // 0..780
  top?: number            // 0..1080
  width?: number          // 48..220
  shape?: AvatarShape     // 'circle' | 'round-square' | 'square'
  borderWidth?: number    // 0..6 (UI 预设 0/1/2/3/4px)
  borderColor?: string    // 'accent' (-> var(--markdown-primary-bg-color)) | '#hex'
  shadow?: ImageShadow    // 'none' | 'soft' | 'strong'
}

export interface InlineImageConfig {
  width?: number             // 40..720 (插入时显式写入 160)
  align?: ImageAlign         // 'left' | 'center' | 'right' (默认 'center')
  placement?: ImagePlacement // 'inline' | 'floating' | 'watermark' (默认 'inline')
  left?: number              // 0..780 (兼容 A4 794px & US Letter 816px)
  top?: number               // 0..3300 (支持最多 3 页定位到任意经历底部)
  opacity?: number           // 0.05..1 (watermark 默认 0.14，其余默认 1)
  radius?: number            // 0..32 (px)
  borderWidth?: number       // 0..4 (px)
  borderColor?: string       // 'accent' | '#hex'
  shadow?: ImageShadow       // 'none' | 'soft' | 'strong'
}
```
- **统一 Key 与多图不漂移**：
  - 全仓共用 `enumerateInlineImages(md)` 与 `canonicalImageKey(src, occ)`（自动剥离同源前缀，回退 data URL 映射为 `data:<hash12>` 防止撑爆 `paper_opts`；同时将 `ResumeExtrasSchema.paper_opts` 上限提升至 `24_000` 字符，`images` 最多 24 条）；
  - 删除第 `k` 张重复图片时，原子把 `k+1..N` 的 `opts.images` 配置前移至 `k..N-1`；替换图片时将旧配置迁移至新 Key；
  - 换肤时（`EditorPage.tsx`）仅重置头像 `floating`/`left`/`top`，保留用户自定义的 `borderWidth`/`borderColor`/`shadow`/`shape`；「重置排版样式」默认保留 `opts.images`（如需清空单独提供重置）。
- **明确阴影值（仅作用于简历纸张内 `<img>` 内联样式，绝不触碰工作台 UI）**：
  - `soft`: `0 4px 14px rgba(15, 23, 42, 0.14)`
  - `strong`: `0 10px 26px rgba(15, 23, 42, 0.24)`
- **不误伤模板自带 SVG 徽章**：仅对插入时写入配置或路径为 `/i/` / `data:` 的正文图片应用默认 `160px` 宽，保持 `29.json` 等模板自带 `/images/*.svg` 原样样式。

#### B. 四端同构水印堆叠上下文（Preview / Print PDF / Cloud PDF·PNG / `/r/:id`）
- 在 `applyInlineImagesToPaper(paper, seed, opts)` 中渲染 `inline` / `floating`（`z-index: 4`）/ `watermark`（`z-index: 0; opacity; pointer-events: none`）；
- 当存在任意 `watermark` 图片时，给 `paper` 打 `data-has-watermark="1"`，并由 **`buildPaperExtraCss(opts)`**（四端 100% 共同加载，绝不依赖仅两端加载的 `PAPER_RESET`！）输出：
  ```css
  .markdown-transform-html.jufe[data-has-watermark="1"] > :not([data-cv-layer="watermark"]):not([data-cv-avatar="1"]):not([data-cv-layer="floating"]){position:relative;z-index:1}
  ```
- **透明预期说明**：19 套带不透明深色/渐变页眉横幅的皮肤（如 `style_17business`/`style_22`）页眉自带实色底，底层水印推荐放置于白色正文/经历区域；若需放在深色页眉之上，切换为「自由浮动 + 低透明度」即可。

#### C. 四端联动交互
1. **画布直改（`PreviewPane.tsx`）**：点击正文图片显示 1:1 选中框、右下角手柄实时拖拽缩放（HUD 显 `W × H px`）、直接拖动超过 6px 自动切换为 `floating` 落位；选中浮条直接控制 `左/中/右对齐`、`正文/浮动/水印` 层级、透明度步进、`替换`、`删除`。底层水印不阻塞正文文字点击，可在右侧检查器/填表点「画布定位拖动」临时激活拖拽态。
2. **填表编辑（`StructuredFormEditor.tsx` + `shared/resumeBlocks.ts`）**：
   - 修复 `shared/resumeBlocks.ts` 在所有 4 种 `pageEnvelope` 与 5 种 `SectionKind` 中完整提取并保真独立正文图片行（`preservedImages`），彻底根治填表编辑误删图片或向文本框泄漏 `![...]` 源码的问题；
   - 在基本信息下方新增「**正文插图与水印**」管理卡片：展示每张已插入图片的真实缩略图、名称、当前像素尺寸（`W × H px`）、对齐、层级（正文/浮动/水印）、宽度滑块、透明度滑块、替换、删除与 `+ 插入图片`。
3. **右侧属性检查器（`InspectorPanel.tsx`）**：
   - 头像区补齐**边框粗细（0–4px）、边框颜色（主题色/白/灰/黑/取色器）、阴影（无/柔和/立体）**；
   - 正文图片区展示当前全部插图折叠管理（宽/对齐/层级/X·Y/透明度/定位水印/删除）。
4. **MCP 工具同步（`functions/api/_mcp.ts`，升级至 28 工具）**：
   - `resume_style_set`：补全 `letterSpacing`、`paragraphGap`、`moduleGap`、`marginY`、`marginX`、`justify`、`elementStyles`、`customCss`（`reset: true` 保留 `avatar` 与 `images`）；
   - `resume_avatar_set`：支持 `/i/<key>` 与自动 R2 上传 `photoDataUrl`，新增 `borderWidth`、`borderColor`、`shadow`；
   - `resume_image_insert`：自动上传 data URL 到 R2 并写入初始 `width`/`align`/`placement`/`left`/`top`/`opacity`；
   - **新增第 28 工具 `resume_image_style`**：参数 `{ resumeId, imageSrc, occurrence?, width?, align?, placement?, left?, top?, opacity?, radius?, borderWidth?, borderColor?, shadow?, remove?, summary? }`，让 Agent 可直接控图与加底层水印！

---

### 3.4 标准 MD 模式画板级对齐重构（`ContentEditor.tsx`）
1. **Obsidian Live Preview 风格矢量图标**：光标不在 `:name:` 范围时渲染真实 13px 内联 SVG 矢量图标并隐藏源码文本；光标移入该范围时即时展开 `:name:` 便于无痛修改与退格，彻底解决「光标穿过不可见文本卡顿」问题。
2. **页眉 / 主区极简淡框**：废弃刺眼紫色长横条胶囊，改为极细 10px 灰色「页眉区 / 正文区」淡边标识。
3. **单行 `||` 与 `::: cols` 统一比例卡片**：在标准 MD 里两者均呈现按真实宽度比例和左/中/右对齐排布的可视化卡片；单行写回 1 行 `||`，多行写回 `::: cols ... ||| ... :::`。
4. **正文图片可视化 NodeView**：移除 `96px` 锁死上限，按真实配置宽度、左/中/右对齐、透明度及「自由浮动/底层水印」徽标渲染；通过 ProseMirror plugin meta transaction + ref 实时刷新尺寸与对齐，绝不触发全量编辑器重建；节点顶部带轻量调节条（`−/宽度/+`、`左/中/右`、`正文/浮动/水印`、`上移/下移`、`替换`、`删除`）。
5. **纸幅感居中阅读排版**：居中文档容器（`max-w-[760px]`）+ 对齐画板的 `h1`/`h2`/列表/多栏留白层级。

---

### 3.5 官方站内《使用指南》文档中心（`/docs`）与 Skill 同步

- **路由策略**：采用纯 SPA 路由 `/docs` 与 `/docs/:slug`（`public/_redirects` 已有 `/* /index.html 200` 兜底，保留历史 `/docs/wechat.jpg` 与 `/docs/alipay.jpg` 301 不冲突），`router.ts` 注册 `page: 'docs'` + `docSlug`，同步将 `/docs` 及 6 个章节加入 `functions/sitemap.xml.ts`；顶栏导航（`App.tsx`、`Landing.tsx`）、编辑器顶部 `? 指南` 按钮、账号页 Agent 接入中心、`⌘K` 命令面板、移动端「更多」菜单与 SSR 导航栏均增加直达入口。
- **6 大章节（Figma UI3 双主题扁平文档站，左侧目录 + 站内过滤 + 一键复制 + 实时对照示例）**：
  1. `quick-start` · **快速上手与 4 种编辑模式**（免登录体验、160 套皮肤选型、4 模式对比、本地草稿同步、母库管理入门）
  2. `cvmd-syntax` · **cvkit Markdown（CVMD 1.0）语法手册**（标准 Markdown、单行 `||` 与 `{68L 32R}`、块级 `::: cols`/`::: header`、`==高亮==`、`[字]{#hex}`、表格/分割线、**交互式矢量图标速查墙（真实 SVG + 点击复制 `:name:`，准确标明内置图形与全部别名）**）
  3. `layout-media` · **排版精修、头像质感、R2 图床与水印教程**（字距/段距/模块距、右侧无遮挡微调抽屉、头像边框阴影、R2 短链与隐私提示、正文图片尺寸/对齐/浮动/底层水印与透明度、智能控页、四格式导出与 ATS 指南）
  4. `mcp-setup` · **MCP 与 Agent Skill 接入指南**（签发 `cvk_*`、Antigravity / Claude Code / Codex CLI / Cursor / Windsurf 一键配置、`SKILL.md` 安装、**28 个 MCP 工具完整参考表**与 REST API 速查）
  5. `agent-records` · **Agent 操作记录、实时观摩与版本回滚**（24h 免登录 `liveWatchUrl`、蓝光行定位、右侧 Agent 操作记录时间线、实时同步与「进入编辑器接管」、30 版快照对比与网页/MCP 双路径回滚）
  6. `agent-control` · **如何用 Agent 精准控制与制作简历（实战手册）**（7 大即拷即用 Prompt 模板：口述建稿、按 JD 定制、严控 1 页视觉自查闭环、大简历母库批量派生、多栏/头像边框/底层水印控稿、中英双语 + US Letter ATS、常见故障排查）
- **单一事实源同步**：同时更新 `.agents/skills/cvkit/` 与 `public/skills/cvkit/`（新增单元测试确保两份完全一致），并顺手修正 `functions/_seo/data.ts` 与 `AgentIntegrationHub.tsx` 中残留的「114 套」文案为「160 套」。

---

## 4. 实施分期与验证门禁

1. **Stage 1（R2 图床与同源短链 + `cvkit-render` R2 打通）**：建桶 `cvkit-media` → 绑定主站与 `cvkit-render` → `POST /api/media` + `GET /i/:key` + `client.ts` FormData 修复 → 部署 `cvkit-render` → 单测验证。
2. **Stage 2（自研 CVMD 1.0 语言引擎 + 160 套模板全量迁移）**：重构 `shared/mth` 单栈容器与 7 步安全行内管线 → `migrateLegacyCodeCvMd` → 全量迁移 160 套模板 + `ex/*.json` 并跑 DOM 守恒测试 → 更新 `resumeBlocks` / `canvasEdit` / `canvasLayoutEdit` / `docxExport` / `ai.ts` / MCP。
3. **Stage 3（头像边框阴影 + 全能正文图片/水印系统 + 填表/画布/检查器/标准 MD 对齐重构）**：`renderContract` / `paperOpts` 四端同构渲染 → `PreviewPane` 拖拽缩放/对齐/水印 → `StructuredFormEditor` 图片卡片与保真 → `InspectorPanel` 头像边框阴影与插图区 → `ContentEditor` 画板级视觉对齐与 Live Preview 图标/图片节点 → 第 28 工具 `resume_image_style`。
4. **Stage 4（官方站内《使用指南》`/docs` + 双份 Skill 同步 + 全量门禁 + 生产部署与真机验收）**：构建 6 章文档站与图标速查墙 → 同步双份 Skill → 全量 `lint` / `typecheck` / `vitest --maxWorkers=2` / `build` / 整分支对抗审查 → 部署上线并实测全流程。
