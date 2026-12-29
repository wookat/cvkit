# cvkit

**免登录即用的本地优先在线简历系统 · 全局简历母库 + 多版本条目 + 按岗位 JD 智能拼装 + Z Account 统一账户 + MCP / Agent 闭环。**

- **唯一线上域名**：https://notecv.com（`resume.zalize.com` 与 `codecv.zalize.com` 均已 301 重定向至此）
- **统一账户中心**：Z Account（`https://account.zalize.com`，`.zalize.com` 跨子域 Cookie SSO + Ed25519 JWKS 无状态验签）
- **Cloudflare 部署**：Pages 项目 `cvkit`（D1：`codecv-db`，KV：`UPSTASH_KV`，Service Binding：`RENDERER -> cvkit-render`、`ZACCOUNT -> zalize-account`）
- **唯一维护仓库**：`https://github.com/wookat/cvkit`

## 核心特性

1. **Warm Paper Atelier 设计系统与全端响应**：三层 Design Token（暖棉纸 `#F6F3EC` / 暖曜石 `#131110`）+ 14 原子 UI 原语 + 46 个 1.5px SVG 图标（0 `!important`、0 Emoji UI 图标、全量 WCAG 2.2 AA 对比度 + 焦点陷阱）；桌面 52px 单行工作台与移动端 56px 底部导航 / 编辑器三段 `[母库 | 编辑 | 预览]` 自适应无裁切。
2. **免登录本地优先（Local-First）与数据可迁移**：打开即用——浏览 114 套中文模板（静态 WebP 封面秒开、三轴结构化筛选）、双模式编辑（Atelier 双主题 CodeMirror / 按需懒加载 Milkdown 富文本）、独立全宽「大简历母库」管理（右侧 560px 多版本抽屉）、**免登录 `.md`/`.txt` 直接拆分建库**、本地 JSON 备份与恢复、版本快照抽屉、完整 8 阶段投递进度看板（表格/卡片双视图 + 一键推进）、浏览器打印 PDF、导出 `.md` 与云端 PDF/PNG 导出均无需登录；登录 Zalize 账号后一键同步上云。
3. **统一后端契约与全链路可观测**：所有 API 100% 共享 Zod 校验（`shared/schemas.ts`）、RFC 9457 Problem Details 统一错误信封（`functions/api/_errors.ts`）、全端点统一 `camelCase` JSON、`X-Request-Id` 透传至 `cvkit-render` + 结构化 `logJson`、`execBatch` 原子写入与完整 OpenAPI 3.1 文档（`docs/api/openapi.yaml`）。
4. **原生 MCP / Agent 闭环（`/api/mcp`）**：支持个人长期令牌（`cvk_*`）或 Z Account JWT，与 HTTP API 共享统一 `functions/api/_ctx.ts` 服务层，向 AI Agent 暴露建库、按 JD 拼装、读写 Markdown、PNG 视觉回传自查（`resume_inspect`）与 PDF 导出（`resume_export`）。

## 目录结构

```text
cvkit/
├── web/                # React 19 + Vite 8 (Rolldown 分块) + Tailwind v4 前端应用
│   └── src/
│       ├── design-system/ # Warm Paper Atelier 三层 Token + 14 原子原语 + 零依赖 SVG 图标集
│       ├── components/ # 公共组件（Feedback 全局 Toast/Confirm/Prompt、LoginPromptModal）
│       ├── core/       # History 路由、主题同步、Z Account 认证、localStore、useRepo、useMasterImport、mdImport、sync、无损序列化
│       └── features/   # 杂志风落地页、三轴模板中心、独立母库管理与多版本抽屉、52px 编辑器工作台、AI 建库、8 阶段投递看板、社区、账号与 MCP、RBAC 后台
├── functions/          # Cloudflare Pages Functions（Hono 模块化 API + 安全 SSR + MCP Server）
│   ├── api/
│   │   ├── [[route]].ts # 薄路由挂载入口
│   │   ├── _ctx.ts      # 共享领域服务与鉴权辅助（API 与 MCP 零重复）
│   │   ├── _routes/     # 按领域拆分的 7 个内部子路由（public/account/master/resumes/ai/workspace/admin）
│   │   ├── _mcp.ts      # MCP Server（/api/mcp）
│   │   └── _export.ts   # 服务端安全渲染导出（/api/export、/api/measure）
│   ├── r/[id].ts        # 公开简历真皮肤 SSR（继承 paper_opts 与照片）
│   ├── t/[id].ts        # 模板落地页 SSR（严格参数校验防路径穿越）
│   ├── p/[id].ts        # 帖子落地页 SSR（严格参数校验）
│   ├── jianli/          # 职业模板/指南/范文 SSR 页族
│   └── _seo/            # SSR 模板与结构化数据
├── shared/             # 前后端同构共享模块（types.ts、mth 渲染引擎、compose/coverHref、zalize-auth 零依赖 SDK）
├── public/             # 114 套皮肤 CSS、114 张静态 WebP 封面（covers/*.webp）、字体、模板 seeds、CSP _headers
├── services/renderer/  # cvkit-render 安全沙箱云原生渲染 Worker（Cloudflare Browser Rendering）
├── scripts/            # 验收门（esbuild + tsc --noEmit + Vitest + 114 套皮肤一致性 verify-render.mjs）
├── migrations/         # D1 数据库迁移 SQL（最新：0024_perf_indexes.sql）
├── .agents/skills/     # Agent Skill 编排规范（cvkit）
└── docs/               # 架构、渲染重构、规范、设计蓝图与交接总览
```

## 快速开始

```bash
npm install

# 启动前端开发（免登录本地模式零配置即用）
npm run dev

# 运行 Biome 静态规范检查与 TypeScript 严格类型检查
npm run lint
npm run typecheck

# 运行单元测试
npm test

# 运行全部验收门（esbuild + Biome 0 error + tsc --noEmit + Vitest + 114 套渲染一致）
npm run gate

# 构建并部署主站
npm run build
npm run deploy
```

## 文档

- [新会话交接总览（docs/HANDOFF.md）](./docs/HANDOFF.md)
- [架构设计（docs/ARCHITECTURE.md）](./docs/ARCHITECTURE.md)
- [架构重构、性能跃迁与功能闭环设计（docs/superpowers/specs/2026-12-20-architecture-perf-closure-design.md）](./docs/superpowers/specs/2026-12-20-architecture-perf-closure-design.md)
- [Z Account 与免登录全面升级设计（docs/superpowers/specs/2026-12-20-zaccount-guest-overhaul-design.md）](./docs/superpowers/specs/2026-12-20-zaccount-guest-overhaul-design.md)
- [渲染服务重构设计（docs/RENDER_REDESIGN.md）](./docs/RENDER_REDESIGN.md)
- [工程与设计规范总索引（docs/STANDARDS.md）](./docs/STANDARDS.md)
- [OpenAPI 3.1 接口契约（docs/api/openapi.yaml）](./docs/api/openapi.yaml)
- [Warm Paper Atelier 规范与红点重设计规格（docs/superpowers/specs/2026-12-20-red-dot-atelier-standards-design.md）](./docs/superpowers/specs/2026-12-20-red-dot-atelier-standards-design.md)
- [贡献指南（CONTRIBUTING.md）](./CONTRIBUTING.md) · [安全策略（SECURITY.md）](./SECURITY.md)
- [Agent Skill 规范（.agents/skills/cvkit/SKILL.md）](./.agents/skills/cvkit/SKILL.md)
