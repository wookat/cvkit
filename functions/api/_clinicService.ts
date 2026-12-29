// 社区 v2 画布 PR 诊所、脱敏快照、站内通知与 Give-to-Get 实盘情报共享服务层
import { anonymizeResumeMarkdown } from '../../shared/masterProfile'
import { DEFAULT_TEMPLATE_ID } from '../../shared/templateCatalogMeta'
import type {
  CommunityOutcomesPayload,
  CommunityTrack,
  CritiqueMeta,
  LiveGuidanceRect,
  ResumeSnapshotDetail,
  ResumeSnapshotSummary,
  SnapshotReviewPin,
  SnapshotReviewTag,
  UserNotificationItem,
} from '../../shared/types'
import { TPL_SET } from '../_catalog'
import { createLiveGuidance } from './_live'

const MONTHLY_ADOPT_REWARD_CREDITS = 3
const MONTHLY_ADOPT_REWARD_CAP = 30
const THIRTY_DAYS_MS = 30 * 24 * 3600 * 1000

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export async function createNotification(
  db: D1Database,
  input: { userId: string; kind: string; title: string; body?: string; linkUrl?: string },
): Promise<string> {
  const id = `ntf_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`
  await db
    .prepare(
      'INSERT INTO user_notifications (id, user_id, kind, title, body, link_url, read_at, created_at) VALUES (?,?,?,?,?,?,NULL,?)',
    )
    .bind(id, input.userId, input.kind, input.title, input.body || '', input.linkUrl || '', Date.now())
    .run()
    .catch(() => {})
  return id
}

export async function listNotifications(db: D1Database, userId: string, limit = 30): Promise<{
  items: UserNotificationItem[]
  unreadCount: number
}> {
  const safeLimit = Math.min(50, Math.max(1, limit))
  const res = await db
    .prepare(
      'SELECT id, kind, title, body, link_url AS linkUrl, read_at AS readAt, created_at AS createdAt FROM user_notifications WHERE user_id=? ORDER BY created_at DESC LIMIT ?',
    )
    .bind(userId, safeLimit)
    .all<UserNotificationItem>()
    .catch(() => ({ results: [] as UserNotificationItem[] }))
  const items = (res.results ?? []).map(r => ({
    ...r,
    readAt: r.readAt ? Number(r.readAt) : null,
    createdAt: Number(r.createdAt ?? 0),
  }))
  const unreadCount = items.filter(x => x.readAt == null).length
  return { items, unreadCount }
}

export async function markNotificationsRead(db: D1Database, userId: string, ids?: string[]): Promise<void> {
  const ts = Date.now()
  if (ids && ids.length > 0) {
    const clean = ids.slice(0, 50)
    const placeholders = clean.map(() => '?').join(',')
    await db
      .prepare(`UPDATE user_notifications SET read_at=? WHERE user_id=? AND id IN (${placeholders}) AND read_at IS NULL`)
      .bind(ts, userId, ...clean)
      .run()
      .catch(() => {})
    return
  }
  await db
    .prepare('UPDATE user_notifications SET read_at=? WHERE user_id=? AND read_at IS NULL')
    .bind(ts, userId)
    .run()
    .catch(() => {})
}

