// cvkit 官方内置 6 章使用指南数据源（零硬编码域名 · CVMD 1.0 唯一规范 · 外部导入自动映射 · 交互式实时预览演示 · 多模态视觉 Agent 与创作者模板生态）
import { ICON_ALIAS_COUNT, ICON_GALLERY_ITEMS } from '../../../../shared/mth/icons'
import { SITE_METRICS } from '../../../../shared/siteMetrics'
import { getEnDocsChapters } from './docsContentEn'

export const DOC_SLUGS = [
  'quick-start',
  'cvmd-syntax',
  'layout-media',
  'mcp-setup',
  'agent-records',
  'agent-control',
] as const

export type DocSlug = (typeof DOC_SLUGS)[number]

export interface DocCodeBlock {
  label: string
  lang: string
  code: string
  /** 开启后渲染为可切换「原始源码 / MD 预览 / 简历效果 / 源码+预览对照」的实时交互演示块 */
  interactive?: boolean
  defaultView?: 'source' | 'md' | 'resume'
}

export interface DocTable {
  headers: string[]
  rows: string[][]
}

export interface DocCallout {
  tone: 'info' | 'tip' | 'warning'
  title: string
  body: string
}

export interface DocPromptCard {
  id: string
  tag: string
  title: string
  prompt: string
}

export interface DocSection {
  id: string
  heading: string
  paragraphs?: string[]
  bullets?: string[]
  table?: DocTable
  codeBlocks?: DocCodeBlock[]
  callouts?: DocCallout[]
  prompts?: DocPromptCard[]
  showIconWall?: boolean
}

export interface DocChapter {
  slug: DocSlug
  order: number
  category: '基础上手' | '语法与排版' | 'AI 与 Agent'
  title: string
  shortTitle: string
  summary: string
  readTime: string
  sections: DocSection[]
}

import catalog from '../templates/catalog.json'

const TOTAL_TEMPLATES = Object.keys(catalog).length

