# cvkit 新会话交接总览（Session Handoff）

本文档供下一个开发会话快速对齐 **`cvkit`** 的最新基线状态、线上资源与上线前运维清单。

## 1. 唯一基线与仓库
- **GitHub 仓库**：`https://github.com/wookat/cvkit`
- **本地路径**：`D:\yotal\Documents\Projects\international-products\cvkit`
- **历史遗留已全量清零**：旧本地账密登录、模拟支付、v1 迁移、`functions/_mth/`、`functions/_lib.js`、`web/public/`、`scripts/normalize-tpl.mjs` 及 git 跟踪的 `legacy/` 已全部移除。

## 2. 线上资源（Cloudflare 账号 `583090ace6fb9a02db3f2625487ed865`）
| 资源 | 名称 / 地址 | 用途 |
|---|---|---|
| **主站点域名** | `https://codecv.zalize.com` | 唯一对外域名，绑定 Pages `cvkit` |
| **统一账户中心** | `https://account.zalize.com`（Worker `zalize-account`） | 跨子域 Cookie SSO、Ed25519 JWKS、C 端会员权益、Staff RBAC（经 Service Binding `ZACCOUNT` 直连） |
| **Pages 项目** | `cvkit`（`cvkit-zu6.pages.dev`） | React 前端 SPA + `/api/*` Hono + SSR SEO + `/api/mcp` |
| **渲染 Worker** | `cvkit-render`（`services/renderer/`） | 绑定 `BROWSER`，沙箱禁用 JS + 仅放行主站同源静态资产，通过 Service Binding `RENDERER` 调用 |
| **D1 数据库** | `codecv-db`（`24d8d8d3-d530-4362-b3ea-6050a47dce05`） | 主库，需应用最新 `migrations/0023_zaccount_overhaul.sql` |
| **KV 命名空间** | `UPSTASH_KV`（`46c91ca210d1493b8a0861d993503840`） | 限流计数器 `rl:*` 与缩略图缓存 `thumb:cvkit:*` |

## 3. 已完成核心能力
- **Z Account 彻底接入**：跨子域 Cookie SSO + 本地 PKCE 可选联调、Ed25519 JWKS 无状态验签、实时 C 端会员权益与 `ZAL-*` 兑换码、读写分离 Staff RBAC 后台、站内个人 `cvk_*` MCP API Token 管理。
- **免登录本地优先 + 无感云同步**：无登录墙直接进模板中心/编辑器；`local_*` 混合双源仓库完整支持本地母库、多版本编辑、多份简历与 20 版快照、投递进度、打印 PDF、导出 `.md` 与按 IP 限流的云端 PDF/PNG 导出；登录后支持全量或单份一键同步上云（超免费额度优雅保留未同步草稿）。
- **Bug 全修与体验升级**：修复 `AiPanel` 评分隐藏、`EditorPage` 换肤保存与 `selections` 双向同步（带手工改稿防误覆盖保护）、`TemplateGallery` 弹窗自适应缩放、`MasterLibrary` 条目/多版本完整 CRUD、多步迭代「一键适配 N 页」+ 小节高度溢出诊断、多 Provider 可配置 LLM（`functions/_llm.ts`）与 `genResume` 页数约束。
- **安全加固**：`/api/export` 与 `/api/measure` 全面改为服务端安全渲染 Markdown，`cvkit-render` 禁用 JS 与外部网络请求。

## 4. 生产上线前必做运维清单
1. **Z Account 登记信任站点**：在 `https://account.zalize.com/admin/origins`（或 `zalize-account` D1 `trusted_origins`）添加 `https://codecv.zalize.com`（名称 `cvkit`，勾选允许回跳 `allow_redirect = 1`）。
2. **应用 D1 迁移**：
   ```bash
   wrangler d1 execute codecv-db --remote --file migrations/0023_zaccount_overhaul.sql
   ```
3. **检查 Pages `cvkit` 环境变量与绑定**：
   - 环境变量 / Secrets：`LLM_BASE_URL`、`LLM_MODEL`、`LLM_API_KEY`（兼容沿用 `GP_LLM_API_KEY`）；
   - （推荐）`ZACCOUNT_SERVICE_TOKEN`（Z Account 签发的 `zat_*`，仅授 `zaccount:memberships:read`，用于 `cvk_*` MCP 实时查权益）；
   - 确认 Service Binding 已绑定 `ZACCOUNT -> zalize-account` 与 `RENDERER -> cvkit-render`。
4. **依次部署渲染 Worker 与主站 Pages**：
   ```bash
   cd services/renderer && npm run deploy
   cd ../.. && npm run deploy
   ```
