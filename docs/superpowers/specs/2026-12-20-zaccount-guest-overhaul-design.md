# cvkit 全面升级设计文档：Z Account 统一账户 + 免登录本地优先 + 遗留清零

- **日期**：2026-12-20
- **状态**：待确认
- **仓库**：`cvkit`（唯一线上域名 `https://codecv.zalize.com`，Cloudflare Pages `cvkit` + D1 `codecv-db` + KV `UPSTASH_KV` + Worker `cvkit-render`）

---

## 1. 意图与背景（Why）

`cvkit` 目前处于开发阶段，**无任何存量生产用户**，但仍背负着大量历史遗留：
1. 自建的本地 PBKDF2 用户名/密码登录与 KV 会话，未接入 Zalize 全产品线统一的 **Z Account（`https://account.zalize.com`）** 账户与权益中心；
2. 存在前端 `confirm` 模拟支付、本地 `orders`/`redeem_codes`/`invites`、旧站 `v1` 迁移接口以及大量历史归档文件与重复目录；
3. 强登录墙阻断访客——未登录无法浏览模板中心、无法打开编辑器或试写简历，导致从 SEO 职业页/范文页跳转过来的流量全部被拦在登录表单前；
4. 存在多处可立即消除的 Bug（如 AI 评分结果被条件隐藏、换肤未触发自动保存、`selections` 未双向同步、6 处硬编码 LLM 服务地址、`genResume` 遗漏 `targetPages` 约束、501 的假 docx 按钮等）。

本次升级目标是**一次到位、不留历史包袱**：彻底切换至 Z Account 体系、实现打开即用的免登录本地优先体验（登录后无缝同步上云），并一次性清理全部旧代码、修完所有已发现 Bug 与 `HANDOFF.md` 优先项。

---

## 2. 目标、非目标与反目标

### 目标（Goals）
1. **彻底接入 Z Account**：Web 端认证、会员权益（`free` / `pro` / `max`）、兑换码（`ZAL-*`）和后台 Admin RBAC 全部以 `https://account.zalize.com` 为唯一事实源；MCP 端支持 Z Account JWT 与站内长期个人 Token（`cvk_*`）。
2. **完全删除旧认证/旧会员/旧归档包袱**：移除本地账密登录注册、KV `sess:`、前端模拟支付、旧邀请返佣、旧站 v1 迁移、冗余的 `functions/_mth/`、`functions/_lib.js`、`web/public/`、`scripts/normalize-tpl.mjs` 及 git 跟踪的 `legacy/` 目录。
3. **免登录本地优先（Local-First Guest Mode）**：未登录即可浏览 114 套模板与真渲染预览、直接进入双模式编辑器（含 SEO 深链 `/?tpl=` / `/?tpl=&ex=`）、维护本地大简历母库与多版本条目、管理多份本地简历与版本快照、记录投递进度、浏览器打印 PDF、导出 `.md`、以及按 IP 限流试用云端 PDF/PNG 导出；登录 Z Account 后可将本地数据一键合并上云。
4. **修复全部已知 Bug 并落地 HANDOFF 核心增强**：
   - 修复 `AiPanel` 评分输出隐藏问题；
   - 修复 `EditorPage` 换肤保存、`selections` 双向同步、打印水印域名与 `TemplateGallery` 弹窗缩放；
   - 补齐 `MasterLibrary` 条目/版本的完整编辑与删除 UI；
   - 抽离可配置的多 Provider LLM 客户端（`functions/_llm.ts`），并为全部 AI 路由统一限流与额度校验、`genResume` 注入 `targetPages` 约束；
   - 将「一键适配 N 页」升级为多步迭代逼近 + 各小节高度诊断；
   - 统一同构 `shared/compose.ts` 与干净的 `functions/schema.ts`，修正全站 docx 失实文案。

### 非目标（Non-Goals）
- 不接入独立第三方支付网关（支付宝/微信/Stripe 支付统一由 Z Account 侧演进，cvkit 只消费 Z Account Entitlements 与官方兑换码）。
- 不实现服务端或客户端 `.docx` 导出（当前移除假按钮与失实文案，保留 PDF / PNG / Markdown 导出）。
- 不做旧本地密码账号的数据迁移或双轨登录兼容（用户已确认零存量用户，直接彻底升级）。

### 反目标（Anti-Goals）
- 绝不破坏 114 套简历模板的渲染契约与三道 CI 验收门（`npm run gate` 必须保持 100% 绿灯、零渲染回归）。
- 绝不把 C 端会员塞进内部 Staff RBAC 角色（严格遵守 Z Account 架构边界：C 端看 `tier`/Entitlements，Admin 后台看 `role`/`permissions`）。
- 绝不阻塞免登录访客——任何非登录状态下都不自动强跳 `account.zalize.com`。

