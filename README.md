# cvkit

**全局简历母库 + 多版本条目 + 按岗位 JD 智能拼装 + MCP / Skill / Agent 驱动的独立简历系统。**

- **唯一线上域名**：https://codecv.zalize.com（`resume.zalize.com` 已配置 301 重定向至此）
- **Cloudflare 部署**：Pages 项目 `cvkit`（D1：`codecv-db`，KV：`UPSTASH_KV`）
- **唯一维护仓库**：`https://github.com/wookat/cvkit`

## 核心理念

cvkit **不是**单文件模板编辑器，而是围绕「**一份全局母库 → 无限岗位定制简历**」重新设计的独立系统：

1. **全局母库（`master_resume`）**：集中管理用户的全部教育、实习、项目、奖项、技能等素材（`resume_item`）。
2. **多版本写法（`item_variant`）**：同一条经历可维护多个面向不同岗位的写法版本（如前端版 / 后端版 / 算法版）。
3. **按岗位灵活拼装（`resume` + `resume_selection` + `resume_extra`）**：按目标岗位 JD 勾选条目、排序、切换写法版本并套用任意模板皮肤；支持自由演进 **目标页数控制（1 页 / 2 页 / 多页）**。
4. **原生 MCP / Agent 闭环（`/api/mcp`）**：向 AI Agent 暴露建库、按 JD 拼装、读写 Markdown、**PNG 视觉回传自查（`resume_inspect`）** 与 PDF 导出全链路工具。

## 目录结构

```text
cvkit/
├── web/                # React 19 + Vite 8 + Tailwind v4 前端应用
│   └── src/
│       ├── core/       # API 客户端与 Markdown 块级无损序列化（surgical/normalize）
│       └── features/   # 模板、母库、拼装编辑器、AI 访谈建库、投递进度、社区、会员、后台
├── functions/          # Cloudflare Pages Functions（Hono 单体 API + SSR SEO + MCP Server）
│   ├── api/            # /api/* 单体路由收口（含 _mcp.ts、_export.ts）
│   ├── jianli/         # 职业模板/指南/范文 SSR 页族
│   └── _seo/           # SSR 模板与结构化数据
├── shared/mth/         # 共享 Markdown → Resume DOM 渲染引擎
├── public/             # 共享皮肤 CSS、字体、模板 seeds
├── services/renderer/  # cvkit-render 无状态云原生渲染 Worker（Cloudflare Browser Rendering）
├── scripts/            # 验收门与渲染一致性校验（gate.mjs / verify-render.mjs）
├── migrations/         # D1 数据库迁移 SQL
├── .agents/skills/     # Agent Skill 编排规范（cvkit）
├── docs/               # 架构、渲染重构、规范与新会话交接（HANDOFF.md）
└── legacy/             # 全量归档区（旧版 v1、nuxt-app、server、functions、mcp-do、.testdb、旧项目仓库）
```

## 快速开始

```bash
npm install

# 启动前端开发
npm run dev

# 运行单元测试
npm test

# 运行三条验收门（未编辑≡原文 / 渲染一致 / 编辑块无损）
npm run gate

# 构建并部署至唯一线上站点
npm run deploy
```

## 文档

- [新会话交接总览（docs/HANDOFF.md）](./docs/HANDOFF.md)
- [架构设计（docs/ARCHITECTURE.md）](./docs/ARCHITECTURE.md)
- [渲染服务重构设计（docs/RENDER_REDESIGN.md）](./docs/RENDER_REDESIGN.md)
- [工程规范（docs/STANDARDS.md）](./docs/STANDARDS.md)
- [Agent Skill 规范（.agents/skills/cvkit/SKILL.md）](./.agents/skills/cvkit/SKILL.md)
