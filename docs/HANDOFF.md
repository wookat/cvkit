# cvkit 新会话交接总览（Session Handoff）

本文档供下一个开发会话快速对齐 **`cvkit`** 的唯一基线状态、架构、线上资源与待办事项。

## 1. 唯一基线与仓库
- **GitHub 仓库**：`https://github.com/wookat/cvkit`（`main` 分支）
- **本地路径**：`D:\yotal\Documents\Projects\international-products\cvkit`
- **旧仓库已全部归档（只读）**：
  - GitHub：`wookat/resume-forge`（Archived）、`wookat/honestcv`（Archived）
  - 本地：`cvkit/legacy/archived-repos/resume-forge/`、`cvkit/legacy/archived-repos/frontend-resume/`（已在 `.gitignore` 忽略）
  - 仓内历史归档：`cvkit/legacy/`（`v1-app/`、`nuxt-app/`、`server/`、`functions/`、`mcp-do/`、`.testdb/`、`docs/`、`v2-site-test/`）

## 2. 线上资源（Cloudflare 账号 `583090ace6fb9a02db3f2625487ed865`）
| 资源 | 名称 / 地址 | 用途 |
|---|---|---|
| **主站点域名** | `https://codecv.zalize.com` | 唯一对外域名，绑定 Pages `cvkit` |
| **Pages 项目** | `cvkit`（`cvkit-zu6.pages.dev`） | 前端 SPA + `/api/*` Hono + SSR SEO + `/api/mcp` |
| **渲染 Worker** | `cvkit-render`（`services/renderer/`） | 绑定 Cloudflare `BROWSER`，通过 Service Binding `RENDERER` 被 `cvkit` 调用（无公网地址、无 VPS/隧道） |
| **D1 数据库** | `codecv-db`（`24d8d8d3-d530-4362-b3ea-6050a47dce05`） | 主库，含 `0022_target_pages.sql` |
| **KV 命名空间** | `UPSTASH_KV`（`46c91ca210d1493b8a0861d993503840`） | 会话 `sess:`、限流、缩略图缓存 `thumb:cvkit:` |
| **301 跳转** | `https://resume.zalize.com` → `https://codecv.zalize.com` | 承接自然流量；原 `resume-forge` D1 只读保留（保护 2026-12-17 真实用户简历） |

*旧 `cv-v2`、`cv-replica`、`codecv-mcp-do`、`honestcv`、`cvrender.zalize.com`、`cv-render` 隧道均已删除。*

## 3. 核心能力现状
- **全局母库 + 多版本 + 按岗位拼装**：`master_resume` → `resume_item` → `item_variant` → `resume`（含 `target_pages`）→ `resume_selection` → `resume_extra`。
- **灵活页数控制（已打通）**：
  - 数据库：`migrations/0022_target_pages.sql`（`resume.target_pages`）
  - API：`/api/resumes`（创建/更新）、`/api/jd/select` & `/api/jd/generate`（按页数提示词约束）、`/api/measure`（真实 DOM 测量）
  - MCP：`resume_select`（`targetPages`）、`resume_set_pages`、`resume_inspect`（返回 PNG + 页数/溢出 JSON）、`resume_export`（返回 PDF + 页数 JSON）
  - Web UI：`EditorPage.tsx` 目标页数选择器 + `PreviewPane.tsx` 实时页数/溢出徽标 + 一键适配页数
- **边缘导入解析**：`/api/master/import` 使用 `unpdf`（PDF）+ `mammoth`（DOCX）+ `TextDecoder`（MD/TXT），不再依赖外部 `/extract`。
- **Agent Skill 规范**：见 `.agents/skills/cvkit/SKILL.md`。
- **验收门**：`npm run gate`（Vitest 129/129 + 114/114 模板渲染零回归）+ `npm run build`。

## 4. 新会话优先迭代清单
1. **配置 LLM 密钥**：在 Cloudflare Pages `cvkit` 后台填入有效的 `GP_LLM_API_KEY`（并考虑支持多 Provider / 环境变量配置模型名，不再写死 `swe-2-medium`）。
2. **轮换敏感凭据**：如曾在外部会话贴过 Cloudflare Global API Key，先做一次 Key 轮换。
3. **体验深化**：
   - 将 `一键适配 N 页` 从单步调整升级为「自动迭代逼近 + 溢出条目建议」；
   - 在 `MasterLibrary.tsx` 中透传当前 `targetPages` 给「按 JD 一键选取 / 一键成稿」；
   - 完善 `resume_inspect` / `cvkit-render` 字体子集与缩略图预热缓存策略；
   - 按需补齐服务端 DOCX 生成或客户端纯 JS `docx` 导出。