---

## 3. 约束与外部前提

1. **Cloudflare 运行时约束**：
   - 主站为 Cloudflare Pages Functions（`wrangler.toml`），绑定 D1 `codecv-db`、KV `UPSTASH_KV`、Service Binding `RENDERER -> cvkit-render`，本次新增 Service Binding `ZACCOUNT -> zalize-account`。
   - 所有加解密与验签必须使用标准 Web Crypto API（零 Node 原生依赖）。
2. **Z Account 线上白名单前提（重要）**：
   - 实测 `https://account.zalize.com/api/auth-meta` 当前 `allowedRedirectOrigins` 仅含 `resume.zalize.com` / `cv.zalize.com`，**尚未登记 `https://codecv.zalize.com`**。
   - 生产上线前，必须在 Z Account 后台（`https://account.zalize.com/admin/origins`）或 `zalize-account` D1 `trusted_origins` 表中登记 `https://codecv.zalize.com`（`name = 'cvkit'`，`allow_redirect = 1`，`enabled = 1`），否则托管登录回跳将被 Z Account 安全拦截。
3. **本地开发域名与 Cookie 限制**：
   - `zaccount` 的跨子域 Cookie 作用域为 `.zalize.com`，生产环境 `https://codecv.zalize.com` 可直接静默换取 JWT；
   - 本地 `http://localhost:5173` 无法携带 `.zalize.com` Cookie，因此在本地开发时：
     - 免登录模式 100% 原生可用；
     - 如需本地联调登录态，前端客户端支持通过环境变量 `VITE_ZACCOUNT_CLIENT_ID` + `VITE_ZACCOUNT_REDIRECT_URI` 自动切换至 Z Account 的 OAuth2 PKCE 模式（`@zalize/auth/client` 内置支持，零额外逻辑）。

---

## 4. 方案对比与决策（Approaches）

| 方案 | 说明 | 权衡 | 结论 |
|---|---|---|---|
| **方案 A：彻底切换 Z Account + 删除全部旧包袱** | Web 认证、会员权益、兑换码、Admin RBAC 全部以 Z Account 为唯一事实源；所有用户数据表统一使用 Z Account `sub`（`TEXT`）；彻底删除旧账密登录、模拟支付、v1 迁移、重复 `_mth`/`web/public` 与 git 跟踪的 `legacy/`。 | 无历史兼容成本、代码体量大幅精简、与 Zalize 全家桶完全对齐；代价是旧本地密码账号不再登录（当前零存量用户，无实际损失）。 | **已选定**（用户明确指定） |
| **方案 B：双轨兼容（Z Account + 旧账密/本地会员并存）** | 主入口切 Z Account，折叠保留旧用户名密码登录与旧本地 `orders`/`redeem_codes` 会员逻辑。 | 保留旧密码账号入口，但长期维护两套身份主键（`username`/`users.id` vs `sub`）和两套会员/配额逻辑，显著增加维护负担与安全面。 | 放弃 |

---

## 5. 详细设计

### 5.1 Z Account 认证、权益与 MCP 接入

#### 5.1.1 共享零依赖 SDK（`shared/zalize-auth/`）
- 从 `zalize-infra/packages/auth/src/` 引入 `types.ts`、`pkce.ts`、`client.ts`、`server.ts`、`index.ts` 到 `shared/zalize-auth/`（零外部依赖，纯 Web Crypto Ed25519 + SHA-256）。
- 前端统一实例 `web/src/core/auth.ts`：
  - 默认构造 `createZalizeAuthClient({ issuer: import.meta.env.VITE_ZACCOUNT_ISSUER || 'https://account.zalize.com', appName: 'cvkit', ...(pkceEnv) })`；
  - 暴露 `initAuth()`（启动时静默尝试 `getToken()`，支持 PKCE 回调 `?code=&state=` 自动换签并清理 URL）、`login(returnUrl?)`、`logout()`、`getToken()`、`getEntitlements()`、`redeemCode(code)`；
  - 提供全局响应式认证状态（`status: 'loading' | 'guest' | 'authenticated'`、`user`、`me`）。

