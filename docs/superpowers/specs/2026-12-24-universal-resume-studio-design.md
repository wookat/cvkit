# cvkit 全民大众化与全行业通用简历工作台架构设计

**日期**：2026-12-24
**状态**：待用户审批（已通过独立架构审查校验）
**范围**：产品官网与工作区导航大众化重塑 · 双向无损「结构化填表卡片 ⇄ 统一文档」编辑引擎 · 渐进式模式分层（小白默认填表 / 进阶画布与源码 / 极客独立入口）· 全行业 6 大赛道模块库与 10 套非计算机行业原创旗舰皮肤补齐（150 → 160 套）

---

## 1. 背景与核心目标（Why）

当前产品具备极强的底层渲染、导出与 AI 工程能力，但对外表达和默认交互过于面向程序员/极客：
1. **官网认知门槛过高**：首屏大篇幅介绍 `MCP v3`、`27 工具`、`Figma Frame`、`CodeMirror` 与配置文件代码，普通求职者（应届生、转行、传统工科、金融、文科传媒、医疗、考研复试人群）看不懂也不关心内部版本号与协议细节。
2. **默认编辑器对小白极不友好**：点击任意模板默认直接进入**原始源码视图**（满屏 `::: start 34 left` 等布局符号），缺少普通人最刚需的**按模块填表、多段经历一键增/删/排序/复制、单列/两列/三列头行一键切换、单段网页 AI 润色**能力。
3. **行业表达与示例偏科**：模板库已有 150 套皮肤，但分类维度与旗舰示例仍以计算机/互联网为主，传统工科、科研考研、金融商科、文科传媒教育、医疗体制等群体缺少一眼对号的旗舰起步范例与专属模块预设。

### 成功标准（Goals）
- **小白 30 秒上手**：首次访问官网 10 秒看懂核心价值；点开任意模板默认进入**「左填表卡片 + 右实时成稿」**，全程看不到一行代码或 `:::` 符号，轻松管理多段学历/实习/工作/项目/科研/技能并导出 PDF 或 Word。
- **全行业共性与差异兼顾**：用统一原子块模型覆盖全行业共性（基本信息 + 多段经历 + 清单/标签/段落 + 表格），用 6 大行业分类、13 种预设模块和 10 套新增非计算机原创旗舰皮肤（总计 160 套）覆盖不同专业差异。
- **能力分层、零缩水**：大众用户默认享极简填表 + 画布直改 + 单段网页 AI 润色 + 投递体检；专业用户与程序员一键切换「专业模式（Markdown / 原始源码 / 经历复用母库）」或在独立入口配置外部 AI 编程助手（Cursor / Codex / Claude Code / Antigravity），所有模式共享同一份数据，100% 互通。

### 非目标与反目标（Non-Goals / Anti-Goals）
- **不做**双轨割裂存储（绝不另起一套与 150 套皮肤、PDF/DOCX 导出或画布直改脱钩的 JSON 存储）。
- **不在**官网首屏和默认工作台展示任何内部版本号（`v3`）、协议黑话（`Streamable HTTP`、`MCP`、`CodeMirror`、`AST`）或配置文件代码块。
- **不破坏**已有云端/本地简历、150 套皮肤渲染回归基线、画布直改、母库拼装、MCP 工具链与 `/live` 实时观摩。

---

## 2. 技术路线对比（Approaches）

| 方案 | 实现方式 | 权衡 | 结论 |
| :--- | :--- | :--- | :--- |
| **方案 A（已选定）**：双向无损「结构化区块 ⇄ 统一 Markdown」引擎 | 保持 `contentMd` 为唯一事实源；新增确定性双向解析与局部回写引擎 `resumeBlocks.ts`，原生支持 1–4 列表头、结构化联系项/标签、混合表格与复杂双栏皮肤；未改动区块原样输出 `rawMd` 确保 100% 无损，编辑/增删/排序/切列数时实时生成规范文档语法。 | 需覆盖全部 160 套皮肤（含 `22`/`29`/`35`/`38`/`18art`/`9business`/`37`/`5graduation_reexam`）边界，通过 160 套全量往返门禁测试兜底。 | **采用**——小白填表、画布直改、Markdown、源码、PDF/Word、ATS、AI 润色与外部 Agent 100% 实时互通。 |
| 方案 B：独立 JSON 表单模式 | 新建 JSON 数据结构专供表单，与老文档分离。 | 150 套皮肤、旧简历导入、画布直改、外部 Agent 全部割裂，维护成本翻倍。 | 排除。 |
| 方案 C：一次性填表向导 | 仅首次引导填完生成 Markdown，之后回到画布/源码修改。 | 无法解决后续持续加减多段经历、调换顺序的核心痛点。 | 排除。 |

