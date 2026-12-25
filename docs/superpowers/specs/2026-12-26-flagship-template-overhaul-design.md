# cvkit 全量旗舰原创简历模板体系与社区升级设计文档

- **日期**：2026-12-26
- **范围级别**：Project（跨静态视觉资产、声明式皮肤引擎、Chrome CDP 像素质检、模板社区分类与推荐排序、D1 统计与迁移、多智能体批量生产与审计流水线）
- **状态**：已通过 Builder Check 核查并按确认结论修订，待用户最终签字确认

---

## 1. 背景与核心目标（Intent & Why）

当前 cvkit 的 160 套模板存在四类结构性债务：
1. **历史迁移割裂**：114 套 `classic` 老模板与 46 套 `flagship` 模板并存，命名混乱（纯数字 `"22".."109"`、拼音 `"shuziic"`、旧标识 `"1internet_avatar"` 与 `"fg_*"` 混排），长期维护成本高。
2. **预览图与真实渲染严重不一致**：`public/covers/` 中 106/160 张 `.webp` 文件实为改了后缀的历史 PNG(45)/JPG(61) 截图，仍显示旧版「小C / 动漫头像 / xxxx / 旧校徽」，而 JSON 种子已被清洗，导致列表缩略图与点击预览完全脱节；默认头像 `/images/avatar-placeholder.svg` 仅为单调灰剪影。
3. **新生成旗舰不满页且严重同质化**：46 套旗舰模板平均仅 1,268 字符，实测底部留白 30%–50%；其中 35 套复用仅 7 份重复 Markdown 正文，全库 114 套老 CSS 中亦有 48 份完全重复；视觉骨架仅 7 种。
4. **模板社区分类重叠、语种冗余、缺乏排序**：`taxonomy.ts` 中「考研/科研」「公考/体制」同时出现在阶段与行业，「英文/外企」同时出现在语言与风格；存在不合理的 `bilingual`（中英文双语）分类；缺乏「默认推荐 / 猜你喜欢 / 使用最多 / 最热门」排序及官方模板 D1 使用热度统计。

**核心意图**：彻底放弃历史兼容包袱，一次性将全站简历模板库重构升级为**统一可维护的 100% 旗舰原创体系**；以国内求职/升学市场为当前主阵地，同时在数据模型上为未来海外多国家语种与用户自定义分类预留干净扩展口。

### 1.1 目标（Goals）
- **G1 · 100% 旗舰原创统一架构（彻底一刀切、零历史包袱）**：彻底删除全部 114 套旧模板文件及 `classic` 层、彻底移除 `bilingual` 语种；将原 160 套全部升级重塑（去重合并无意义克隆后保留全部细分职业覆盖），并围绕 `shared/resumeScenarios.ts` 已确立的 **22 类专家 Playbook** 补齐多风格新模板与多语种外企模板（覆盖中文/英文/日语/韩语/德语/法语 6 种纯语种），最终交付 **200 套 100% 旗舰原创模板**（统一 `fg_*` 命名空间，零重复正文、零历史占位词、零旧 ID 兼容映射表）。
- **G2 · 20 套高辨识度原创视觉皮肤家族**：构建单一声明式皮肤引擎 `scripts/skin-engine.mjs`，输出 20 种差异鲜明、ATS 友好、兼容 A4 & US Letter 双纸幅、100% 响应编辑器主题色/字号/行距/边距/ATS 隐藏头像与 PDF/Word 导出的标准 CSS 皮肤。
- **G3 · 全新默认头像系统与 100% 真 WebP 封面**：制作 **12 张原创虚拟商务/职业证件照**（`public/images/avatars/*.webp`，纯虚构人像零肖像权风险）+ 升级版品牌矢量默认占位头像（`public/images/avatar-placeholder.svg`）+ 升级版校徽占位图；全部 200 套封面通过本地 Chrome CDP 按 `2x` DPR 真实渲染并转码真 WebP，保证缩略图与点击预览 100% 一致。
- **G4 · 真实分页满页排版机器硬闸（Zero-Blank-Bottom Gate）**：每套模板（1 页、2 页或 3 页）必须同时通过 **`PreviewPane` 分页模式（`paged`）实测**与 **Chromium 真实 `Page.printToPDF` 导出页数校验**：
  - **1 页模板**：PDF 严格 1 页（零溢出到第 2 页），可视化内容填充纸张可排版区 **88%–97%**（A4 `1123px` / US Letter `1056px`），无底部大片留白。
  - **多页模板（2–3 页）**：`paged` 分页视图与 `Page.printToPDF` 导出页数严格等于 `targetPages`；前序每页排满（可排版区 **88%–98%**），**末页填充率 85%–97%**，且分页线附近无孤立 `h2`/`h3` 标题。
  - 同步统一 `functions/api/_export.ts` 与 `web/src/features/resume/useResumeExport.ts` 的 `@page` 分页边距契约，确保画布分页、浏览器打印与云端 PDF 三端页数 100% 同构。