#### 5.1.2 服务端无状态验签与统一身份解析（`functions/_auth.ts`）
彻底重写 `functions/_auth.ts`，移除全部 PBKDF2 与 KV `sess:` 代码：
- 创建模块级 `createZalizeVerifier` 单例（优先使用 `env.ZACCOUNT` Service Binding，降级 HTTPS `https://account.zalize.com`；缓存 JWKS 10 分钟，遇未知 `kid` 自动刷新）。
- 定义 `AuthPrincipal`：
  ```ts
  export interface AuthPrincipal {
    userId: string        // Z Account sub (TEXT)
    email: string
    name: string
    role: ZalizeRole      // 'super_admin' | 'admin' | 'operator' | 'viewer' | 'user'
    permissions: string[]
    tier: MembershipTier  // 'free' | 'pro' | 'max'
    plan: string | null
    authKind: 'jwt' | 'mcp_token'
    rawToken: string
  }
  ```
- **Web API 鉴权**：解析 `Authorization: Bearer <jwt>` → `verifier.verifyToken(jwt)` → 写入 `c.set('principal', principal)`。
- **安全契约与可选鉴权（`/api/export` 与 `cvkit-render` 加固，*架构师决策*）**：
  - `POST /api/export` **不再接受前端任意原始 HTML**（防止免登录开放后在无头 Chromium 中触发 SSRF / 任意 JS 执行 / CSS 剥离水印）；改为接受结构化载荷 `{ md, templateId, opts, photo, name, type, targetPages }`，由服务端经 `functions/_paper.ts`（`createResumePaper` + `markdownToHTML({ xss: true })`）统一生成 HTML（仅允许 `photo` 为 `data:image/(jpeg|png|webp);base64,...` 且长度受控），并在服务端附加水印。
  - 同时加固 `services/renderer/src/index.ts`：设置 `page.setJavaScriptEnabled(false)`，开启请求拦截仅放行主站同源静态资产（`/fonts/*`、`/css/*`、`/common.css`）与 `data:` URI，拒绝一切外网/内网任意请求。
  - 鉴权为可选：有效 Bearer JWT 按登录用户计配额（10 次/分钟）与会员去水印；未带 Bearer 的访客按 `cf-connecting-ip` 限流（3 次/分钟）并强制带轻水印。
- **MCP 鉴权与权益一致执行（`/api/mcp`，*架构师决策*）**：
  - 若 Bearer Token 以 `cvk_` 开头：计算 SHA-256 查 `mcp_tokens` 表，命中则加载 `user_state` 构造 `AuthPrincipal`（`authKind: 'mcp_token'`，异步更新 `last_used_at`）。
  - 权益解析顺序：配置了 `ZACCOUNT_SERVICE_TOKEN`（`zat_*`，含 `zaccount:memberships:read`）时经 `ZACCOUNT` Service Binding 实时查询 `/api/entitlements?app=cvkit&userId=...`；未配置时回退读取 `user_state` 中最近一次 Web JWT 登录同步的 `cached_tier`（及其有效截止时间 `cached_tier_expires_at`），避免付费用户被静默降级为 `free`。
  - 非 `cvk_` Token 按 Z Account EdDSA JWT 走 `verifier.verifyToken` 验证。
  - **配额与水印规则**：`resume_select` 与 Web 端一致校验云端简历份数上限；`resume_export` 按会员等级决定是否附轻水印（Free 带水印，Pro/Max 去水印）；`resume_inspect` 保持无水印（避免干扰 AI 视觉自查版面）。
- **实时会员权益解析**：
  - 对 `/api/me`、创建简历配额校验、AI 配额校验、导出水印判断，优先用用户 JWT 调 `verifier.fetchEntitlements({ appSlug: 'cvkit', bearerToken })`（经 `ZACCOUNT` Service Binding 内网直连，带 15 秒 Isolate 内 L1 缓存；兑换码成功后跳过缓存），并顺带回写 `user_state.cached_tier` / `cached_tier_expires_at` 供 `cvk_*` MCP Token 兜底使用；若 `zaccount` 瞬时不可达则回退到 JWT 内的 `tier` Claim。
  - **配额矩阵（统一定义在 `functions/_quota.ts`）**：
    - `free`：云端简历上限 `3` 份，新用户赠送 `10` 次 AI 额度（每日签到 `+3` 次），云端/打印导出带轻水印 `由 cvkit 制作 · codecv.zalize.com`。
    - `pro`：云端简历上限 `20` 份，AI 无限，去水印。
    - `max`：云端简历不限（`-1`），AI 无限，去水印。