---

## 3. 核心架构与功能设计

### 3.1 官网与全站导航大众化重塑（`Landing.tsx` + `App.tsx`）

1. **官网顶栏与工作区导航分层瘦身（去黑话、降噪）**
   - **官网顶栏（`/`，48px 扁平零阴影）**：`cvkit Logo` · `模板中心` · `我的简历` · `简历广场` | 右侧：`中/EN` · `深浅切换` · `登录` · `免费开始制作`（已登录/有草稿显示 `进入我的工作台`）。
   - **应用内工作区顶栏（`App.tsx`）**：主导航聚焦大众高频 3 项——`模板中心` · `我的简历` · `投递记录`；将面向重度多岗位用户的 **`经历复用母库`**（原「大简历母库」）、`社区与面经`、`公开简历广场` 收拢进 **`更多工具 ▾`** 下拉菜单（全部页面路由与能力 100% 保留零删减；移动端底部栏为 `模板 / 简历 / 投递 / 更多`）。
   - 全站普通文案与元数据（`Landing.tsx`、`App.tsx`、`index.html`、`shared/brand.ts`、`CommandPalette.tsx`、`AccountPage.tsx`）移除 `MCP v3`、`27 Tools`、`Frame · Agent-Native`、`CodeMirror`、`语义胶囊`、`Streamable HTTP` 等技术/版本号黑话；外部 AI 编程助手接入配置完整保留在账号中心 `/account#agent` 独立开发者区。
2. **极简 4 段式官网结构**
   - **第一屏（Hero）**：
     - 标题：**「选一套好模板，几分钟写好你的简历」**（EN: *"Pick a clean template. Build a standout resume in minutes."*）
     - 副标题：**免登录直接填表 · 导入旧简历自动排版 · 网页 AI 一键润色 · 免费导出不乱版 PDF / Word**
     - 两个主按钮：**`挑选行业模板开始 →`** + **`导入旧简历 (PDF / Word / MD)`**（复用 `QuickImportButton`）；有草稿时附轻量次级入口 `继续编辑草稿`。
   - **第二屏（一屏看懂的“左填表 → 右实时成稿”互动演示窗）**：
     - 左侧真实可点微型填表卡片（支持切换「+1 段实习经历」、切换头行「两列 / 三列」、点击「切换主题色」），右侧实时联动一页 A4 简历预览。
   - **第三屏（按 3 类真实用户清晰分层）**：
     - **求职小白与应届生**：像填表一样加减多段学历、实习与项目，网页 AI 一键把大白话改专业，自动控成一页。
     - **全行业职场与考研深造**：覆盖计算机、传统工科、科研学术、金融法务、文科传媒、医疗通用 6 大行业，内置真实范例与投递体检。
     - **高阶与效率玩家**：随时一键切到画布直改或 Markdown 源码精调，支持免费导出可编辑 Word 文档。
   - **第四屏（6 大行业精选 8 套真实范例模板）**：
     - 覆盖应届校招、计算机、传统工科、科研考研、金融财会、新媒体运营、法律/医疗、英文外企各 1 套，点击即进填表工作台。
   - **页面底部一行轻量开发者收口条**：
     - `开发者与 AI 效率玩家？支持将 cvkit 接入 Cursor、Claude Code、Codex、Antigravity 等 AI 编程助手，让 AI 直接替你改简历 →` + `查看开发者接入指南`（跳转 `/account#agent`）。

---

### 3.2 双向无损「结构化区块 ⇄ 统一文档」核心引擎（`shared/resumeBlocks.ts`）

#### 3.2.1 全 160 套模板全覆盖的通用区块模型（Schema）

基于对仓库现有全部 150 套种子及新增 10 套非计算机行业模板的实测结构盘点，将简历抽象为**无盲区通用模型**——确保全部 160 套自带模板 **0 套退化为原始代码**，小白全程零语法暴露：

