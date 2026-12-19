# cvkit 架构说明

## 1. 系统定位
cvkit 是一个完全独立设计的 **AI / Agent 原生简历系统**，核心围绕「全局母库 → 按岗位拼接 → 多模板与页数控制 → MCP 闭环」构建。

## 2. 核心数据模型（D1 / Drizzle ORM）
定义见 `functions/schema.ts` 与 `migrations/0015_v2.sql`：

| 表名 | 职责 |
|---|---|
| `master_resume` | 全局大简历母库，承载用户全部历史经历 |
| `resume_item` | 母库条目，按 `education / internship / project / award / skill / selfeval / other` 分类 |
| `item_variant` | 同一条目的多版本写法（例如针对不同岗位的侧重描述） |
| `resume` | 面向具体岗位的定制简历（关联 `master_id`、`template_id`、`target_jd`、`content_md`） |
| `resume_selection` | 拼装清单：勾选的 `item_id`、选用的 `variant_id`、顺序 `ord` 与 `overrides_json` |
| `resume_extra` | 模板扩展字段（如证件照、公开分享开关等） |

## 3. MCP 与 Agent 接口（`functions/api/_mcp.ts`）
通过 Streamable HTTP 在 `/api/mcp` 暴露标准 MCP Server（`name: "cvkit"`），供 Agent / Skill 编排调用：
- **母库管理**：`master_list`、`master_create`、`master_get`、`master_add_item`、`master_add_variant`、`master_update_variant`、`master_ingest`
- **按 JD 拼装**：`resume_select`
- **稿件读写**：`resume_md_get`、`resume_md_set`
- **视觉自查**：`resume_inspect`（按模板渲染 PNG 回传给 Agent 判断留白/跨页/美观度）
- **文件导出**：`resume_export`（PDF）

## 4. 关键演进方向（待实现）
1. **灵活页数控制（`targetPages`）**：支持显式指定 `1 页 / 2 页 / 自定义页数`：
   - 在 `resume` 表与编辑器排版参数中持久化 `targetPages`；
   - 在预览与渲染层返回真实页数与溢出高度（不再仅画 1123px 虚线参考线）；
   - 在 `resume_select` 与 MCP / Skill 流程中支持“按目标页数优先裁剪低权重条目 + 微调字号/行距 + `resume_inspect` 复核”的闭环。
2. **Skill 编排规范**：固化“输入 JD + 目标页数 + 模板 → 检索母库 → 选版本拼装 → 视觉复核 → 导出 PDF”的标准 Agent Skill。
3. **过渡兼容层（可择机下线）**：`functions/api/[[route]].ts` 保留了 `/api/v2/*` → `/api/*` 的转发，`web/src/core/storage.ts` 保留了 `v2:*` → `cvkit:*` 的一次性读取迁移；待老客户端自然过期后可直接删除。