- **Admin RBAC（读写分离 + Fail-Closed，*架构师决策*）**：
  - 对齐 `zalize-infra/zaccount/src/rbac.ts` 权限模型：
    - **只读后台访问（`canReadAdmin`）**：仅 `p.authKind === 'jwt'` 且满足 `p.role in ('super_admin', 'admin', 'operator', 'viewer')` 或 `p.permissions.includes('zaccount:console')`，放行 `GET /api/admin/*`。
    - **后台写操作（`canWriteAdmin`）**：仅 `p.authKind === 'jwt'` 且满足 `p.role in ('super_admin', 'admin')` 或 `p.permissions.includes('zaccount:users:write')`，放行 `PATCH /api/admin/users/:id`；`viewer`/`operator` 调用写接口返回 `403 Forbidden`，前端 `AdminPage` 自动以只读模式隐藏写操作按钮。

#### 5.1.3 D1 Schema 彻底升级（`migrations/0023_zaccount_overhaul.sql` + `functions/schema.ts`）
鉴于零存量用户，新建统一以 Z Account `sub`（`TEXT`）为主键/外键的干净表，并在迁移中清理废弃 v1 表：
- **保留并直接沿用（`user_id TEXT` 存 Z Account `sub`）**：
  - `master_resume`、`resume_item`、`item_variant`、`resume`、`resume_selection`、`resume_extra`、`resume_version`、`posts`、`ops_events`。
- **新建干净表（全部用 `user_id TEXT`）**：
  - `user_state(user_id TEXT PRIMARY KEY, email TEXT NOT NULL DEFAULT '', name TEXT NOT NULL DEFAULT '', ai_credits INTEGER NOT NULL DEFAULT 10, cached_tier TEXT NOT NULL DEFAULT 'free', cached_tier_expires_at INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`（首次访问 `/api/me` 或任一写操作自动 `INSERT OR IGNORE` 初始化；`cached_tier` 仅作为 `cvk_*` MCP Token 未配置服务令牌时的兜底缓存，Web 端始终以 Z Account 实时权益为准）。
  - `mcp_tokens(id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL, token_prefix TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE, last_used_at INTEGER, created_at INTEGER NOT NULL)`。
  - `user_checkins(user_id TEXT NOT NULL, day TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, day))`。
  - `user_favorites(user_id TEXT NOT NULL, tpl_id TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, tpl_id))`。
  - `job_progress(id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', post TEXT NOT NULL DEFAULT '', work_location TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT '已投递', channel TEXT NOT NULL DEFAULT '', link TEXT NOT NULL DEFAULT '', mark TEXT NOT NULL DEFAULT '', resume_id TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)` + `job_progress_events(id INTEGER PRIMARY KEY AUTOINCREMENT, progress_id TEXT NOT NULL REFERENCES job_progress(id) ON DELETE CASCADE, status TEXT NOT NULL, time INTEGER NOT NULL)`。
  - `post_comments(id TEXT PRIMARY KEY, post_id TEXT NOT NULL, user_id TEXT NOT NULL, author_name TEXT NOT NULL, content TEXT NOT NULL, created_at INTEGER NOT NULL)`。
  - `post_reactions(user_id TEXT NOT NULL, post_id TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'like', created_at INTEGER NOT NULL, PRIMARY KEY (user_id, post_id, kind))`。
  - `mianjing_entries(id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL, company_name TEXT NOT NULL DEFAULT '', grade TEXT NOT NULL DEFAULT '', batch TEXT NOT NULL DEFAULT '', round TEXT NOT NULL DEFAULT '', result TEXT NOT NULL DEFAULT '', school TEXT NOT NULL DEFAULT '', major TEXT NOT NULL DEFAULT '', anonymous INTEGER NOT NULL DEFAULT 1, content_md TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL)`。
- **清理旧表（`DROP TABLE IF EXISTS`）**：
  - `users`、`resumes`、`resume_versions`、`orders`、`redeem_codes`、`invites`、`shares`、`notifications`、`feedbacks`、`tpl_favorites`、`checkins`、`progress`、`progress_events`、`comments`、`reactions`、`mianjing_submissions`、`mj_dict`、`template_hidden`、`ad_spaces`、`ads`、`export_events`、`proofread_events`、`admin_seasons`、`topics`。
- 同步重写 `functions/schema.ts`，使 Drizzle Schema 100% 匹配全部活跃表。