```ts
export type HeaderColLayout = '1col' | '2col' | '3col' | '4col'
export type ListDisplayLayout = 'list' | '2col-grid' | 'paragraph'

export interface ResumeDocumentModel {
  /** 外层包裹骨架：标准 / mainStart 包装（16/17/3）/ 侧栏行网格（18art）/ 整页左右双栏（9business） */
  pageEnvelope: 'standard' | 'main-wrap' | 'sidebar-rows' | 'split-page'
  /** 顶栏信息块（兼容单栏、2栏带头像、3栏带校徽+头像、嵌套联系网格，以及 # / ## / ### 姓名标题） */
  header: HeaderBlock
  /** 主体章节列表（可自由添加、删除、上下排序） */
  sections: ResumeSectionBlock[]
}

export interface ContactItem {
  id: string
  /** 可选内置图标键（phone/email/location/github/linkedin/wechat 等），表单以图标选择器展示 */
  icon?: string
  /** 可见纯文字（不暴露 Markdown 链接括号） */
  text: string
  /** 可选跳转链接（独立可编辑链接槽位） */
  href?: string
}

export interface HeaderBlock {
  rawMd: string
  dirty: boolean
  hasHeadWrapper: boolean
  /** 保留原始姓名标题层级（1/2/3，兼容 20 套使用 ## / ### 姓名的经典模板） */
  nameHeadingLevel: 1 | 2 | 3
  /** 保留原皮结构槽位（校徽图、头像列指令、嵌套多列联系网格），编辑文字时原皮视觉零坍塌 */
  structuralMeta?: {
    avatarMd?: string
    badgeMd?: string
    outerColArgs?: string[]
    nestedMetaCols?: number
  }
  name: string
  headline: string
  contacts: ContactItem[]
  /** 针对 9business 左侧边栏独立小节，编辑时无损写回左栏 */
  sidebarSections?: ResumeSectionBlock[]
}

export interface ExperienceEntry {
  id: string
  rawMd: string
  dirty: boolean
  /** 常用 1列 / 2列 / 3列，并原生兼容现有 32 套模板的 4列头行 */
  layout: HeaderColLayout
  /** 1~4 列纯文本（剥离外层 **、首部 icon:* 与尾部反引号标签，避免双层加粗） */
  cols: string[]
  /** 首列可选图标键（如 bytedance / alibaba），结构保留不暴露源码 */
  iconToken?: string
  /** 首列可选小标签胶囊（如 985 / 211 / 双一流，对应反引号标签，可视化胶囊增删） */
  badges: string[]
  /** 可选二级说明行（项目简介、主修课程、技术栈等） */
  summary: string
  /** 成果/职责要点列表（逐条无语法轻富文本输入框，支持 B 加粗与回车增条） */
  bullets: string[]
}

export interface KeyValueItem {
  id: string
  label: string
  text: string
}

export interface TableBlockData {
  headers: string[]
  rows: string[][]
}

export type SectionKind = 'entries' | 'list' | 'text' | 'table' | 'raw'

export interface ResumeSectionBlock {
  id: string
  rawMd: string
  dirty: boolean
  title: string
  iconToken?: string
  kind: SectionKind
  /** 可选前置说明/多栏行（兼容 37 / 5graduation_reexam 等“前置信息 + GFM 表格”混合章节） */
  preambleMd?: string
  entries?: ExperienceEntry[]
  listLayout?: 'list' | '2col-grid'
  items?: KeyValueItem[]
  paragraphs?: string[]
  table?: TableBlockData
}
```

#### 3.2.2 双向无损与“零语法暴露”保障规则
1. **未改动块原样回写（Dirty Tracking）**：
   - `parseMarkdownToBlocks(md)` 为每个块记录原始 `rawMd`；`serializeBlocksToMarkdown(doc)` 对 `dirty === false` 的块直接输出 `rawMd`，仅对编辑/新增/改列数的块按规范语法重新生成。
   - **全量 160 套门禁测试**：
     - 未改动往返测试：`serializeBlocksToMarkdown(parseMarkdownToBlocks(md)) === md`（160/160 字节一致）；
     - 零降级测试：全部 160 套自带模板解析后 `raw` 兜底块数量严格为 **0**（覆盖 `22`/`29`/`35`/`38`/`18art`/`9business`/`37`/`5graduation_reexam`）；
     - 编辑往返测试：新增/删除/排序/切换 `1col–4col`/编辑联系项与胶囊标签/编辑表格后再次解析与 `markdownToHTML()` 零异常、零 `****` 双层加粗。
