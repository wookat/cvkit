# CodeCV v2

在线 Markdown / 多岗位 AI 简历制作工具，114 套模板、免费导出 PDF / DOCX，唯一主线仓库与线上站点。

- **唯一线上域名**：https://codecv.zalize.com
- **Cloudflare 部署**：Pages 项目 `cv-v2`（D1：`codecv-db`，KV：`UPSTASH_KV`）
- **仓库**：`https://github.com/wookat/codecv-replica`

## 技术栈（`v2/`）

- **前端**：React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + CodeMirror 6 + Milkdown
- **后端 / SSR**：Cloudflare Pages Functions + Hono + Drizzle ORM + Zod + MCP SDK
- **数据**：Cloudflare D1（`codecv-db`）+ KV（`UPSTASH_KV`）
- **测试**：Vitest + jsdom

## 目录结构

```text
.
├── v2/                  # 【唯一主线工程】前后端源码、Functions、测试与 wrangler.toml
│   ├── web/             # React 19 前端应用
│   ├── functions/       # Cloudflare Pages Functions API & SSR（/api、/jianli、/p、/r、/t）
│   ├── scripts/         # 渲染契约校验与构建脚本
│   ├── package.json     # 唯一依赖与脚本入口
│   ├── vite.config.ts   # Vite 配置（直引根 public/，构建输出至 v2/dist）
│   └── wrangler.toml    # Cloudflare Pages 部署配置（cv-v2）
├── public/              # 共享静态资源（皮肤 CSS、字体、模板 seeds，由 v2/vite.config.ts 直引）
├── src/                 # 共享核心（v2 引用 src/lib/mth/render；旧版 Vue 源码后续可逐步剥离）
├── migrations/          # D1 数据库迁移 SQL
├── mcp-do/              # MCP Durable Object 辅助 Worker（codecv-mcp-do）
├── docs/                # 文档与工程规范（见 docs/STANDARDS.md）
└── legacy/              # 已归档的旧版目录（原 nuxt-app/、server/、functions/、.testdb/、旧收款图）
```

> **注意**：`public/` 与 `src/lib/mth/` 目前仍被 `v2/` 直接引用，请勿直接删除。

## 本地开发与校验

```bash
cd v2
npm install

# 启动前端开发
npx vite

# 运行单元测试
npm test

# 运行质量闸门脚本
npm run gate
```

## 部署

唯一部署目标为 Cloudflare Pages 项目 `cv-v2`（绑定域名 `https://codecv.zalize.com`）：

```bash
cd v2
npx vite build
npx wrangler pages deploy dist --project-name=cv-v2
```

## 项目规范

详见 [docs/STANDARDS.md](./docs/STANDARDS.md)。
