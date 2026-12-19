---
name: cvkit
description: Orchestrate cvkit resume library (master_resume), job-targeted selection (resume_selection), flexible page-count fitting (targetPages), visual PNG self-inspection (resume_inspect), and PDF export (resume_export) via cvkit MCP (/api/mcp).
---

# cvkit Agent Skill 编排规范

当用户希望根据目标岗位 JD 定制简历、控制简历页数（如 1 页 / 2 页）或维护全局简历母库时，按以下闭环调用 `cvkit` MCP（`https://codecv.zalize.com/api/mcp`）：

- **鉴权方式**：`Authorization: Bearer <token>`，推荐使用在「账号与会员」页自助签发的长期个人 MCP 令牌（`cvk_...`），也兼容直接传入 Z Account EdDSA JWT。

## 标准闭环

1. **读取全局母库**
   - 调用 `master_list` 获取 `masterId`；如用户尚未建库且提供了现有简历，先用 `master_ingest` 结构化入库（支持多版本写法 `variants`）。
   - 调用 `master_get({ masterId })` 获取全部 `resume_item` 及其 `item_variant`。
2. **按 JD + 目标页数拼装**
   - 分析目标 JD 关键词与用户明确的目标页数（`targetPages`：1 页 / 2 页 / null）。
   - 挑选覆盖各 `section` 且最相关的条目与写法版本（1 页优先精简版，2 页可保留完整项目细节）。
   - 调用 `resume_select({ masterId, templateId, title, targetJd, targetPages, selections })` 落库并生成 Markdown（注意免费版云端上限 3 份，Pro 20 份，Max 不限）。
3. **视觉回传与页数自查**
   - 调用 `resume_inspect({ resumeId, templateId, targetPages })`（无水印纯净版面）。
   - 检查返回的 **PNG 图片** 与 **指标 JSON**（`pageCount`、`contentHeightPx`、`overflowPx`、`fits`）。
   - 若 `fits === false`（超页）：精简低相关条目或压缩描述后用 `resume_md_set` 更新，再次调用 `resume_inspect` 直到 `fits === true` 且版面均衡。
4. **导出定稿**
   - 调用 `resume_export({ resumeId, filename })` 导出 PDF，并向用户汇报最终 `pageCount` 与改动摘要。
