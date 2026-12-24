// Agent-Native 实时活动流、版本快照、稳定 24h 只读观摩令牌与轻量轮询状态（REST 与 MCP 单一事实源）
import { migrateLegacyCodeCvMd } from '../../shared/cvmdMigrate'
import type { ResumeActivityItem, ResumeLivePayload } from '../../shared/types'
import { sanitizePhotoDataUrl } from '../_paper'
import type { PaperOptions } from '../../web/src/features/resume/renderContract'
import { execBatch, now, parsePaperOptsJson, uid, type Bindings } from './_ctx'

export const LIVE_WATCH_TTL_SEC = 86_400
const WATCH_TOKEN_RE = /^lwt_[0-9a-f]{48}$/
const MAX_ACTIVITY_PER_RESUME = 50
const MAX_CHANGED_LINES = 24

function toHex(buf: Uint8Array): string {
  return [...buf].map(b => b.toString(16).padStart(2, '0')).join('')
}

/** 计算 nextMd 相对 prevMd 的变动行号（0-based，上限 24 行，用于画布蓝光脉冲定位） */
export function computeChangedLines(prevMd: string, nextMd: string): number[] {
  if (prevMd === nextMd) return []
  const oldLines = prevMd ? prevMd.split('\n') : []
  const newLines = nextMd ? nextMd.split('\n') : []
  const changed: number[] = []
  const maxLen = newLines.length
  for (let i = 0; i < maxLen && changed.length < MAX_CHANGED_LINES; i++) {
    if (oldLines[i] !== newLines[i] && newLines[i].trim() !== '') {
      changed.push(i)
    }
  }
  return changed
}

/** 写入历史版本快照并裁剪至最新 30 条（REST 与 MCP 共用） */
export async function snapshotResumeVersion(
  d1: D1Database,
  resumeId: string,
  prevContentMd: string,
): Promise<void> {
  if (!prevContentMd) return
  await execBatch(d1, [
    d1
      .prepare('INSERT INTO resume_version(id,resume_id,content_md,created_at) VALUES(?,?,?,?)')
      .bind(uid(), resumeId, prevContentMd, now()),
    d1
      .prepare(
        `DELETE FROM resume_version WHERE resume_id=? AND id NOT IN
         (SELECT id FROM resume_version WHERE resume_id=? ORDER BY created_at DESC LIMIT 30)`,
      )
      .bind(resumeId, resumeId),
  ])
}

/** 记录单步简历操作轨迹并裁剪至最新 50 条 */
export async function recordResumeActivity(
  d1: D1Database,
  input: {
    resumeId: string
    actor: 'agent' | 'user'
    action: string
    summary: string
    changedLines?: number[]
  },
): Promise<void> {
  const cleanLines = (input.changedLines ?? [])
    .filter(n => Number.isInteger(n) && n >= 0)
    .slice(0, MAX_CHANGED_LINES)
  const safeSummary = String(input.summary || '').slice(0, 180)
  const ts = now()
  try {
    await execBatch(d1, [
      d1
        .prepare(
          'INSERT INTO resume_activity (resume_id, actor, action, summary, changed_lines_json, created_at) VALUES (?,?,?,?,?,?)',
        )
        .bind(input.resumeId, input.actor, input.action, safeSummary, JSON.stringify(cleanLines), ts),
      d1
        .prepare(
          `DELETE FROM resume_activity WHERE resume_id=? AND id NOT IN
           (SELECT id FROM resume_activity WHERE resume_id=? ORDER BY id DESC LIMIT ?)`,
        )
        .bind(input.resumeId, input.resumeId, MAX_ACTIVITY_PER_RESUME),
    ])
  } catch {
    // 兼容未执行 0025 迁移的环境或测试桩，不阻断主写路径
  }
}

/** 为同一份简历获取或签发稳定 24 小时只读观摩令牌 */
export async function getOrCreateLiveWatchToken(
  kv: KVNamespace,
  resumeId: string,
  userId: string,
): Promise<string> {
  const refKey = `livewatch_ref:${resumeId}`
  try {
    const existing = await kv.get(refKey)
    if (existing && WATCH_TOKEN_RE.test(existing)) {
      const payloadRaw = await kv.get(`livewatch:${existing}`)
      if (payloadRaw) {
        const parsed = JSON.parse(payloadRaw) as { resumeId?: string; userId?: string }
        if (parsed.resumeId === resumeId && parsed.userId === userId) {
          return existing
        }
      }
    }
  } catch {
    // fallback to fresh token
  }
  const token = `lwt_${toHex(crypto.getRandomValues(new Uint8Array(24)))}`
  const payload = JSON.stringify({ resumeId, userId })
  await Promise.all([
    kv.put(`livewatch:${token}`, payload, { expirationTtl: LIVE_WATCH_TTL_SEC }),
    kv.put(refKey, token, { expirationTtl: LIVE_WATCH_TTL_SEC }),
  ])
  return token
}

export async function verifyLiveWatchToken(
  kv: KVNamespace,
  token: string | null | undefined,
  resumeId: string,
): Promise<boolean> {
  if (!token || !WATCH_TOKEN_RE.test(token)) return false
  try {
    const raw = await kv.get(`livewatch:${token}`)
    if (!raw) return false
    const parsed = JSON.parse(raw) as { resumeId?: string }
    return parsed.resumeId === resumeId
  } catch {
    return false
  }
}