2. **彻底“去代码语法化”的表单控件**：
   - **联系信息项**：可视化 `[图标选择器] [显示文字] [可选链接]`，绝不裸露 `icon:phone` 或 `[github.com/...](https://...)`；
   - **经历头行与小标签**：剥离 `col[0]` 图标与 `` `985` `211` `` 反引号为可视化胶囊标签增删；
   - **要点轻富文本输入框（`<InlineRichInput>`）**：单行轻 `contentEditable`，复用已验证的 `canvasEdit.ts` `serializeEditableDomToMd` + 中文 IME `isComposing` 保护 + 纯文本粘贴过滤；用户看到**真实加粗文字**而非 `**45%**`，支持 `B` 按钮或 `Ctrl/Cmd+B` 加粗关键数字。
3. **复杂皮肤专项骨架保真**：
   - `16prominent_content` / `17business` / `3operation`：`pageEnvelope: 'main-wrap'`；
   - `18art`：`pageEnvelope: 'sidebar-rows'`（保留左侧章节标题栏 + 右侧内容结构）；
   - `9business`：`pageEnvelope: 'split-page'`（保留左栏 `sidebarSections` + 右栏 `sections`）；
   - `37` / `5graduation_reexam`：同章节保留 `preambleMd` + 可增删行列 `table`。
4. **规范列排版序列化**：
   - `1col`：`**${c0}**`（带可选图标与标签）
   - `2col`：`::: start 68 left` / `::: 32 right`
   - `3col`：`::: start 38 left` / `::: 34 center` / `::: 28 right`
   - `4col`：`::: start 32 left` / `::: 24 center` / `::: 22 center` / `::: 22 right`
   - 清单 `2col-grid`：`::: start 50 left`（前半条）/ `::: 50 left`（后半条）。

---

### 3.3 小白默认填表编辑器与渐进式工作台

#### 3.3.1 模式分层与数据流
- **大众主视图（顶栏居中 2 按钮）**：
  - **`填表编辑`（新用户默认！左填表表单 + 右实时只读预览）**：右侧 `PreviewPane` 保持纯净只读文字（保留缩放、页数健康度与头像拖拽，禁用文字 hover 浮动列工具条），确保输入单向同步零抖动、零状态冲突；顶部轻提示点「画布直改」可直接在纸面点字微调。
  - **`画布直改`（全屏纯净简历画布）**：完整启用行内文字、列宽/对齐与表格直接编辑；切回「填表编辑」时自动重新解析最新文档。
- **专业模式下拉菜单（顶栏次级 `专业模式 ▾`）**：`标准 Markdown`、`原始源码`、`分屏预览`、`打开经历复用母库`（小白默认收起左侧大栏，给填表卡片和右侧预览留足视野）。
- **记忆用户模式偏好**：`localStorage` key `cvkit:studio_mode`，首次访问默认 `'form'`。
- **移动端（`<1024px`）**：视图切换升级为 **`填表`（默认） | `预览` | `更多（源码/母库）`**。

#### 3.3.2 填表卡片交互与单段网页 AI 润色
- **顶部固定章节快跳胶囊条**：列出全部章节，点击平滑滚动定位。
- **基本信息卡片**：姓名、求职意向、结构化联系方式列表、快捷头像上传/替换/隐藏条。
- **多段经历章节卡片**：章节重命名、上下移、删除、醒目 **`+ 添加一段`**；每张经历子卡片支持折叠展开、**`1列 | 2列 | 3列`（含兼容 4 列）一键切换**、胶囊标签增删、复制/上下移/删除、逐条 `<InlineRichInput>` 要点编辑（回车增条、退格删空条、`B` 加粗）。
- **卡片级内置网页 AI 润色（后端新增专属 `polish_block` 动作）**：
  - 在 `shared/schemas.ts`（`AI_ACTIONS`）与 `functions/api/_routes/ai.ts` 新增 **`polish_block`**（零影响 `AiPanel` 现有整篇 `perf` 接口）：接收单段纯文案与章节语义上下文，Prompt 严格限定只返回润色后的要点列表或精炼简介，**严禁输出 `##` 标题或 `:::` 布局指令**。
  - 每张经历/技能/自评卡片点击 **`✨ AI 帮我润色这段`**，**仅润色并替换 `summary` 与 `bullets`（或技能/自评正文）**，绝不篡改公司/学校/岗位/时间与列布局；卡片下方展开「润色预览」+ **`采纳替换这段`** / `放弃`。（未登录时温和引导登录领 10 次免费额度）。
