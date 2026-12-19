# cvkit 架构说明

## 1. 系统定位
cvkit 是一个 **免登录本地优先 + Z Account 统一账户 + AI / Agent 原生** 的独立简历系统，核心围绕「全局母库 → 多版本条目 → 按岗位拼装与页数控制 → 排版参数全链路持久化 → 安全云端渲染 → MCP 闭环」构建。

## 2. 统一认证、权益与 RBAC（Z Account）
- **身份源**：`https://account.zalize.com`（零依赖 SDK 位于 `shared/zalize-auth/`）。
- **Web 认证**：生产域名 `codecv.zalize.com` 走 `.zalize.com` 跨子域 Cookie SSO，静默换取 15 分钟 Ed25519 JWT；本地开发支持通过 `VITE_ZACCOUNT_CLIENT_ID` 切换 OAuth2 PKCE。
- **服务端验签**：`functions/_auth.ts` 优先经 Service Binding `ZACCOUNT -> zalize-account`（零公网 RTT）获取 JWKS 并无状态校验 Ed25519 签名、`iss`、`aud`、`exp`、`email_verified`。
- **C 端会员权益（与 Staff RBAC 严格解耦）**：实时查询 Z Account `/api/entitlements?app=cvkit`（`tier: free | pro | max`），并在「账号与会员」页支持官方 `ZAL-*` 兑换码：
  - `free`：云端简历上限 3 份，新用户赠送 10 次 AI（每日签到 +3），导出带轻水印；
  - `pro`：云端简历上限 20 份，AI 无限，导出无水印；
  - `max`：云端简历不限，AI 无限，导出无水印。
- **内部后台 RBAC（Fail-Closed 读写分离）**：`GET /api/admin/*` 需具备 `zaccount:console` 或 `viewer/operator/admin/super_admin`；`PATCH /api/admin/users/:id` 仅限 `admin/super_admin` 或 `zaccount:users:write`。
- **MCP 认证（`/api/mcp`）**：同时支持 Z Account JWT 与站内自助签发的个人长期令牌（`cvk_*`，SHA-256 存 `mcp_tokens` 表）；权益优先由 `ZACCOUNT_SERVICE_TOKEN` 实时查库，未配时回退 `user_state.cached_tier`。

## 3. 服务端模块化架构（`functions/`）
- **薄入口 + 领域子路由 + 统一错误与可观测**：`functions/api/[[route]].ts` 负责全局 `X-Request-Id` 分配/回写、结构化 `logJson` 请求日志、5xx `ops_events` 落库、RFC 9457 `app.onError` 与 7 个 `_routes/*.ts` 领域子路由挂载；全部 26 个写端点共享 `shared/schemas.ts` 100% Zod 校验、全端点统一 `camelCase` JSON 与 `execBatch()` 原子批处理，错误统一经 `functions/api/_errors.ts` 返回 `application/problem+json`。
- **零重复共享服务层（`functions/api/_ctx.ts`）**：统一承载 `ensureUserState`、`assertResumeQuota`、`spendAi`、`rateLimit`、`loadMasterBundle`、`fetchMasterWithItems`、`aiSelect`、`genResume` 与 `sanitizePaperOpts`，供 HTTP API 与 `_mcp.ts`（含 `isError: true` 错误契约）共同调用。
- **安全 SSR 与响应头**：
  - `functions/t/[id].ts` 与 `functions/p/[id].ts` 严格做参数白名单校验，拒绝路径穿越与非法 ID 返回 404；
  - `functions/r/[id].ts` 使用 `renderPaper` + `skinHref` + 清洗后的 `paper_opts` 与照片进行真皮肤 SSR；
  - `public/_headers` 全站下发 `Content-Security-Policy`（含 `frame-ancestors 'none'`、`object-src 'none'`），并对 `/covers/*`、`/assets/*`、`/fonts/*` 启用长期 `immutable` 缓存。

