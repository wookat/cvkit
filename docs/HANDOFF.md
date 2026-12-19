# cvkit 新会话交接总览（Session Handoff）

本文档供下一个开发会话快速对齐 **`cvkit`** 的最新基线状态、线上资源与运维清单。

## 1. 唯一基线与仓库
- **GitHub 仓库**：`https://github.com/wookat/cvkit`
- **本地路径**：`D:\yotal\Documents\Projects\international-products\cvkit`
- **历史遗留与冗余资产已全量清零**：旧本地账密登录、模拟支付、v1 迁移、`functions/_mth/`、`functions/_lib.js`、`web/public/`、`public/{ads,advertise_cover,codecv-assets,prod-assets,resume_cover}`（220 个死文件 ~10.7 MB）、`PublicResume.tsx` 与 `GalleryPage.tsx` 已全部清除。

## 2. 线上资源（Cloudflare 账号 `583090ace6fb9a02db3f2625487ed865`）
| 资源 | 名称 / 地址 | 用途 |
|---|---|---|
| **主站点域名** | `https://codecv.zalize.com` | 唯一对外域名，绑定 Pages `cvkit` |
| **统一账户中心** | `https://account.zalize.com`（Worker `zalize-account`） | 跨子域 Cookie SSO、Ed25519 JWKS、C 端会员权益、Staff RBAC（经 Service Binding `ZACCOUNT` 直连） |
| **Pages 项目** | `cvkit`（`cvkit-zu6.pages.dev`） | React 前端 SPA + `/api/*` 模块化 Hono + 安全 SSR SEO + `/api/mcp` |
| **渲染 Worker** | `cvkit-render`（`services/renderer/`） | 绑定 `BROWSER`，`workers_dev: false` 仅接受 Service Binding `RENDERER` 调用，沙箱禁用 JS + 同源静态资产白名单 |
| **D1 数据库** | `codecv-db`（`24d8d8d3-d530-4362-b3ea-6050a47dce05`） | 主库，已应用至最新 `migrations/0024_perf_indexes.sql` |
| **KV 命名空间** | `UPSTASH_KV`（`46c91ca210d1493b8a0861d993503840`） | 限流计数器 `rl:*` 与缩略图兜底缓存 `thumb:cvkit:*` |

## 3. 已完成核心能力
- **Z Account 彻底接入 & 免登录本地优先**：跨子域 Cookie SSO、Ed25519 JWKS 无状态验签、实时 C 端会员权益与 `ZAL-*` 兑换码、读写分离 Staff RBAC 后台、个人 `cvk_*` MCP 令牌；全功能免登录本地优先 + 登录后全量/单份云同步。
- **架构重构与安全加固**：
  - `functions/api/[[route]].ts` 拆分为 `_ctx.ts` + 7 个 `_routes/*.ts` 领域模块，与 `_mcp.ts` 零重复；
  - 根目录 `tsconfig.json` + `npm run typecheck` 纳入 `scripts/gate.mjs` 强制门禁；
  - 修复 `/t/:id`、`/p/:id` 路径穿越与非法参数风险，新增全站 CSP `_headers`。
- **10x–100x 性能跃迁**：
  - 114 套模板封面全面切换静态 WebP（`/covers/*.webp` + `immutable` + `/api/thumb/:tpl` Edge Cache）；
  - Vite 8 Rolldown 显式分块 + `ContentEditor`（Milkdown）/ `AiPanel` / 各二级页按需懒加载（`index.js` 312 kB → 54 kB，`EditorPage.js` 1,150 kB → 31 kB）；
  - `PreviewPane` 双轨渲染（原地 DOM 更新 + 单一 `ResizeObserver` + `useDeferredValue`）；
  - `GET /api/master/:id/bundle` 单次聚合消除 N+1 瀑布，`localStore` 内存快照缓存，`migrations/0024_perf_indexes.sql` 10 条热点复合索引。
- **Warm Paper Atelier 红点级规范与体验升级（最新）**：
  - 建立完整规范文档树（`docs/standards/01~06`、`docs/standards/adr/0001~0003`、`docs/api/openapi.yaml`、`CONTRIBUTING.md`、`SECURITY.md`）并接入 Biome 0-Error + `tsc --noEmit`（`noImplicitAny: true`，0 `any`）强制门禁；
  - 落地 3 层 Warm Paper Atelier Token 与 14 UI 原语 + 46 SVG 图标（0 `!important`、0 Emoji、WCAG 2.2 AA 明暗双主题、弹窗焦点陷阱与回焦、`ErrorBoundary`）；
  - 52px 单行桌面 App Shell + 56px 移动端底部 4-Tab 导航 + SPA History 路由；52px 单行编辑器（`排版 ▾` Popover、`导出 ▾` Dropdown、可折叠 `296px shrink-0` 母库、亮/暗双主题 CodeMirror、`autoFit` 预览与移动端 `[母库|编辑|预览]` 零裁切）；
  - 清洗 52 份模板 seed 历史品牌残留与 19 处 CloudBase 外链头像（替换为自托管 SVG 占位图，保持 `114/114 identical`）；
  - 后端全量升级至 RFC 9457 Problem Details、100% 共享 Zod（`photo <= 512_000`）、全端点统一 `camelCase`、`X-Request-Id` 跨 `RENDERER` 链路透传 + `logJson`、`execBatch` 原子写入、诚实 404 与 MCP `isError: true`。
- **1+1>2 产品闭环**：
  - `paper_opts` 排版参数全链路持久化（Web 编辑 / 复制 / 真皮肤 SSR `/r/:id` / MCP 渲染导出）；
  - 超页「✨ AI 智能精简至 N 页」（`POST /api/ai` `action: 'condense'`）；
  - 独立全宽「大简历母库」管理页（`MasterManagerPage`）+ 免登录 `.md`/`.txt` 直接拆分导入；
  - 本地数据 JSON 备份与恢复（`AccountPage`）；
  - 「投递进度」漏斗统计、搜索、岗位链接/备注与可展开状态时间线；
  - 「我的简历」分享状态徽章、一键复制链接与取消分享；编辑器行内标题与 `Ctrl/Cmd+S`；全站 0 原生 `alert`/`confirm`/`prompt`。

## 4. 运维与可选密钥清单
1. **D1 迁移（已完成至 0024）**：
   ```bash
   CLOUDFLARE_ACCOUNT_ID=583090ace6fb9a02db3f2625487ed865 npx wrangler d1 execute codecv-db --remote --file migrations/0024_perf_indexes.sql
   ```
2. **Pages `cvkit` 密钥（按需配置）**：
   - AI 功能需配置 `LLM_API_KEY`（以及可选 `LLM_BASE_URL`、`LLM_MODEL`）；未配置时 AI 接口会友好提示 `llm_not_configured`；
   - 可选配置 `ZACCOUNT_SERVICE_TOKEN`（Z Account 签发的 `zat_*`，仅授 `zaccount:memberships:read`，用于 `cvk_*` MCP 实时查权益）。
3. **标准部署顺序**：
   ```bash
   cd services/renderer && npm run deploy
   cd ../.. && npm run gate && npm run build && npx wrangler pages deploy dist --project-name=cvkit --branch=main
   ```