export async function createPublicSnapshot(
  db: D1Database,
  input: {
    userId: string
    resumeId?: string | null
    templateId?: string
    title?: string
    lang?: string
    track?: CommunityTrack
    contentMd?: string
    paperOpts?: Record<string, unknown>
    anonymize?: boolean
    generalizeCompanies?: boolean
    hideAvatar?: boolean
    visibility?: 'unlisted' | 'public'
    expiresInDays?: number | null
    atsSummary?: Record<string, unknown>
    critiqueMeta?: CritiqueMeta
  },
): Promise<{
  id: string
  reviewUrl: string
  templateId: string
  title: string
  contentMd: string
  replacements: string[]
}> {
  let baseTitle = input.title?.trim() || ''
  let baseTemplateId = (input.templateId || '').trim().replace(/^cv-/, '')
  let baseContentMd = input.contentMd || ''
  let basePaperOpts: Record<string, unknown> = input.paperOpts ?? {}

  if (input.resumeId) {
    const row = await db
      .prepare('SELECT id, user_id, title, template_id, content_md FROM resume WHERE id=? AND user_id=?')
      .bind(input.resumeId, input.userId)
      .first<{ id: string; user_id: string; title: string; template_id: string; content_md: string }>()
    if (!row) {
      throw Object.assign(new Error('简历不存在或无权操作'), { status: 404, code: 'not_found' })
    }
    if (!baseTitle) baseTitle = row.title || '脱敏求诊快照'
    if (!baseTemplateId) baseTemplateId = String(row.template_id || '').replace(/^cv-/, '')
    if (!baseContentMd) baseContentMd = row.content_md || ''
    if (!input.paperOpts) {
      const ex = await db
        .prepare("SELECT value_md FROM resume_extra WHERE resume_id=? AND field_key='paper_opts'")
        .bind(input.resumeId)
        .first<{ value_md: string }>()
      if (ex?.value_md) basePaperOpts = safeParseJson(ex.value_md, {})
    }
  }

  if (!baseContentMd.trim()) {
    throw Object.assign(new Error('简历正文为空，无法创建求诊快照'), { status: 400, code: 'validation_error' })
  }

  const safeTpl = TPL_SET.has(baseTemplateId) ? baseTemplateId : DEFAULT_TEMPLATE_ID
  const lang = input.lang || 'zh'
  const shouldAnonymize = input.anonymize !== false
  const anon = shouldAnonymize
    ? anonymizeResumeMarkdown(baseContentMd, {
        locale: lang,
        generalizeCompanies: Boolean(input.generalizeCompanies),
        hideAvatar: input.hideAvatar !== false,
      })
    : { contentMd: baseContentMd, replacements: [] }

  const id = `snap_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`
  const ts = Date.now()
  const expiresAt = input.expiresInDays ? ts + input.expiresInDays * 24 * 3600 * 1000 : null
  const anonymizeMode = !shouldAnonymize ? 'none' : input.generalizeCompanies ? 'company_masked' : 'standard'
  const finalTitle = baseTitle || (lang === 'en' ? 'Anonymized Resume Snapshot' : '脱敏求诊快照')

  await db
    .prepare(
      `INSERT INTO resume_public_snapshots (
        id, resume_id, user_id, template_id, title, lang, track, content_md, paper_opts_json,
        anonymize_mode, visibility, cover_url, ats_summary_json, critique_meta_json, expires_at, created_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
    .bind(
      id,
      input.resumeId ?? null,
      input.userId,
      safeTpl,
      finalTitle,
      lang,
      input.track || 'tech',
      anon.contentMd,
      JSON.stringify(basePaperOpts),
      anonymizeMode,
      input.visibility || 'unlisted',
      '',
      JSON.stringify(input.atsSummary ?? {}),
      JSON.stringify(input.critiqueMeta ?? {}),
      expiresAt,
      ts,
    )
    .run()

  return {
    id,
    reviewUrl: `/review/${id}`,
    templateId: safeTpl,
    title: finalTitle,
    contentMd: anon.contentMd,
    replacements: anon.replacements,
  }
}

export async function listPublicSnapshots(
  db: D1Database,
  opts: { lang?: string; track?: string; limit?: number } = {},
): Promise<ResumeSnapshotSummary[]> {
  const where = ["s.visibility='public'", '(s.expires_at IS NULL OR s.expires_at > ?)']
  const binds: Array<string | number> = [Date.now()]
  if (opts.lang) {
    where.push('s.lang=?')
    binds.push(opts.lang)
  }
  if (opts.track) {
    where.push('s.track=?')
    binds.push(opts.track)
  }
  binds.push(Math.min(60, Math.max(1, opts.limit ?? 30)))

  const res = await db
    .prepare(
      `SELECT s.id, s.resume_id AS resumeId, s.template_id AS templateId, s.title, s.lang, s.track,
              s.visibility, s.cover_url AS coverUrl, s.ats_summary_json AS atsSummaryJson,
              s.critique_meta_json AS critiqueMetaJson, s.created_at AS createdAt,
              (SELECT COUNT(*) FROM snapshot_review_pins p WHERE p.snapshot_id=s.id) AS pinCount,
              (SELECT COUNT(*) FROM snapshot_review_pins p WHERE p.snapshot_id=s.id AND p.adopted=1) AS adoptedCount
       FROM resume_public_snapshots s
       WHERE ${where.join(' AND ')}
       ORDER BY s.created_at DESC LIMIT ?`,
    )
    .bind(...binds)
    .all<{
      id: string
      resumeId: string | null
      templateId: string
      title: string
      lang: string
      track: string
      visibility: string
      coverUrl: string
      atsSummaryJson: string
      critiqueMetaJson: string
      createdAt: number
      pinCount: number
      adoptedCount: number
    }>()
    .catch(() => ({ results: [] }))

  return (res.results ?? []).map(r => ({
    id: r.id,
    resumeId: r.resumeId,
    templateId: r.templateId,
    title: r.title,
    lang: r.lang || 'zh',
    track: (r.track || 'tech') as CommunityTrack,
    visibility: r.visibility === 'public' ? 'public' : 'unlisted',
    coverUrl: r.coverUrl || '',
    atsSummary: safeParseJson(r.atsSummaryJson, {}),
    critiqueMeta: safeParseJson<CritiqueMeta>(r.critiqueMetaJson, {}),
    pinCount: Number(r.pinCount ?? 0),
    adoptedCount: Number(r.adoptedCount ?? 0),
    createdAt: Number(r.createdAt ?? 0),
  }))
}

export async function getPublicSnapshotDetail(
  db: D1Database,
  snapshotId: string,
  viewerUserId?: string | null,
): Promise<ResumeSnapshotDetail | null> {
  const row = await db
    .prepare(
      `SELECT id, resume_id AS resumeId, user_id AS userId, template_id AS templateId, title, lang, track,
              content_md AS contentMd, paper_opts_json AS paperOptsJson, anonymize_mode AS anonymizeMode,
              visibility, cover_url AS coverUrl, ats_summary_json AS atsSummaryJson,
              critique_meta_json AS critiqueMetaJson, expires_at AS expiresAt, created_at AS createdAt
       FROM resume_public_snapshots WHERE id=?`,
    )
    .bind(snapshotId)
    .first<{
      id: string
      resumeId: string | null
      userId: string
      templateId: string
      title: string
      lang: string
      track: string
      contentMd: string
      paperOptsJson: string
      anonymizeMode: string
      visibility: string
      coverUrl: string
      atsSummaryJson: string
      critiqueMetaJson: string
      expiresAt: number | null
      createdAt: number
    }>()
  if (!row) return null
  if (row.expiresAt && Number(row.expiresAt) < Date.now() && row.userId !== viewerUserId) {
    return null
  }

  const pinsRes = await db
    .prepare(
      `SELECT id, snapshot_id AS snapshotId, post_id AS postId, author_id AS authorId, author_name AS authorName,
              author_role AS authorRole, tag, line_start AS lineStart, line_end AS lineEnd,
              section_title AS sectionTitle, excerpt, rect_json AS rectJson, comment, suggested_md AS suggestedMd,
              upvotes, adopted, adopted_guidance_id AS adoptedGuidanceId, adopted_at AS adoptedAt, created_at AS createdAt
       FROM snapshot_review_pins WHERE snapshot_id=? ORDER BY adopted DESC, upvotes DESC, created_at ASC`,
    )
    .bind(snapshotId)
    .all<{
      id: string
      snapshotId: string
      postId: string | null
      authorId: string
      authorName: string
      authorRole: string
      tag: string
      lineStart: number | null
      lineEnd: number | null
      sectionTitle: string
      excerpt: string
      rectJson: string
      comment: string
      suggestedMd: string
      upvotes: number
      adopted: number
      adoptedGuidanceId: string | null
      adoptedAt: number | null
      createdAt: number
    }>()
    .catch(() => ({ results: [] }))

  const pins: SnapshotReviewPin[] = (pinsRes.results ?? []).map(p => ({
    id: p.id,
    snapshotId: p.snapshotId,
    postId: p.postId,
    authorId: p.authorId,
    authorName: p.authorName || '同行点评者',
    authorRole: p.authorRole === 'verified_mentor' || p.authorRole === 'owner' ? p.authorRole : 'peer',
    tag: (p.tag || 'quantify') as SnapshotReviewTag,
    lineStart: p.lineStart != null ? Number(p.lineStart) : null,
    lineEnd: p.lineEnd != null ? Number(p.lineEnd) : null,
    sectionTitle: p.sectionTitle || '',
    excerpt: p.excerpt || '',
    rect: safeParseJson<LiveGuidanceRect | null>(p.rectJson, null),
    comment: p.comment,
    suggestedMd: p.suggestedMd || '',
    upvotes: Number(p.upvotes ?? 0),
    adopted: Boolean(p.adopted),
    adoptedGuidanceId: p.adoptedGuidanceId ?? null,
    adoptedAt: p.adoptedAt ? Number(p.adoptedAt) : null,
    createdAt: Number(p.createdAt ?? 0),
  }))

  return {
    id: row.id,
    resumeId: row.resumeId,
    templateId: row.templateId,
    title: row.title,
    lang: row.lang || 'zh',
    track: (row.track || 'tech') as CommunityTrack,
    visibility: row.visibility === 'public' ? 'public' : 'unlisted',
    coverUrl: row.coverUrl || '',
    atsSummary: safeParseJson(row.atsSummaryJson, {}),
    critiqueMeta: safeParseJson<CritiqueMeta>(row.critiqueMetaJson, {}),
    contentMd: row.contentMd,
    paperOpts: safeParseJson(row.paperOptsJson, {}),
    anonymizeMode: row.anonymizeMode || 'standard',
    isOwner: Boolean(viewerUserId && viewerUserId === row.userId),
    expiresAt: row.expiresAt ? Number(row.expiresAt) : null,
    pinCount: pins.length,
    adoptedCount: pins.filter(p => p.adopted).length,
    pins,
    createdAt: Number(row.createdAt ?? 0),
  }
}

export async function createSnapshotPin(
  db: D1Database,
  input: {
    snapshotId: string
    postId?: string | null
    authorId: string
    authorName: string
    tag: SnapshotReviewTag
    lineStart?: number | null
    lineEnd?: number | null
    sectionTitle?: string
    excerpt?: string
    rect?: LiveGuidanceRect | null
    comment: string
    suggestedMd?: string
  },
): Promise<SnapshotReviewPin> {
  const snap = await db
    .prepare('SELECT id, user_id AS userId, title FROM resume_public_snapshots WHERE id=?')
    .bind(input.snapshotId)
    .first<{ id: string; userId: string; title: string }>()
  if (!snap) {
    throw Object.assign(new Error('脱敏快照不存在'), { status: 404, code: 'not_found' })
  }
  const id = `pin_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`
  const ts = Date.now()
  const authorRole = snap.userId === input.authorId ? 'owner' : 'peer'

  await db
    .prepare(
      `INSERT INTO snapshot_review_pins (
        id, snapshot_id, post_id, author_id, author_name, author_role, tag, line_start, line_end,
        section_title, excerpt, rect_json, comment, suggested_md, upvotes, adopted, created_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,0,?)`,
    )
    .bind(
      id,
      input.snapshotId,
      input.postId ?? null,
      input.authorId,
      input.authorName,
      authorRole,
      input.tag,
      input.lineStart ?? null,
      input.lineEnd ?? null,
      input.sectionTitle || '',
      input.excerpt || '',
      input.rect ? JSON.stringify(input.rect) : '',
      input.comment,
      input.suggestedMd || '',
      ts,
    )
    .run()

  if (snap.userId !== input.authorId && snap.userId !== 'system_notecv') {
    await createNotification(db, {
      userId: snap.userId,
      kind: 'clinic_pin',
      title: `${input.authorName} 在你的简历画布插了 1 枚红笔批注`,
      body: input.comment.slice(0, 120),
      linkUrl: `/review/${input.snapshotId}`,
    })
  }

  return {
    id,
    snapshotId: input.snapshotId,
    postId: input.postId ?? null,
    authorId: input.authorId,
    authorName: input.authorName,
    authorRole,
    tag: input.tag,
    lineStart: input.lineStart ?? null,
    lineEnd: input.lineEnd ?? null,
    sectionTitle: input.sectionTitle || '',
    excerpt: input.excerpt || '',
    rect: input.rect ?? null,
    comment: input.comment,
    suggestedMd: input.suggestedMd || '',
    upvotes: 0,
    adopted: false,
    adoptedGuidanceId: null,
    adoptedAt: null,
    createdAt: ts,
  }
}

export async function adoptSnapshotPin(
  db: D1Database,
  input: { snapshotId: string; pinId: string; ownerUserId: string },
): Promise<{
  ok: true
  adoptedGuidanceId: string | null
  rewardGranted: boolean
  rewardCredits: number
}> {
  const snap = await db
    .prepare('SELECT id, resume_id AS resumeId, user_id AS userId, title FROM resume_public_snapshots WHERE id=?')
    .bind(input.snapshotId)
    .first<{ id: string; resumeId: string | null; userId: string; title: string }>()
  if (!snap) {
    throw Object.assign(new Error('脱敏快照不存在'), { status: 404, code: 'not_found' })
  }
  if (snap.userId !== input.ownerUserId) {
    throw Object.assign(new Error('仅简历快照所有者可采纳红笔建议'), { status: 403, code: 'forbidden' })
  }

  const pin = await db
    .prepare(
      `SELECT id, author_id AS authorId, author_name AS authorName, tag, line_start AS lineStart, line_end AS lineEnd,
              section_title AS sectionTitle, excerpt, rect_json AS rectJson, comment, suggested_md AS suggestedMd,
              adopted, adopted_guidance_id AS adoptedGuidanceId
       FROM snapshot_review_pins WHERE id=? AND snapshot_id=?`,
    )
    .bind(input.pinId, input.snapshotId)
    .first<{
      id: string
      authorId: string
      authorName: string
      tag: string
      lineStart: number | null
      lineEnd: number | null
      sectionTitle: string
      excerpt: string
      rectJson: string
      comment: string
      suggestedMd: string
      adopted: number
      adoptedGuidanceId: string | null
    }>()
  if (!pin) {
    throw Object.assign(new Error('红笔批注不存在'), { status: 404, code: 'not_found' })
  }
  if (pin.adopted) {
    return { ok: true, adoptedGuidanceId: pin.adoptedGuidanceId, rewardGranted: false, rewardCredits: 0 }
  }

  // 1. Mirror accepted peer PR pin directly into owner's resume_live_guidance so Web Agent & MCP resume_guidance_list pick it up!
  let adoptedGuidanceId: string | null = null
  if (snap.resumeId) {
    const mergedComment = [
      `[社区已采纳红笔 · ${pin.authorName}] ${pin.comment}`,
      pin.suggestedMd ? `建议改写：\n${pin.suggestedMd}` : '',
    ]
      .filter(Boolean)
      .join('\n')
    const created = await createLiveGuidance(db, {
      resumeId: snap.resumeId,
      userId: input.ownerUserId,
      kind: pin.rectJson ? 'region' : 'general',
      rect: safeParseJson<LiveGuidanceRect | null>(pin.rectJson, null),
      lineStart: pin.lineStart,
      lineEnd: pin.lineEnd,
      sectionTitle: pin.sectionTitle || '',
      excerpt: pin.excerpt || '',
      cssHint: `community-pin:${pin.tag}`,
      imageDataUrl: '',
      comment: mergedComment,
    }).catch(() => null)
    adoptedGuidanceId = created?.id ?? null
  }

  const ts = Date.now()
  await db
    .prepare('UPDATE snapshot_review_pins SET adopted=1, adopted_guidance_id=?, adopted_at=? WHERE id=?')
    .bind(adoptedGuidanceId, ts, pin.id)
    .run()

  // 2. Anti-Slop Reward Settlement: ONLY on owner adoption, never self-adoption, strictly capped at 30 credits / 30 days
  let rewardGranted = false
  let rewardCredits = 0
  if (pin.authorId && pin.authorId !== input.ownerUserId && !pin.authorId.startsWith('system_')) {
    const since = ts - THIRTY_DAYS_MS
    const cntRow = await db
      .prepare('SELECT COUNT(*) AS c FROM snapshot_review_pins WHERE author_id=? AND adopted=1 AND adopted_at >= ?')
      .bind(pin.authorId, since)
      .first<{ c?: number }>()
      .catch(() => ({ c: 0 }))
    const adoptedInMonth = Number(cntRow?.c ?? 0)
    if (adoptedInMonth * MONTHLY_ADOPT_REWARD_CREDITS <= MONTHLY_ADOPT_REWARD_CAP) {
      await db
        .prepare('UPDATE user_state SET ai_credits = ai_credits + ?, updated_at=? WHERE user_id=?')
        .bind(MONTHLY_ADOPT_REWARD_CREDITS, ts, pin.authorId)
        .run()
        .catch(() => {})
      rewardGranted = true
      rewardCredits = MONTHLY_ADOPT_REWARD_CREDITS
    }
    await createNotification(db, {
      userId: pin.authorId,
      kind: 'pin_adopted',
      title: rewardGranted
        ? `你的红笔建议已被作者采纳（+${rewardCredits} AI 额度）`
        : '你的红笔建议已被作者采纳',
      body: `「${snap.title}」已采纳你的修改建议并同步至编辑器。`,
      linkUrl: `/review/${input.snapshotId}`,
    })
  }

  return { ok: true, adoptedGuidanceId, rewardGranted, rewardCredits }
}

export async function checkGiveToGetEntitlement(
  db: D1Database,
  userId: string | null | undefined,
  isPro = false,
): Promise<{
  unlocked: boolean
  reason: CommunityOutcomesPayload['unlockReason']
  currentProgress: number
  adoptedPins: number
  mianjingCount: number
}> {
  if (isPro) {
    return { unlocked: true, reason: 'pro', currentProgress: 0, adoptedPins: 0, mianjingCount: 0 }
  }
  if (!userId) {
    return { unlocked: false, reason: 'locked', currentProgress: 0, adoptedPins: 0, mianjingCount: 0 }
  }
  const [progRow, pinRow, mjRow] = await Promise.all([
    db.prepare('SELECT COUNT(*) AS c FROM job_progress WHERE user_id=?').bind(userId).first<{ c?: number }>().catch(() => ({ c: 0 })),
    db
      .prepare('SELECT COUNT(*) AS c FROM snapshot_review_pins WHERE author_id=? AND adopted=1')
      .bind(userId)
      .first<{ c?: number }>()
      .catch(() => ({ c: 0 })),
    db
      .prepare('SELECT COUNT(*) AS c FROM mianjing_entries WHERE user_id=? AND deleted=0')
      .bind(userId)
      .first<{ c?: number }>()
      .catch(() => ({ c: 0 })),
  ])
  const currentProgress = Number(progRow?.c ?? 0)
  const adoptedPins = Number(pinRow?.c ?? 0)
  const mianjingCount = Number(mjRow?.c ?? 0)
  if (currentProgress >= 3) {
    return { unlocked: true, reason: 'progress_contributor', currentProgress, adoptedPins, mianjingCount }
  }
  if (adoptedPins >= 1) {
    return { unlocked: true, reason: 'clinic_contributor', currentProgress, adoptedPins, mianjingCount }
  }
  if (mianjingCount >= 1) {
    return { unlocked: true, reason: 'mianjing_contributor', currentProgress, adoptedPins, mianjingCount }
  }
  return { unlocked: false, reason: 'locked', currentProgress, adoptedPins, mianjingCount }
}

export async function getCommunityOutcomes(
  db: D1Database,
  userId: string | null | undefined,
  isPro = false,
): Promise<CommunityOutcomesPayload> {
  const ent = await checkGiveToGetEntitlement(db, userId, isPro)
  const stageRes = await db
    .prepare('SELECT status, COUNT(*) AS c FROM job_progress GROUP BY status')
    .all<{ status: string; c: number }>()
    .catch(() => ({ results: [] }))

  const rows = stageRes.results ?? []
  const totalApplications = rows.reduce((acc, r) => acc + Number(r.c ?? 0), 0)
  const sampleSizeSufficient = totalApplications >= 30

  const stageBenchmarks = rows.map(r => ({
    stage: r.status,
    count: Number(r.c ?? 0),
    ratePct: totalApplications > 0 ? Math.round((Number(r.c ?? 0) / totalApplications) * 1000) / 10 : 0,
  }))

  let topTemplates: Array<{ templateId: string; applications: number; interviewRatePct: number }> = []
  if (ent.unlocked) {
    const tplRes = await db
      .prepare(
        `SELECT r.template_id AS templateId,
                COUNT(*) AS apps,
                SUM(CASE WHEN jp.status IN ('笔试','一面','二面','三面','Offer') THEN 1 ELSE 0 END) AS adv
         FROM job_progress jp JOIN resume r ON r.id = jp.resume_id
         GROUP BY r.template_id
         ORDER BY apps DESC LIMIT 10`,
      )
      .all<{ templateId: string; apps: number; adv: number }>()
      .catch(() => ({ results: [] }))
    topTemplates = (tplRes.results ?? []).map(t => ({
      templateId: String(t.templateId || '').replace(/^cv-/, ''),
      applications: Number(t.apps ?? 0),
      interviewRatePct: Number(t.apps ?? 0) > 0 ? Math.round((Number(t.adv ?? 0) / Number(t.apps ?? 0)) * 1000) / 10 : 0,
    }))
  }

  return {
    unlocked: ent.unlocked,
    unlockReason: ent.reason,
    requirements: {
      progressNeeded: 3,
      currentProgress: ent.currentProgress,
      adoptedPins: ent.adoptedPins,
      mianjingCount: ent.mianjingCount,
    },
    totalApplications,
    sampleSizeSufficient,
    stageBenchmarks,
    topTemplates,
  }
}