#### 5.1.4 账号、会员与 MCP Token 页面（替代原 `VipPage`）
将 `web/src/features/vip/VipPage.tsx` 升级为 `web/src/features/account/AccountPage.tsx`（导航栏标题「账号与会员」）：
- **未登录态**：清晰展示免费版 vs Pro/Max 权益对比 + 「使用 Zalize 账号登录」主按钮。
- **已登录态**：
  1. 身份卡片：邮箱、昵称、会员等级（`Free` / `Pro` / `Max`）、到期时间/终身标记、云端简历用量、AI 剩余次数与每日签到（`+3 AI`）、前往 `account.zalize.com` 管理账号链接、退出登录按钮；
  2. 权益兑换区：输入 `ZAL-XXXX-XXXX-XXXX` 兑换码，直接调用 Z Account `/api/entitlements/redeem` 并在成功后强制刷新 JWT 与 `/api/me`；
  3. **个人 MCP API Token 管理**：创建（仅创建时完整展示一次 `cvk_...` 密钥）、列表查看前缀/最近使用时间、吊销，并提供一键复制标准 MCP JSON 配置片段。

#### 5.1.5 后台 Admin 页面升级（[AdminPage.tsx](file:///d:/yotal/Documents/Projects/international-products/cvkit/web/src/features/admin/AdminPage.tsx)）
- 导航栏仅在 `me?.isAdmin === true` 时渲染「后台」入口；
- 后端 `/api/admin/*` 严格校验 Z Account Staff RBAC；
- 看板聚焦 `cvkit` 业务统计（活跃用户数、云端简历数、母库数、投递记录数、MCP Token 数、社区帖子/面经数）、活跃用户列表（可调整 `ai_credits`）、`ops_events` 告警流水，并在顶部提供「前往 Z Account 控制台管理角色 / 会员 / 兑换码」直链。

---

### 5.2 免登录本地优先架构（Local-First Guest Mode）与云端同步

#### 5.2.1 入口与路由改造（[App.tsx](file:///d:/yotal/Documents/Projects/international-products/cvkit/web/src/App.tsx)）
- **移除硬登录墙**：完全删除原 `<form>` 账密登录页。
- 启动流程：
  1. 同步读取 `localStore` 状态（零等待）；
  2. 后台静默调用 `auth.initAuth()`（检查 PKCE 回调或 `.zalize.com` Cookie SSO，不阻塞首屏）；
  3. 路由规则：
     - `/r/:id` → `PublicResume`（公开分享只读页）
     - `/gallery` → `GalleryPage`（简历广场）
     - `/?tpl=X` / `/?tpl=X&ex=Y` / `/?r=ID` → **直接进 `EditorPage`**（无论登录或访客）
     - `/` → 若已登录或本地已有访客简历草稿，直接进工作台；全新访客展示 `Landing` 页，点击「免费开始 / 直接制作」进入工作台（`templates` 页），**不再跳转登录**；顶部同时提供「登录 Zalize 账号」可选按钮。
- 顶栏右侧状态：
  - 访客：显示「本地草稿」状态提示 + 「登录 / 同步云端」按钮；
  - 已登录：显示用户名/邮箱 + 会员徽标 + 「退出」。

#### 5.2.2 本地持久化存储层（`web/src/core/localStore.ts`）与混合仓库层（`web/src/core/repo.ts`，*架构师决策*）
- `localStore.ts` 以单一版本化 JSON 存储于 `localStorage['cvkit:guest:v1']`，结构与后端 DTO 完全一致，且**所有本地生成的 ID 一律带 `local_` 前缀**（如 `local_m_*`、`local_i_*`、`local_v_*`、`local_r_*`、`local_p_*`）：
  ```ts
  export interface GuestStore {
    version: 1
    dirty: boolean // 是否有用户实际新建/编辑过的内容（用于决定登录后是否提示同步）
    masters: LocalMaster[]
    items: LocalItem[]
    variants: LocalVariant[]
    resumes: LocalResume[] // 含 selections, extras, targetPages, versions(最多20条)
    favorites: string[]
    progress: LocalProgress[]
  }
  ```
- 首次初始化自动提供 1 份默认母库「我的大简历」（初始 `dirty: false`，用户实际增删改母库/简历/收藏/投递时置 `dirty: true`）。
- 对 `localStorage` 写入捕获 `QuotaExceededError` 并通过友好提示告知用户（避免静默丢稿）。
- **混合双源路由（`repo.ts`）**：
  - 按 ID 前缀与登录态路由，彻底消除「登录后回跳 `/?r=local_r_*` 404」和「Free 额度满时剩余本地草稿不可见」两类缺陷：
    - 凡是 `isLocalId(id)`（`id.startsWith('local_')`）的读写操作，**无论当前是否已登录，一律走 `localStore`**；
    - 已登录时 `repo.resumes()` 合并返回云端简历（`storage: 'cloud'`）与尚未同步的本地草稿（`storage: 'local'`），`ResumeList` 对本地草稿标出「本地」角标并支持单独「同步到云端 / 继续编辑 / 导出 / 删除」；
    - 已登录用户在全屏 `EditorPage` 打开 `local_*` 简历时（包括从 Z Account 登录回跳回当前编辑器 URL），可继续正常编辑，且工具栏直接显示「同步此简历到云端」操作，一键上传后无缝切换为云端 ID；
    - 新建资源时，已登录默认建在云端，未登录建在 `localStore`。

