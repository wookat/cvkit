// 个人工作区路由：收藏、投递进度看板（camelCase + 去重时间线 + 诚实 404）、社区发帖/互动/面经/举报（100% Zod + 统一风控）
import { Hono } from 'hono'
import { checkCommunityContentPolicy } from '../../../shared/communityPolicy'
import { getExperienceGuideBySlug } from '../../../shared/experienceGuides'
import {
  CommentCreateSchema,
  FavoriteSetSchema,
  MianjingCreateSchema,
  PostCreateSchema,
  PostPatchSchema,
  ProgressCreateSchema,
  ProgressPatchSchema,
  ReportCreateSchema,
} from '../../../shared/schemas'
import type { CommunityPostType, ProgressEvent, ProgressRecord } from '../../../shared/types'
import { canWriteAdmin } from '../../_auth'
import { TPL_SET } from '../../_catalog'
import { execBatch, forbidden, notFound, now, rateLimit, rl429, safeWaitUntil, uid, type ApiEnv } from '../_ctx'
import { problem } from '../_errors'
import { recordOfficialTemplateFavorite } from '../_templateStats'

const POST_TYPE_CATEGORY: Record<CommunityPostType, string> = {
  critique: '简历求诊',
  rewrite: '改写复盘',
  experience: '求职经验',
  discussion: '讨论交流',
}

