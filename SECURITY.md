# Security Policy

## 信任边界与核心防护
1. **认证与权限**：统一由 Z Account（`https://account.zalize.com`）签发 Ed25519 JWT；服务端经 `ZACCOUNT` Service Binding 无状态验签。后台管理路由遵循 Fail-Closed RBAC 读写分离。
2. **渲染沙箱**：`POST /api/export` 与 `POST /api/measure` 仅接收结构化 Markdown 与模板 ID，由服务端 `renderPaper` 经 `markdownToHTML({ xss: true })` 生成安全 HTML，交由禁用 JS、禁止外网请求且 `workers_dev: false` 的 `cvkit-render` 无头浏览器渲染。
3. **输入与 SSR 防护**：所有 API 入参经 Zod 校验；模板 ID 严格受 `TPL_SET` 白名单约束；SSR 页面与全站静态资源均下发 `Content-Security-Policy` 与 `X-Content-Type-Options: nosniff`，不对外暴露内部异常堆栈。

## 漏洞报告
如发现安全漏洞，请勿在公开 Issue 披露细节，请直接联系 Zalize 安全维护团队并附上复现路径与影响范围。
