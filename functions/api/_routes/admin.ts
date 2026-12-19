// Admin 后台路由（Z Account Staff RBAC 读写分离）
import { Hono } from 'hono'
import { z } from 'zod'
import { canReadAdmin, canWriteAdmin } from '../../_auth'
import { now, type ApiEnv } from '../_ctx'

export function registerAdminRoutes(app: Hono<ApiEnv>) {
  app.get('/admin/stats', async c => {
    if (!canReadAdmin(c.get('principal'))) return c.json({ error: 'forbidden' }, 403)
    const q = (sql: string) => c.env.DB.prepare(sql).first<{ c?: number }>().then(r => Number(r?.c ?? 0)).catch(() => 0)
    const [users, resumes, masters, progress, mcpTokens, posts, mianjing] = await Promise.all([
      q('SELECT COUNT(*) c FROM user_state'),
      q('SELECT COUNT(*) c FROM resume'),
      q('SELECT COUNT(*) c FROM master_resume'),
      q('SELECT COUNT(*) c FROM job_progress'),
      q('SELECT COUNT(*) c FROM mcp_tokens'),
      q('SELECT COUNT(*) c FROM posts WHERE deleted=0'),
      q('SELECT COUNT(*) c FROM mianjing_entries'),
    ])
    return c.json({ users, resumes, masters, progress, mcpTokens, posts, mianjing })
  })

  app.get('/admin/users', async c => {
    if (!canReadAdmin(c.get('principal'))) return c.json({ error: 'forbidden' }, 403)
    const r = await c.env.DB.prepare(
      'SELECT user_id AS userId, email, name, ai_credits AS aiCredits, cached_tier AS cachedTier, created_at AS createdAt, updated_at AS updatedAt FROM user_state ORDER BY updated_at DESC LIMIT 200',
    ).all<any>()
    return c.json(r.results ?? [])
  })

  app.patch('/admin/users/:id', async c => {
    if (!canWriteAdmin(c.get('principal'))) return c.json({ error: 'forbidden' }, 403)
    const body = z.object({ aiCredits: z.number().int().min(0).max(100_000) }).parse(await c.req.json())
    await c.env.DB.prepare('UPDATE user_state SET ai_credits = ?, updated_at = ? WHERE user_id = ?')
      .bind(body.aiCredits, now(), c.req.param('id')).run()
    return c.json({ ok: true })
  })

  app.get('/admin/events', async c => {
    if (!canReadAdmin(c.get('principal'))) return c.json({ error: 'forbidden' }, 403)
    const r = await c.env.DB.prepare('SELECT kind, detail, username, created_at FROM ops_events ORDER BY created_at DESC LIMIT 50').all<any>()
    return c.json(r.results ?? [])
  })
}
