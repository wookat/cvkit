// 个人工作区路由：收藏、投递进度看板（camelCase + 去重时间线 + 诚实 404）、社区互动与面经投稿（100% Zod）
import { Hono } from 'hono'
import {
  CommentCreateSchema,
  FavoriteSetSchema,
  MianjingCreateSchema,
  ProgressCreateSchema,
  ProgressPatchSchema,
} from '../../../shared/schemas'
import type { ProgressEvent, ProgressRecord } from '../../../shared/types'
import { execBatch, notFound, now, safeWaitUntil, uid, type ApiEnv } from '../_ctx'
import { recordOfficialTemplateFavorite } from '../_templateStats'

export function registerWorkspaceRoutes(app: Hono<ApiEnv>) {
  app.get('/favorites', async c => {
    const r = await c.env.DB.prepare('SELECT tpl_id FROM user_favorites WHERE user_id=?')
      .bind(c.get('userId'))
      .all<{ tpl_id: string }>()
    return c.json((r.results ?? []).map(x => x.tpl_id))
  })

  app.put('/favorites', async c => {
    const { tplId, on } = FavoriteSetSchema.parse(await c.req.json())
    if (on) {
      await c.env.DB.prepare('INSERT OR IGNORE INTO user_favorites (user_id, tpl_id, created_at) VALUES (?,?,?)')
        .bind(c.get('userId'), tplId, now())
        .run()
    } else {
      await c.env.DB.prepare('DELETE FROM user_favorites WHERE user_id=? AND tpl_id=?')
        .bind(c.get('userId'), tplId)
        .run()
    }
    safeWaitUntil(c, recordOfficialTemplateFavorite(c.env.DB, tplId, on))
    return c.json({ ok: true })
  })

  app.get('/progress', async c => {
    const r = await c.env.DB.prepare(
      `SELECT id, name, post, work_location AS workLocation, status, channel, link, mark, resume_id AS resumeId, updated_at AS updatedAt
       FROM job_progress WHERE user_id=? ORDER BY updated_at DESC`,
    )
      .bind(c.get('userId'))
      .all<ProgressRecord>()
    return c.json(r.results ?? [])
  })

  app.get('/progress/:id/events', async c => {
    const pid = c.req.param('id')
    const owner = await c.env.DB.prepare('SELECT id FROM job_progress WHERE id=? AND user_id=?')
      .bind(pid, c.get('userId'))
      .first<{ id: string }>()
    if (!owner) return notFound(c, '投递记录不存在')
    const r = await c.env.DB.prepare(
      'SELECT id, status, time FROM job_progress_events WHERE progress_id=? ORDER BY time DESC LIMIT 50',
    )
      .bind(pid)
      .all<ProgressEvent>()
    return c.json(r.results ?? [])
  })

  app.post('/progress', async c => {
    const b = ProgressCreateSchema.parse(await c.req.json())
    const id = uid()
    const ts = now()
    await execBatch(c.env.DB, [
      c.env.DB.prepare(
        'INSERT INTO job_progress (id, user_id, name, post, work_location, status, channel, link, mark, resume_id, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
      ).bind(id, c.get('userId'), b.name, b.post, b.workLocation, b.status, b.channel, b.link, b.mark, b.resumeId || null, ts, ts),
      c.env.DB.prepare('INSERT INTO job_progress_events (progress_id, status, time) VALUES (?,?,?)').bind(id, b.status, ts),
    ])
    return c.json({ id }, 201)
  })

  app.patch('/progress/:id', async c => {
    const b = ProgressPatchSchema.parse(await c.req.json())
    const pid = c.req.param('id')
    const cur = await c.env.DB.prepare('SELECT status FROM job_progress WHERE id=? AND user_id=?')
      .bind(pid, c.get('userId'))
      .first<{ status: string }>()
    if (!cur) return notFound(c, '投递记录不存在')

    const mapping: Array<[keyof typeof b, string]> = [
      ['name', 'name'],
      ['post', 'post'],
      ['workLocation', 'work_location'],
      ['status', 'status'],
      ['channel', 'channel'],
      ['link', 'link'],
      ['mark', 'mark'],
      ['resumeId', 'resume_id'],
    ]
    const fields: string[] = []
    const vals: Array<string | number | null> = []
    for (const [k, col] of mapping) {
      const val = b[k]
      if (val !== undefined) {
        fields.push(`${col}=?`)
        vals.push(val === '' && k === 'resumeId' ? null : (val as string | null))
      }
    }
    const ts = now()
    fields.push('updated_at=?')
    vals.push(ts, pid, c.get('userId'))

    const stmts: D1PreparedStatement[] = [
      c.env.DB.prepare(`UPDATE job_progress SET ${fields.join(',')} WHERE id=? AND user_id=?`).bind(...vals),
    ]
    if (b.status && b.status !== cur.status) {
      stmts.push(
        c.env.DB.prepare('INSERT INTO job_progress_events (progress_id, status, time) VALUES (?,?,?)').bind(pid, b.status, ts),
      )
    }
    await execBatch(c.env.DB, stmts)
    return c.json({ ok: true })
  })

  app.delete('/progress/:id', async c => {
    const res = await c.env.DB.prepare('DELETE FROM job_progress WHERE id=? AND user_id=?')
      .bind(c.req.param('id'), c.get('userId'))
      .run()
    if ((res.meta?.changes ?? 0) === 0) return notFound(c, '投递记录不存在')
    return c.json({ ok: true })
  })

  app.post('/posts/:id/comments', async c => {
    const { content } = CommentCreateSchema.parse(await c.req.json())
    const p = c.get('principal')
    await c.env.DB.prepare(
      'INSERT INTO post_comments (id, post_id, user_id, author_name, content, created_at) VALUES (?,?,?,?,?,?)',
    )
      .bind(uid(), c.req.param('id'), p.userId, p.name || p.email.split('@')[0], content, now())
      .run()
    return c.json({ ok: true }, 201)
  })

  app.post('/posts/:id/like', async c => {
    const pid = c.req.param('id')
    const uidVal = c.get('userId')
    const ex = await c.env.DB.prepare("SELECT user_id FROM post_reactions WHERE user_id=? AND post_id=? AND kind='like'")
      .bind(uidVal, pid)
      .first<{ user_id: string }>()
    if (ex) {
      await c.env.DB.prepare("DELETE FROM post_reactions WHERE user_id=? AND post_id=? AND kind='like'")
        .bind(uidVal, pid)
        .run()
      return c.json({ liked: false })
    }
    await c.env.DB.prepare("INSERT OR IGNORE INTO post_reactions (user_id, post_id, kind, created_at) VALUES (?,?,'like',?)")
      .bind(uidVal, pid, now())
      .run()
    return c.json({ liked: true })
  })

  app.post('/mianjing', async c => {
    const b = MianjingCreateSchema.parse(await c.req.json())
    await c.env.DB.prepare(
      `INSERT INTO mianjing_entries (id, user_id, title, company_name, grade, batch, round, result, school, major, anonymous, content_md, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
      .bind(
        uid(),
        c.get('userId'),
        b.title,
        b.companyName,
        b.grade,
        b.batch,
        b.round,
        b.result,
        b.school,
        b.major,
        b.anonymous ? 1 : 0,
        b.contentMd,
        now(),
      )
      .run()
    return c.json({ ok: true }, 201)
  })
}
