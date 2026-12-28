// 投递记录单一服务层：统一服务 REST API (/api/progress*)、MCP v3 (progress_*) 与网页云端 AI Agent，遵循 docs/standards/06-mcp-parity.md
import { PROGRESS_STAGES } from '../../shared/schemas'
import type { ProgressEvent, ProgressRecord, ProgressStage } from '../../shared/types'
import { execBatch, now, uid } from './_ctx'

export class ProgressServiceError extends Error {
  readonly code: 'validation_error' | 'not_found'
  readonly status: 400 | 404
  constructor(code: 'validation_error' | 'not_found', message: string, status: 400 | 404 = 400) {
    super(message)
    this.code = code
    this.status = status
  }
}

export interface ProgressRecordWithMeta extends ProgressRecord {
  resumeTitle?: string
}

export interface ProgressFunnelSummary {
  total: number
  interviewing: number
  offer: number
  closed: number
  byStage: Record<ProgressStage, number>
}

export interface ProgressListFilter {
  query?: string
  status?: string
  resumeId?: string
  limit?: number
}

export interface ProgressLogInput {
  name: string
  post: string
  status?: string
  workLocation?: string
  channel?: string
  link?: string
  mark?: string
  appendMark?: boolean
  resumeId?: string | null
  upsertByCompanyRole?: boolean
}

export interface ProgressUpdateInput {
  name?: string
  post?: string
  workLocation?: string
  status?: string
  channel?: string
  link?: string
  mark?: string
  appendMark?: boolean
  resumeId?: string | null
}

const STAGE_SET = new Set<string>(PROGRESS_STAGES)

/** 将中英文/学术常见阶段别名无损归一化为标准 8 阶段，方便外部多语种 Agent 与邮件解析器稳定调用 */
export function normalizeProgressStage(raw?: string | null, fallback: ProgressStage = '已投递'): ProgressStage {
  const s = String(raw ?? '').trim()
  if (!s) return fallback
  if (STAGE_SET.has(s)) return s as ProgressStage
  const low = s.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ')
  if (/^(offer|admitted|admission|accepted|录用|发\s*offer|意向书|录用通知)/.test(low)) return 'Offer'
  if (/^(closed|rejected|reject|declined|withdrawn|failed|淘汰|拒信|已拒|挂|结束|终止|放弃)/.test(low)) {
    return '流程终止'
  }
  if (/^(round\s*3|third|final|hr|funding|终面|三面|总监面|vp面|委员会终面)/.test(low)) return '三面'
  if (/^(round\s*2|second|onsite|panel|committee|二面|复试|复面|委员会面试)/.test(low)) return '二面'
  if (/^(round\s*1|first|phone|pi|interview|tech\s*screen|一面|初面|电话面|技术面|导师面|pi\s*面试)/.test(low)) {
    return '一面'
  }
  if (/^(oa|online\s*(?:test|assessment|exam)|take\s*home|test|assessment|coding|exam|assignment|笔试|测评|机试|科研测试)/.test(low)) return '笔试'
  if (/^(screen|screening|review|under\s*review|shortlist|筛选|初筛|材料初审|简历筛选|审核)/.test(low)) {
    return '筛选中'
  }
  if (/^(applied|apply|submitted|outreach|sent|套磁|网申|已投|投递)/.test(low)) return '已投递'
  return fallback
}

export function sanitizeProgressLink(raw?: string | null): string {
  const s = String(raw ?? '').trim().slice(0, 500)
  if (!s) return ''
  return /^https?:\/\//i.test(s) ? s : ''
}

function mergeMark(existing: string, incoming: string, append: boolean): string {
  const inc = incoming.trim()
  if (!inc) return existing
  if (!append || !existing.trim()) return inc.slice(0, 1_000)
  if (existing.includes(inc)) return existing.slice(0, 1_000)
  return `${existing.trim()}\n${inc}`.slice(0, 1_000)
}