- **G5 · 正交无重叠分类、6 大纯语种与 4 维推荐排序**：模板社区改版为「官方旗舰 / 社区原创 / 我的收藏」顶层视图、四轴零重叠筛选（6 纯语种 × 场景 × 行业 × 风格 + 证件照/多页/US Letter 开关）及「默认推荐 / 猜你喜欢 / 使用最多 / 最热门」排序，配套自托管多语种字体切片、D1 官方模板统计表与一次性清库升级迁移。
- **G6 · 总指挥 + 最强模型多智能体生产、外部参考脱敏重构与四道闸审计闭环**：建立可复用的调研 → 脱敏重构 → 批量生成 → CDP 满页校准 → 独立审计 → 总指挥终审工厂流水线。

### 1.2 非目标（Non-Goals）
- 不保留任何 `classic` 历史分级代码、旧版数字/拼音模板 ID 的长期运行时兼容层，也不保留 `bilingual` 语种。
- 本期不建设多国家独立站点文案/营销落地页（仅在模板元数据、筛选架构和 D1 表结构中预留 `lang` ISO 码、`region` 与自定义分类字段）。
- 不直接复制第三方受版权保护的 CSS/图片素材，不留存任何真实个人隐私信息（真实姓名、手机号、邮箱、涉密案号/单位编号）。

### 1.3 反目标（Anti-Goals：出现即判失败）
- 出现「换皮不换肉」（两套模板共用同一份 Markdown 正文）。
- 任何模板页面底部出现 ≥15% 大片空白，或 1 页模板意外溢出 1–3 行到第 2 页。
- 缩略图与点开后的真实渲染存在文字、头像、配色或版式不一致。
- 简历正文残留 `xxxx`、`XX大学`、`小C`、`acmenlei`、`CodeCV` 或空洞 AI 废话（「负责日常工作」「精通 Office」「性格开朗」）。
- CSS 皮肤使用 `!important`、物理 `mm` 单位或写死颜色导致编辑器换色、改字号、切纸幅或导出 Word/PDF 错位。

---

## 2. 方案对比与选型结论（Approaches）

| 路线 | 做法概述 | 权衡与取舍 | 结论 |
|---|---|---|---|
| **路线一：声明式旗舰皮肤引擎 + Chrome CDP 像素硬闸 + 多智能体流水线** | 抽象 20 套高颜值原创 CSS 皮肤家族由统一引擎声明式生成；建本地 Chrome CDP 实时渲染测量与 2x WebP 出图工具；全量升级旧库 + 扩充 22 类 Playbook 至 200 套纯旗舰，经调研脱敏、批量生成、像素校准、独立审计入库。 | 前期搭建皮肤引擎与 CDP 硬闸投入较大，但建成后 200 套模板统一维护、零历史债务，未来扩展海外语种/自定义分类边际成本极低。 | **已选定**（用户拍板：不省事、做最好、优先长期可维护性） |
| 路线二：200+ 套模板全部独立手写 CSS | 每套模板各自维护一份独立手写 CSS。 | 换色、调字号、A4/Letter 切换与 Word/PDF 导出极易产生局部样式回归，违背统一维护目标。 | 淘汰 |
| 路线三：缩水精做 80 套全新模板、直接废弃长尾岗位 | 放弃原 160 套长尾行业覆盖，只保留 80 套。 | 损失传统工科、医疗、教育、体制细分岗与 SEO 覆盖面，不够完整。 | 淘汰 |

---

## 3. 详细系统设计

### 3.1 统一模板元数据契约与 ID 命名体系

#### ID 命名规则与彻底清旧策略（一刀切、零旧 ID 映射表）
- 所有官方模板统一采用 `fg_<编号>_<语种>_<语义短名>` 命名：保留并全面焕新既有 `fg_01_ivy_classic`..`fg_46_cn_hr_admin`（其中原 `fg_10` 升级为纯英文 `fg_10_singapore_global`，原 `fg_35_cn_bilingual_pro` 升级为纯中文 `fg_35_cn_global_mnc`），升级重塑与新增的 154 套统一命名为 `fg_47_*`..`fg_200_*`。
- **彻底清理一切历史遗留（零旧 ID 兼容层）**：
  - 直接物理删除全部 114 套旧模板文件（`public/css/style_<old>.css`、`public/seeds/tpl/<old>.json`、`public/covers/cv-<old>.webp`），不再保留任何 `LEGACY_ID_MAP` 或旧 `/t/*` 301 重定向代码；
  - 核查并清理不再使用的遗留 `codecv-iconfont.*` 文件；
  - 全局切换默认模板常量 `DEFAULT_TEMPLATE_ID = 'fg_26_cn_tech_senior'`（替换所有 `'22'` 默认值），仅在 `localStore.ts` / `sync.ts` / `_live.ts` 边界做标准防御性兜底（若遇到不在 `TPL_SET` 中的 ID 自动回落至 `DEFAULT_TEMPLATE_ID`，防开发环境本地缓存报错）；
  - 一次性更新 `functions/_seo/data.ts`、`functions/sitemap.xml.ts`、`shared/schemas.ts`、`functions/_catalog.ts`、`web/src/features/templates/catalog.json` 及全部测试；
  - `migrations/0028_flagship_unification.sql` 将开发环境 D1 中残留的非新 `fg_*` 记录统一归口到 `fg_26_cn_tech_senior`，并将 `community_templates` 中的 `bilingual` 清理为 `zh`。

