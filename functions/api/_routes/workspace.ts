// 个人工作区路由：收藏、投递进度看板（含状态流转事件时间线）、社区互动与面经投稿
import { Hono } from 'hono'
import { now, uid, type ApiEnv } from '../_ctx'

export function registerWorkspaceRoutes(app: Hono<ApiEnv>) {
  // 收藏
  app.get('/favorites', async c => {
    const r = await c.env.DB.prepare('SELECT tpl_id FROM user_favorites WHERE user_id=?').bind(c.get('userId')).all<{ tpl_id: string }>()
    return c.json((r.results ?? []).map(x => x.tpl_id))
  })

  app.put('/favorites', async c => {
    const { tplId, on } = await c.req.json().catch(() => ({})) as any
    if (!tplId) return c.json({ error: 'missing tplId' }, 400)
    if (on) {
      await c.env.DB.prepare('INSERT OR IGNORE INTO user_favorites (user_id, tpl_id, created_at) VALUES (?,?,?)')
        .bind(c.get('userId'), String(tplId), now()).run()
    } else {
      await c.env.DB.prepare('DELETE FROM user_favorites WHERE user_id=? AND tpl_id=?')
        .bind(c.get('userId'), String(tplId)).run()
    }
    return c.json({ ok: true })
  })

  // 投递进度 CRUD + 时间线事件
  app.get('/progress', async c => {
    const r = await c.env.DB.prepare(
      'SELECT id, name, post, work_location AS workLocation, status, channel, link, mark, resume_id AS resumeId, updated_at AS update_time FROM job_progress WHERE user_id=? ORDER BY updated_at DESC',
    ).bind(c.get('userId')).all<any>()
    return c.json(r.results ?? [])
  })

  app.get('/progress/:id/events', async c => {
    const pid = c.req.param('id')
    const owner = await c.env.DB.prepare('SELECT id FROM job_progress WHERE id=? AND user_id=?').bind(pid, c.get('userId')).first()
    if (!owner) return c.json({ error: 'not found' }, 404)
    const r = await c.env.DB.prepare('SELECT id, status, time FROM job_progress_events WHERE progress_id=? ORDER BY time DESC LIMIT 50').bind(pid).all<any>()
    return c.json(r.results ?? [])
  })

  app.post('/progress', async c => {
    const b = await c.req.json().catch(() => ({})) as any
    const id = uid()
    const ts = now()
    await c.env.DB.prepare(
      'INSERT INTO job_progress (id, user_id, name, post, work_location, status, channel, link, mark, resume_id, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
    ).bind(id, c.get('userId'), b.name || '', b.post || '', b.workLocation || '', b.status || '已投递', b.channel || '', b.link || '', b.mark || '', b.resumeId || null, ts, ts).run()
    await c.env.DB.prepare('INSERT INTO job_progress_events (progress_id, status, time) VALUES (?,?,?)')
      .bind(id, b.status || '已投递', ts).run()
    return c.json({ id }, 201)
  })

  app.patch('/progress/:id', async c => {
    const b = await c.req.json().catch(() => ({})) as any
    const pid = c.req.param('id')
    const fields: string[] = []
    const vals: any[] = []
    for (const [k, col] of Object.entries({ name: 'name', post: 'post', workLocation: 'work_location', status: 'status', channel: 'channel', link: 'link', mark: 'mark', resumeId: 'resume_id' })) {
      if (b[k] !== undefined) { fields.push(`${col}=?`); vals.push(b[k]) }
    }
    const ts = now()
    fields.push('updated_at=?')
    vals.push(ts, pid, c.get('userId'))
    const upd = await c.env.DB.prepare(`UPDATE job_progress SET ${fields.join(',')} WHERE id=? AND user_id=?`).bind(...vals).run()
    if ((upd.meta?.changes ?? 0) === 0) return c.json({ error: 'not found' }, 404)
    if (b.status) {
      await c.env.DB.prepare('INSERT INTO job_progress_events (progress_id, status, time) VALUES (?,?,?)').bind(pid, b.status, ts).run()
    }
    return c.json({ ok: true })
  })

  app.delete('/progress/:id', async c => {
    await c.env.DB.prepare('DELETE FROM job_progress WHERE id=? AND user_id=?').bind(c.req.param('id'), c.get('userId')).run()
    return c.json({ ok: true })
  })

  // 社区写接口
  app.post('/posts/:id/comments', async c => {
    const { content } = await c.req.json().catch(() => ({})) as any
    if (!content?.trim()) return c.json({ error: 'empty' }, 400)
    const p = c.get('principal')
    await c.env.DB.prepare('INSERT INTO post_comments (id, post_id, user_id, author_name, content, created_at) VALUES (?,?,?,?,?,?)')
      .bind(uid(), c.req.param('id'), p.userId, p.name || p.email.split('@')[0], content.trim().slice(0, 1000), now()).run()
    return c.json({ ok: true }, 201)
  })

  app.post('/posts/:id/like', async c => {
    const pid = c.req.param('id')
    const uidVal = c.get('userId')
    const ex = await c.env.DB.prepare("SELECT user_id FROM post_reactions WHERE user_id=? AND post_id=? AND kind='like'").bind(uidVal, pid).first()
    if (ex) {
      await c.env.DB.prepare("DELETE FROM post_reactions WHERE user_id=? AND post_id=? AND kind='like'").bind(uidVal, pid).run()
      return c.json({ liked: false })
    }
    await c.env.DB.prepare("INSERT OR IGNORE INTO post_reactions (user_id, post_id, kind, created_at) VALUES (?,?,'like',?)").bind(uidVal, pid, now()).run()
    return c.json({ liked: true })
  })

  app.post('/mianjing', async c => {
    const b = await c.req.json().catch(() => ({})) as any
    if (!String(b.title || '').trim()) return c.json({ error: '请填写标题' }, 400)
    await c.env.DB.prepare(`INSERT INTO mianjing_entries (id, user_id, title, company_name, grade, batch, round, result, school, major, anonymous, content_md, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(uid(), c.get('userId'), b.title || '', b.company_name || '', b.grade || '', b.batch || '', b.round || '', b.result || '', b.school || '', b.major || '', b.anonymous ? 1 : 0, b.content_md || b.content || '', now()).run()
    return c.json({ ok: true }, 201)
  })
}
