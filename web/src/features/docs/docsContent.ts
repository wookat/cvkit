// cvkit 官方内置 6 章使用指南数据源（零硬编码域名、全站 CVMD 1.0 / 媒体图床 / MCP & Skill / Agent 协作权威手册）
import { ICON_ALIAS_COUNT, ICON_GALLERY_ITEMS } from '../../../../shared/mth/icons'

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

export function getDocsChapters(rawOrigin: string): DocChapter[] {
  const origin = String(rawOrigin || 'https://cvkit.app').replace(/\/+$/, '')
  const mcpUrl = `${origin}/api/mcp`

  return [
    {
      slug: 'quick-start',
      order: 1,
      category: '基础上手',
      title: '快速上手与四种编辑模式',
      shortTitle: '快速上手',
      summary: '免登录即可从 160 套全行业模板或旧简历出发，按习惯在填表、画布直改、标准 Markdown 与原始源码之间无缝切换并导出高清 PDF / Word / PNG。',
      readTime: '约 3 分钟',
      sections: [
        {
          id: 'zero-login-flow',
          heading: '1. 三步完成一份专业简历（免登录可用）',
          paragraphs: [
            'cvkit 采用本地优先架构：未登录时所有草稿自动保存在浏览器本地存储，登录后可一键同步到云端并解锁 AI 助手与远程 Agent 协作。',
          ],
          bullets: [
            '选模板或导入旧稿：在「模板中心」挑选 160 套全行业中文/英文/双语皮肤，或直接点击「导入旧简历」上传已有 PDF / DOCX / Markdown 自动还原为结构化内容。',
            '顺手方式编辑：新手直接用「填表编辑」卡片填写多段教育、实习、项目与技能；想调排版或直接改字，切到「画布直改」点哪改哪；熟悉 Markdown 的用户可在顶部「专业模式 ▾」切换标准 Markdown 或原始源码。',
            '多格式导出：右上角「导出 PDF」支持浏览器原生矢量打印（文字真可选中，推荐）、云端渲染高清 PDF / PNG、可编辑 Word（.docx）与标准 Markdown（.md）。',
          ],
        },
        {
          id: 'four-modes',
          heading: '2. 四种编辑模式怎么选？',
          paragraphs: [
            '四种编辑模式底层共享同一份 CVMD 1.0 文档与样式配置，随时切换零损耗、不丢失任何多栏比例、图标或图片水印设置。',
          ],
          table: {
            headers: ['编辑模式', '入口位置', '最适合人群与场景', '核心亮点'],
            rows: [
              ['填表编辑（默认）', '顶栏主态切换', '新手小白、应届生、全行业职场人', '零语法符号暴露、多段经历一键增删排序、2/3/4 列切换、自带正文插图尺寸与水印卡片'],
              ['画布直改', '顶栏主态切换', '所见即所得微调、最后定稿校对', '像改 Word 一样直接点纸张改字、Tab 切多栏、Alt+↑/↓ 移块、拖拽移动/缩放头像与插图'],
              ['标准 Markdown', '专业模式 ▾ → MD', '熟悉 Notion / 语雀 / Obsidian 的用户', '所见即所得渲染、Obsidian 风格实时矢量图标、可视化多栏卡片、`/` 拼音英文斜杠插块'],
              ['原始源码', '专业模式 ▾ → 源码', '开发者、批量复制改写、精细掌控结构', '纯文本 CVMD 1.0 源码高亮，图片均为整洁 `/i/<短链>`，零 Base64 杂乱二进制'],
            ],
          },
        },
        {
          id: 'shortcuts-and-intl',
          heading: '3. 常用快捷键与海外简历适配',
          table: {
            headers: ['快捷键 / 操作', '适用场景', '效果说明'],
            rows: [
              ['Ctrl / ⌘ + S', '全编辑器', '立即保存当前简历快照'],
              ['Ctrl / ⌘ + Z / Shift+Z', '画布直改与填表', '多步撤销与重做结构/文字修改'],
              ['Ctrl / ⌘ + 滚轮', '右侧画板', '30%–200% 连续无极缩放 A4 / US Letter 画布'],
              ['Tab / Shift + Tab', '画布直改 · 多栏行', '在同一多栏行的不同列间极速切换焦点'],
              ['Alt + ↑ / ↓', '画布直改', '整行、整条列表项或整块章节上下移动'],
              ['输入 / + 拼音或英文', '标准 Markdown 模式', '呼出斜杠快捷插入菜单（如 `/sanlan`、`/jiaoyu`、`/github`）'],
              ['⌘K / Ctrl + K', '全站任意页', '打开全局命令面板，秒跳 160 套模板、文档与深浅主题'],
            ],
          },
          callouts: [
            {
              tone: 'tip',
              title: '投递海外或外企岗位？',
              body: '在右侧属性栏展开「海外与高级设置」，可一键切换 US Letter (8.5 × 11 in) 纸张规格，并开启「欧美 ATS 无照片模式」——无损隐藏头像，满足英美加澳等地区合规要求。',
            },
          ],
        },
      ],
    },
    {
      slug: 'cvmd-syntax',
      order: 2,
      category: '语法与排版',
      title: 'CVMD 1.0 简历 Markdown 语法规范',
      shortTitle: 'CVMD 1.0 语法',
      summary: '95% 为标准 CommonMark + GFM，仅引入 5 项极简、高可读、易手写的简历排版扩展；四端编辑与云端 PDF 导出 100% 同构渲染。',
      readTime: '约 5 分钟',
      sections: [
        {
          id: 'cvmd-philosophy',
          heading: '1. 设计原则与标准 Markdown 基础',
          paragraphs: [
            'CVMD 1.0（cvkit Resume Markdown）全面遵循标准 CommonMark 与 GFM 规范：标题（`#` / `##` / `###`）、无序/有序列表、`**加粗**`、`*斜体*`、`~~删除线~~`、`` `行内代码` ``、`[超链接](https://...)`、`> 引用`、`---` 主题分割线与 GFM 表格均可直接书写。',
            '为解决传统 Markdown 无法优雅表达「左右/三栏对齐行」「页眉/正文双区」「内联图标」「关键词高亮」的痛点，CVMD 1.0 仅新增 5 项轻量扩展，并自动向下兼容旧版写法。',
          ],
          codeBlocks: [
            {
              label: '标准 Markdown 与 GFM 表格示例',
              lang: 'markdown',
              code: `## 专业技能
- **前端工程**：\`React 19\` / \`TypeScript\` / \`Vite\`，熟悉浏览器渲染管线与性能优化
- **云原生后端**：\`Node.js\` / \`Cloudflare Workers\` / \`PostgreSQL\`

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
          heading: '2. 单行多栏对齐（`||` 与 `{宽+对齐}`）',
          paragraphs: [
            '用 `||` 把一行拆成 2–4 列，是最简洁的经历标题行写法（如「公司 — 职位 — 时间」）。不写大括号时自动等分并首列左对齐、末列右对齐；写上 `{68L 32R}` 或 `{46L 30C 24R}` 可精确控制每列百分比宽度与对齐方式（`L` 左、`C` 中、`R` 右，`-` 表示自动宽度）。',
          ],
          codeBlocks: [
            {
              label: '两栏 / 三栏 / 四栏单行多栏示例',
              lang: 'markdown',
              code: `// 默认两栏（自动左对齐 + 右对齐）
**浙江大学** · 计算机科学与技术（本科） || 2022.09 - 2026.06

// 显式指定宽度与对齐（同一简历多段经历用相同比例即可垂直严丝合缝对齐）
{46L 30C 24R} **字节跳动 · 飞书** || Web 前端开发实习生 || 2025.06 - 2025.09
{46L 30C 24R} **蚂蚁集团 · 体验技术部** || 研发实习生 || 2024.07 - 2024.09

// 四栏信息行
{25L 25C 25C 25R} 姓名：林见微 || 学历：硕士 || 意向：全栈开发 || 地点：上海`,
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
            '当某栏内部包含多行文本、列表或头像图片时，使用块级容器 `::: cols ... ||| ... :::`。全部容器统一采用单栈闭合 `:::`，清晰嵌套零歧义。',
          ],
          codeBlocks: [
            {
              label: '页眉容器 + 块级多栏示例',
              lang: 'markdown',
              code: `::: header
::: cols 76L 24R
# 林见微
:phone: 138-0013-8000 · :email: lin@example.com · :github: [github.com/lin](https://github.com/lin)
|||
![个人头像](/images/avatar-placeholder.svg)
:::
:::

::: main
## 工作经历
{68L 32R} **星辰科技 · 高级前端工程师** || 2023.07 - 至今
- 主导低延迟协同画布重构，首屏加载时间由 2.9s 降至 0.9s（-69%）。
:::`,
            },
          ],
        },
        {
          id: 'highlight-and-color',
          heading: '4. 荧光高亮与彩色重点文字',
          paragraphs: [
            '用于强调核心量化成果或关键词标签，在画布预览、标准 MD 预览和云端 PDF 导出中保持一致渲染（代码块与行内代码内自动免疫）：',
          ],
          codeBlocks: [
            {
              label: '高亮与自定义字色语法',
              lang: 'markdown',
              code: `- 默认暖黄高亮：核心转化率提升 ==+38.5%==
- 自定义背景色高亮：主导 ==多活容灾架构==(#e7f3f8) 零故障落地
- 自定义文字强调色：获得 [国家奖学金]{#0072e5} 与 [优秀毕业生]{#0d7a40}`,
            },
          ],
        },
        {
          id: 'vector-icons',
          heading: `5. 内置矢量图标速查墙（${ICON_GALLERY_ITEMS.length} 组常用图标 · ${ICON_ALIAS_COUNT} 个别名）`,
          paragraphs: [
            '使用 `:图标名:` 即可插入与当前文字颜色/字号自动对齐的内联 SVG 矢量图标（严格白名单匹配，绝不误伤 `12:30` 或 `http://`）。在标准 Markdown 模式中，光标离开时实时渲染为图标，光标移入时自动展开源码方便编辑；导出 PDF 永远清晰锐利无缺字。',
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
      title: '排版控页、头像边框与正文插图/水印',
      shortTitle: '插图与水印',
      summary: '掌握云端图床短链、头像边框/阴影质感、正文流/自由浮动/底层水印三层级切换，以及一页 A4 精准控页技巧。',
      readTime: '约 4 分钟',
      sections: [
        {
          id: 'media-short-links',
          heading: '1. 云端图床短链 `/i/<hex12>.<ext>`',
          paragraphs: [
            '无论你在填表编辑、画布直改、标准 MD 还是源码模式上传头像或正文图片，cvkit 都会在浏览器端自动保留透明通道并压缩为高清晰 WebP，随后上传至同源 Cloudflare R2 图床，在 Markdown 源码中仅写入极短链接（如 `![作品截图](/i/a8f20c94e1b7.webp)`），彻底告别数万字符的 Base64 二进制刷屏。',
          ],
          bullets: [
            '支持格式：PNG、JPEG、WebP、GIF（单图最大 2MB，动态 GIF 透传，透明底校徽与水印完整保留 Alpha 通道）。',
            '免登录可用：访客模式同样支持上传短链（按 IP 防滥用限流），离线无网络时自动回退本地压缩不中断编辑。',
            '可移植导出：导出 `.md` 文件时，站内相对短链 `/i/<key>` 会自动补全为完整绝对 URL，拷贝到任意 Markdown 编辑器均立即可见。',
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
            '拖拽与缩放：在右侧画布单击头像即可出现蓝色外框，拖拽主体可自由移动位置（自动切换为浮动坐标 `X / Y`），拖拽右下角白色手柄可无极缩放宽度（48–220px），双击直接替换照片。',
            '质感升级：在右侧属性栏「头像与图片」区可调节形状（圆形 / 圆角 / 方形）、边框粗细（0–4px）、边框颜色（跟随模板主题色 / 纯白 / 浅灰 / 墨黑 / 自定义取色）以及阴影层次（无 / 柔和 / 立体）。',
            '换肤不丢样式：切换 160 套皮肤模板时，会自动重置旧模板坐标偏移以防错位，同时完整保留你设置的头像照片、形状、边框与阴影。',
          ],
        },
        {
          id: 'inline-floating-watermark',
          heading: '3. 正文插图与底层水印三层级操控',
          paragraphs: [
            '每张插入正文的非头像图片均支持三种定位层级，在画布预览、打印 PDF、云端 PDF/PNG 与公开分享页四端 100% 同构呈现：',
          ],
          table: {
            headers: ['定位层级', '渲染效果', '适用场景', '推荐操控方式'],
            rows: [
              ['正文流 (inline)', '跟随文字段落排版，支持左 / 中 / 右对齐与 40–720px 宽', '作品集截图、二维码、荣誉证书缩略图', '填表「正文插图与水印」卡片、画布点击工具条、或标准 MD 图片顶栏'],
              ['自由浮动 (floating)', '脱离文档流绝对定位在任意 `(X, Y)` 坐标，覆盖于正文上方', '右上角学校校徽、侧边装饰徽章、浮动扫码卡片', '在画布上按住图片拖动超过 6px 自动转为浮动，或在属性栏微调 X / Y'],
              ['底层水印 (watermark)', '置于全部文字底层（z-index: 0），默认 14% 透明度且不拦截文字点击', '透明底校徽背景水印、个人品牌印章、每段经历底纹', '设为底层水印后点击「画布拖动定位」自由摆放与拉角缩放，点「完成定位」恢复穿透'],
            ],
          },
          callouts: [
            {
              tone: 'tip',
              title: '深色实底顶栏模板的水印摆放建议',
              body: '部分带不透明实色页眉横幅（如顶部深蓝条）的模板，页眉背景会自然盖住底层的 `z-index: 0` 水印。此时只需把水印纵坐标 `Y` 摆放在正文白色纸张区域，或使用「自由浮动 + 低透明度」即可清晰显现。',
            },
          ],
        },
        {
          id: 'page-fit',
          heading: '4. 一页 A4 智能控页闭环',
          bullets: [
            '设定目标页数：在右侧属性栏勾选「1 页 / 2 页 / 3 页」，顶部状态胶囊与画板边线会实时展示当前填充率与精确溢出像素（如 `超出 42px`）。',
            '一键适配：溢出时点击「自动适配至 1 页」，系统会自动在可读范围内阶梯微调正文字号与行距；若已达可读下限仍溢出，会精准列出最占高度的前 3 个章节，并支持调用「AI 智能精简」。',
            '微调元素矩阵与自定义 CSS：需要极致微调时，可打开「微调元素间距与字号」分别调节 H1/H2/列表/多栏/段落的上下间距与字号，或编写仅作用于纸张内部的局部 CSS。',
          ],
        },
      ],
    },
    {
      slug: 'mcp-setup',
      order: 4,
      category: 'AI 与 Agent',
      title: 'MCP、Skill 与 Open API 接入指南',
      shortTitle: 'MCP 与 Skill 接入',
      summary: '5 分钟连接 Antigravity、Claude Code、Codex CLI、Cursor、Windsurf 或自有脚本，通过 29 个专业 MCP 工具、官方 Skill 与本地 Agent Bridge 让 Agent 直接帮你写、改、控页并导出简历。',
      readTime: '约 5 分钟',
      sections: [
        {
          id: 'step1-token',
          heading: '第 1 步：签发个人 cvk_* 访问密钥',
          paragraphs: [
            '登录账号后前往「账号与会员 → AI Agent 接入中心」（`/account#agent`），填写设备备注（如 `Antigravity`、`Claude Code`）即可生成一把 `cvk_` 开头的长期密钥。',
            '同一把 `cvk_*` 密钥同时解锁远程 Streamable HTTP MCP 端点（`/api/mcp`）与全部简历业务 REST API（`/api/resumes/*`、`/api/master/*`、`/api/media`、`/api/export`、`/api/measure`），同时服务端严格拦截任何试图越权访问令牌管理（`/api/mcp-tokens*`）或管理后台（`/api/admin/*`）的请求。',
          ],
        },
        {
          id: 'step2-clients',
          heading: '第 2 步：在主流 AI 客户端配置 MCP Server',
          paragraphs: [
            'cvkit 原生采用远程 Streamable HTTP 传输协议，无需在本地安装 Node.js 或任何桥接包，直接复制对应客户端配置并将 `cvk_REPLACE_WITH_YOUR_TOKEN` 替换为你的真实密钥即可：',
          ],
          codeBlocks: [
            {
              label: 'Antigravity（mcp_config.json）',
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
              label: 'Claude Code（终端一行命令）',
              lang: 'bash',
              code: `claude mcp add --transport http cvkit "${mcpUrl}" \\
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
              label: 'Cursor / Windsurf / 通用 MCP 客户端（mcp.json）',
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
  -d '{"templateId":"22","title":"高级前端工程师","contentMd":"# 林见微\\n\\n## 经历\\n{68L 32R} **星辰科技** || 2023-至今"}'

# 3. 签发 24 小时免登录实时观摩链接
curl -sS -X POST "${origin}/api/resumes/<RESUME_ID>/live-token" \\
  -H "Authorization: Bearer cvk_REPLACE_WITH_YOUR_TOKEN"`,
            },
          ],
        },
        {
          id: 'step3-skill',
          heading: '第 3 步：安装官方 cvkit Agent Skill（强烈推荐）',
          paragraphs: [
            '仅配置 MCP 时 Agent 可以调用工具，但安装 `cvkit` Skill 后，Agent 会自动掌握「先发实时观摩链接 → 局部外科手术 Patch → CVMD 1.0 规范排版 → `resume_inspect` 视觉控页闭环」全套最佳实践，大幅节省 Token 并显著提升成稿质量。',
          ],
          codeBlocks: [
            {
              label: 'macOS / Linux 一键安装 Skill',
              lang: 'bash',
              code: `mkdir -p .agents/skills/cvkit/references && \\
  curl -fsSL "${origin}/skills/cvkit/SKILL.md" -o .agents/skills/cvkit/SKILL.md && \\
  curl -fsSL "${origin}/skills/cvkit/references/syntax.md" -o .agents/skills/cvkit/references/syntax.md`,
            },
            {
              label: 'Windows PowerShell 一键安装 Skill',
              lang: 'powershell',
              code: `New-Item -ItemType Directory -Force .agents\\skills\\cvkit\\references | Out-Null
Invoke-WebRequest "${origin}/skills/cvkit/SKILL.md" -OutFile .agents\\skills\\cvkit\\SKILL.md
Invoke-WebRequest "${origin}/skills/cvkit/references/syntax.md" -OutFile .agents\\skills\\cvkit\\references\\syntax.md`,
            },
          ],
        },
        {
          id: 'mcp-tools-reference',
          heading: '第 4 步：全部 29 个 MCP 工具完整速查',
          table: {
            headers: ['工具分类', '工具名称', '核心能力说明'],
            rows: [
              ['发现与模板（2）', '`template_list`、`snippet_list`', '检索 160 套全行业中英文皮肤模板与 10 种内置 CVMD 1.0 结构化模块'],
              ['大简历母库（5）', '`master_list`、`master_get`、`master_import_structured`、`item_upsert`、`variant_update`', '维护跨岗位经历母库，支持单次事务批量导入与一件事多版本写法管理'],
              ['简历生命周期（7）', '`resume_list`、`resume_create`、`resume_get`、`resume_select`、`resume_update_meta`、`resume_set_pages`、`resume_delete`', '创建单份或按 JD 从母库拼装简历、改名/换肤/目标页数与生命周期管理'],
              ['正文与多栏（5）', '`resume_md_get`、`resume_md_set`、`resume_patch`、`resume_insert_block`、`resume_layout_edit`', '带 1-based 行号读取、局部文本/行级外科手术 Patch、安全插块及单行 `||` / `::: cols` / GFM 表格列对齐增删'],
              ['样式、头像与插图/水印（4）', '`resume_style_set`、`resume_avatar_set`、`resume_image_insert`、`resume_image_style`', '调配色/字号/行距/页边距/元素矩阵/CSS/纸张/ATS；头像 R2 转存与边框阴影；正文插图插入与 `resume_image_style` 调控尺寸、对齐、自由浮动坐标与底层水印'],
              ['体检、分享、回滚与交付（6）', '`resume_ats_audit`、`resume_share_set`、`resume_versions`、`resume_restore_version`、`resume_inspect`、`resume_export`', '真实 ATS 评分与 JD 缺词检测、开关公开页 `/r/:id`、30 版历史快照秒级回滚、无水印高清 PNG 视觉自查（含 `pageCount`/`overflowPx`/`fits`）、导出 PDF / PNG / 绝对链接 MD'],
            ],
          },
        },
      ],
    },
    {
      slug: 'agent-records',
      order: 5,
      category: 'AI 与 Agent',
      title: 'Agent 操作记录、实时观摩与版本回滚',
      shortTitle: 'Agent 记录与观摩',
      summary: '透明追踪 Agent 的每一次修改摘要与改动行号，在免登录实时观摩页看蓝光同步，随时一键接管或秒级回滚到任意历史版本。',
      readTime: '约 3 分钟',
      sections: [
        {
          id: 'activity-timeline',
          heading: '1. 操作审计轨迹（Activity Log）',
          paragraphs: [
            '每一次通过 MCP 或 REST API 对简历发起的写操作（创建、局部 Patch、插块、多栏排版、样式微调、头像/水印调整、恢复历史版本），服务端都会自动写入一条结构化活动记录：',
          ],
          bullets: [
            '操作者标识（`actor`）：明确区分 `agent`（AI 助手远程执行）与 `user`（你在网页端手工操作）。',
            '中文改动摘要（`summary`）：例如「量化字节跳动实习业绩指标」「调整图片样式（底层水印 / 宽 220px / 透明 14%）」，一目了然每一步做了什么。',
            '精准变动行号（`changedLines`）：服务端自动对比前后文本差异并记录精确行号，实时观摩页收到更新后会自动滚动到改动行并触发电光蓝脉冲高亮（持续 2.2 秒）。',
          ],
        },
        {
          id: 'live-watch',
          heading: '2. 24 小时免登录实时观摩页（`/live/:id?t=...`）',
          paragraphs: [
            'Agent 调用 `resume_create`、`resume_get`、`resume_patch` 等几乎所有工具时，返回 JSON 中都会附带一条稳定的 24 小时只读观摩链接 `liveWatchUrl` 与编辑器接管链接 `editorUrl`。',
          ],
          bullets: [
            '零登录打开：把 `liveWatchUrl` 直接贴进浏览器即可实时观看 A4 画板随 Agent 每一次调用同步刷新，无需重复扫码登录。',
            '轻量短路轮询：前端通过 `GET /api/live/:id?t=<watchToken>&since=<rev>` 极速检查版本号，无变动时零开销直接短路返回 `{ changed: false }`，有更新才下发最新正文与活动日志。',
            '随时接管微调：看到满意或想亲自微调某句话时，点击右上角「进入编辑器接管」即可在正式工作台继续填表或画布直改；或者在编辑器顶栏点击眼睛图标随时复制观摩链接。',
          ],
        },
        {
          id: 'version-rollback',
          heading: '3. 自动 30 版云端快照与安全回滚',
          paragraphs: [
            '担心 Agent 改偏或删掉了重要段落？完全无需担心：服务端在每次正文变更前都会自动把旧版原文存入 `resume_version`（每份简历自动保留最近 30 个历史快照）。',
          ],
          bullets: [
            '网页端恢复：在编辑器顶栏点击「历史」时钟图标，预览任意历史时间点的版本摘要并一键恢复。',
            '命令行/对话恢复：直接告诉 Agent「把刚才那次修改回滚回上一版」，Agent 会依次调用 `resume_versions` 与 `resume_restore_version` 秒级复原。',
          ],
          callouts: [
            {
              tone: 'info',
              title: '密钥生命周期审计与一键吊销',
              body: '在「账号中心 → AI Agent 接入中心」列表中可随时查看每把 `cvk_*` 密钥的「最近使用时间」。若更换电脑或怀疑泄露，点击「吊销」立即生效，无需改密也不影响已有云端简历。',
            },
          ],
        },
      ],
    },
    {
      slug: 'agent-control',
      order: 6,
      category: 'AI 与 Agent',
      title: '用自然语言指挥 Agent 控稿（7 套即抄即用提示词）',
      shortTitle: '指挥 Agent 实战',
      summary: '掌握与 Agent 协作改简历的三大黄金指令技巧，直接复制 7 套经过验证的高效 Prompt，覆盖从零生成、JD 定制、1 页控页、水印排版到母库管理。',
      readTime: '约 4 分钟',
      sections: [
        {
          id: 'web-builtin-agent',
          heading: '0. 免配置开箱即用：网页内置 AI 简历 Agent（Ctrl+I）',
          paragraphs: [
            '不想折腾外部 MCP？在任意简历编辑器顶栏点击「AI Agent」（或按快捷键 `Ctrl+I`），即可在画布右侧直接展开常驻式 AI 简历 Agent，支持免登录每日 5 次免费体验（登录后赠 10 次 + 每日签到 +3 次，Pro 无限次）。',
          ],
          bullets: [
            '18 项实时工作区工具直控：支持流式对话中直接检索并切换 160 套皮肤、精准微创修改（`patch_resume`）、多栏列宽与表格调整、实测真实版面页数（`measure_layout`）、一键触发导出（`trigger_export`）、版本快照与公开分享、求职信/面试题预测（`career_assistant`）、记入投递进度看板（`log_job_progress`）与实时 ATS 复核。',
            '三合一工作坞 + 浮动宽屏：右侧整合为可拖拽的「样式 | 体检 ATS | AI Agent」工作坞，支持一键弹出宽屏浮窗查看复杂 Markdown 表格与代码 Diff，切换标签永不中断流式回复。',
            '网页直控本机 Agent（`cvkit-bridge`）：在 AI 面板顶部可一键切换「☁️ 云端 Agent / 💻 本地 Agent」，通过零依赖出站 HTTPS 桥接安全驱动本机 Claude Code / Codex / OpenCode 读取本地代码仓库并写进眼前画布（默认最小权限 `cvkit-only` 沙箱，支持 `--workspace` 显式只读授权）。',
          ],
          codeBlocks: [
            {
              label: '启动本机 Agent 桥接（macOS / Linux，零依赖 Node 18+）',
              lang: 'bash',
              code: `curl -fsSL "${origin}/skills/cvkit/cvkit-bridge.mjs" -o cvkit-bridge.mjs
node cvkit-bridge.mjs --token cvk_你的个人令牌 --runner claude
# 如需让本机 Agent 只读本地项目代码提炼经历，显式追加 --workspace：
# node cvkit-bridge.mjs --token cvk_你的个人令牌 --runner claude --workspace ~/Projects/my-app`,
            },
          ],
        },
        {
          id: 'golden-rules',
          heading: '1. 让外部 MCP Agent 产出大厂级简历的 3 条指挥原则',
          bullets: [
            '先要观摩链接：在首句要求「建好简历后第一时间给我 liveWatchUrl」，方便你开着右侧浏览器边看边指挥。',
            '明确要求局部 Patch：修改已有简历时强调「用 resume_patch 局部精修，不要整文重写」，既快 5 倍又能 100% 保护原有页眉与多栏结构。',
            '强制验收闭环：在指令末尾加上「改完后调用 resume_inspect 检查视觉效果与是否超出 1 页，确认 fits=true 再导出 PDF」。',
          ],
        },
        {
          id: 'seven-prompts',
          heading: '2. 7 套即抄即用 Agent 控制提示词',
          paragraphs: [
            '点击任意卡片右上角「复制提示词」，直接粘贴到已接入 cvkit MCP 的 Antigravity / Claude Code / Codex / Cursor 对话框中即可开始执行：',
          ],
          prompts: [
            {
              id: 'p-scratch',
              tag: '场景 1 · 从零生成',
              title: '从零创建一份严格 1 页校招 / 社招简历',
              prompt: `请使用 cvkit MCP 为我创建一份「前端开发工程师」简历（目标严格 1 页 A4）：
1. 先用 template_list 挑一套清爽极简的中文技术模板并用 resume_create 创建简历，立刻把 liveWatchUrl 发给我观摩。
2. 用 CVMD 1.0 语法填写以下经历（多段经历标题行统一用 {46L 30C 24R} 三栏对齐，每条项目用 STAR 量化成果）：
   - 教育：[在这里粘贴你的学校/专业/时间]
   - 实习/工作：[在这里粘贴你的经历草稿]
   - 项目与技能：[在这里粘贴你的项目与技术栈]
3. 写完后务必调用 resume_inspect 视觉自查，确保 fits=true 且留白均衡，最后用 resume_export 导出高清 PDF。`,
            },
            {
              id: 'p-jd',
              tag: '场景 2 · JD 精准定制',
              title: '对照目标岗位 JD 做关键词对齐与 STAR 量化精修',
              prompt: `请先调用 resume_list 找到我最近的简历并用 resume_md_get(withLineNumbers=true) 读取内容，同时把 liveWatchUrl 发给我。
对照下面目标 JD，不要编造任何不存在的经历，使用 resume_patch 对现有描述做局部精修：
1. 调整「专业技能」排序，把 JD 高频关键词前置；
2. 把动词弱的句子改写为「动作 + 技术方案 + 可验证量化结果」；
3. 每次 patch 写清中文 summary，改完后调用 resume_inspect 确认页数不溢出。

【目标 JD 粘贴区】
（在这里粘贴招聘 JD 原文）`,
            },
            {
              id: 'p-fit1page',
              tag: '场景 3 · 智能压一页',
              title: '视觉自查并无损压回严格 1 页 A4',
              prompt: `请帮我把简历（resumeId: <填入ID，或直接找最新一份>）严格压回 1 页 A4，并保持观感呼吸感：
1. 先调用 resume_set_pages(targetPages=1) 和 resume_inspect 查看真实 overflowPx。
2. 若溢出 < 90px，优先用 resume_style_set 微调字号（不低于 12px）、行距（不低于 1.35）或上下页边距；
3. 若溢出 >= 90px，用 resume_patch 精简冗余修饰词和 3 年前的次要经历，循环 resume_inspect 直到 fits === true，最后导出 PDF。`,
            },
            {
              id: 'p-columns',
              tag: '场景 4 · 多栏对齐重构',
              title: '把多段经历统一整理为三栏严格对齐排版',
              prompt: `请读取我当前简历（withLineNumbers=true）并给我 liveWatchUrl：
1. 检查「教育背景」「实习经历」「项目经历」中所有标题行；
2. 用 resume_patch 或 resume_layout_edit 统一改成 CVMD 1.0 单行三栏格式 {46L 30C 24R} **机构/公司** || 职位/专业 || 起止时间；
3. 联系信息行统一使用 :phone: / :email: / :github: 矢量图标语法，改完后用 resume_inspect 确认全页垂直严格对齐。`,
            },
            {
              id: 'p-media',
              tag: '场景 5 · 头像质感与底层水印',
              title: '配置头像精致边框阴影 + 添加半透明校徽底层水印',
              prompt: `请帮我美化简历的视觉细节并给我 liveWatchUrl：
1. 调用 resume_avatar_set，将头像设为圆角方形（round-square）、宽度 84px、2px 主题色边框（borderColor: "accent"）和柔和阴影（shadow: "soft"）；
2. 用 resume_image_insert 插入我的校徽图片（<粘贴图片 URL 或由我上传后的 /i/... 短链>），再调用 resume_image_style 将其设为底层水印（placement: "watermark"、width: 240、left: 270、top: 360、opacity: 0.12）；
3. 调用 resume_inspect 确认水印清晰柔和且完全不遮挡正文阅读。`,
            },
            {
              id: 'p-master',
              tag: '场景 6 · 母库多岗位批量出稿',
              title: '旧简历入库大简历母库并按 2 个方向分别拼装',
              prompt: `我有一份很长的完整个人履历，请帮我建立「大简历母库」并拆出 2 份定向简历：
1. 调用 master_import_structured 把下面所有教育、实习、项目、竞赛按模块一次性入库，每个核心项目准备「技术深度版」和「业务产出版」两个 variant；
2. 用 resume_select 分别拼装两份 1 页简历：「后端架构方向」与「全栈产品方向」；
3. 分别跑 resume_inspect 控页至 1 页，并把两份简历的 liveWatchUrl 和 editorUrl 一起汇总给我。

【完整履历粘贴区】
（在这里粘贴你的全部原始经历）`,
            },
            {
              id: 'p-audit-rollback',
              tag: '场景 7 · 审稿体检与回滚导出',
              title: '模拟面试官审稿、必要时回滚并交付全套格式',
              prompt: `请对我的简历（resumeId: <填入ID>）做一次严格的投递前终审：
1. 调用 resume_md_get 和 resume_inspect，从内容量化度、ATS 可解析性、版面留白与拼写错误 4 个维度给出具体改进清单；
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

export function getDocChapter(slug: string | undefined, rawOrigin: string): DocChapter {
  const list = getDocsChapters(rawOrigin)
  const resolved = (slug && DOC_SLUG_ALIASES[slug]) || slug
  return list.find(c => c.slug === resolved) ?? list[0]
}