#### 统一 `CatalogEntry` 与 `TemplateSeed` Schema
`web/src/features/templates/catalog.json` 每条记录遵循统一强类型契约，语言列表由共享常量 `TEMPLATE_LANGUAGES` 单一驱动：

```ts
export type TemplateLang = 'zh' | 'en' | 'ja' | 'ko' | 'de' | 'fr' // 纯单一主体语种（彻底移除 bilingual；未来按需追加 ISO 639-1 码）
export type TemplateRegion = 'cn' | 'global' | 'us' | 'eu' | 'jp' | 'kr' | 'de' | 'fr'
export type ScenarioAxisId =
  | 'campus-intern'   // 校招 / 实习
  | 'social'          // 社招跳槽
  | 'executive'       // 资深 / 高管 / 创业
  | 'grad-school'     // 考研 / 保研
  | 'phd-academic'    // 申博 / 学术 CV
  | 'public-sector'   // 体制 / 央国企 / 银行
  | 'overseas'        // 外企 / 出海 / 留学
  | 'trade-freelance' // 技工 / 持证专技 / 自由职业

export type IndustryAxisId =
  | 'tech-ai'         // 互联网 / AI / 研发
  | 'product-data'    // 产品 / 数据 / 运营
  | 'finance-biz'     // 金融 / 财会 / 咨询
  | 'engineering'     // 传统工科 / 制造 / 硬件
  | 'design-media'    // 设计 / 传媒 / 市场
  | 'medical-edu-law' // 医疗 / 教育 / 法务
  | 'general-ops'     // 人力 / 行政 / 销售 / 通用

export type StyleAxisId =
  | 'minimal'         // 极简经典
  | 'ribbon'          // 现代色带
  | 'executive'       // 商务精英
  | 'academic'        // 学术衬线
  | 'geek'            // 极客科技
  | 'editorial'       // 创意编辑
  | 'structured'      // 分栏 / 时间轴 / 规整表单

export interface CatalogEntry {
  name: string                     // 模板中文展示名（英文界面按 nameEn 回落）
  nameEn?: string                  // 英文展示名（支持国际化切换）
  slug: string                     // 统一 `cv-${id}`
  archetype: string                // 20 套皮肤骨架 ID 之一
  tier: 'flagship'                 // 全库唯一层级，不再存在 classic
  lang: TemplateLang               // 严格单语种主语言（移除 bilingual）
  region: TemplateRegion           // 面向地区（当前主推 cn，出海/外企标 us/eu/jp/global）
  scenarioId: string               // 精确绑定 shared/resumeScenarios.ts 中 22 类 Playbook ID 之一
  scenarioGroup: ScenarioAxisId    // 社区筛选轴 1：适用场景
  industry: IndustryAxisId         // 社区筛选轴 2：所属行业
  style: StyleAxisId               // 社区筛选轴 3：视觉风格
  hasPhoto: boolean                // 是否含默认证件照（供快速过滤）
  pages: 1 | 2 | 3                 // 标准满页设计页数（供多页过滤与控页默认 targetPages）
  ats: boolean                     // 100% ATS 线性可解析标记
  defaultPaper: 'a4' | 'letter'    // 默认纸幅
  primaryColor: string             // 正文主墨色
  primaryBgColor: string           // 主题强调色
  font: string                     // 默认字体家族名
  lineHeight: number               // 默认行高 px
  recommendWeight: number          // 编辑推荐初始权重（0–100，用于默认推荐与冷启动平滑）
  tags: string[]                   // 精选展示标签（3–5 个，无同义冗余）
  desc: string                     // 简洁适用说明
}
```

> **未来多国与自定义分类扩展性**：`lang` 与 `region` 均采用标准代码字符串，未来上线日/欧/北美版本只需在筛选器配置数组追加语言/地区条目；用户自定义模板（`community_templates`）同样同步移除 `bilingual`（仅保留纯语种选项，并在表结构新增 `region`、`style`、`scenario_group` 可选列以支持未来用户自定义维度扩展）。

---

### 3.2 20 套原创旗舰皮肤家族引擎（`scripts/skin-engine.mjs`）

