# cvkit 架构说明

## 1. 系统定位
cvkit 是一个 **免登录本地优先 + Z Account 统一账户 + AI / Agent 原生** 的独立简历系统，核心围绕「全局母库 → 多版本条目 → 按岗位拼装与页数控制 → 安全云端渲染 → MCP 闭环」构建。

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

## 3. 免登录本地优先与混合仓库（`web/src/core/`）
- `localStore.ts`：以 `localStorage['cvkit:guest:v1']` 持久化访客的大简历母库、多版本条目、多份简历（含 `selections`/`extras`/最近 20 条版本快照）、收藏与投递记录；所有本地 ID 统一带 `local_` 前缀。
- `repo.ts`：混合双源路由——凡 `local_*` ID 无论是否已登录均读写 `localStore`（避免登录后打开本地草稿 404 或超配额草稿消失）；已登录列表合并展示云端与未同步本地草稿。
- `sync.ts`：支持全量一键同步与编辑器/列表内单份同步，自动重映射 `local_* -> cloudId` 并在触达免费云端额度时保留剩余本地草稿。

## 4. 核心数据模型（D1 / Drizzle ORM）
定义见 `functions/schema.ts` 与 `migrations/0015~0023`（全部用户表统一以 Z Account `sub` 作为 `user_id TEXT`）：

| 表名 | 职责 |
|---|---|
| `master_resume` / `resume_item` / `item_variant` | 全局大简历母库、分类条目与多岗位写法版本 |
| `resume` / `resume_selection` / `resume_extra` / `resume_version` | 定制简历（含 `content_md`、`target_pages`）、选取清单、扩展字段（照片/分享开关）与 30 版云端快照 |
| `user_state` | cvkit 应用扩展态（免费 AI 余额 `ai_credits`、MCP 兜底 `cached_tier`） |
| `mcp_tokens` | 个人长期 MCP 令牌（`cvk_*` 哈希、前缀、最近使用时间） |
| `user_checkins` / `user_favorites` | 每日签到记录与模板收藏 |
| `job_progress` / `job_progress_events` | 投递进度看板与状态流事件 |
| `posts` / `post_comments` / `post_reactions` / `mianjing_entries` | 社区帖子、评论、点赞与面经 |
| `ops_events` | 服务端异常与 AI 调用失败告警流水 |

## 5. 安全渲染与可配置 LLM
- **服务端渲染导出（`functions/api/_export.ts` + `services/renderer/`）**：`POST /api/export` 与 `POST /api/measure` 仅接收 `{ md, templateId, opts, photo, targetPages }`，由服务端 `renderPaper` 经 `markdownToHTML({ xss: true })` 生成安全 HTML，再交由禁用 JS 且限制仅放行主站同源静态资产的 `cvkit-render` 无头 Chromium 渲染；支持访客按 IP 限流（3 次/分钟，带轻水印）使用。
- **多 Provider LLM（`functions/_llm.ts`）**：统一读取 `LLM_BASE_URL`、`LLM_MODEL`、`LLM_API_KEY`（兼容回退 `GP_LLM_API_KEY`），所有 AI 接口统一执行频控与免费用户 `ai_credits` 原子扣减。