function summarizeMd(md: string, maxLen = 140): string {
  const plain = md
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[`*_~>#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return plain.length > maxLen ? `${plain.slice(0, maxLen).trimEnd()}…` : plain
}

async function verifySharedOwnedResume(db: D1Database, userId: string, resumeId: string): Promise<string | null> {
  const row = await db
    .prepare('SELECT id FROM resume WHERE id=? AND user_id=?')
    .bind(resumeId, userId)
    .first<{ id: string }>()
  if (!row) return '仅支持挂载你自己账号下的公开简历'
  const shared = await db
    .prepare("SELECT value_md FROM resume_extra WHERE resume_id=? AND field_key='share_on' AND value_md='1'")
    .bind(resumeId)
    .first<{ value_md: string }>()
  if (!shared) return '所选简历尚未开启公开分享，请先在编辑器打开公开分享并注意隐私脱敏'
  return null
}

async function verifyEngagementTargetExists(db: D1Database, targetId: string): Promise<boolean> {
  if (targetId.startsWith('guide:')) {
    return Boolean(getExperienceGuideBySlug(targetId.slice(6)))
  }
  if (targetId.startsWith('mj:')) {
    const mjId = targetId.slice(3)
    const row = await db
      .prepare("SELECT id FROM mianjing_entries WHERE id=? AND deleted=0 AND status='published'")
      .bind(mjId)
      .first<{ id: string }>()
    return Boolean(row)
  }
  const row = await db
    .prepare("SELECT _id FROM posts WHERE _id=? AND deleted=0 AND status='published'")
    .bind(targetId)
    .first<{ _id: string }>()
  return Boolean(row)
}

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

  app.post('/posts', async c => {
    if (!(await rateLimit(c, 'community:post', 10, 600))) return rl429(c)
    const b = PostCreateSchema.parse(await c.req.json())
    const policy = checkCommunityContentPolicy(`${b.title}\n${b.tags}\n${b.contentMd}`)
    if (!policy.ok) return problem(c, 400, 'validation_error', policy.reason || '内容包含违规信息')

    const userId = c.get('userId')
    const resumeId = b.resumeId ? b.resumeId.trim() : null
    if (resumeId) {
      const err = await verifySharedOwnedResume(c.env.DB, userId, resumeId)
      if (err) return problem(c, 400, 'validation_error', err)
    }
    const templateId = b.templateId ? b.templateId.trim().replace(/^cv-/, '') : null
    if (templateId && !TPL_SET.has(templateId)) {
      return problem(c, 400, 'validation_error', '关联的官方模板不存在')
    }

    const p = c.get('principal')
    const id = uid()
    const ts = now()
    const author = p.name || p.email.split('@')[0] || 'cvkit 用户'
    const summary = summarizeMd(b.contentMd)
    await c.env.DB.prepare(
      `INSERT INTO posts (_id, user_id, title, post_type, track, category, tags, summary, content_md, author, resume_id, template_id, status, deleted, pinned, view_count, publish_time, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
      .bind(
        id,
        userId,
        b.title,
        b.postType,
        b.track,
        POST_TYPE_CATEGORY[b.postType],
        b.tags,
        summary,
        b.contentMd,
        author,
        resumeId,
        templateId,
        'published',
        0,
        0,
        0,
        ts,
        ts,
        ts,
      )
      .run()
    return c.json({ id }, 201)
  })

  app.patch('/posts/:id', async c => {
    if (!(await rateLimit(c, 'community:post_patch', 20, 600))) return rl429(c)
    const pid = c.req.param('id')
    const cur = await c.env.DB.prepare(
      'SELECT _id AS id, user_id AS userId, title, tags, content_md AS contentMd, resume_id AS resumeId FROM posts WHERE _id=? AND deleted=0',
    )
      .bind(pid)
      .first<{ id: string; userId: string; title: string; tags: string; contentMd: string; resumeId: string | null }>()
    if (!cur) return notFound(c, '帖子不存在')
    const principal = c.get('principal')
    if (cur.userId !== principal.userId && !canWriteAdmin(principal)) {
      return forbidden(c, '仅作者或管理员可编辑此帖')
    }

    const b = PostPatchSchema.parse(await c.req.json())
    const mergedText = `${b.title ?? cur.title}\n${b.tags ?? cur.tags}\n${b.contentMd ?? cur.contentMd}`
    const policy = checkCommunityContentPolicy(mergedText)
    if (!policy.ok) return problem(c, 400, 'validation_error', policy.reason || '内容包含违规信息')

    const sets: string[] = []
    const binds: Array<string | number | null> = []
    if (b.title !== undefined) {
      sets.push('title=?')
      binds.push(b.title)
    }
    if (b.postType !== undefined) {
      sets.push('post_type=?', 'category=?')
      binds.push(b.postType, POST_TYPE_CATEGORY[b.postType])
    }
    if (b.track !== undefined) {
      sets.push('track=?')
      binds.push(b.track)
    }
    if (b.tags !== undefined) {
      sets.push('tags=?')
      binds.push(b.tags)
    }
    if (b.contentMd !== undefined) {
      sets.push('content_md=?', 'summary=?')
      binds.push(b.contentMd, summarizeMd(b.contentMd))
    }
    if (b.resumeId !== undefined) {
      const nextResumeId = b.resumeId ? b.resumeId.trim() : null
      if (nextResumeId) {
        const unchangedByAdmin = canWriteAdmin(principal) && nextResumeId === (cur.resumeId || null)
        if (!unchangedByAdmin) {
          const err = await verifySharedOwnedResume(c.env.DB, principal.userId, nextResumeId)
          if (err) return problem(c, 400, 'validation_error', err)
        }
      }
      sets.push('resume_id=?')
      binds.push(nextResumeId)
    }
    if (b.templateId !== undefined) {
      const nextTplId = b.templateId ? b.templateId.trim().replace(/^cv-/, '') : null
      if (nextTplId && !TPL_SET.has(nextTplId)) {
        return problem(c, 400, 'validation_error', '关联的官方模板不存在')
      }
      sets.push('template_id=?')
      binds.push(nextTplId)
    }
    sets.push('updated_at=?')
    binds.push(now(), pid)
    await c.env.DB.prepare(`UPDATE posts SET ${sets.join(',')} WHERE _id=?`)
      .bind(...binds)
      .run()
    return c.json({ ok: true })
  })

  app.delete('/posts/:id', async c => {
    const pid = c.req.param('id')
    const cur = await c.env.DB.prepare('SELECT _id AS id, user_id AS userId FROM posts WHERE _id=? AND deleted=0')
      .bind(pid)
      .first<{ id: string; userId: string }>()
    if (!cur) return notFound(c, '帖子不存在')
    const principal = c.get('principal')
    if (cur.userId !== principal.userId && !canWriteAdmin(principal)) {
      return forbidden(c, '仅作者或管理员可删除此帖')
    }
    await c.env.DB.prepare('UPDATE posts SET deleted=1, updated_at=? WHERE _id=?').bind(now(), pid).run()
    return c.json({ ok: true })
  })

  app.post('/posts/:id/comments', async c => {
    if (!(await rateLimit(c, 'community:comment', 20, 300))) return rl429(c)
    const pid = c.req.param('id')
    if (!(await verifyEngagementTargetExists(c.env.DB, pid))) {
      return notFound(c, '讨论对象不存在')
    }
    const { content } = CommentCreateSchema.parse(await c.req.json())
    const policy = checkCommunityContentPolicy(content)
    if (!policy.ok) return problem(c, 400, 'validation_error', policy.reason || '评论内容包含违规信息')

    const p = c.get('principal')
    const cid = uid()
    await c.env.DB.prepare(
      'INSERT INTO post_comments (id, post_id, user_id, author_name, content, created_at) VALUES (?,?,?,?,?,?)',
    )
      .bind(cid, pid, p.userId, p.name || p.email.split('@')[0] || 'cvkit 用户', content, now())
      .run()
    return c.json({ ok: true, id: cid }, 201)
  })

  app.delete('/comments/:cid', async c => {
    const cid = c.req.param('cid')
    const cur = await c.env.DB.prepare('SELECT id, user_id AS userId FROM post_comments WHERE id=?')
      .bind(cid)
      .first<{ id: string; userId: string }>()
    if (!cur) return notFound(c, '评论不存在')
    const principal = c.get('principal')
    if (cur.userId !== principal.userId && !canWriteAdmin(principal)) {
      return forbidden(c, '仅评论作者或管理员可删除')
    }
    await c.env.DB.prepare('DELETE FROM post_comments WHERE id=?').bind(cid).run()
    return c.json({ ok: true })
  })

  app.post('/posts/:id/like', async c => {
    if (!(await rateLimit(c, 'community:like', 60, 60))) return rl429(c)
    const pid = c.req.param('id')
    if (!(await verifyEngagementTargetExists(c.env.DB, pid))) {
      return notFound(c, '点赞对象不存在')
    }
    const uidVal = c.get('userId')
    const ex = await c.env.DB.prepare("SELECT user_id FROM post_reactions WHERE user_id=? AND post_id=? AND kind='like'")
      .bind(uidVal, pid)
      .first<{ user_id: string }>()
    let liked: boolean
    if (ex) {
      await c.env.DB.prepare("DELETE FROM post_reactions WHERE user_id=? AND post_id=? AND kind='like'")
        .bind(uidVal, pid)
        .run()
      liked = false
    } else {
      await c.env.DB.prepare("INSERT OR IGNORE INTO post_reactions (user_id, post_id, kind, created_at) VALUES (?,?,'like',?)")
        .bind(uidVal, pid, now())
        .run()
      liked = true
    }
    const cnt = await c.env.DB.prepare("SELECT COUNT(*) c FROM post_reactions WHERE post_id=? AND kind='like'")
      .bind(pid)
      .first<{ c?: number }>()
    return c.json({ liked, likes: Number(cnt?.c ?? 0) })
  })

  app.post('/mianjing', async c => {
    if (!(await rateLimit(c, 'community:mianjing', 10, 600))) return rl429(c)
    const b = MianjingCreateSchema.parse(await c.req.json())
    const policy = checkCommunityContentPolicy(
      `${b.title}\n${b.companyName}\n${b.roleName}\n${b.resumeClaim}\n${b.grade}\n${b.batch}\n${b.round}\n${b.result}\n${b.school}\n${b.major}\n${b.contentMd}`,
    )
    if (!policy.ok) return problem(c, 400, 'validation_error', policy.reason || '面经内容包含违规信息')

    const id = uid()
    await c.env.DB.prepare(
      `INSERT INTO mianjing_entries (id, user_id, title, track, role_name, resume_claim, company_name, grade, batch, round, result, school, major, anonymous, content_md, status, deleted, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
      .bind(
        id,
        c.get('userId'),
        b.title,
        b.track || 'tech',
        b.roleName,
        b.resumeClaim,
        b.companyName,
        b.grade,
        b.batch,
        b.round,
        b.result,
        b.school,
        b.major,
        b.anonymous ? 1 : 0,
        b.contentMd,
        'published',
        0,
        now(),
      )
      .run()
    return c.json({ ok: true, id }, 201)
  })

  app.delete('/mianjing/:id', async c => {
    const id = c.req.param('id')
    const cur = await c.env.DB.prepare('SELECT id, user_id AS userId FROM mianjing_entries WHERE id=? AND deleted=0')
      .bind(id)
      .first<{ id: string; userId: string }>()
    if (!cur) return notFound(c, '面经不存在')
    const principal = c.get('principal')
    if (cur.userId !== principal.userId && !canWriteAdmin(principal)) {
      return forbidden(c, '仅作者或管理员可删除该面经')
    }
    await c.env.DB.prepare('UPDATE mianjing_entries SET deleted=1 WHERE id=?').bind(id).run()
    return c.json({ ok: true })
  })

  app.post('/community/report', async c => {
    if (!(await rateLimit(c, 'community:report', 10, 600))) return rl429(c)
    const b = ReportCreateSchema.parse(await c.req.json())
    const reporterId = c.get('userId')
    const dup = await c.env.DB.prepare(
      "SELECT id FROM content_reports WHERE target_type=? AND target_id=? AND reporter_id=? AND status='open'",
    )
      .bind(b.targetType, b.targetId, reporterId)
      .first<{ id: string }>()
    if (dup) {
      return c.json({ ok: true, id: dup.id, duplicate: true }, 200)
    }
    const id = uid()
    await c.env.DB.prepare(
      'INSERT INTO content_reports (id, target_type, target_id, reporter_id, reason, status, created_at) VALUES (?,?,?,?,?,?,?)',
    )
      .bind(id, b.targetType, b.targetId, reporterId, b.reason, 'open', now())
      .run()
    return c.json({ ok: true, id }, 201)
  })
}