所有模板 CSS 均由 `scripts/skin-engine.mjs` 声明式生成，严格遵守以下**渲染铁律**：
- **零 `!important`、零 `mm` 单位**（全部使用 `px` 与 `var(--paper-width, 794px)` / `var(--paper-height, 1123px)`）。
- **全主题色驱动**：所有品牌色、边框色、高亮底色均通过 `var(--markdown-primary-bg-color, <accent>)` 与原生 `color-mix(in srgb, ...)` 派生，确保用户在编辑器一键换色后整页和谐同步。
- **四端同构**：100% 兼容 Web `PreviewPane`（含分页模式）、浏览器打印、`services/renderer` 云端 PDF/PNG 与 Word 导出；头像统一遵循 `img[data-cv-avatar="1"]` 与 `atsBlind: true` 隐藏逻辑。
- **分页防孤立规则**：对所有 `h2`、`h3` 与经历标题行注入 `break-after: avoid; page-break-after: avoid;`，单段 `li` 注入 `break-inside: avoid;`，杜绝页底孤立标题。

**20 套皮肤家族矩阵（映射至 7 大社区视觉风格）：**

| 社区视觉风格 (`style`) | 皮肤骨架 (`archetype`) | 视觉特征与典型场景 |
|---|---|---|
| `minimal`（极简经典） | `ivy-classic`、`swiss-minimal`、`dense-pro` | 居中常春藤细线 / 瑞士顶条极简 / 紧凑高密度大厂单页 |
| `ribbon`（现代色带） | `atelier-rail`、`metro-ribbon`、`campus-fresh` | 左侧粗色竖轨 / 浅色胶囊小节头 / 清朗学院徽章风 |
| `executive`（商务精英） | `executive-banner`、`split-header-card`、`civic-formal` | 深色全幅通栏头 / 左右分栏名片头 / 政务公考庄重双线版 |
| `academic`（学术衬线） | `academic-latex`、`scholar-clean`、`medical-clinical` | LaTeX 衬线论文体 / 保研复试学术清雅版 / 医疗临床洁净框 |
| `geek`（极客科技） | `silicon-mono`、`blueprint-spec`、`obsidian-geek` | 硅谷等宽代码胶囊 / 编号蓝图虚线规 / 深石墨页眉极客风 |
| `editorial`（创意编辑） | `editorial-serif`、`creative-accent`、`warm-gallery` | 杂志大字号双细线 / 几何角标作品集 / 暖灰画廊设计风 |
| `structured`（分栏/时间轴/规整） | `timeline-track`、`sidebar-accent`、`craft-practical`、`jp-shokumu` | 垂直时间轴导轨 / 浅色左侧信息条 / 技工实操高对比清单 / 日企职务经历书框线 |

*(共 22 个具体骨架，全部集中定义在 `scripts/skin-engine.mjs` 单一真源中，支持按模板配置微调 `accent`、`ink`、`muted`、`font`、`density: 'compact' | 'standard' | 'airy'`。)*

---

### 3.3 全新默认头像系统与静态资源规范

1. **原创虚拟证件照套组（12 张，存放在 `public/images/avatars/`）**：
   - 通过 `image-generator` 生成 **12 张统一构图（3:4 竖版、正面半身、自然微笑、柔和影棚布光、干净纯色浅蓝/浅灰/纯白背景）的原创虚拟职业证件照**，经 `ffmpeg` 压制为清晰轻量的 `360×450` WebP（每张约 12–25 KB）：
     - `campus-f.webp` / `campus-m.webp`（校招/实习/保研/考研学生气质）
     - `tech-m.webp` / `tech-f.webp`（互联网/AI/工程研发，简约休闲商务衬衫）
     - `corporate-m.webp` / `corporate-f.webp`（金融/咨询/产品/法务/国企，西装正装）
     - `executive-m.webp` / `executive-f.webp`（高管/总监/资深专家，沉稳成熟商务）
     - `medical-f.webp` / `edu-f.webp`（医疗医护 / 教师教育亲和气质）
     - `creative-f.webp` / `craft-m.webp`（设计传媒时尚简约 / 制造工程干练风）
   - 模板库按人物设定与岗位气质精准绑定对应头像；欧美澳 ATS Blind 与海外留学/学术 CV 模板严格 `hasPhoto: false`（不放照片，符合当地反歧视法规）。
2. **升级版默认矢量占位资产**：
   - 重绘 `public/images/avatar-placeholder.svg`（精致细腻的现代商务人像轮廓 + 微妙双色层次，用于空白新建/重置头像回退）。
   - 重绘 `public/images/school-badge-placeholder.svg`（精致学术纹章盾形矢量图标）。
