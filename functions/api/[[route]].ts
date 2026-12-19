// cvkit API 极薄主入口：按领域挂载公开路由、Z Account JWT 鉴权闸与业务子路由
import { Hono } from 'hono'
import { z } from 'zod'
import { resolvePrincipal } from '../_auth'
import { type ApiEnv } from './_ctx'
import { registerPublicRoutes } from './_routes/public'
import { registerAccountRoutes } from './_routes/account'
import { registerMasterRoutes } from './_routes/master'
import { registerResumeRoutes } from './_routes/resumes'
import { registerAiRoutes } from './_routes/ai'
import { registerWorkspaceRoutes } from './_routes/workspace'
import { registerAdminRoutes } from './_routes/admin'

const app = new Hono<ApiEnv>().basePath('/api')

// 1. 公开读、可选鉴权导出/测量、双模鉴权 MCP
registerPublicRoutes(app)

// 2. Z Account JWT 鉴权闸 + 私有 API 禁缓存
app.use('*', async (c, next) => {
  const principal = await resolvePrincipal(c.req.raw, c.env, { allowMcpToken: false })
  if (!principal) return c.json({ error: 'unauthorized', code: 'unauthorized' }, 401)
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
registerWorkspaceRoutes(app)
registerAdminRoutes(app)

// 4. 统一错误处理
app.onError((err, c) => {
  if (err instanceof z.ZodError || err?.name === 'ZodError') {
    return c.json({ error: '请求参数格式无效', code: 'bad_request' }, 400)
  }
  const timeout = err?.name === 'TimeoutError' || /abort|timeout/i.test(String(err?.message))
  return c.json(
    { error: timeout ? 'AI 服务超时，请稍后重试' : '服务内部错误', code: timeout ? 'timeout' : 'internal' },
    timeout ? 504 : 500,
  )
})

export default app

export const onRequest: PagesFunction = ctx => app.fetch(ctx.request, ctx.env as any, ctx as unknown as ExecutionContext)
