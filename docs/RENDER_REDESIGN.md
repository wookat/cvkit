# cvkit 渲染与文档提取服务重构设计

旧的 VPS Chrome114 + Cloudflare Tunnel（`cvrender.zalize.com` / `cv-render`）已全部下线删除（实测 `cv-v2` 端到端 `/thumb/*` 返回边缘 502 且 KV 缩略图缓存为空，维护成本高且不可观测）。

本文档定义新一代 **无状态、云原生、支持页数测量闭环** 的渲染服务架构。

## 1. 设计目标
1. **零 VPS / 零 Tunnel**：不再依赖单机 Chrome 进程和手动维护 `cloudflared` 隧道。
2. **一等公民的页数指标**：每次渲染不仅返回 PDF/PNG 字节流，还必须返回真实排版指标：
   - `pageCount`（实际 A4 页数）
   - `contentHeightPx`（实际渲染内容总高度）
   - `overflowPx`（相对 `targetPages * 1123` 的溢出像素，正数表示超页、负数表示留白）
3. **统一服务 Web + MCP + Skill**：
   - Web 编辑器：一键导出 PDF / PNG / DOCX，以及实时超页提示与一键压缩至 1 页 / 2 页。
   - MCP `resume_inspect`：返回 PNG **+** `{ pageCount, contentHeightPx, overflowPx }`，供 Agent 精准判断加减条目或调整字号/行距。
   - MCP `resume_export`：导出最终定稿 PDF。
4. **文档导入纯边缘化（不依赖外部 `/extract`）**：
   - PDF 文本提取：`unpdf`（Workers 兼容，纯 JS/WASM）
   - DOCX 文本提取：`mammoth`（纯 JS）
   - MD / TXT：内置 `TextDecoder`

## 2. 推荐方案对比

| 方案 | 优点 | 缺点 | 适用性 |
|---|---|---|---|
| **A. Cloudflare Browser Rendering（Worker 绑定 `BROWSER`）** | 同账号原生集成、无隧道、按用量计费、直接支持 `puppeteer` 测量 DOM 高度与 `page.pdf()` | 需将渲染独立为一个带 `BROWSER` 绑定的轻量 Worker（Pages 不直接挂 `BROWSER`），via Service Binding 调用 | **推荐主方案** |
| **B. 纯客户端 `window.print()` + CSS `@page`** | 零成本、零延迟、字体保真、随时可用 | 无法给无头 MCP Agent 生成 PNG/PDF | **常驻兜底** |
| **C. Cloudflare Containers / 独立容器服务** | 可装完整 Chromium + 全部中文字体 + LibreOffice（DOCX） | 运维与冷启动成本略高 | 仅在确需服务端 DOCX 高保真转换时考虑 |

## 3. 新服务边界（`services/renderer` 或独立 Worker `cvkit-render`）
通过 Service Binding 挂在 `cvkit` 旁，对外不暴露公网地址：

```text
POST /render
  input:  { html, type: "pdf" | "png", targetPages?: number, width?: 794 }
  output: { bytes, contentType, pageCount, contentHeightPx, overflowPx }

POST /measure
  input:  { html, targetPages: number }
  output: { pageCount, contentHeightPx, overflowPx, sectionHeights[] }
```

## 4. 实施步骤
1. 新建 `cvkit-render` Worker（绑定 `BROWSER`），实现 `/render` 与 `/measure`（字体通过静态资产或内嵌子集 WOFF2 加载，禁止在请求路径递归抓取大体积 CSS）。
2. `functions/api/_export.ts` 改走 Service Binding `env.RENDERER.fetch(...)`；同时把 PDF/PNG 结果与 `pageCount/overflowPx` 返回给 `_mcp.ts`。
3. `/api/master/import` 引入 `unpdf` + `mammoth`，在 Workers 内直接完成 PDF/DOCX 抽文本。
4. 在 `resume` 表与编辑器增加 `targetPages`（1 / 2 / N），打通「母库选条目 → 按页数约束裁剪/排版 → `resume_inspect` 看图+指标复核 → 导出 PDF」完整闭环。