3. **跨端路径白名单与识别同步升级**：
   - 更新 `web/src/features/resume/imageMarkdown.ts` 中 `isAvatarImageRef`：识别 `/^\/images\/avatars\/[a-z0-9_-]+\.(?:webp|png|svg)$/i` 为标准头像（确保编辑器换头像、隐藏头像、ATS 无照开关、拖拽浮动全部无缝生效）。
   - 更新 `functions/_paper.ts` 中 `LOCAL_IMAGE_PATH_RE` 与 `web/src/features/resume/paperOpts.ts` 中 `SAFE_IMAGE_KEY_RE`：允许 `/images/avatars/*.webp` 子路径。
   - 更新 `public/common.css`：`img[alt*="个人头像"], img[data-cv-avatar="1"]` 增加 `object-fit: cover; object-position: center 20%; border-radius: 4px;` 防裁切头顶。
   - 更新 `services/renderer/.assets`（执行 `stage-assets.mjs`）确保云端导出服务同步携带新头像与全部 200 套新 CSS。
   - `web/src/features/resume/composer.ts` 将 `COVER_ASSET_VERSION` 升级为 `'3'` 强制刷新浏览器与 CDN 缩略图缓存。

4. **多语种自托管字体体系（零缺字/零豆腐块 · 离线渲染同构）**：
   - 在现有 `public/fonts/slices/` 与 `public/fonts/resume-fonts.css` 的 Google Fonts `unicode-range` 分片架构上，补充自托管开源 OFL 字体分片：
     - **`Noto Sans JP`（400 / 700）**：保障 `ja` 日企双表与 JIS 汉字/假名原生排印质感；
     - **`Noto Sans KR`（400 / 700）**：保障 `ko` 韩企简历谚文与韩式间距清晰锐利；
     - **`Inter`（latin + latin-ext，400 / 600 / 700）**：保障 `en` / `de` / `fr` 拉丁及变音字符（`ä ö ü ß é è ê ç`）在 Web 预览与云端离线 Chromium 下 100% 一致。
   - 执行 `services/renderer/scripts/stage-assets.mjs` 同步打包进云端导出服务的 `.assets/fonts/`，确保导出 PDF 与网页 100% 零差异。

---

### 3.4 高速 Chrome CDP 渲染、真实分页满页硬闸与 2x WebP 封面工厂（`scripts/template-factory.mjs`）

替代旧脚本逐次冷启动 Chrome 的低效做法，新建统一工程脚本 `scripts/template-factory.mjs`，支持子命令：
- `build-skins`：从清单声明式生成全部 200 套 CSS 与 `catalog.json` / `functions/_catalog.ts`。
- `audit-layout [--ids=...]`：启动单个常驻无头 Chrome（CDP 协议），逐套注入与 `PreviewPane` / 云端导出完全一致的 `fontCss + commonCss + skinCss + createResumePaper` HTML，等待字体与图片 `complete` 后，执行**双重分页实测**（本条为工程决策，确保画布分页视图与 PDF 导出严丝合缝）：
  1. **画布分页模型实测（对齐 `PreviewPane.tsx` 默认 `paged` 模式）**：在真实 DOM 上复现 `PreviewPane` 的逐页 `safeTop`/`safeBottom` 安全边距与跨页块/孤立标题顺延规则，精确计算分页后页数 `pagedCount`、每页有效可排高度占有率 `pageFillRatios[]`（第 1..N-1 页与末页）、孤立标题数 `orphanHeadingCount` 与坏图数 `brokenImageCount`。
  2. **真实 PDF 导出实测（CDP `Page.printToPDF`）**：按统一后的 `@page` 打印样式实时生成内存 PDF，解析真实页数 `pdfPageCount`，确认与 `pagedCount` 及 `spec.pages` 三方严格相等。
  - **打印边距同构统一（工程决策）**：同步对齐 `functions/api/_export.ts` 与 `web/src/features/resume/useResumeExport.ts` 的 `@page` 续页上边距策略（消除云端导出 `10mm` 与浏览器打印 `0mm` 的偏差），使 `PreviewPane`（paged）、浏览器打印与云端 PDF 三端页数完全一致。
  - **硬性通过阈值**：
    - `pagedCount === pdfPageCount === spec.pages`（1 页严格 1 页，绝不溢出；2/3 页精确匹配目标页数）
    - 单页模板：`0.88 <= pageFillRatios[0] <= 0.97`
    - 多页模板（2–3 页）：前序页 `>= 0.88`，末页 `0.85 <= pageFillRatios[last] <= 0.97`
    - `orphanHeadingCount === 0` 且 `brokenImageCount === 0`
  - 输出结构化 JSON 体检报告（含每页实测填充率与距目标区间差多少 px，精准指导子智能体加减具体条目/细节，而不是靠猜）。
- `render-covers [--ids=...]`：仅对通过布局硬闸的模板，在同一次 CDP 会话中以 `deviceScaleFactor: 2` 截取高清第 1 页 PNG（对多页模板按第 1 页全貌呈现并在卡片角标注明 `2 页` / `3 页`），经 `ffmpeg` 转码为 `560px` 宽、高质量真 WebP（`quality 86`，校验文件头 `RIFF....WEBP` 魔数），写入 `public/covers/cv-<slug>.webp`。

---

### 3.5 模板社区分类、多语言、推荐排序与 D1 热度统计升级