export function buildResumeLinks(
  origin: string,
  resumeId: string,
  watchToken: string,
  shared = false,
): { editorUrl: string; liveWatchUrl: string; shareUrl?: string } {
  const encId = encodeURIComponent(resumeId)
  return {
    editorUrl: `${origin}/editor?r=${encId}`,
    liveWatchUrl: `${origin}/live/${encId}?t=${watchToken}`,
    ...(shared ? { shareUrl: `${origin}/r/${encId}` } : {}),
  }
}

interface ExtraRow {
  field_key: string
  value_md: string
}

export async function loadResumeExtras(
  d1: D1Database,
  resumeId: string,
): Promise<{ opts: PaperOptions; photo: string; shared: boolean; raw: Record<string, string> }> {
  const res = await d1
    .prepare('SELECT field_key, value_md FROM resume_extra WHERE resume_id = ?')
    .bind(resumeId)
    .all<ExtraRow>()
  const raw: Record<string, string> = {}
  for (const row of res.results ?? []) {
    raw[row.field_key] = row.value_md
  }
  return {
    opts: parsePaperOptsJson(raw.paper_opts),
    photo: sanitizePhotoDataUrl(raw.photo),
    shared: raw.share_on === '1',
    raw,
  }
}

export async function upsertResumeExtra(
  d1: D1Database,
  resumeId: string,
  fieldKey: 'photo' | 'paper_opts' | 'share_on',
  valueMd: string,
): Promise<void> {
  await execBatch(d1, [
    d1.prepare('DELETE FROM resume_extra WHERE resume_id = ? AND field_key = ?').bind(resumeId, fieldKey),
    d1
      .prepare('INSERT INTO resume_extra (resume_id, field_key, value_md) VALUES (?, ?, ?)')
      .bind(resumeId, fieldKey, valueMd),
  ])
}

export async function deleteResumeExtra(
  d1: D1Database,
  resumeId: string,
  fieldKey: 'photo' | 'paper_opts' | 'share_on',
): Promise<void> {
  await d1
    .prepare('DELETE FROM resume_extra WHERE resume_id = ? AND field_key = ?')
    .bind(resumeId, fieldKey)
    .run()
}

interface ActivityRow {
  id: number
  resume_id: string
  actor: string
  action: string
  summary: string
  changed_lines_json: string
  created_at: number
}

function mapActivityRow(row: ActivityRow): ResumeActivityItem {
  let changedLines: number[] = []
  try {
    const parsed = JSON.parse(row.changed_lines_json || '[]')
    if (Array.isArray(parsed)) {
      changedLines = parsed.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0)
    }
  } catch {
    changedLines = []
  }
  return {
    id: Number(row.id),
    resumeId: row.resume_id,
    actor: row.actor === 'user' ? 'user' : 'agent',
    action: row.action,
    summary: row.summary,
    changedLines,
    createdAt: Number(row.created_at),
  }
}

export async function listResumeActivities(
  d1: D1Database,
  resumeId: string,
  limit = 30,
): Promise<ResumeActivityItem[]> {
  try {
    const res = await d1
      .prepare(
        'SELECT id, resume_id, actor, action, summary, changed_lines_json, created_at FROM resume_activity WHERE resume_id = ? ORDER BY id DESC LIMIT ?',
      )
      .bind(resumeId, limit)
      .all<ActivityRow>()
    return (res.results ?? []).map(mapActivityRow)
  } catch {
    return []
  }
}

interface LiveResumeRow {
  id: string
  user_id: string
  title: string | null
  template_id: string
  content_md: string | null
  target_pages: number | null
  updated_at: number
}

export async function getResumeLiveState(
  env: Pick<Bindings, 'DB'>,
  resumeId: string,
  opts?: { sinceRev?: number; sinceUpdatedAt?: number },
): Promise<{ userId: string; payload: ResumeLivePayload } | null> {
  const row = await env.DB.prepare(
    'SELECT id, user_id, title, template_id, content_md, target_pages, updated_at FROM resume WHERE id = ? LIMIT 1',
  )
    .bind(resumeId)
    .first<LiveResumeRow>()
  if (!row) return null

  let latestRev = 0
  try {
    const top = await env.DB.prepare(
      'SELECT id FROM resume_activity WHERE resume_id = ? ORDER BY id DESC LIMIT 1',
    )
      .bind(resumeId)
      .first<{ id?: number }>()
    latestRev = Number(top?.id ?? 0)
  } catch {
    latestRev = 0
  }

  const updatedAt = Number(row.updated_at ?? 0)
  if (
    opts?.sinceRev !== undefined &&
    opts.sinceRev === latestRev &&
    (opts.sinceUpdatedAt === undefined || opts.sinceUpdatedAt === updatedAt)
  ) {
    return {
      userId: row.user_id,
      payload: { changed: false, rev: latestRev, updatedAt },
    }
  }

  const [extras, activities] = await Promise.all([
    loadResumeExtras(env.DB, resumeId),
    listResumeActivities(env.DB, resumeId, 30),
  ])

  return {
    userId: row.user_id,
    payload: {
      changed: true,
      rev: latestRev,
      updatedAt,
      resume: {
        id: row.id,
        title: row.title ?? '',
        templateId: row.template_id,
        contentMd: migrateLegacyCodeCvMd(row.content_md ?? ''),
        targetPages: row.target_pages ?? null,
        opts: extras.opts as Record<string, unknown>,
        photo: extras.photo,
        shared: extras.shared,
      },
      activities,
    },
  }
}
