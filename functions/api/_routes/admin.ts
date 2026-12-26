// Admin 后台路由（Z Account Staff RBAC 读写分离 + 统一 camelCase + 100% Zod）
import { Hono } from 'hono'
import {
  AdminMianjingPatchSchema,
  AdminPostPatchSchema,
  AdminReportPatchSchema,
  AdminUpdateUserSchema,
} from '../../../shared/schemas'
import type {
  AdminCommunityMianjingItem,
  AdminCommunityPayload,
  AdminCommunityPostItem,
  AdminContentReportItem,
  AdminEvent,
  AdminUser,
  CommunityPostType,
  CommunityTrack,
} from '../../../shared/types'
import { canReadAdmin, canWriteAdmin, invalidateEntitlementCache } from '../../_auth'
import { forbidden, notFound, now, type ApiEnv } from '../_ctx'

export function registerAdminRoutes(app: Hono<ApiEnv>) {
  app.get('/admin/stats', async c => {
    if (!canReadAdmin(c.get('principal'))) return forbidden(c, '无后台访问权限')
    const q = (sql: string) =>
      c.env.DB.prepare(sql)
        .first<{ c?: number }>()
        .then(r => Number(r?.c ?? 0))
    const [users, resumes, masters, progress, mcpTokens, posts, mianjing, openReports] = await Promise.all([
      q('SELECT COUNT(*) c FROM user_state'),
      q('SELECT COUNT(*) c FROM resume'),
      q('SELECT COUNT(*) c FROM master_resume'),
      q('SELECT COUNT(*) c FROM job_progress'),
      q('SELECT COUNT(*) c FROM mcp_tokens'),
      q('SELECT COUNT(*) c FROM posts WHERE deleted=0'),
      q('SELECT COUNT(*) c FROM mianjing_entries WHERE deleted=0').catch(() => q('SELECT COUNT(*) c FROM mianjing_entries')),
      q("SELECT COUNT(*) c FROM content_reports WHERE status='open'").catch(() => 0),
    ])
    return c.json({ users, resumes, masters, progress, mcpTokens, posts, mianjing, openReports })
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

  app.get('/admin/community', async c => {
    if (!canReadAdmin(c.get('principal'))) return forbidden(c, '无后台访问权限')
    const [postsRes, mjRes, repRes] = await Promise.all([
      c.env.DB.prepare(
        `SELECT _id AS id, user_id AS userId, title, post_type AS postType, track, author, status, deleted, pinned, view_count AS viewCount, created_at AS createdAt
         FROM posts ORDER BY pinned DESC, created_at DESC LIMIT 80`,
      ).all<Omit<AdminCommunityPostItem, 'deleted' | 'pinned' | 'postType' | 'track'> & { postType?: string; track?: string; deleted?: number; pinned?: number }>(),
      c.env.DB.prepare(
        `SELECT id, user_id AS userId, title, track, company_name AS companyName, role_name AS roleName, status, deleted, created_at AS createdAt
         FROM mianjing_entries ORDER BY created_at DESC LIMIT 80`,
      ).all<Omit<AdminCommunityMianjingItem, 'deleted' | 'track'> & { track?: string; deleted?: number }>(),
      c.env.DB.prepare(
        `SELECT id, target_type AS targetType, target_id AS targetId, reporter_id AS reporterId, reason, status, created_at AS createdAt
         FROM content_reports ORDER BY created_at DESC LIMIT 80`,
      )
        .all<AdminContentReportItem>()
        .catch(() => ({ results: [] as AdminContentReportItem[] })),
    ])
    const payload: AdminCommunityPayload = {
      posts: (postsRes.results ?? []).map(p => ({
        ...p,
        postType: (p.postType || 'experience') as CommunityPostType,
        track: (p.track || '') as CommunityTrack,
        deleted: Boolean(p.deleted),
        pinned: Boolean(p.pinned),
        viewCount: Number(p.viewCount ?? 0),
      })),
      mianjing: (mjRes.results ?? []).map(m => ({
        ...m,
        track: (m.track || 'tech') as CommunityTrack,
        deleted: Boolean(m.deleted),
      })),
      reports: repRes.results ?? [],
    }
    return c.json(payload)
  })

  app.patch('/admin/posts/:id', async c => {
    if (!canWriteAdmin(c.get('principal'))) return forbidden(c, '需 admin/super_admin 写权限')
    const body = AdminPostPatchSchema.parse(await c.req.json())
    const id = c.req.param('id')
    const sets: string[] = []
    const binds: Array<string | number> = []
    if (body.pinned !== undefined) {
      sets.push('pinned=?')
      binds.push(body.pinned ? 1 : 0)
    }
    if (body.status !== undefined) {
      sets.push('status=?')
      binds.push(body.status)
    }
    if (body.deleted !== undefined) {
      sets.push('deleted=?')
      binds.push(body.deleted ? 1 : 0)
    }
    sets.push('updated_at=?')
    binds.push(now(), id)
    const res = await c.env.DB.prepare(`UPDATE posts SET ${sets.join(',')} WHERE _id=?`).bind(...binds).run()
    if ((res.meta?.changes ?? 0) === 0) return notFound(c, '帖子不存在')
    return c.json({ ok: true })
  })

  app.patch('/admin/mianjing/:id', async c => {
    if (!canWriteAdmin(c.get('principal'))) return forbidden(c, '需 admin/super_admin 写权限')
    const body = AdminMianjingPatchSchema.parse(await c.req.json())
    const id = c.req.param('id')
    const sets: string[] = []
    const binds: Array<string | number> = []
    if (body.status !== undefined) {
      sets.push('status=?')
      binds.push(body.status)
    }
    if (body.deleted !== undefined) {
      sets.push('deleted=?')
      binds.push(body.deleted ? 1 : 0)
    }
    binds.push(id)
    const res = await c.env.DB.prepare(`UPDATE mianjing_entries SET ${sets.join(',')} WHERE id=?`).bind(...binds).run()
    if ((res.meta?.changes ?? 0) === 0) return notFound(c, '面经不存在')
    return c.json({ ok: true })
  })

  app.delete('/admin/comments/:id', async c => {
    if (!canWriteAdmin(c.get('principal'))) return forbidden(c, '需 admin/super_admin 写权限')
    const res = await c.env.DB.prepare('DELETE FROM post_comments WHERE id=?').bind(c.req.param('id')).run()
    if ((res.meta?.changes ?? 0) === 0) return notFound(c, '评论不存在')
    return c.json({ ok: true })
  })

  app.patch('/admin/reports/:id', async c => {
    if (!canWriteAdmin(c.get('principal'))) return forbidden(c, '需 admin/super_admin 写权限')
    const body = AdminReportPatchSchema.parse(await c.req.json())
    const res = await c.env.DB.prepare('UPDATE content_reports SET status=? WHERE id=?')
      .bind(body.status, c.req.param('id'))
      .run()
    if ((res.meta?.changes ?? 0) === 0) return notFound(c, '举报记录不存在')
    return c.json({ ok: true })
  })
}