#### 前端交互与零重叠四轴筛选（`web/src/features/templates/taxonomy.ts` & `TemplateGallery.tsx`）
1. **顶层视图**：`官方旗舰 (200)` | `社区原创 (N)` | `我的收藏 (M)`（彻底删除「全部 / 旗舰」冗余二分）。
2. **排序工具条（新增）**：
   - `默认推荐`（`recommended`）：按 `recommendWeight` 降序 + 多样性交错（避免相邻卡片撞色撞风格）。
   - `猜你喜欢`（`for-you`）：融合四类信号实时打分——① 用户已收藏模板的 `scenarioGroup / industry / style / lang` 亲和度；② 用户已有简历的模板方向；③ 本地 `localStorage` 记录的最近点击/预览/套用偏好；④ 服务端近期热门度兜底（冷启动新访客自动呈现高转换精选，不出现空列表）。
   - `使用最多`（`most-used`）：按服务端返回的真实 `usesCount`（+ 初始基准平滑值）降序。
   - `最热门`（`hottest`）：按综合热度分 `hotScore = recent7dUses * 4 + favCount * 3 + Math.log1p(usesCount) * 5 + recommendWeight * 0.2` 降序。
3. **四轴零重叠筛选器**：
   - **语言（6 大纯主体语种，由共享表驱动，彻底删除 `bilingual`）**：`全部` | `中文` | `English` | `日本語` | `한국어` | `Deutsch` | `Français`（同时在 `TemplateSubmitDialog.tsx`、`_mcp.ts`、`_agent.ts`、`schemas.ts`、`i18n.tsx` 全局移除 `bilingual` 并同步开放纯多语种选项）。
   - **适用场景（8 大组，100% 覆盖 22 类 Playbook）**：校招/实习 · 社招跳槽 · 资深/高管/创业 · 考研/保研 · 申博/学术CV · 体制/央国企 · 外企/出海/留学 · 技工/专技/自由职业。
   - **所属行业（7 纯行业）**：互联网/AI/研发 · 产品/数据/运营 · 金融/财会/咨询 · 传统工科/制造 · 设计/传媒/市场 · 医疗/教育/法务 · 人力/行政/销售/通用。
   - **视觉风格（7 纯风格）**：极简经典 · 现代色带 · 商务精英 · 学术衬线 · 极客科技 · 创意编辑 · 分栏/时间轴。
   - **轻量属性开关**：`仅看带证件照`、`多页模板 (2–3页)`、`US Letter`。
   - **一键「适合我的」快捷预设**：保留并更新为直击高频人群的组合预设（应届校招 / 社招大厂 / 考研保研 / 申博学术 / 体制国企 / 传统工科 / 金融法务 / 出海外企），与四轴严格联动不冲突。
4. **卡片信息升级**：展示清晰 2x WebP 封面、页数角标（如 `2 页` / `3 页`）、`Letter` 纸幅标、纯语种标、核心场景/行业标签与使用热度数（可选轻量展示），点击即零闪烁打开真渲染预览弹窗。

#### 后端 D1 统计表与 API（`migrations/0028_flagship_unification.sql` + `functions/api/_routes/templates.ts`）
- **新增 D1 表 `template_stats`**：
  ```sql
  CREATE TABLE IF NOT EXISTS template_stats (
    template_id TEXT PRIMARY KEY,
    uses_count INTEGER NOT NULL DEFAULT 0,
    recent_uses INTEGER NOT NULL DEFAULT 0,
    fav_count INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL DEFAULT 0
  );
  ```
- **新增 D1 表 `template_events`（轻量近 7 天热度窗口或按天桶 `template_daily_stats(template_id, day, uses)`）**：
  采用更省写入与查询的按天聚合表 `template_daily_stats(template_id TEXT, day TEXT, uses INTEGER DEFAULT 0, PRIMARY KEY(template_id, day))`，避免明细表膨胀！
- **埋点自动记账**：
  - `POST /api/resumes` 创建简历（含 MCP `resume_create` / `resume_select`）时 `safeWaitUntil` 异步递增 `template_stats.uses_count` 与当日 `template_daily_stats.uses`。
  - `POST /api/templates/:id/use`（面向免登录访客点击「使用此模板」进入本地编辑器的轻量计数接口，带 IP 限流防刷）。
  - `PUT /api/favorites` 收藏/取消收藏时同步维护 `template_stats.fav_count`。
- **公开统计接口 `GET /api/template-stats`**（`Cache-Control: public, max-age=120, stale-while-revalidate=300`）：返回 `{ [templateId]: { uses, favs, hot } }`，前端与静态 `catalog.json` 毫秒级合并，不影响首屏加载速度，D1 异常时静默降级为 `recommendWeight`。
- **一次性清理迁移**（同在 `0028_flagship_unification.sql`）：
  - `UPDATE community_templates SET lang = 'zh' WHERE lang = 'bilingual';`
  - 为 `community_templates` 新增可选列 `region TEXT NOT NULL DEFAULT 'cn'`、`scenario_group TEXT NOT NULL DEFAULT ''` 与 `style TEXT NOT NULL DEFAULT ''`，为未来国际化和自定义分类铺路。
  - 将开发环境 D1 中不在新 `fg_*` 集合内的残留 `resume.template_id`、`community_templates.base_template_id` 统一更新为 `'fg_26_cn_tech_senior'`，清理指向已删除旧 ID 的 `user_favorites` 测试脏数据。