async function resolveOwnedResumeId(
  db: D1Database,
  userId: string,
  resumeId: string | null | undefined,
): Promise<string | null | undefined> {
  if (resumeId === undefined) return undefined
  const trimmed = resumeId === null ? '' : String(resumeId).trim()
  if (!trimmed) return null
  const row = await db
    .prepare('SELECT id FROM resume WHERE id=? AND user_id=?')
    .bind(trimmed, userId)
    .first<{ id: string }>()
  if (!row) {
    throw new ProgressServiceError('not_found', '关联的云端简历不存在或不属于当前账号', 404)
  }
  return row.id
}

async function loadResumeTitleMap(db: D1Database, userId: string): Promise<Map<string, string>> {
  const res = await db
    .prepare('SELECT id, title, template_id AS templateId FROM resume WHERE user_id=?')
    .bind(userId)
    .all<{ id: string; title: string; templateId: string }>()
  const map = new Map<string, string>()
  for (const r of res.results ?? []) {
    map.set(r.id, r.title || r.templateId || r.id)
  }
  return map
}

export function buildProgressSummary(records: ReadonlyArray<Pick<ProgressRecord, 'status'>>): ProgressFunnelSummary {
  const byStage = {} as Record<ProgressStage, number>
  for (const st of PROGRESS_STAGES) byStage[st] = 0
  for (const rec of records) {
    const st = normalizeProgressStage(rec.status)
    byStage[st] = (byStage[st] ?? 0) + 1
  }
  return {
    total: records.length,
    interviewing: byStage['笔试'] + byStage['一面'] + byStage['二面'] + byStage['三面'],
    offer: byStage['Offer'],
    closed: byStage['流程终止'],
    byStage,
  }
}

export async function listProgress(
  db: D1Database,
  userId: string,
  filter: ProgressListFilter = {},
): Promise<{ items: ProgressRecordWithMeta[]; summary: ProgressFunnelSummary }> {
  const r = await db
    .prepare(
      `SELECT id, name, post, work_location AS workLocation, status, channel, link, mark, resume_id AS resumeId, updated_at AS updatedAt
       FROM job_progress WHERE user_id=? ORDER BY updated_at DESC`,
    )
    .bind(userId)
    .all<ProgressRecord>()
  const all = r.results ?? []
  const summary = buildProgressSummary(all)

  const kw = String(filter.query ?? '').trim().toLowerCase()
  const statusFilter = filter.status?.trim() ? normalizeProgressStage(filter.status) : ''
  const resumeFilter = String(filter.resumeId ?? '').trim()
  const limit = Math.min(200, Math.max(1, filter.limit ?? 100))

  const filtered = all
    .filter(item => {
      if (statusFilter && item.status !== statusFilter) return false
      if (resumeFilter && item.resumeId !== resumeFilter) return false
      if (!kw) return true
      return [item.name, item.post, item.workLocation, item.channel, item.mark].some(v =>
        String(v || '')
          .toLowerCase()
          .includes(kw),
      )
    })
    .slice(0, limit)

  const hasLinked = filtered.some(x => Boolean(x.resumeId))
  const titleMap = hasLinked ? await loadResumeTitleMap(db, userId) : null
  const items: ProgressRecordWithMeta[] = filtered.map(item => ({
    ...item,
    ...(item.resumeId && titleMap?.has(item.resumeId) ? { resumeTitle: titleMap.get(item.resumeId) } : {}),
  }))

  return { items, summary }
}

export async function listProgressEvents(
  db: D1Database,
  userId: string,
  progressId: string,
): Promise<ProgressEvent[] | null> {
  const owner = await db
    .prepare('SELECT id FROM job_progress WHERE id=? AND user_id=?')
    .bind(progressId, userId)
    .first<{ id: string }>()
  if (!owner) return null
  const r = await db
    .prepare('SELECT id, status, time FROM job_progress_events WHERE progress_id=? ORDER BY time DESC LIMIT 50')
    .bind(progressId)
    .all<ProgressEvent>()
  return r.results ?? []
}