- **底部全行业「+ 添加新模块」面板**：内置 13 种标准模块（教育背景、工作经历、实习经历、项目经历、科研经历、论文与专利、校园与实践、作品与案例、专业技能、资格证书、荣誉奖项、个人总结、自定义模块）。

#### 3.3.3 右侧属性栏瘦身（`InspectorPanel.tsx`）
- 顶部双标签：**`排版外观`** | **`投递体检`**（英文 `Layout` | `ATS Check`）。
- **`排版外观`** 默认只呈现 5 项高频设置：更换模板、字号与行距、简历点缀色、头像照片、目标页数与智能压页；将 `纸张规格 (A4 / US Letter)` 与 `欧美无照片 ATS 模式` 收进可折叠的 **「海外与高级设置 ▸」**（若模板默认为 `US Letter` 或已开启 `atsBlind` 则自动展开）。

---

### 3.4 全行业 6 大赛道分类与 10 套非计算机原创旗舰皮肤补齐（150 → 160 套）

1. **重构模板中心 6 大全行业分类（`taxonomy.ts`）**：
   - `tech` 计算机 / 互联网 / AI
   - `engineering` 传统工科 / 硬件制造（机械/电气/自动化/土木/建筑/电子/化工/新能源）
   - `academic` 考研复试 / 科研学术（保研/考研复试/硕博/高校教职）
   - `finance-law` 金融 / 商科 / 法务（金融投行/财务审计/银行/咨询/法务律师）
   - `humanities` 文科 / 传媒 / 教育 / 运营（新媒体/品牌公关/设计/教师/HR/行政/外贸）
   - `medical-general` 医疗 / 体制 / 通用（临床/护理/药学/国企央企/事业单位/通用）
   - 模板中心顶部新增一行**「适合我的场景」快捷精选条**（`新手校招` / `社招跳槽` / `传统工科` / `考研复试` / `金融法务` / `文科传媒` / `英文外企`），一键定位。
2. **新增 10 套 100% 原创非计算机旗舰皮肤（`fg_37` – `fg_46`，总计 160 套）**：
   - `fg_37_cn_mechanical_eng` 机械与智能制造工程师
   - `fg_38_cn_electrical_ic` 电气自动化与硬件研发
   - `fg_39_cn_civil_arch` 土木工程与建筑规划
   - `fg_40_cn_grad_reexam` 保研 / 考研复试学术简历
   - `fg_41_cn_law_legal` 法律合规与律师执业
   - `fg_42_cn_accounting_cpa` 财务审计与 CPA 专精
   - `fg_43_cn_teacher_edu` 中小学 / 高校教师应聘
   - `fg_44_cn_media_pr` 新媒体运营与品牌公关
   - `fg_45_cn_medical_nurse` 临床医疗与护理药学
   - `fg_46_cn_hr_admin` 人力资源 HR 与行政职能
   - 全部配有真实行业经历与量化范例、独立 CSS 与真实 Chrome 无头渲染 WebP 封面，并同步更新 `catalog.json`、`functions/_catalog.ts`、`renderContract.test.ts` 与 `verify-render.mjs`（`identical=160 regression=0`）。

---

## 4. 关键边界与工程约束（Constraints）

- **100% 视觉规范**：全站新增组件零投影（`0` `shadow-*`/`box-shadow`）、`1px` 细边框、`#0072E5` 主色与深浅双主题 WCAG 2.2 AA 对比度。
- **双语完整同步**：`web/src/core/i18n.tsx` 100% 中英键对齐。
- **质量门禁**：Biome `0 errors`、`tsc --noEmit` `0 errors`、Vitest 含 **160 套模板双向往返 0 降级门禁**、`verify-render.mjs` `identical=160 regression=0`、双端生产部署与桌面/移动端真机验收。
- **留给实现阶段自主决定的细节**：卡片折叠过渡动效、局部输入防抖时长、Tailwind 微间距微调、`AccountPage` `#agent` 锚点定位实现。
