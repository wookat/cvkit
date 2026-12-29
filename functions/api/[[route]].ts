// cvkit API 极薄主入口：X-Request-Id 全链路、结构化日志、Z Account JWT 鉴权闸与 RFC 9457 错误收口
import { Hono } from 'hono'
import { z } from 'zod'
import { resolvePrincipal } from '../_auth'
import { now, safeWaitUntil, type ApiEnv } from './_ctx'
import { logJson, problem, zodFieldErrors } from './_errors'
import { registerPublicRoutes } from './_routes/public'
import { registerAuthedClinicRoutes, registerPublicClinicRoutes } from './_routes/clinic'
import { registerAuthBffRoutes } from './_routes/authBff'
import { registerAccountRoutes } from './_routes/account'
import { registerMasterRoutes } from './_routes/master'
import { registerResumeRoutes } from './_routes/resumes'
import { registerAiRoutes, registerPublicAiRoutes } from './_routes/ai'
import { registerBridgeRoutes } from './_routes/bridge'
import { registerWorkspaceRoutes } from './_routes/workspace'
import { registerAdminRoutes } from './_routes/admin'
import { registerAuthedTemplateRoutes, registerPublicTemplateRoutes } from './_routes/templates'

const app = new Hono<ApiEnv>().basePath('/api')

// 0. 全链路 X-Request-Id 与请求可观测性
app.use('*', async (c, next) => {
  const incoming = c.req.header('x-request-id')
  const requestId = incoming && /^[A-Za-z0-9_.-]{4,80}$/.test(incoming) ? incoming : `req_${crypto.randomUUID()}`
  c.set('requestId', requestId)
  const t0 = Date.now()
  await next()
  c.res.headers.set('x-request-id', requestId)
  if (c.res.status >= 400) {
    logJson(c.res.status >= 500 ? 'error' : 'warn', 'http_response', {
      requestId,
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      durationMs: Date.now() - t0,
      userId: c.get('userId') || undefined,
    })
  }
})

// 1. 公开读、白标无头认证 BFF、可选鉴权导出/测量、双模鉴权 MCP、免登录可用双模 AI Agent
registerPublicRoutes(app)
registerPublicClinicRoutes(app)
registerAuthBffRoutes(app)
registerPublicTemplateRoutes(app)
registerPublicAiRoutes(app)

// 2. Z Account JWT (Bearer / 第一方 HttpOnly Cookie) / 个人 cvk_* API 密钥鉴权闸 + 私有 API 禁缓存
app.use('*', async (c, next) => {
  const principal = await resolvePrincipal(c.req.raw, c.env, {
    allowMcpToken: true,
    waitUntil: p => safeWaitUntil(c, p),
  })
  if (!principal) return problem(c, 401, 'unauthorized', '请先登录账号或提供有效的个人 API 令牌（cvk_*）')
  c.set('principal', principal)
  c.set('userId', principal.userId)
  await next()
  if (!c.res.headers.has('cache-control')) {
    c.header('Cache-Control', 'no-store')
  }
})

// 3. 登录态领域子路由
registerAccountRoutes(app)
registerMasterRoutes(app)
registerResumeRoutes(app)
registerAiRoutes(app)
registerBridgeRoutes(app)
registerWorkspaceRoutes(app)
registerAuthedClinicRoutes(app)
registerAuthedTemplateRoutes(app)
registerAdminRoutes(app)

// 4. 统一 RFC 9457 错误处理 + 5xx 写入 ops_events
app.onError((err, c) => {
  const requestId = c.get('requestId') || `req_${crypto.randomUUID()}`
  if (err instanceof z.ZodError || err?.name === 'ZodError') {
    const issues = err instanceof z.ZodError ? zodFieldErrors(err) : []
    return problem(c, 400, 'validation_error', issues[0]?.message || '请求参数格式无效', { errors: issues })
  }
  if (err instanceof SyntaxError || err?.name === 'SyntaxError') {
    return problem(c, 400, 'validation_error', '请求体不是有效的 JSON 格式')
  }
  const timeout = err?.name === 'TimeoutError' || /abort|timeout/i.test(String(err?.message))
  logJson('error', 'unhandled_error', {
    requestId,
    method: c.req.method,
    path: c.req.path,
    timeout,
    err: String(err?.message || err).slice(0, 240),
  })
  if (!timeout && c.env?.DB) {
    const detail = `${c.req.method} ${c.req.path} [${requestId}] ${String(err?.message || err).slice(0, 200)}`
    safeWaitUntil(
      c,
      c.env.DB.prepare('INSERT INTO ops_events (kind, detail, username, created_at) VALUES (?,?,?,?)')
        .bind('api_500', detail, c.get('userId') || 'anon', now())
        .run()
        .catch(() => {}),
    )
  }
  return timeout
    ? problem(c, 504, 'timeout', 'AI 服务超时，请稍后重试')
    : problem(c, 500, 'internal_error', '服务内部错误，请稍后重试')
})

export default app

export const onRequest: PagesFunction = ctx =>
  app.fetch(ctx.request, ctx.env as unknown as ApiEnv['Bindings'], ctx as unknown as ExecutionContext)