export async function getProgressDetail(
  db: D1Database,
  userId: string,
  progressId: string,
): Promise<{ record: ProgressRecordWithMeta; events: ProgressEvent[] } | null> {
  const row = await db
    .prepare(
      `SELECT id, name, post, work_location AS workLocation, status, channel, link, mark, resume_id AS resumeId, updated_at AS updatedAt
       FROM job_progress WHERE id=? AND user_id=?`,
    )
    .bind(progressId, userId)
    .first<ProgressRecord>()
  if (!row) return null
  const evs = await db
    .prepare('SELECT id, status, time FROM job_progress_events WHERE progress_id=? ORDER BY time DESC LIMIT 50')
    .bind(progressId)
    .all<ProgressEvent>()
  let resumeTitle: string | undefined
  if (row.resumeId) {
    const r = await db
      .prepare('SELECT title, template_id AS templateId FROM resume WHERE id=? AND user_id=?')
      .bind(row.resumeId, userId)
      .first<{ title: string; templateId: string }>()
    if (r) resumeTitle = r.title || r.templateId || row.resumeId
  }
  return {
    record: { ...row, ...(resumeTitle ? { resumeTitle } : {}) },
    events: evs.results ?? [],
  }
}

export async function logOrUpsertProgress(
  db: D1Database,
  userId: string,
  input: ProgressLogInput,
): Promise<{ action: 'created' | 'updated'; record: ProgressRecord; statusChanged: boolean }> {
  const name = String(input.name ?? '').trim().slice(0, 120)
  const post = String(input.post ?? '').trim().slice(0, 120)
  if (!name && !post) {
    throw new ProgressServiceError('validation_error', '请至少填写公司/院校名称或岗位/项目名称', 400)
  }
  const status = normalizeProgressStage(input.status, '已投递')
  const workLocation = String(input.workLocation ?? '').trim().slice(0, 80)
  const channel = String(input.channel ?? '').trim().slice(0, 80)
  const link = sanitizeProgressLink(input.link)
  const mark = String(input.mark ?? '').trim().slice(0, 1_000)
  const verifiedResumeId = await resolveOwnedResumeId(db, userId, input.resumeId)
  const ts = now()

  // 智能去重推进：外部 Agent 读到面试/笔试/Offer 通知时，自动更新同公司+同岗位已有记录
  if (input.upsertByCompanyRole && name && post) {
    const existingList = await db
      .prepare(
        `SELECT id, name, post, work_location AS workLocation, status, channel, link, mark, resume_id AS resumeId, updated_at AS updatedAt
         FROM job_progress WHERE user_id=? ORDER BY updated_at DESC`,
      )
      .bind(userId)
      .all<ProgressRecord>()
    const normName = name.toLowerCase()
    const normPost = post.toLowerCase()
    const match = (existingList.results ?? []).find(
      row => row.name.trim().toLowerCase() === normName && row.post.trim().toLowerCase() === normPost,
    )
    if (match) {
      const nextLocation = workLocation || match.workLocation
      const nextChannel = channel || match.channel
      const nextLink = link || match.link
      const nextMark = mark ? mergeMark(match.mark || '', mark, input.appendMark !== false) : match.mark
      const nextResumeId = verifiedResumeId !== undefined ? verifiedResumeId : match.resumeId
      const statusChanged = status !== match.status
      const stmts: D1PreparedStatement[] = [
        db
          .prepare(
            'UPDATE job_progress SET work_location=?, status=?, channel=?, link=?, mark=?, resume_id=?, updated_at=? WHERE id=? AND user_id=?',
          )
          .bind(nextLocation, status, nextChannel, nextLink, nextMark, nextResumeId ?? null, ts, match.id, userId),
      ]
      if (statusChanged) {
        stmts.push(
          db.prepare('INSERT INTO job_progress_events (progress_id, status, time) VALUES (?,?,?)').bind(match.id, status, ts),
        )
      }
      await execBatch(db, stmts)
      return {
        action: 'updated',
        statusChanged,
        record: {
          id: match.id,
          name: match.name,
          post: match.post,
          workLocation: nextLocation,
          status,
          channel: nextChannel,
          link: nextLink,
          mark: nextMark,
          resumeId: nextResumeId ?? null,
          updatedAt: ts,
        },
      }
    }
  }

  const id = uid()
  await execBatch(db, [
    db
      .prepare(
        'INSERT INTO job_progress (id, user_id, name, post, work_location, status, channel, link, mark, resume_id, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
      )
      .bind(id, userId, name, post, workLocation, status, channel, link, mark, verifiedResumeId ?? null, ts, ts),
    db.prepare('INSERT INTO job_progress_events (progress_id, status, time) VALUES (?,?,?)').bind(id, status, ts),
  ])

  return {
    action: 'created',
    statusChanged: true,
    record: {
      id,
      name,
      post,
      workLocation,
      status,
      channel,
      link,
      mark,
      resumeId: verifiedResumeId ?? null,
      updatedAt: ts,
    },
  }
}