## 4. 免登录本地优先、性能架构与混合仓库（`web/src/`）
- **共享领域类型（`shared/types.ts`）**：`SelItem`、`SelectionRef`、`MasterBundle`、`ResumeSummary`、`ProgressRecord`、`ProgressEvent` 等前后端单一事实源。
- **本地优先存储（`web/src/core/localStore.ts`）**：以 `localStorage['cvkit:guest:v1']` + 模块级内存快照缓存持久化访客的大简历母库、多版本条目、多份简历（含 `selections`/`extras`/最近 20 条版本快照）、收藏与投递记录；支持 `exportBackup()` / `importBackup()` 完整 JSON 导入导出与 `deleteMaster()`。
- **混合双源仓库（`web/src/core/repo.ts` + `useRepo.ts`）**：凡 `local_*` ID 无论是否已登录均读写 `localStore`；提供单次聚合拉取 `masterBundle(masterId)`（消除 N+1 瀑布）、`progressEvents(id)` 与统一 `useRepo()` Hook。
- **免登录 Markdown 建库（`web/src/core/mdImport.ts`）**：纯前端将 `.md`/`.txt` 按 `##` 区块自动归类并剥离 `:::` 指令，直接拆分为母库条目与默认版本。
- **Warm Paper Atelier 设计系统与路由（`web/src/design-system/` + `web/src/core/router.ts`）**：
  - 3 层 Token（Primitive → Light/Dark Semantic → Component，0 `!important`、WCAG 2.2 AA 文本 `≥4.5:1` / 控件描边 `≥3.0:1`）+ 14 原子原语（含焦点陷阱 `Dialog`/`Drawer`、`Popover`/`DropdownMenu`、`Tabs`、`ErrorBoundary`）+ 46 个零依赖 SVG 图标；
  - 零依赖 History API 路由（`/templates`, `/resumes`, `/master`, `/progress`, `/community`, `/account`, `/admin`, `/builder`, `/editor`，向下兼容 `/?r=` / `/?tpl=`）；
  - Vite 8 Rolldown 显式分块 + 全页面与 `PreviewPane`/`ContentEditor`/`AiPanel` 按需 `React.lazy` 拆分（`index.js` ~83 kB、`EditorPage.js` ~42 kB），114 套模板封面直出静态 WebP，全部 seed 头像切换自托管 `/images/avatar-placeholder.svg`；
  - `PreviewPane` 双轨渲染 + 容器宽度自适应 `autoFit` 缩放（移动端 390px 零裁切），CodeMirror 采用亮/暗双主题 `atelierCmTheme` + 自动折行，全仓通过 Biome 0 Error 与 `noImplicitAny: true`（0 `any`）门禁。

## 5. 核心数据模型与索引（D1 / Drizzle ORM）
定义见 `functions/schema.ts` 与 `migrations/0015~0024`（最新 `0024_perf_indexes.sql` 为高频查询路径补充 10 条复合/外键索引）：

| 表名 | 职责 |
|---|---|
| `master_resume` / `resume_item` / `item_variant` | 全局大简历母库、分类条目与多岗位写法版本 |
| `resume` / `resume_selection` / `resume_extra` / `resume_version` | 定制简历（含 `content_md`、`target_pages`）、选取清单、扩展字段（`paper_opts`/照片/分享开关）与 30 版云端快照 |
| `user_state` | cvkit 应用扩展态（免费 AI 余额 `ai_credits`、MCP 兜底 `cached_tier`） |
| `mcp_tokens` | 个人长期 MCP 令牌（`cvk_*` 哈希、前缀、最近使用时间） |
| `user_checkins` / `user_favorites` | 每日签到记录与模板收藏 |
| `job_progress` / `job_progress_events` | 投递进度看板与状态变更时间线 |
| `posts` / `post_comments` / `post_reactions` / `mianjing_entries` | 社区帖子、评论、点赞与面经 |
| `ops_events` | 服务端异常与 AI 调用失败告警流水 |

## 6. 安全渲染与可配置 LLM
- **服务端渲染导出（`functions/api/_export.ts` + `services/renderer/`）**：`POST /api/export` 与 `POST /api/measure` 仅接收 `{ md, templateId, opts, photo, targetPages }`，由服务端 `renderPaper` 经 `markdownToHTML({ xss: true })` 生成安全 HTML，再交由禁用 JS 且限制仅放行主站同源静态资产的 `cvkit-render` 无头 Chromium 渲染；支持访客按 IP 限流（3 次/分钟，带轻水印）使用。
- **多 Provider LLM（`functions/_llm.ts`）**：统一读取 `LLM_BASE_URL`、`LLM_MODEL`、`LLM_API_KEY`（兼容回退 `GP_LLM_API_KEY`），提供润色、扩写、精简、评分、英文翻译、按 JD 选条/成稿/海投/差距分析与「AI 智能精简至 N 页（`condense`）」；未配置密钥时统一返回明确错误码 `llm_not_configured`。