export function getDocsChapters(rawOrigin: string, lang: string = 'zh'): DocChapter[] {
  const isZh = lang === 'zh' || lang === 'zh-TW' || lang === 'zh-CN'
  if (!isZh) {
    return getEnDocsChapters(rawOrigin)
  }
  const origin = String(rawOrigin || 'https://notecv.com').replace(/\/+$/, '')
  const mcpUrl = `${origin}/api/mcp`

  return [
    {
      slug: 'quick-start',
      order: 1,
      category: '基础上手',
      title: '快速上手、编辑模式与导入机制',
      shortTitle: '快速上手',
      summary:
        `免登录即可从 ${TOTAL_TEMPLATES} 套官方旗舰多语种模板、社区原创模板或外部简历文件出发，在填表编辑、画布直改与 Markdown 工作区（MD 预览 / 原始源码 / 自定义 CSS）之间无缝切换，结合多模态 AI Agent 与一页控页导出高清 PDF / Word / PNG。`,
      readTime: '约 3 分钟',
      sections: [
        {
          id: 'zero-login-flow',
          heading: '1. 三步完成一份出厂级专业简历（云端自动同步 · 公测不限量）',
          paragraphs: [
            '登录后所有简历均直接实时同步至云端且测试期不限存储数量，并可在「账号与会员 → 会员与测试礼包」一键免费领取测试期 Pro / Max 体验会员；未登录访客同样可直接体验全部模板与导出，登录后自动全量无缝同步上云。',
          ],
          bullets: [
            `选模板或导入外部简历：在「模板中心」挑选 ${TOTAL_TEMPLATES} 套官方旗舰皮肤或「社区原创」创作者模板，或直接点击「导入简历」上传 PDF / DOCX / 第三方 Markdown（如 CodeCV、Notion、Typora）/ 纯文本，导入时自动识别并映射转换为标准 CVMD 1.0。`,
            '选择顺手的编辑模式：顶栏统一提供「填表编辑 | 画布直改 | Markdown」三大入口；填表支持口语笔记一键转 STAR 专业经历，画布支持点字直改与框选区域指给 AI，Markdown 内可原地切换「MD 预览 | 原始源码 | 自定义 CSS」。',
            '四端同构导出：右上角「导出 PDF」支持浏览器原生矢量打印（文字真可选中，推荐）、云端渲染高清 PDF / PNG、高保真可编辑 Word（.docx）与可移植 Markdown（.md）。',
          ],
        },
        {
          id: 'editor-modes',
          heading: '2. 顶栏三大入口与 Markdown 三合一工作区',
          paragraphs: [
            '所有编辑视图底层共享同一份 CVMD 1.0 文档与样式配置，切换模式零损耗，且顶部常驻 Word 风格「撤回 / 回放」与版本历史快照：',
          ],
          table: {
            headers: ['编辑视图', '入口位置', '最适合人群与场景', '核心亮点'],
            rows: [
              ['填表编辑（默认）', '顶栏「填表编辑」', '新手小白、应届生、全行业职场人', '零语法符号暴露、多段经历一键增删排序、1–6 列与两端对齐切换、口语笔记一键转 STAR、自带正文插图与水印卡片'],
              ['画布直改', '顶栏「画布直改」', '所见即所得精修、终稿校对', '直接点击 A4 纸张改字、Tab 切多栏、Alt+↑/↓ 移块、拖拽缩放头像与插图、支持「框选指给 Agent」多模态截图引用与选区批注'],
              ['MD 预览', '顶栏「Markdown」→ MD 预览', '习惯 Word / Notion 级纯净写作体验', '去模板化统一排版（隐藏指令杂项）、多栏卡片富文本直接局部加粗/斜体/标签/高亮、实时矢量图标、`/` 斜杠快捷插块、自适应选区气泡'],
              ['原始源码', '顶栏「Markdown」→ 原始源码', '开发者、精细控稿、审查改动前后差异', 'CVMD 1.0 彩色语义高亮、章节与区块一键折叠、顶部快捷格式/图标/多栏条、选区气泡引用/批注、一键「对比 Diff」视图'],
              ['自定义 CSS', '顶栏「Markdown」→ 自定义 CSS', '视觉设计师、极客与社区模板创作者', '作用域隔离实时生效、常用预设一键插入、支持让 AI Agent 先看图再写 CSS 美化，满意后可一键「投稿模板」上架社区广场'],
            ],
          },
          codeBlocks: [
            {
              label: '互动体验：切换「原始源码 / MD 预览 / 简历效果」查看同一份 CVMD 1.0 片段',
              lang: 'markdown',
              interactive: true,
              defaultView: 'resume',
              code: `## 实习经历
{46L 30C 24R} **字节跳动 · 飞书** || Web 前端开发实习生 || 2025.06 - 2025.09
- 主导文档编辑器虚拟滚动重构，首屏加载耗时从 \`2.8s\` 降至 **0.9s**（==-68%==），日活覆盖 [120 万+]{#0072e5} 用户。
- 搭建自动化视觉回归门禁，上线前拦截 **17 个** 样式异常，排查耗时缩短 [约 X%]。`,
            },
          ],
        },
        {
          id: 'shortcuts-and-intl',
          heading: '3. 常用快捷键、A4 分页视角与海外简历适配',
          table: {
            headers: ['快捷键 / 操作', '适用场景', '效果说明'],
            rows: [
              ['Ctrl / ⌘ + S', '全编辑器', '立即保存当前简历并同步云端/本地'],
              ['Ctrl / ⌘ + Z / Shift+Z', '全编辑器（含顶栏撤回/回放）', '多步撤销与重做正文、排版样式与换肤修改'],
              ['Ctrl / ⌘ + I', '非富文本输入区', '一键呼出 / 收起右侧 AI 简历 Agent 面板'],
              ['Ctrl / ⌘ + B / I / E', 'MD 预览与画布直改', '对选中文字（含多栏单元格内局部文字）加粗、斜体或套行内标签胶囊'],
              ['Ctrl / ⌘ + 滚轮', '右侧画板', '30%–200% 连续无极缩放 A4 / US Letter 画布'],
              ['固定分页 / 连续拼接 / 无限高度', '画板顶部视角条', '实时感知真实 A4 纸张高度与分页断线，防超页或半空尾页'],
              ['Tab / Shift + Tab · Alt + ↑ / ↓', '画布直改', '在多栏列间极速切换焦点，或整行/整条列表/整块上下移动'],
              ['⌘K / Ctrl + K', '全站任意页', '打开全局命令面板，秒跳模板、文档与深浅主题'],
            ],
          },
          callouts: [
            {
              tone: 'tip',
              title: '投递欧美外企或海外名校？',
              body: '在右侧属性栏展开「海外与高级设置」，可一键切换 US Letter (8.5 × 11 in) 纸张规格，并开启「欧美 ATS 无照片模式」——无损隐藏头像，满足英美加澳等地区招聘合规要求。',
            },
          ],
        },
      ],
    },
    {
      slug: 'cvmd-syntax',
      order: 2,
      category: '语法与排版',
      title: 'CVMD 1.0 唯一简历 Markdown 语法规范',
      shortTitle: 'CVMD 1.0 语法',
      summary:
        'CVMD 1.0 是 cvkit 唯一且统一的简历标记语言：95% 为标准 CommonMark + GFM，仅引入 5 项轻量排版扩展；下方全部示例均支持在线修改并即时切换「原始源码 / MD 预览 / 简历效果」。',
      readTime: '约 5 分钟',
      sections: [
        {
          id: 'cvmd-philosophy',
          heading: '1. 唯一规范声明与外部导入自动映射机制',
          paragraphs: [
            'CVMD 1.0（cvkit Resume Markdown）全面遵循标准 CommonMark 与 GFM 规范：标题（`#` / `##` / `###`）、无序/有序列表、`**加粗**`、`*斜体*`、`~~删除线~~`、`` `行内标签` ``、`[超链接](https://...)`、`> 引用`、`---` 主题分割线与 GFM 表格均可直接书写。',
            '为解决传统 Markdown 无法优雅表达「1–6 列对齐行」「页眉/正文容器」「内联矢量图标」「高亮与彩字」的痛点，CVMD 1.0 仅定义了 5 项极简扩展，是 cvkit 编辑器与 AI Agent 的**唯一官方写法**。',
          ],
          table: {
            headers: ['外部导入来源', '导入阶段自动映射规则', '导入后的标准 CVMD 1.0 结果'],
            rows: [
              ['PDF / Word（.docx）', '提取标题层级、联系信息、项目起止时间与要点列表', '自动生成 `# 姓名`、`## 模块`、`{70L 30R} **机构** || 时间` 与 `- 要点`'],
              ['第三方简历 Markdown（如 CodeCV）', '导入解析器自动识别分栏、图标与色标语法并一次性映射转换', '自动映射为唯一标准 `::: header`、`{宽+对齐} A || B`、`:icon:`、`==高亮==`、`[彩字]{#hex}`'],
              ['Notion / Typora / 飞书纯文本', '按空行与中英文常见章节词识别结构并清洗零宽字符', '生成规范分段简历并自动匹配推荐皮肤，可一键唤起 AI Agent 深度精修'],
            ],
          },
          callouts: [
            {
              tone: 'info',
              title: '关于「导入映射」与唯一语法边界',
              body: 'cvkit 编辑器内不维护多套并存语法——CVMD 1.0 是唯一写作标准；如果你有来自其他简历工具或本地文档的历史文件，直接点击「导入简历」，系统会在导入环节自动完成语法映射转换。',
            },
          ],
          codeBlocks: [
            {
              label: '标准 Markdown、行内技能胶囊与 GFM 表格（支持直接修改试效果）',
              lang: 'markdown',
              interactive: true,
              defaultView: 'resume',
              code: `## 专业技能
- **前端工程**：\`React 19\` \`TypeScript\` \`Vite\`，熟悉浏览器渲染管线与性能优化
- **云原生后端**：\`Node.js\` \`Cloudflare Workers\` \`PostgreSQL\`

---

| 维度 | 核心能力 | 熟练度 |
| :--- | :---: | ---: |
| 架构设计 | 微前端 / 状态管理 / 设计系统 | 精通 |
| 性能调优 | 首屏 LCP / 构建产物瘦身 | 熟练 |`,
            },
          ],
        },
        {
          id: 'single-line-cols',
          heading: '2. 单行多栏对齐（`||` 与 `{宽+对齐}` · 支持 1–6 列与两端对齐 `J`）',
          paragraphs: [
            '用 `||` 把一行拆成 **2–6 列**（单列时无需 `||`），是经历标题行与顶部多维信息行最清晰的写法。不写大括号时自动等分且首列左对齐、末列右对齐；加上 `{68L 32R}`、`{46L 30C 24R}` 或 `{20J 20J 20J 20J 20J}` 即可精确控制每列百分比宽度与对齐方式：`L` 左对齐、`C` 居中、`R` 右对齐、**`J` 两端对齐（justify）**，`-` 表示自动宽度。',
          ],
          codeBlocks: [
            {
              label: '2 列 / 3 列 / 4 列 / 5 列两端对齐实时演示（试着改百分比或把 R 改成 C / J）',
              lang: 'markdown',
              interactive: true,
              defaultView: 'resume',
              code: `// 默认两栏（自动左对齐 + 右对齐）
**浙江大学** · 计算机科学与技术（本科） || 2022.09 - 2026.06

// 三栏严格垂直对齐（同一简历的多段经历共用同一列宽比例）
{46L 30C 24R} **字节跳动 · 飞书** || Web 前端开发实习生 || 2025.06 - 2025.09
{46L 30C 24R} **蚂蚁集团 · 体验技术部** || 研发实习生 || 2024.07 - 2024.09

// 四栏信息行
{25L 25C 25C 25R} 姓名：林见微 || 学历：硕士 || 意向：全栈开发 || 地点：上海

// 五栏两端对齐（J = justify，最多支持 6 列）
{20J 20J 20J 20J 20J} 政治面貌：党员 || GPA：3.9/4.0 || 英语：CET-6 || 城市：上海 || 到岗：随时`,
            },
          ],
          callouts: [
            {
              tone: 'info',
              title: '正文中需要输入字面 `||`（例如代码逻辑或）？',
              body: '放在反引号 `` `a || b` `` 中自动免疫，或在普通文本中写成 `\\||` 即可原样显示为两个竖线，不会触发分栏。',
            },
          ],
        },
        {
          id: 'block-containers',
          heading: '3. 块级容器（`::: header` / `::: main` / `::: cols`）',
          paragraphs: [
            '当某栏内部包含多行文本、列表或头像图片时，使用块级容器 `::: cols ... ||| ... :::`。全部容器统一采用单栈闭合 `:::`，支持多层清晰嵌套，且在「MD 预览」下自动静默隐藏容器指令行，编辑更纯净。',
          ],
          codeBlocks: [
            {
              label: '页眉容器 + 块级多栏组合演示（切到「MD 预览」体验去模板化纯净视角）',
              lang: 'markdown',
              interactive: true,
              defaultView: 'resume',
              code: `::: header
::: cols 76L 24R
# 林见微
**求职意向**：前端 / AI 应用开发工程师（2026 届校招）
:phone: 138-0013-8000 · :email: lin@example.com · :github: [github.com/lin](https://github.com/lin)
|||
![个人头像](/images/avatar-placeholder.svg)
:::
:::

::: main
## 工作经历
{68L 32R} **星辰科技 · 高级前端工程师** || 2023.07 - 至今
- 主导低延迟协同画布重构，首屏加载时间由 \`2.9s\` 降至 **0.9s**（==-69%==）。
:::`,
            },
          ],
        },
        {
          id: 'highlight-and-color',
          heading: '4. 荧光高亮、彩色重点与 `[约 X%]` 待核实占位规范',
          paragraphs: [
            '用于强调核心量化成果、关键词标签或标注待确认数字，在「MD 预览」「画布直改」「原始源码」和云端 PDF 导出中保持一致呈现（行内代码内自动免疫；方括号占位符 `[约 X%]` 往返编辑绝不产生多余反斜杠）：',
          ],
          codeBlocks: [
            {
              label: '高亮、彩色文字与待回填占位符演示',
              lang: 'markdown',
              interactive: true,
              defaultView: 'resume',
              code: `- 默认暖黄高亮：核心转化率提升 ==+38.5%==
- 自定义背景高亮：主导 ==多活容灾架构==(#e7f3f8) 零故障落地
- 自定义文字强调色：获得 [国家奖学金]{#0072e5} 与 [优秀毕业生]{#0d7a40}
- AI 反编造占位规范：回归执行耗时缩短 [约 X%]，覆盖 [约 X 万] 日活用户`,
            },
          ],
        },
        {
          id: 'vector-icons',
          heading: `5. 内置矢量图标速查墙（${ICON_GALLERY_ITEMS.length} 组常用图标 · ${ICON_ALIAS_COUNT} 个别名）`,
          paragraphs: [
            '使用 `:图标名:` 即可插入与当前文字颜色/字号自动对齐的内联 SVG 矢量图标（严格白名单匹配，绝不误伤 `12:30` 或 `http://`）。在「MD 预览」中光标离开时自动渲染为图标、移入时展开源码；导出 PDF 永远清晰锐利无缺字。',
            '点击下方任意图标卡片，即可一键复制对应的 `:图标名:` 语法：',
          ],
          showIconWall: true,
        },
      ],
    },
    {
      slug: 'layout-media',
      order: 3,
      category: '语法与排版',
      title: '插图水印、A4 分页、自定义 CSS 与模板投稿',
      shortTitle: '媒体、CSS 与投稿',
      summary:
        '掌握 R2 图床短链、头像边框阴影、正文流/浮动/底层水印三层级操控、A4 三态分页控页，以及用自定义 CSS 打造专属皮肤并投稿上架「社区原创」。',
      readTime: '约 4 分钟',
      sections: [
        {
          id: 'media-short-links',
          heading: '1. 云端图床短链 `/i/<hex12>.<ext>`',
          paragraphs: [
            '无论你在哪个编辑模式上传头像或正文图片，cvkit 都会在浏览器端保留透明通道并自动压缩为高清 WebP，随后上传至 Cloudflare R2 图床，在 Markdown 源码中仅写入极短链接（如 `![作品截图](/i/a8f20c94e1b7.webp)`），彻底告别冗长 Base64。',
          ],
          bullets: [
            '支持格式：PNG、JPEG、WebP、GIF（单图最大 2MB，透明底校徽与水印完整保留 Alpha 通道）。',
            '免登录可用：访客模式同样支持上传短链（按 IP 防滥用限流），离线无网络时自动回退本地压缩不中断编辑。',
            '可移植导出：导出 `.md` 文件时，相对短链 `/i/<key>` 自动补全为绝对 URL，拷贝到任意编辑器均立即可见。',
          ],
          callouts: [
            {
              tone: 'warning',
              title: '图片隐私安全提示',
              body: '图床采用内容寻址公开短链（带高熵哈希），任何持有完整链接的人均可查看该图片。请仅上传用于求职展示的证件照、校徽、作品截图或二维码，切勿上传身份证、银行卡或敏感隐私原件。',
            },
          ],
        },
        {
          id: 'avatar-styling',
          heading: '2. 头像边框、阴影与自由定位',
          bullets: [
            '拖拽与缩放：在画布单击头像即可拖移位置（自动切为浮动坐标 `X / Y`），拖拽四角手柄可顺滑缩放宽度（48–220px，不误触旁边文字），双击直接替换照片。',
            '质感升级：右侧属性栏「头像与图片」可调形状（圆形 / 圆角 / 方形）、边框粗细（0–4px）、边框颜色（跟随主题色 / 纯白 / 浅灰 / 墨黑 / 自选）与阴影层次（无 / 柔和 / 立体）。',
            '换肤不丢样式：切换 200 套官方旗舰皮肤时自动重置旧模板偏移以防错位，同时完整保留头像照片、形状、边框与阴影。',
          ],
        },
        {
          id: 'inline-floating-watermark',
          heading: '3. 正文插图与底层水印三层级操控',
          paragraphs: [
            '每张正文插图支持三种定位层级，在画布预览、打印 PDF、云端 PDF/PNG 与公开分享页四端 100% 同构呈现：',
          ],
          table: {
            headers: ['定位层级', '渲染效果', '适用场景', '推荐操控方式'],
            rows: [
              ['正文流 (inline)', '跟随文字段落排版，支持左 / 中 / 右对齐与 40–720px 宽', '作品集截图、二维码、荣誉证书缩略图', '填表「正文插图与水印」卡片、画布点击工具条、或 MD 预览图片顶栏'],
              ['自由浮动 (floating)', '脱离文档流绝对定位在任意 `(X, Y)` 坐标，覆盖于正文上方', '右上角学校校徽、侧边装饰徽章、浮动扫码卡片', '在画布拖动图片自动转为浮动，或在属性栏微调 X / Y'],
              ['底层水印 (watermark)', '置于全部文字底层（z-index: 0），默认 14% 透明度且不拦截文字点击', '透明底校徽背景水印、个人品牌印章、经历底纹', '设为底层水印后点击「画布拖动定位」自由摆放与缩放，点「完成定位」恢复穿透'],
            ],
          },
        },
        {
          id: 'page-fit-and-pagination',
          heading: '4. A4 三态分页视角与一页精准控页',
          bullets: [
            '画板三态切换：画布顶部可随时切换「固定分页（一页一页独立纸张）/ 连续拼接（保留分页底线提醒）/ 无限高度（长文草稿模式）」，直观掌握内容是否稳在一页纸内。',
            '智能控页闭环：勾选目标「1 页 / 2 页 / 3 页」后，状态条实时提示当前填充率与精确溢出像素；点击「智能压至 1 页」自动阶梯微调字号与行距，仍超出时可一键交给 AI Agent 精简最占高度的章节。',
          ],
        },
        {
          id: 'custom-css-and-creator-submit',
          heading: '5. 自定义 CSS 专属页签与创作者模板投稿',
          paragraphs: [
            '切换到顶栏「Markdown → 自定义 CSS」即可打开独立作用域样式编辑器：只需写普通元素选择器（如 `h2`、`code`、`li`、`.head-layout`），系统会自动将作用域安全隔离在简历纸张内，绝不污染编辑器界面，且实时同步到 PDF / PNG 导出。',
          ],
          bullets: [
            '快捷片段与 AI 写 CSS：内置「章节柔色圆角标题」「高级技能标签胶囊」「高密度紧凑列表」「页眉优雅分隔线」预设；也可点击「让 AI Agent 写 CSS 美化」，让多模态 Agent 先看图再量身定制样式。',
            '投稿成为官方社区模板：设计出满意的配色、版式与自定义 CSS 后，用脱敏示例内容点击 Markdown 子栏「投稿模板」（或顶栏 `···` →「投稿为官方模板」）即可一键提交；管理员在后台审核通过后，你的作品将正式上架「模板中心 → 社区原创」并展示你的创作者署名与使用次数。',
          ],
          codeBlocks: [
            {
              label: '自定义 CSS 示例（自动作用域隔离，无需手写外层前缀）',
              lang: 'css',
              code: `h2 {
  padding: 3px 10px;
  border-radius: 5px;
  background: rgba(0, 114, 229, 0.06);
  border-left: 3px solid #0072E5;
}
code {
  background: rgba(0, 114, 229, 0.08);
  color: #005BB5;
  border: 1px solid rgba(0, 114, 229, 0.22);
  border-radius: 4px;
}`,
            },
          ],
        },
      ],
    },
    {
      slug: 'mcp-setup',
      order: 4,
      category: 'AI 与 Agent',
      title: '一句话零成本接入 MCP、全场景 Skill 与 Open API',
      shortTitle: 'MCP 与 Skill 接入',
      summary:
        '零学习成本：把一句话指令发给 Codex / Claude Code / Antigravity / Cursor / Windsurf，自动安装 10 份全场景简历专家 Playbook（22 场景 × 8 人群 × 16 行业）并完成 44 个 MCP 工具接入（含简历、大简历母库与投递记录追踪）与连通性校验。',
      readTime: '约 4 分钟',
      sections: [
        {
          id: 'zero-friction-install',
          heading: '1. 一键零门槛接入（Cursor / VS Code 协议唤起 · 一句话自动装 · 1 行全自动脚本）',
          paragraphs: [
            '无需手工编辑配置文件！点击本页顶部「一键零门槛接入」卡片、或前往「账号与会员 → AI Agent 一键接入」（`/account#agent`）与编辑器右侧「AI Agent → 本地 Agent」，系统会自动签发专属 `cvk_*` 密钥并支持 Cursor / VS Code 一键唤起、一句话自动安装与 1 行终端全自动配置：',
          ],
          codeBlocks: [
            {
              label: '方式 A：直接发给 Codex / Claude Code / Antigravity / Cursor（零终端操作）',
              lang: 'text',
              code: `请阅读 ${origin}/install.md 并按步骤帮我完成 cvkit MCP 与全套简历专家 Skill Playbooks 的自动安装与接入，我的个人访问令牌是 cvk_REPLACE_WITH_YOUR_TOKEN。完成后直接用 template_list 校验连通性并告诉我可以使用了。`,
            },
            {
              label: '方式 B：终端一行全自动安装（macOS / Linux，加 --bridge 可同时启动网页直连桥接）',
              lang: 'bash',
              code: `CVKIT_TOKEN='cvk_REPLACE_WITH_YOUR_TOKEN' curl -fsSL "${origin}/setup.sh" | bash`,
            },
            {
              label: '方式 C：Windows PowerShell 一行全自动安装（加 -Bridge 可同时启动桥接）',
              lang: 'powershell',
              code: `$env:CVKIT_TOKEN='cvk_REPLACE_WITH_YOUR_TOKEN'; & ([scriptblock]::Create((irm "${origin}/setup.ps1").TrimStart([char]0xFEFF)))`,
            },
          ],
          callouts: [
            {
              tone: 'tip',
              title: '自动安装包含什么？',
              body: '一次性自动下载 SKILL.md + CVMD 1.0 语法手册 + 全套 10 份专家 Playbook（覆盖校招/社招/转岗/高管/考研复试/保研/申博/学术 CV/选调国企/持证专技/创意/蓝领/出海欧美日企共 22 类场景、8 类特殊人群策略与 16 大行业 KPI 动词库），并自动合并写入对应客户端的 MCP 配置。',
            },
          ],
        },
        {
          id: 'step2-clients',
          heading: '2. 进阶参考：各 AI 客户端底层 MCP 配置与 Open REST API',
          paragraphs: [
            '所有客户端均推荐使用上方「一键接入」按钮自动写入（若你在本页顶部已点过任意一键按钮，下方代码中的令牌已自动替换为你的真实密钥）。cvkit 原生提供远程 Streamable HTTP MCP 端点（`/api/mcp`），同一把 `cvk_*` 密钥同时解锁全部业务 REST API：',
          ],
          codeBlocks: [
            {
              label: 'Antigravity（~/.gemini/config/mcp_config.json）',
              lang: 'json',
              code: JSON.stringify(
                {
                  mcpServers: {
                    cvkit: {
                      serverUrl: mcpUrl,
                      headers: {
                        Authorization: 'Bearer cvk_REPLACE_WITH_YOUR_TOKEN',
                      },
                    },
                  },
                },
                null,
                2,
              ),
            },
            {
              label: 'Claude Code（终端一行命令，--scope user 全局生效）',
              lang: 'bash',
              code: `claude mcp add --scope user --transport http cvkit "${mcpUrl}" \\
  --header "Authorization: Bearer cvk_REPLACE_WITH_YOUR_TOKEN"`,
            },
            {
              label: 'Codex CLI（~/.codex/config.toml）',
              lang: 'toml',
              code: `[mcp_servers.cvkit]
url = "${mcpUrl}"
http_headers = { Authorization = "Bearer cvk_REPLACE_WITH_YOUR_TOKEN" }`,
            },
            {
              label: 'Cursor / 通用 MCP 客户端（~/.cursor/mcp.json）',
              lang: 'json',
              code: JSON.stringify(
                {
                  mcpServers: {
                    cvkit: {
                      url: mcpUrl,
                      headers: {
                        Authorization: 'Bearer cvk_REPLACE_WITH_YOUR_TOKEN',
                      },
                    },
                  },
                },
                null,
                2,
              ),
            },
            {
              label: 'Windsurf（~/.codeium/windsurf/mcp_config.json）',
              lang: 'json',
              code: JSON.stringify(
                {
                  mcpServers: {
                    cvkit: {
                      serverUrl: mcpUrl,
                      headers: {
                        Authorization: 'Bearer cvk_REPLACE_WITH_YOUR_TOKEN',
                      },
                    },
                  },
                },
                null,
                2,
              ),
            },
            {
              label: 'Open REST API（脚本 / CI 自动化示例）',
              lang: 'bash',
              code: `# 1. 上传本地图片到 R2 图床获取短链 /i/<hex12>.webp
curl -sS -X POST "${origin}/api/media" \\
  -H "Authorization: Bearer cvk_REPLACE_WITH_YOUR_TOKEN" \\
  -F "file=@./logo.png"

# 2. 创建云端简历
curl -sS -X POST "${origin}/api/resumes" \\
  -H "Authorization: Bearer cvk_REPLACE_WITH_YOUR_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"templateId":"fg_25_cn_campus_pro","title":"前端开发工程师","contentMd":"# 林见微\\n\\n## 经历\\n{68L 32R} **星辰科技** || 2023-至今"}'

# 3. 签发 24 小时免登录实时观摩链接
curl -sS -X POST "${origin}/api/resumes/<RESUME_ID>/live-token" \\
  -H "Authorization: Bearer cvk_REPLACE_WITH_YOUR_TOKEN"`,
            },
          ],
        },
        {
          id: 'mcp-tools-reference',
          heading: '3. 全部 44 个 MCP 工具完整速查',
          table: {
            headers: ['工具分类', '工具名称', '核心能力说明'],
            rows: [
              ['发现与模板（2）', '`template_list`、`snippet_list`', `检索 ${TOTAL_TEMPLATES} 套全行业 6 语种官方旗舰模板与 10 种内置 CVMD 1.0 结构化模块`],
              ['大简历母库（12）', '`master_list`、`master_create`、`master_get`、`master_update_settings`、`master_clone`、`master_preview`、`master_history`、`master_import_structured`、`item_upsert`、`item_delete`、`variant_update`、`variant_delete`', '维护个人「大简历母库」：支持多母库创建/整库克隆、默认皮肤与个人档案头配置、主本/全分支预览、人生修改时间线、批量结构化导入及母本/多岗位分支增删改'],
              ['简历生命周期（7）', '`resume_list`、`resume_create`、`resume_get`、`resume_select`、`resume_update_meta`、`resume_set_pages`、`resume_delete`', '创建单份或按 JD 从母库拼装简历、改名/换肤/目标页数与生命周期管理'],
              ['正文与 1–6 列排版（5）', '`resume_md_get`、`resume_md_set`、`resume_patch`、`resume_insert_block`、`resume_layout_edit`', '带 1-based 行号读取、局部文本/行级外科手术 Patch、安全插块及 1–6 列 `L/C/R/J` 与表格列对齐增删'],
              ['样式、CSS、头像与水印（4）', '`resume_style_set`、`resume_avatar_set`、`resume_image_insert`、`resume_image_style`', '调配色/字号/行距/页边距/元素矩阵/`customCss`/纸张/ATS；头像 R2 转存与边框阴影；正文插图与自由浮动/底层水印控制'],
              ['实时导演台与交互指导（3）', '`resume_live_status`、`resume_guidance_list`、`resume_guidance_resolve`', '向 `/live/:id` 广播实时「正在执行」进度条、拉取用户在画布框选的局部截图/行号/样式意见，并在改完后一键标记解决'],
              ['体检、分享、回滚与交付（6）', '`resume_ats_audit`、`resume_share_set`、`resume_versions`、`resume_restore_version`、`resume_inspect`、`resume_export`', '真实 ATS 评分与 JD 缺词检测、开关公开页 `/r/:id`、30 版历史快照秒级回滚、无水印高清 PNG 视觉自查（含 `pageCount`/`overflowPx`/`fits`）、导出 PDF / PNG / 绝对链接 MD'],
              ['投递记录追踪（5）', '`progress_list`、`progress_get`、`progress_log`、`progress_update`、`progress_delete`', '外部 Agent 边投递/读招聘邮件边自动记账：查询投递漏斗统计、读取状态变更时间线、同公司+岗位自动去重推进阶段、追加面试备注与关联所投简历'],
            ],
          },
          callouts: [
            {
              tone: 'info',
              title: '老客户端升级刷新提醒',
              body: `若你此前接入过旧版 MCP，请在客户端执行「刷新/重载 MCP 服务器工具列表」或重启会话，即可发现全部 44 个工具与 ${TOTAL_TEMPLATES} 套官方旗舰模板（v3.3.0）。`,
            },
          ],
        },
      ],
    },
    {
      slug: 'agent-records',
      order: 5,
      category: 'AI 与 Agent',
      title: 'Agent 实时协作导演台：轨迹回放、效果对比、单步撤回与交互指导',
      shortTitle: '导演台、对比与回滚',
      summary:
        '不再只看冰冷的最终结果：在 `/live/:id` 实时看到 Agent 正在做什么、像电影一样逐步回放轨迹、任意阶段并排/卷帘对比改前改后、精准单步撤回任意修改，并直接在画布框选打钉指导 Agent 现场改稿。',
      readTime: '约 4 分钟',
      sections: [
        {
          id: 'activity-timeline',
          heading: '1. 过程可视化与每步前后快照（Activity Snapshots）',
          paragraphs: [
            '每一次通过 MCP、网页 AI 或手工对简历发起写操作（创建、局部 Patch、插块、多栏排版、样式与自定义 CSS 微调、头像/水印调整、恢复历史版本），服务端都会同步写入实时执行心跳与该步「改前 / 改后」双状态快照：',
          ],
          bullets: [
            '实时进行中状态条：当外部 MCP Agent 或网页 AI 正在分析、写稿或视觉自查时，观摩页顶部自动亮起脉冲进度条（如「正在局部修改正文…」「正在执行多模态视觉自查…」），外部 Agent 也可调用 `resume_live_status` 主动汇报阶段。',
            '每步完整快照与改动统计：每张操作卡片清晰标注操作者（`Agent` / `用户`）、中文摘要、`+新增 / -删除` 统计、样式/换肤标签与精准行号芯片，点开即可就地展开红绿 Diff。',
            '电影式时间轴回放条：画布底部常驻「上一步 / 播放轨迹 (1x / 2x) / 下一步 / 拖动进度条 / 回到 LIVE」，点击任意历史步骤即可让 A4 画板瞬间穿越到那一刻，蓝光高亮当步改动行。',
          ],
        },
        {
          id: 'live-watch',
          heading: '2. 任意阶段视觉前后对比 + 画布框选交互指导（`/live/:id?t=...`）',
          paragraphs: [
            'Agent 调用 `resume_create`、`resume_get`、`resume_patch` 等工具时，返回 JSON 均附带 24 小时免登录只读观摩链接 `liveWatchUrl` 与编辑器接管链接 `editorUrl`。登录简历所有者打开同一链接时自动解锁全部导演交互权限：',
          ],
          bullets: [
            '三种视觉前后对比模式：点击顶栏「效果对比」或任意步骤的「对比前后」，支持自由选择任意「改前阶段 vs 改后阶段」（含一键「全程对比：初稿 → 最新」），并在「并排对比」「卷帘滑块拖拽对比」「行级代码与样式 Diff」三种视图间毫秒切换。',
            '画布框选打钉交互指导：点击「框选指导」在 A4 画布上拖拽拉框指出任意文字、留白或样式问题，系统自动截取局部视觉图 + `L#` 行号 + DOM 计算样式并钉出编号徽标（① ②）；每条指导既可一键交给内置多模态 AI 现场执行，也会通过 `pendingUserGuidance` 与 `resume_guidance_list` 自动送达外部 Codex / Claude / Antigravity Agent。',
            '零登录轻量分享与权限隔离：携带 `?t=lwt_...` 的匿名分享链接只读开放实时观摩、轨迹回放与前后对比，不会暴露撤回或指导写权限；简历所有者登录后自动解锁全部控制能力。',
          ],
        },
        {
          id: 'diff-and-rollback',
          heading: '3. 精准单步撤回（Cherry-Pick）、编辑态撤回与 30 版云端快照',
          paragraphs: [
            '担心 Agent 某一步改偏，又不想丢掉后面已经满意的 5 步改动？轻记简历（NoteCV）提供四层安全保障：',
          ],
          bullets: [
            '导演台「单步精准撤回」：在 `/live/:id` 时间轴任意一步点击「撤回此步」，服务端优先用三方锚点反向 Patch 仅撤销该步自身改动，完整保留后续不冲突的修改；若该区域已被后续步骤覆盖（HTTP 409），会清晰提示并支持一键「回退至该步之前」。',
            '一键撤回 / 回放 + 轮次撤销：编辑器顶栏常驻 Word 风格「撤回 / 回放」按钮，同时 AI Agent 每轮改稿卡片下方自带「查看改写对比（+N/-M）」与「撤销本轮改动」。',
            '原始源码「对比 Diff」视图：切到「Markdown → 原始源码」点击「对比 Diff」，随时把当前正文与「初始打开版本」或「上一步改动前」逐行红绿对照。',
            '自动 30 版云端历史快照：服务端每次写入前自动归档历史快照（每份保留最近 30 版）；在顶栏历史抽屉可先画布回放预览再确认恢复，或直接让 Agent 调用 `resume_versions` + `resume_restore_version` 秒级复原。',
          ],
          callouts: [
            {
              tone: 'info',
              title: '密钥生命周期审计与一键吊销',
              body: '在「账号中心 → AI Agent 接入中心」可随时查看每把 `cvk_*` 密钥的最近使用时间；如换设备或怀疑泄露，点击「吊销」立即失效，不影响已有云端简历。',
            },
          ],
        },
      ],
    },
    {
      slug: 'agent-control',
      order: 6,
      category: 'AI 与 Agent',
      title: '多模态视觉 Agent 实战：框选引用、批注与 8 套提示词',
      shortTitle: '指挥 Agent 实战',
      summary:
        '玩转内置 DeepSeek 多模态视觉 AI Agent（看图自检 + 写自定义 CSS + 画布框选引用 + 批注队列批量执行 + 22 场景专家路由），并直接复制 8 套高命中率提示词。',
      readTime: '约 4 分钟',
      sections: [
        {
          id: 'web-builtin-agent',
          heading: '0. 网页内置多模态 AI 简历 Agent（Ctrl+I）与「引用 vs 批注」工作流',
          paragraphs: [
            '无需外部配置！在编辑器顶栏点击「AI Agent」（或按 `Ctrl+I`）即可在画布右侧展开常驻式 AI 简历 Agent（支持 DeepSeek 极速版与 DeepSeek V4 Pro 多模态视觉引擎，免登录每日 5 次免费体验，登录后赠 10 次 + 每日签到 +3 次，Pro 无限次）。',
          ],
          bullets: [
            `19 项实时工作区工具直控：涵盖局部外科手术改稿（\`patch_resume\`）、1–6 列/两端对齐与表格调整、${TOTAL_TEMPLATES} 套官方旗舰皮肤检索换肤、字号/页边距/\`customCss\` 精调、头像边框与水印、\`inspect_visual\` 多模态视觉看图自检、\`measure_layout\` 实测页数、ATS 体检、一键导出、求职信/面试题预测与投递进度入库。`,
            '「引用」vs「批注」清晰协同：在 MD 预览、画布直改或原始源码选中任意文字后，浮动气泡提供「引用」（立即挂载上下文芯片到 Agent 对话框，支持多条叠加）与「批注」（加入待审阅批注队列，全部标完后一键「批量执行」）。',
            '画布「框选指给 Agent」：点击画布顶栏「框选指给 Agent」后直接在 A4 纸张上拖拽拉框，系统自动捕获该区域的源码行号、所属模块、DOM 计算样式与局部视觉截图，直接送入多模态 Agent 看图优化。',
            '22 场景 × 8 特殊人群专家开关：在 AI 面板顶部可一键选定求职/升学/学术/出海细分场景并叠加特殊人群策略，改稿自动执行出厂级四道质量闸（绝不编造数字，缺指标以 `[约 X%]` 显性占位）。',
            '网页直控本机 Agent（`cvkit-bridge`）：切到「本地 Agent」标签即可通过一行 `--bridge` 脚本自动探测并连接本机 Claude Code / Codex / OpenCode 读取本地代码库并实时写回网页画布。',
          ],
        },
        {
          id: 'golden-rules',
          heading: '1. 让 Agent 产出大厂级成品简历的 3 条黄金原则',
          bullets: [
            '先看图再动稿（或先要观摩链接）：网页端可先框选问题区域或让 Agent 调 `inspect_visual` 看图诊断；外部 MCP Agent 首句要求第一时间返回 `liveWatchUrl` 边看边改。',
            '坚持局部外科手术 Patch：修改已有简历时要求用 `patch_resume` / `resume_patch` 局部精修，既省时又能 100% 保护原有页眉、多栏比例与图片短链。',
            '坚持真事实 + 视觉控页闭环：明确要求「不编造数字，缺数据用 `[约 X%]` 占位，改完后视觉自检确认 `fits=true` 再导出」。',
          ],
        },
        {
          id: 'eight-prompts',
          heading: '2. 8 套即抄即用 Agent 实战提示词',
          paragraphs: [
            '点击任意卡片右上角「复制提示词」，直接粘贴到网页内置 AI Agent 或已接入 cvkit MCP 的客户端中即可执行：',
          ],
          prompts: [
            {
              id: 'p-visual-css',
              tag: '场景 1 · 多模态看图 + CSS 精修',
              title: '先视觉看图审阅版面，再用自定义 CSS 美化标题与标签',
              prompt: `请先调用 inspect_visual 观察我当前简历的整体视觉排版（检查留白、标题层级、密度与对齐）：
1. 指出当前视觉上最值得优化的 2–3 个版式细节；
2. 调用 update_design 编写一套克制高级的 customCss（美化 H2 章节标题、行内技能胶囊与要点呼吸感，严格保证文字清晰与 ATS 可读性）；
3. 修改后再次调用 inspect_visual 复查确认无重叠、无超页再向我汇报。`,
            },
            {
              id: 'p-scratch',
              tag: '场景 2 · 从零生成',
              title: '从零创建一份严格 1 页校招 / 社招简历',
              prompt: `请使用 cvkit MCP 为我创建一份「前端开发工程师」简历（目标严格 1 页 A4）：
1. 先用 template_list 挑一套清爽极简的中文技术模板并用 resume_create 创建简历，立刻把 liveWatchUrl 发给我观摩。
2. 用 CVMD 1.0 语法填写以下经历（多段经历标题行统一用 {46L 30C 24R} 三栏对齐，每条项目用 STAR 量化成果，缺数字用 [约 X%] 占位）：
   - 教育：[在这里粘贴你的学校/专业/时间]
   - 实习/工作：[在这里粘贴你的经历草稿]
   - 项目与技能：[在这里粘贴你的项目与技术栈]
3. 写完后务必调用 resume_inspect 视觉自查，确保 fits=true 且留白均衡，最后用 resume_export 导出高清 PDF。`,
            },
            {
              id: 'p-jd',
              tag: '场景 3 · JD 精准定制',
              title: '对照目标岗位 JD 做关键词对齐与 STAR 量化精修',
              prompt: `请先调用 resume_list 找到我最近的简历并用 resume_md_get(withLineNumbers=true) 读取内容，同时把 liveWatchUrl 发给我。
对照下面目标 JD，不要编造任何不存在的经历，使用 resume_patch 对现有描述做局部精修：
1. 调整「专业技能」排序，把 JD 高频关键词前置；
2. 把动词弱的句子改写为「动作 + 技术方案 + 可验证量化结果」；
3. 每次 patch 写清中文 summary，改完后调用 resume_ats_audit 与 resume_inspect 确认页数不溢出。

【目标 JD 粘贴区】
（在这里粘贴招聘 JD 原文）`,
            },
            {
              id: 'p-fit1page',
              tag: '场景 4 · 智能压一页',
              title: '视觉自查并无损压回严格 1 页 A4',
              prompt: `请帮我把简历（resumeId: <填入ID，或直接找最新一份>）严格压回 1 页 A4，并保持观感呼吸感：
1. 先调用 resume_set_pages(targetPages=1) 和 resume_inspect 查看真实 overflowPx。
2. 若溢出 < 90px，优先用 resume_style_set 微调字号（不低于 12px）、行距（不低于 1.35）或上下页边距；
3. 若溢出 >= 90px，用 resume_patch 精简冗余修饰词和次要经历，循环 resume_inspect 直到 fits === true，最后导出 PDF。`,
            },
            {
              id: 'p-columns',
              tag: '场景 5 · 1–6 列与两端对齐重构',
              title: '把多段经历与顶部信息行统一为规范多栏对齐排版',
              prompt: `请读取我当前简历（withLineNumbers=true）并给我 liveWatchUrl：
1. 检查「教育背景」「实习经历」「项目经历」中所有标题行；
2. 用 resume_patch 或 resume_layout_edit 统一改成 CVMD 1.0 单行三栏格式 {46L 30C 24R} **机构/公司** || 职位/专业 || 起止时间（需要两端对齐的信息行可使用 J 对齐，如 {25J 25J 25J 25J}）；
3. 联系信息行统一使用 :phone: / :email: / :github: 矢量图标语法，改完后用 resume_inspect 确认全页垂直严格对齐。`,
            },
            {
              id: 'p-media',
              tag: '场景 6 · 头像质感与底层水印',
              title: '配置头像精致边框阴影 + 添加半透明校徽底层水印',
              prompt: `请帮我美化简历的视觉细节并给我 liveWatchUrl：
1. 调用 resume_avatar_set，将头像设为圆角方形（round-square）、宽度 84px、2px 主题色边框（borderColor: "accent"）和柔和阴影（shadow: "soft"）；
2. 用 resume_image_insert 插入我的校徽图片（<粘贴图片 URL 或 /i/... 短链>），再调用 resume_image_style 将其设为底层水印（placement: "watermark"、width: 240、left: 270、top: 360、opacity: 0.12）；
3. 调用 resume_inspect 确认水印清晰柔和且完全不遮挡正文阅读。`,
            },
            {
              id: 'p-master',
              tag: '场景 7 · 母库多岗位批量出稿',
              title: '完整履历入库大简历母库并按 2 个方向分别拼装',
              prompt: `我有一份很长的完整个人履历，请帮我建立「大简历母库」并拆出 2 份定向简历：
1. 调用 master_import_structured 把下面所有教育、实习、项目、竞赛按模块一次性入库，每个核心项目准备「技术深度版」和「业务产出版」两个 variant；
2. 用 resume_select 分别拼装两份 1 页简历：「后端架构方向」与「全栈产品方向」；
3. 分别跑 resume_inspect 控页至 1 页，并把两份简历的 liveWatchUrl 和 editorUrl 一起汇总给我。

【完整履历粘贴区】
（在这里粘贴你的全部原始经历）`,
            },
            {
              id: 'p-audit-rollback',
              tag: '场景 8 · 审稿体检与回滚导出',
              title: '模拟面试官审稿、必要时回滚并交付全套格式',
              prompt: `请对我的简历（resumeId: <填入ID>）做一次严格的投递前终审：
1. 调用 resume_md_get、resume_ats_audit 和 resume_inspect，从内容量化度、ATS 可解析性、版面留白与拼写错误 4 个维度给出具体改进清单；
2. 经我确认后再执行 resume_patch（若某次修改我不满意，请用 resume_versions 查快照并用 resume_restore_version 回滚）；
3. 终稿确认无误后，依次用 resume_export 导出高清 PDF 与可移植 Markdown（.md），并按需开启 resume_share_set 生成在线分享链接。`,
            },
          ],
        },
      ],
    },
  ]
}

const DOC_SLUG_ALIASES: Record<string, DocSlug> = {
  'agent-mcp': 'mcp-setup',
  mcp: 'mcp-setup',
  'media-watermark': 'layout-media',
  media: 'layout-media',
  'agent-live': 'agent-records',
  live: 'agent-records',
  bridge: 'agent-control',
  'local-bridge': 'agent-control',
}

export function getDocChapter(slug: string | undefined, rawOrigin: string, lang: string = 'zh'): DocChapter {
  const list = getDocsChapters(rawOrigin, lang)
  const resolved = (slug && DOC_SLUG_ALIASES[slug]) || slug
  return list.find(c => c.slug === resolved) ?? list[0]
}