---

### 3.6 200 套全旗舰模板矩阵规划（存量升级 + 22 类 Playbook 多风格与多语种扩充）

全库严格对齐 `shared/resumeScenarios.ts` 全部 **22 类专家 Playbook**，面向国内求职者全场景与在华/出海多国外企需求，覆盖 **6 大纯主体语种：中文（~134 套）+ 英文（~46 套）+ 日语（8 套）+ 韩语（6 套）+ 德语（3 套）+ 法语（3 套）**，包含 **1 页（~168 套）+ 2 页（~24 套）+ 3 页（~8 套，学术 CV / 申博 / 高管）**：

| 模块 | 数量 | 构成与覆盖策略 |
|---|---|---|
| **A. 原 46 套旗舰全面焕新** (`fg_01`..`fg_46`) | 46 | 100% 消除 35 套重复正文，每套独立撰写真实深度的行业内容并精准填满整页；原 2 套 `bilingual` 彻底改写：`fg_10_singapore_global` → 纯英文新加坡/亚太外企旗舰，`fg_35_cn_bilingual_pro` → 重命名升级为 `fg_35_cn_global_mnc`（纯中文外企在华跨国团队专版）；全部重新绑定丰富皮肤家族与新头像。 |
| **B. 原 114 套历史模板去重升级重塑** (`fg_47`..`fg_134`) | 88 | 将原 114 套中高度雷同的重复项（如 4 套雷同「新媒体运营通用」、4 套雷同「公务员通用」、8 套完全相同 CSS 模板）去重提纯，保留并升级**全部细分岗位与传统行业**（前后端/Java/Go/Python/.NET/C#/iOS/Android/嵌入式/数字IC/游戏客户端/测试/运维/安全/大模型/多模态/Agent/区块链、机械/车辆/电气/土木/建筑/新能源/制造/供应链/物流、金融/量化/银行/保险/财会/审计/法务、运营/电商/内容/增长/品牌/公关/广告/会展/文案/SEO/外贸/采购/销售/BD、医护/药师/公卫/教培/幼师/中小学/语言翻译/HR/行政等），全部重写为高真实度脱敏原创满页稿 + 旗舰皮肤。 |
| **C. 22 类专家 Playbook 专项多风格与多语种扩充** (`fg_135`..`fg_200`) | 66 | 逐一核对全部 **22 类 Playbook**（`01`~`08` 手册），确保**每一类至少拥有 3–5 套不同视觉风格**的专属模板，重点补齐高价值场景与在华/出海多国外企纯语种简历：<br>• 暑期/日常实习（多风格含 0 实习项目突围版）<br>• 管培生/央国企校招（政务风/商务名片/学院风）<br>• 社招 1–5 年 & 资深专家/架构师（含 **2 页满页版**）<br>• 跨行转岗/转型专版（可迁移能力置顶结构）<br>• 管理层/总监/VP/CxO（**2 页满页 P&L 战绩版**，中/英各多风格）<br>• 自由职业/独立顾问/外包接单（服务矩阵 + 客户 ROI 案例版）<br>• 创业者/联合创始人/BP 简历（0→1 商业闭环版）<br>• **考研复试** vs **保研夏令营/预推免**（严格分立！各推 3+ 种学术风格）<br>• **申博申请**（2 页学术版）vs **科研/教职/博后学术 CV**（**3 页完整满页版**，中/英各多风格）<br>• 选调生/公务员/事业编 & 央国企/银行/电网（庄重双线/极简/名片多风格）<br>• 持证专技（医师/律师/CPA/一级建造师/教师各独立深度版）<br>• 蓝领技工/技能工匠/生产运维（电工/CNC/PLC/汽修/工业运维，朴实直观零互联网黑话）<br>• 创意设计/影视传媒/游戏美术（作品集置顶多风格）<br>• **出海与在华多国外企纯语种矩阵**：欧美澳外企（`en` · US Letter ATS Blind 多风格）、欧新港澳外企（`en` · A4）、**日企双表（`ja` 纯日语 8 套：含 2 页满页职务经历书 + 履历书，覆盖 IT/商社/制造/金融/新卒）**、**韩企求职（`ko` 纯韩语 6 套：研发/游戏/半导体制造/快消市场/商务/校招）**、**德企与德语区（`de` 纯德语 3 套：汽车机械工程/软件/留学）**、**法企与法语区（`fr` 纯法语 3 套：奢侈品品牌市场/金融商科/工程师）**、海外留学 Master（`en` 英美港新欧申请专版） |

