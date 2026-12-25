// Admin 后台路由（Z Account Staff RBAC 读写分离 + 统一 camelCase + 100% Zod）
import { Hono } from 'hono'
import { AdminUpdateUserSchema } from '../../../shared/schemas'
import type { AdminEvent, AdminUser } from '../../../shared/types'
import { canReadAdmin, canWriteAdmin, invalidateEntitlementCache } from '../../_auth'
import { forbidden, now, type ApiEnv } from '../_ctx'

export function registerAdminRoutes(app: Hono<ApiEnv>) {
  app.get('/admin/stats', async c => {
    if (!canReadAdmin(c.get('principal'))) return forbidden(c, '无后台访问权限')
    const q = (sql: string) =>
      c.env.DB.prepare(sql)
        .first<{ c?: number }>()
        .then(r => Number(r?.c ?? 0))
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
    if (!canReadAdmin(c.get('principal'))) return forbidden(c, '无后台访问权限')
    const r = await c.env.DB.prepare(
      'SELECT user_id AS userId, email, name, ai_credits AS aiCredits, cached_tier AS cachedTier, beta_gift_tier AS betaGiftTier, created_at AS createdAt, updated_at AS updatedAt FROM user_state ORDER BY updated_at DESC LIMIT 200',
    )
      .all<AdminUser>()
      .catch(async () =>
        c.env.DB.prepare(
          'SELECT user_id AS userId, email, name, ai_credits AS aiCredits, cached_tier AS cachedTier, created_at AS createdAt, updated_at AS updatedAt FROM user_state ORDER BY updated_at DESC LIMIT 200',
        ).all<AdminUser>(),
      )
    return c.json(r.results ?? [])
  })

  app.patch('/admin/users/:id', async c => {
    if (!canWriteAdmin(c.get('principal'))) return forbidden(c, '需 admin/super_admin 写权限')
    const body = AdminUpdateUserSchema.parse(await c.req.json())
    const targetId = c.req.param('id')
    const ts = now()
    const sets: string[] = []
    const binds: unknown[] = []
    if (body.aiCredits !== undefined) {
      sets.push('ai_credits = ?')
      binds.push(body.aiCredits)
    }
    if (body.betaGiftTier !== undefined) {
      const nextGift = body.betaGiftTier === 'free' ? null : body.betaGiftTier
      sets.push('beta_gift_tier = ?', 'beta_gift_expires_at = NULL')
      binds.push(nextGift)
    }
    sets.push('updated_at = ?')
    binds.push(ts, targetId)
    await c.env.DB.prepare(`UPDATE user_state SET ${sets.join(', ')} WHERE user_id = ?`)
      .bind(...binds)
      .run()
    if (body.betaGiftTier !== undefined) {
      invalidateEntitlementCache(targetId)
    }
    return c.json({ ok: true })
  })

  app.get('/admin/events', async c => {
    if (!canReadAdmin(c.get('principal'))) return forbidden(c, '无后台访问权限')
    const r = await c.env.DB.prepare(
      'SELECT kind, detail, username, created_at AS createdAt FROM ops_events ORDER BY created_at DESC LIMIT 50',
    ).all<AdminEvent>()
    return c.json(r.results ?? [])
  })
}