#### 5.2.3 免登录能力矩阵与登录引导

| 能力 | 未登录（访客） | 已登录（Z Account） |
|---|---|---|
| 114 套模板浏览 / 搜索 / 真渲染预览 / 收藏 | 全功能（收藏存本地） | 全功能（收藏存云端） |
| 双模式编辑器（Markdown + 内容模式）/ 换肤 / 排版 / 照片 / 目标页数 & 自动适配 | 全功能（本地自动保存 + 本地历史版本） | 全功能（云端自动保存 + 云端 30 版快照） |
| 大简历母库（增删改条目与多版本、勾选拖拽拼装） | 全功能（本地持久化） | 全功能（云端多端同步） |
| 我的简历（多份管理/改名/复制/删除）& 投递进度看板 | 全功能（本地持久化） | 全功能（云端持久化） |
| 浏览器打印导出 PDF & 导出 `.md` 文件 | 全功能 | 全功能 |
| 云端 PDF / PNG 导出（`cvkit-render`） | **免登录可用**（按 IP 3 次/分钟，带轻水印） | 10 次/分钟，Pro/Max 无水印 |
| AI 助手、AI 访谈建库、按 JD 选取/成稿/批量/差距分析、PDF/DOCX 导入 | 点击时弹出轻量登录引导窗（保留本地草稿，一键跳 Z Account） | 可用（Free 10 次 + 签到 +3/天，Pro/Max 无限） |
| 公开分享链接 `/r/:id`、社区评论/点赞/投递面经、个人 MCP Token | 点击时弹出轻量登录引导窗 | 全功能 |

#### 5.2.4 访客 → 云端无感同步（`web/src/core/sync.ts`）
- 当用户以 Z Account 登录回到应用，且 `localStore.hasSyncableData()` 为 `true` 时，在工作台顶部展示醒目的同步横幅：
  - 显示待同步摘要（如「检测到本地有 2 份简历、5 条母库经历、3 条投递记录」）；
  - 提供「一键同步到云端」与「丢弃本地草稿」两个按钮；
  - 同步流程（幂等、防重复）：
    1. 为每份含条目的本地母库在云端创建 `master_resume`，逐条创建 `resume_item` 与 `item_variant`，维护 `localId -> cloudId` 映射表；
    2. 逐份创建云端 `resume`（携带 mapped `masterId`、`templateId`、`title`、`targetJd`、`targetPages`、`contentMd`），并调用 `saveSelections` 与 `saveExtras`（保留证件照等）；若触达 Free 配额上限，优雅停止并明确告知已同步份数与剩余份数；
    3. 合并 `favorites` 与 `progress`（同步更新 `progress.resumeId` 映射）；
    4. 若当前编辑器正打开某份本地简历，无缝将当前 `resumeId` 切换至对应新云端 ID；
    5. 全部成功后清空本地访客数据，仅保留部分未因配额同步的草稿（如有）。

---

### 5.3 Bug 修复、多 LLM Provider、页数迭代与冗余大扫除

#### 5.3.1 统一可配置 LLM 模块（`functions/_llm.ts`）
- 彻底替换 `functions/api/[[route]].ts` 中 6 处写死的 `https://api.aicdks.com/v1/chat/completions` 与 `swe-2-medium`。
- 支持环境变量：
  - `LLM_BASE_URL`（默认 `https://api.openai.com/v1` 或用户配置的兼容 OpenAI `/chat/completions` 的 Base URL）
  - `LLM_MODEL`（默认 `gpt-4o-mini` 或环境变量指定模型名）
  - `LLM_API_KEY`（兼容回退 `GP_LLM_API_KEY`，避免已有 Cloudflare Secret 失效）
- 提供统一 `callLlm(c, { messages, temperature, timeoutMs, tag })`：检查配置缺失返回清晰 `503 llm_not_configured`、检查 `r.ok` 并在失败时写入 `ops_events`、支持结构化 JSON 提取容错。
- 统一在 `functions/api/[[route]].ts` 中为所有 AI 端点（`/master/import`、`/master/chat`、`/jd/select`、`/jd/generate`、`/jd/batch`、`/jd/gap`、`/ai`）强制执行：
  1. `rateLimit`（防刷）；
  2. 免费用户 `ai_credits` 扣减（Pro/Max 无限，仅在配置有效且调用前校验，失败时可回补或返回清晰配额错误）。
