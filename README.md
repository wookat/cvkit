# cvkit

**免登录即用的本地优先在线简历系统 · 全局简历母库 + 多版本条目 + 按岗位 JD 智能拼装 + Z Account 统一账户 + MCP / Agent 闭环。**

- **唯一线上域名**：https://codecv.zalize.com（`resume.zalize.com` 已配置 301 重定向至此）
- **统一账户中心**：Z Account（`https://account.zalize.com`，`.zalize.com` 跨子域 Cookie SSO + Ed25519 JWKS 无状态验签）
- **Cloudflare 部署**：Pages 项目 `cvkit`（D1：`codecv-db`，KV：`UPSTASH_KV`，Service Binding：`RENDERER -> cvkit-render`、`ZACCOUNT -> zalize-account`）
- **唯一维护仓库**：`https://github.com/wookat/cvkit`

## 核心特性

1. **免登录本地优先（Local-First）**：打开即用——浏览 114 套中文模板、双模式编辑（Markdown / 内容模式）、管理本地大简历母库与多版本条目、管理多份简历与版本快照、记录投递进度、浏览器打印 PDF、导出 `.md` 与云端 PDF/PNG 导出均无需登录；登录 Zalize 账号后一键同步上云。
2. **全局母库（`master_resume`）+ 多版本写法（`item_variant`）**：集中维护全部教育、实习、项目、奖项、技能素材，同一条经历可维护多个面向不同岗位的写法版本（前端版 / 后端版 / 算法版）。
3. **按岗位灵活拼装 + 灵活页数控制（`targetPages`）**：按目标岗位 JD 勾选条目、拖拽排序、套用 114 套皮肤；支持 1/2/3 页目标控制、多步迭代一键适配与各小节高度溢出诊断。
4. **原生 MCP / Agent 闭环（`/api/mcp`）**：支持个人长期令牌（`cvk_*`，在「账号与会员」页自助生成）或 Z Account JWT，向 AI Agent 暴露建库、按 JD 拼装、读写 Markdown、PNG 视觉回传自查（`resume_inspect`）与 PDF 导出（`resume_export`）。

## 目录结构

```text
cvkit/
├── web/                # React 19 + Vite 8 + Tailwind v4 前端应用
│   └── src/
│       ├── components/ # 公共弹窗（LoginPromptModal）
│       ├── core/       # Z Account 认证、localStore、混合 repo、云同步、Markdown 无损序列化
│       └── features/   # 模板、母库、拼装编辑器、AI 访谈建库、投递进度、社区、账号与 MCP、RBAC 后台
├── functions/          # Cloudflare Pages Functions（Hono 单体 API + SSR SEO + MCP Server）
│   ├── api/            # /api/* 单体路由收口（含 _mcp.ts、_export.ts）
│   ├── jianli/         # 职业模板/指南/范文 SSR 页族
│   └── _seo/           # SSR 模板与结构化数据
├── shared/             # 前后端同构共享模块（mth 渲染引擎、compose 合成器、zalize-auth 零依赖 SDK）
├── public/             # 114 套皮肤 CSS、字体、模板 seeds
├── services/renderer/  # cvkit-render 安全沙箱云原生渲染 Worker（Cloudflare Browser Rendering）
├── scripts/            # 验收门与渲染一致性校验（gate.mjs / verify-render.mjs）
├── migrations/         # D1 数据库迁移 SQL（最新：0023_zaccount_overhaul.sql）
├── .agents/skills/     # Agent Skill 编排规范（cvkit）
└── docs/               # 架构、渲染重构、规范、设计文档与交接总览
```

## 快速开始

```bash
npm install

# 启动前端开发（免登录本地模式零配置即用）
npm run dev

# 运行单元测试
npm test

# 运行三条验收门（未编辑≡原文 / 渲染一致 / 编辑块无损）
npm run gate

# 构建并部署主站
npm run build
npm run deploy
```

## 文档

- [新会话交接总览（docs/HANDOFF.md）](./docs/HANDOFF.md)
- [架构设计（docs/ARCHITECTURE.md）](./docs/ARCHITECTURE.md)
- [Z Account 与免登录全面升级设计（docs/superpowers/specs/2026-12-20-zaccount-guest-overhaul-design.md）](./docs/superpowers/specs/2026-12-20-zaccount-guest-overhaul-design.md)
- [渲染服务重构设计（docs/RENDER_REDESIGN.md）](./docs/RENDER_REDESIGN.md)
- [工程规范（docs/STANDARDS.md）](./docs/STANDARDS.md)
- [Agent Skill 规范（.agents/skills/cvkit/SKILL.md）](./.agents/skills/cvkit/SKILL.md)