---

### 3.7 总指挥 + 最强模型多智能体生产、外部调研脱敏与审计闭环

采用**总指挥（Commander）调度 + 专职子智能体（均使用当前最强模型 `inherit`）流水线**，分批次高并发生产与严格质检：

```mermaid
flowchart LR
    R["1. 调研与范式提取<br/>Web Search 国内外标杆简历<br/>沉淀脱敏结构/指标/版式参考"] --> P["2. 总指挥排产分桶<br/>按 22 场景 × 皮肤/页数/语种<br/>输出 200 套规格清单 Manifest"]
    P --> G["3. 批量生成子智能体阵列<br/>最强模型并行撰写 CVMD 1.0<br/>虚拟人名 + 真实行业深度 + 零抄袭"]
    G --> C["4. Chrome CDP 满页校准闸<br/>实测像素高度/页数/末页填充率<br/>不达 88%-97% 自动反馈微调"]
    C -->|"未达标打回"| G
    C -->|"100% 像素达标"| A["5. 独立审计子智能体终审<br/>反废话/脱敏合规/纯语种/抽检看图"]
    A -->|"问题打回"| G
    A -->|"通过"| D["6. 总指挥决策入库<br/>全量 2x WebP 出图 + 单测/构建门禁"]
```

**外部参考调研与脱敏铁律**：
- 调研子智能体针对国内外主流优秀简历范例（如常春藤/Jake's Resume/华尔街/MBB/海外学术 CV、国内大厂技术/产品/考研保研/体制/传统工科/蓝领/日企职务经历书公开范例）提取：模块排序惯例、行业真实指标口径、真实项目复杂度与专业术语、优秀视觉层级。
- **匿名化与原创转化规则**：
  1. 全部采用自然、不重复的**虚构中文/英文姓名**（严禁「张三/李四/小C/林见微全库复用」），联系方式统一为合规脱敏虚构号段（如 `138-0012-XXXX`、`name@example.cn` / `@example.edu.cn`、`github.com/<fictional-handle>`）。
  2. 经历内容保持**高度真实可信的行业业务逻辑与合理量化指标**（参考真实行业标杆进行原创重组与脱敏改写，绝不照抄第三方原文、不留任何真实个体可溯源隐私或第三方品牌水印）。
  3. 严禁跨模板复制粘贴同一段项目/工作描述（由审计脚本做 n-gram 查重校验，任意两套模板正文相似度 `< 25%`）。

---

## 4. 质量验收门禁（Testing & Verification）

在现有 `npm run gate`（typecheck + lint + test + verify-render + build）基础上，新增并强化自动化验收测试：
1. `web/src/features/resume/templateAssets.test.ts` 升级：
   - 校验全部 200 套模板均在 `catalog.json`、`functions/_catalog.ts`、`public/css/`、`public/seeds/tpl/`、`public/covers/` 五处严格 1:1 对齐；
   - 校验零 `classic`、零 `bilingual`、零 `!important`、零 `mm`、零历史品牌/占位词；
   - 校验所有 `public/covers/*.webp` 文件头部 12 字节均为真实 `RIFF....WEBP` 魔数（零假 PNG/JPG）；
   - 校验所有模板正文去重（无完全重复 MD，跨模板 n-gram 查重通过）；
   - 校验 `functions/_seo/data.ts` 引用的全部模板 ID 均存在于新 `TPL_SET`。
2. `web/src/features/templates/taxonomy.test.ts` 升级：
   - 校验四轴零重叠、200 套模板零孤立项、22 类 Playbook 全部达到最小覆盖数、`recommendWeight` 与排序算法（`recommended` / `for-you` / `most-used` / `hottest`）单元测试全绿。
3. `scripts/template-factory.mjs audit-layout` 全量报告：
   - **200 / 200 套模板 100% 通过 Chrome 真实像素满页硬闸**（零溢出、零不满页、零孤立标题、零坏图）。
4. 人工 + 多模态视觉抽检：
   - 总指挥与审计子智能体对覆盖全部 22 类骨架与典型多页模板的渲染成品 PNG/WebP 进行直接看图抽检确认美观度。

---

## 5. 留给实施阶段决定的工程细节（Left to the Builder）

以下细节无需提前请示，实施计划与构建阶段直接按最佳实践拍板：
- `scripts/skin-engine.mjs` 内部模块拆分方式与精确色板十六进制微调；
- 12 张虚拟证件照的具体提示词工程与 `ffmpeg` 裁剪压缩参数；
- 200 套模板的具体人名池、分批并发批次大小（建议每批 10–15 套模板并行生成 + 即时 CDP 校准）与 n-gram 查重阈值细化；
- `localStorage` 中「猜你喜欢」信号存储 key、衰减权重与前端组件拆分方式；
- `functions/_seo/data.ts` 及 `docs/`、`SKILL.md` 中对模板总数（160 → 200）与旧 ID 引用的同步更新。