- **补齐 `genResume()` 的 `targetPages` Prompt 约束**（`/api/jd/generate` 与 `/api/jd/batch` 同步支持 `targetPages`）：
  - `targetPages === 1`：严格精选 4–6 条最相关经历，每条控制在 2–4 个精炼要点，确保一页 A4 装下；
  - `targetPages >= 2`：精选约 `min(10, targetPages * 5)` 条并充分展开关键项目量化细节，合理铺满 `targetPages` 页。

#### 5.3.2 编辑器与 UI Bug 全修 + 体验升级
1. **[AiPanel.tsx](file:///d:/yotal/Documents/Projects/international-products/cvkit/web/src/features/resume/AiPanel.tsx)**：
   - 修正 `{out && busy !== 'score' && lastAction !== 'score'}` 条件 Bug；
   - `out` 有值时一律展示结果区；当 `lastAction === 'score'` 时下方显示「按此评分一键修复」主按钮，其他操作显示「替换全文 / 追加到末尾」。
2. **[EditorPage.tsx](file:///d:/yotal/Documents/Projects/international-products/cvkit/web/src/features/resume/EditorPage.tsx)**：
   - **换肤持久化**：将 `tplId` 纳入保存逻辑（在切换模板下拉框时立即或防抖调用 `repo.updateResume(rid, { templateId: nextTpl })`），修复此前依赖缺失和 `tplId !== meta?.slug` 错比问题；
   - **Selections 双向同步与正文保护（*架构师决策*）**：
     - 打开已有简历时将 `r.selections` 传入 `MasterLibrary` 作为 `initialSelections` 回显；
     - 用户在 `MasterLibrary` 勾选/换版本/拖拽排序时始终同步调用 `repo.saveSelections(rid, ...)` 持久化选取清单；
     - **不静默覆盖手工/AI 改稿的正文**：若当前是新建且尚未手工编辑正文的简历，勾选变更实时调用 `composeResumeMd` 更新 `md`；若当前是已有简历或 `md` 已被手工/AI 修改过，则在 `MasterLibrary` 顶部出现明确按钮「勾选已更新 → 重新拼装正文」（点击前提示将覆盖当前手动/AI 改写内容并可从版本历史恢复），兼顾双向同步与零误删数据；
   - **水印域名统一**：`printPdf()` 中 `cvkit.zalize.com` 修正为 `codecv.zalize.com`；
   - **导出按钮务实化**：删除返回 501 的「导出 docx」按钮，替换为零成本客户端「导出 Markdown (`.md`)」按钮；
   - **一键适配 N 页升级（多步迭代逼近 + 小节高度诊断）**：
     - [PreviewPane.tsx](file:///d:/yotal/Documents/Projects/international-products/cvkit/web/src/features/resume/PreviewPane.tsx) 在 `compute()` 测量时同时采集每个 `.resume-module` 的标题与高度（`sectionHeights: { title: string; heightPx: number }[]`），与 `services/renderer/src/index.ts` 的数据结构完全一致；
     - 点击「一键适配 N 页」后进入异步多步收敛循环（最多 6 步，每步结合当前溢出比微调 `fontSize`（步进 `0.5px`，下限 `10.5px`）和 `lineHeight`（步进 `0.05`，下限 `1.2`），每步等 `requestAnimationFrame` 重测直到 `fits === true` 或触达下限）；
     - 若触达可读性下限仍超页，在工具栏下方给出轻量提示条：「字号/行距已到可读下限，仍超出 X px；占用高度最高的小节：1. XX (420px)、2. YY (310px)，建议精简或隐藏次要条目」。
3. **[MasterLibrary.tsx](file:///d:/yotal/Documents/Projects/international-products/cvkit/web/src/features/master/MasterLibrary.tsx)**：
   - 支持受控/回显 `initialSelections`；
   - 补齐每个条目的轻量「编辑 / 管版本 / 删除」展开抽屉：可改条目标题/分类、删条目、新增版本（如「前端版」「后端版」）、直接编辑或删除各版本 Markdown 内容；
   - 批量海投模式下同步透传 `targetPages` 给 `/api/jd/batch`。
4. **[TemplateGallery.tsx](file:///d:/yotal/Documents/Projects/international-products/cvkit/web/src/features/templates/TemplateGallery.tsx)**：
   - 弹窗内 `<PreviewPane ... opts={{ zoom }} />` 正确应用自适应缩放。
5. **[ResumeList.tsx](file:///d:/yotal/Documents/Projects/international-products/cvkit/web/src/features/resume/ResumeList.tsx)**：
   - 删掉「从旧站迁移简历」按钮及残留控制字符 `\x01`；
   - 访客模式下卡片显示「本地」角标，点击「分享」弹出登录引导。
6. **文案一致性**：
   - 更新 `web/index.html`、`Landing.tsx`、`functions/t/[id].ts`、`functions/jianli/*.ts`、`functions/_seo/{data,render}.ts` 中所有「PDF/Word/docx 导出」表述为「PDF / PNG / Markdown 导出」。

#### 5.3.3 共享合成器与大刀阔斧删旧
1. **抽取 `shared/compose.ts`**：统一 `SECTION_TITLE`、`composeResumeMd`、`skinHref`，`functions/api/_mcp.ts`、`functions/api/[[route]].ts` 与 `web/src/features/resume/composer.ts` 全部改为引用 `shared/compose.ts`，删除 `functions/_compose.ts`。
2. **彻底删除冗余文件与目录**：
   - `functions/_mth/`（18 个文件，已被 `shared/mth/` 完全取代）
   - `functions/_lib.js`（全仓零引用）
   - `web/public/`（114 个重复 seed + 冗余 `_redirects`，`vite.config.ts` 已指向仓库根 `public/`）
   - `scripts/normalize-tpl.mjs`（旧 v1→v2 脚本）
   - git 跟踪的 `legacy/` 下全部归档子目录（`legacy/v1-app/`、`legacy/nuxt-app/`、`legacy/server/`、`legacy/functions/`、`legacy/mcp-do/`、`legacy/.testdb/`、`legacy/docs/`、`legacy/v2-site-test/`、`legacy/README.md`、`legacy/v2-gitignore.txt`），并从 `.gitignore` / 文档中同步清理过时描述（注：本机未被 git 跟踪的外部仓库备份 `legacy/archived-repos/` 不受 `git rm` 影响，如需清理可由用户自行决定）。
3. **同步更新全部项目文档与 Skill**：
   - `README.md`、`docs/ARCHITECTURE.md`、`docs/HANDOFF.md`、`docs/STANDARDS.md`、`.agents/skills/cvkit/SKILL.md`、`migrations/README.md`。

---

## 6. 留给实施阶段的工程细节（Left to the Builder）

- `web/src/core/auth.ts` 与登录引导弹窗组件（如 `LoginPromptModal.tsx`）的视觉细节沿用现有 `cv-modal` / `cv-btn` / `cv-card` 设计 token（兼顾浅色与 `.cv-dark` 深色模式）。
- `vitest.config.ts` 扩展测试覆盖范围（可同时包含 `functions/**/*.test.ts` 与 `shared/**/*.test.ts`），确保 Z Account Ed25519 验签（用 Web Crypto 现场生成测试密钥对验证签名、过期、错误 `iss`/`aud`、密钥轮换）、MCP Token 哈希校验、LocalStore CRUD、Guest→Cloud Sync 幂等性、以及原有 114 模板全部三道验收门全绿。
- 实施完成后执行：
  1. `npm run gate`（Vitest 全套 + 114/114 渲染零回归）
  2. `npm run build`（生产前端构建无错）
  3. TypeScript 类型检查（`npx tsc --noEmit`）

---

## 7. 线上生效前需同步完成的运维动作清单

1. **在 Z Account 登记信任站点**：在 `https://account.zalize.com/admin/origins`（或 `zalize-account` D1 `trusted_origins`）新增 `https://codecv.zalize.com`（名称 `cvkit`，勾选允许回跳）。
2. **应用 D1 迁移**：执行 `wrangler d1 execute codecv-db --remote --file migrations/0023_zaccount_overhaul.sql`。
3. **配置 Cloudflare Pages 环境变量 / Secrets**：
   - `LLM_BASE_URL`、`LLM_MODEL`、`LLM_API_KEY`（兼容沿用 `GP_LLM_API_KEY`）；
   - （推荐）`ZACCOUNT_SERVICE_TOKEN`（Z Account 签发的 `zat_*` 令牌，仅授予 `zaccount:memberships:read` 最小权限，供 `cvk_*` MCP Token 实时查权益；未配时自动回退 `user_state.cached_tier`）；
   - 确认 Pages `cvkit` 已绑定 Service Binding `ZACCOUNT -> zalize-account` 与 `RENDERER -> cvkit-render`。
4. **部署**：
   - 先部署加固后的渲染 Worker：`cd services/renderer && npm run deploy`；
   - 再构建并部署主站 Pages：`npm run deploy`。