export async function updateProgressRecord(
  db: D1Database,
  userId: string,
  progressId: string,
  patch: ProgressUpdateInput,
): Promise<{ record: ProgressRecord; statusChanged: boolean } | null> {
  const cur = await db
    .prepare(
      `SELECT id, name, post, work_location AS workLocation, status, channel, link, mark, resume_id AS resumeId, updated_at AS updatedAt
       FROM job_progress WHERE id=? AND user_id=?`,
    )
    .bind(progressId, userId)
    .first<ProgressRecord>()
  if (!cur) return null

  const verifiedResumeId = await resolveOwnedResumeId(db, userId, patch.resumeId)
  const nextName = patch.name !== undefined ? String(patch.name).trim().slice(0, 120) : cur.name
  const nextPost = patch.post !== undefined ? String(patch.post).trim().slice(0, 120) : cur.post
  const nextLocation = patch.workLocation !== undefined ? String(patch.workLocation).trim().slice(0, 80) : cur.workLocation
  const nextStatus = patch.status !== undefined ? normalizeProgressStage(patch.status, cur.status as ProgressStage) : (cur.status as ProgressStage)
  const nextChannel = patch.channel !== undefined ? String(patch.channel).trim().slice(0, 80) : cur.channel
  const nextLink = patch.link !== undefined ? sanitizeProgressLink(patch.link) : cur.link
  const nextMark =
    patch.mark !== undefined
      ? patch.appendMark
        ? mergeMark(cur.mark || '', String(patch.mark), true)
        : String(patch.mark).trim().slice(0, 1_000)
      : cur.mark
  const nextResumeId = verifiedResumeId !== undefined ? verifiedResumeId : cur.resumeId
  const ts = now()
  const statusChanged = nextStatus !== cur.status

  const stmts: D1PreparedStatement[] = [
    db
      .prepare(
        'UPDATE job_progress SET name=?, post=?, work_location=?, status=?, channel=?, link=?, mark=?, resume_id=?, updated_at=? WHERE id=? AND user_id=?',
      )
      .bind(nextName, nextPost, nextLocation, nextStatus, nextChannel, nextLink, nextMark, nextResumeId ?? null, ts, progressId, userId),
  ]
  if (statusChanged) {
    stmts.push(
      db.prepare('INSERT INTO job_progress_events (progress_id, status, time) VALUES (?,?,?)').bind(progressId, nextStatus, ts),
    )
  }
  await execBatch(db, stmts)

  return {
    statusChanged,
    record: {
      id: cur.id,
      name: nextName,
      post: nextPost,
      workLocation: nextLocation,
      status: nextStatus,
      channel: nextChannel,
      link: nextLink,
      mark: nextMark,
      resumeId: nextResumeId ?? null,
      updatedAt: ts,
    },
  }
}

export async function deleteProgressRecord(db: D1Database, userId: string, progressId: string): Promise<boolean> {
  const owner = await db
    .prepare('SELECT id FROM job_progress WHERE id=? AND user_id=?')
    .bind(progressId, userId)
    .first<{ id: string }>()
  if (!owner) return false
  await execBatch(db, [
    db.prepare('DELETE FROM job_progress_events WHERE progress_id=?').bind(progressId),
    db.prepare('DELETE FROM job_progress WHERE id=? AND user_id=?').bind(progressId, userId),
  ])
  return true
}
