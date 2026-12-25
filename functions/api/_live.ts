// Agent-Native 实时协作导演台内核：实时在途状态心跳、每步前后完整快照、智能单步精准撤回、画布框选交互指导与 24h 观摩流
import { migrateLegacyCodeCvMd } from '../../shared/cvmdMigrate'
import { computeSimpleLineDiff } from '../../shared/cvmdPrompt'
import type {
  LiveAgentStatus,
  LiveGuidanceRect,
  LiveStepDiffStats,
  LiveStepState,
  LiveVersionSnapshot,
  ResumeActivityItem,
  ResumeLiveGuidanceItem,
  ResumeLivePayload,
  RevertActivityResult,
} from '../../shared/types'
import { DEFAULT_TEMPLATE_ID } from '../../shared/templateCatalogMeta'
import { TPL_SET } from '../_catalog'
import { sanitizePhotoDataUrl } from '../_paper'
import type { PaperOptions } from '../../web/src/features/resume/renderContract'
import { execBatch, now, parsePaperOptsJson, uid, type Bindings } from './_ctx'

function safeTemplateId(raw: unknown): string {
  const id = String(raw || '').trim()
  return TPL_SET.has(id) ? id : DEFAULT_TEMPLATE_ID
}

export const LIVE_WATCH_TTL_SEC = 86_400
const LIVE_STATUS_TTL_SEC = 90
const WATCH_TOKEN_RE = /^lwt_[0-9a-f]{48}$/
const MAX_ACTIVITY_PER_RESUME = 50
const MAX_CHANGED_LINES = 24
const MAX_GUIDANCE_PER_RESUME = 40
const MAX_SNAPSHOT_MD_LEN = 48_000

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

/** 裁剪每步快照体积（保留 /i/ 短链，剔除超大内联 data: 头像避免膨胀 D1） */
export function compactStepState(state: LiveStepState | null | undefined): LiveStepState | null {
  if (!state) return null
  const photo = state.photo && state.photo.length <= 2048 ? state.photo : undefined
  return {
    contentMd: String(state.contentMd ?? '').slice(0, 100_000),
    templateId: safeTemplateId(state.templateId),
    title: String(state.title ?? '').slice(0, 120),
    targetPages: typeof state.targetPages === 'number' ? state.targetPages : null,
    opts: state.opts && typeof state.opts === 'object' ? state.opts : {},
    ...(photo ? { photo } : {}),
  }
}

const STYLE_LABELS: Readonly<Record<string, string>> = {
  color: '主题色',
  fontSize: '字号',
  lineHeight: '行距',
  fontFamily: '字体',
  marginY: '上下边距',
  marginX: '左右边距',
  paragraphGap: '段间距',
  moduleGap: '模块间距',
  paperSize: '纸张规格',
  atsBlind: 'ATS 无照片',
  justify: '两端对齐',
  customCss: '自定义 CSS',
  elementStyles: '元素微调',
  avatar: '头像样式',
  images: '正文插图/水印',
}

/** 计算单步 Before → After 的行级增删数与样式/属性变化标签 */
export function computeStepDiffStats(
  before: LiveStepState | null | undefined,
  after: LiveStepState | null | undefined,
): LiveStepDiffStats | null {
  if (!before && !after) return null
  const prevMd = before?.contentMd ?? ''
  const nextMd = after?.contentMd ?? ''
  let addedLines = 0
  let removedLines = 0
  if (prevMd !== nextMd) {
    const diff = computeSimpleLineDiff(prevMd, nextMd, 260)
    for (const line of diff) {
      if (line.kind === 'add') addedLines++
      else if (line.kind === 'del') removedLines++
    }
  }

  const styleChanges: string[] = []
  const bOpts = (before?.opts ?? {}) as Record<string, unknown>
  const aOpts = (after?.opts ?? {}) as Record<string, unknown>
  const allKeys = new Set([...Object.keys(bOpts), ...Object.keys(aOpts)])
  for (const key of allKeys) {
    if (key === 'zoom' || key === 'showPages' || key === 'paperView') continue
    if (JSON.stringify(bOpts[key] ?? null) !== JSON.stringify(aOpts[key] ?? null)) {
      const label = STYLE_LABELS[key] ?? key
      if (key === 'fontSize' || key === 'lineHeight' || key === 'color' || key === 'paperSize') {
        styleChanges.push(`${label} ${String(bOpts[key] ?? '默认')}→${String(aOpts[key] ?? '默认')}`)
      } else {
        styleChanges.push(label)
      }
    }
  }
  if ((before?.targetPages ?? null) !== (after?.targetPages ?? null)) {
    styleChanges.push(`目标页数 ${before?.targetPages ?? '自动'}→${after?.targetPages ?? '自动'}`)
  }

  return {
    addedLines,
    removedLines,
    styleChanges: styleChanges.slice(0, 6),
    templateChanged: Boolean(before && after && before.templateId !== after.templateId),
    titleChanged: Boolean(before && after && before.title !== after.title),
  }
}

/** 读取当前简历的完整快照（供变更前/后落档对比与单步撤回） */
export async function captureLiveStepState(
  d1: D1Database,
  resumeId: string,
): Promise<LiveStepState | null> {
  const row = await d1
    .prepare('SELECT title, template_id, content_md, target_pages FROM resume WHERE id = ? LIMIT 1')
    .bind(resumeId)
    .first<{
      title: string | null
      template_id: string
      content_md: string | null
      target_pages: number | null
    }>()
  if (!row) return null
  const extras = await loadResumeExtras(d1, resumeId)
  return compactStepState({
    contentMd: migrateLegacyCodeCvMd(row.content_md ?? ''),
    templateId: row.template_id,
    title: row.title ?? '',
    targetPages: row.target_pages ?? null,
    opts: extras.opts as Record<string, unknown>,
    photo: extras.photo,
  })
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

/** 写入/清除 Agent 正在执行的瞬态状态心跳（KV 90s 自动过期，零 D1 写放大） */
export async function setLiveAgentStatus(
  kv: KVNamespace | undefined,
  resumeId: string,
  status: Omit<LiveAgentStatus, 'startedAt' | 'updatedAt'> & { startedAt?: number } | null,
): Promise<void> {
  if (!kv || !resumeId) return
  const key = `live_status:${resumeId}`
  try {
    if (!status) {
      await kv.delete(key)
      return
    }
    const ts = now()
    const payload: LiveAgentStatus = {
      phase: status.phase,
      tool: String(status.tool || '').slice(0, 60),
      label: String(status.label || '').slice(0, 80),
      ...(status.detail ? { detail: String(status.detail).slice(0, 180) } : {}),
      ...(status.sectionTitle ? { sectionTitle: String(status.sectionTitle).slice(0, 80) } : {}),
      startedAt: status.startedAt ?? ts,
      updatedAt: ts,
    }
    await kv.put(key, JSON.stringify(payload), { expirationTtl: LIVE_STATUS_TTL_SEC })
  } catch {
    // 瞬态心跳失败不阻断主写路径
  }
}

export async function getLiveAgentStatus(
  kv: KVNamespace | undefined,
  resumeId: string,
): Promise<LiveAgentStatus | null> {
  if (!kv || !resumeId) return null
  try {
    const raw = await kv.get(`live_status:${resumeId}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as LiveAgentStatus
    if (!parsed || typeof parsed.label !== 'string') return null
    if (now() - Number(parsed.updatedAt || 0) > LIVE_STATUS_TTL_SEC * 1000) return null
    return parsed
  } catch {
    return null
  }
}

/** 记录单步简历操作轨迹（附带 Before/After 快照用于轨迹回放、视觉对比与单步精准撤回），裁剪至最新 50 条 */
export async function recordResumeActivity(
  d1: D1Database,
  input: {
    resumeId: string
    actor: 'agent' | 'user'
    action: string
    summary: string
    changedLines?: number[]
    beforeState?: LiveStepState | null
    afterState?: LiveStepState | null
  },
): Promise<number | null> {
  const cleanLines = (input.changedLines ?? [])
    .filter(n => Number.isInteger(n) && n >= 0)
    .slice(0, MAX_CHANGED_LINES)
  const safeSummary = String(input.summary || '').slice(0, 180)
  const beforeJson = input.beforeState ? JSON.stringify(compactStepState(input.beforeState)) : ''
  const afterJson = input.afterState ? JSON.stringify(compactStepState(input.afterState)) : ''
  const ts = now()

  try {
    const insertRes = await d1
      .prepare(
        'INSERT INTO resume_activity (resume_id, actor, action, summary, changed_lines_json, before_state_json, after_state_json, created_at) VALUES (?,?,?,?,?,?,?,?)',
      )
      .bind(input.resumeId, input.actor, input.action, safeSummary, JSON.stringify(cleanLines), beforeJson, afterJson, ts)
      .run()

    await d1
      .prepare(
        `DELETE FROM resume_activity WHERE resume_id=? AND id NOT IN
         (SELECT id FROM resume_activity WHERE resume_id=? ORDER BY id DESC LIMIT ?)`,
      )
      .bind(input.resumeId, input.resumeId, MAX_ACTIVITY_PER_RESUME)
      .run()
    const insertedId = Number((insertRes.meta as { last_row_id?: number } | undefined)?.last_row_id ?? 0)
    return insertedId > 0 ? insertedId : null
  } catch {
    // 兜底兼容未执行 0027 迁移的环境或测试桩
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
      // ignore
    }
    return null
  }
}

/** 尝试将单步文本改动 (beforeMd → afterMd) 反向外科手术式剥离出 currentMd，不破坏后续不冲突的修改 */
export function reversePatchTextCherryPick(
  beforeMd: string,
  afterMd: string,
  currentMd: string,
): { ok: true; md: string } | { ok: false } {
  if (beforeMd === afterMd) return { ok: true, md: currentMd }
  if (currentMd === afterMd) return { ok: true, md: beforeMd }

  const diff = computeSimpleLineDiff(beforeMd, afterMd, 280)
  interface Hunk {
    oldLines: string[]
    newLines: string[]
    ctxBefore: string | null
    ctxAfter: string | null
  }
  const hunks: Hunk[] = []
  let i = 0
  while (i < diff.length) {
    if (diff[i].kind === 'same') {
      i++
      continue
    }
    const ctxBefore = i > 0 && diff[i - 1].kind === 'same' ? diff[i - 1].text : null
    const oldLines: string[] = []
    const newLines: string[] = []
    while (i < diff.length && diff[i].kind !== 'same') {
      if (diff[i].kind === 'del') oldLines.push(diff[i].text)
      else if (diff[i].kind === 'add') newLines.push(diff[i].text)
      i++
    }
    const ctxAfter = i < diff.length && diff[i].kind === 'same' ? diff[i].text : null
    hunks.push({ oldLines, newLines, ctxBefore, ctxAfter })
  }

  if (hunks.length === 0) return { ok: true, md: currentMd }
  const working = currentMd ? currentMd.replace(/\r\n?/g, '\n').split('\n') : []

  // 从后往前应用每个逆向 hunk，避免偏移错位
  for (let hIdx = hunks.length - 1; hIdx >= 0; hIdx--) {
    const h = hunks[hIdx]
    if (h.newLines.length > 0) {
      // 查找 newLines 精确序列（若多处出现则结合上下邻行消歧）
      const matches: number[] = []
      for (let pos = 0; pos <= working.length - h.newLines.length; pos++) {
        let eq = true
        for (let k = 0; k < h.newLines.length; k++) {
          if (working[pos + k] !== h.newLines[k]) {
            eq = false
            break
          }
        }
        if (eq) matches.push(pos)
      }
      if (matches.length === 0) return { ok: false }
      let chosen = matches[0]
      if (matches.length > 1) {
        const refined = matches.filter(pos => {
          const okBefore = h.ctxBefore === null || (pos > 0 && working[pos - 1] === h.ctxBefore)
          const okAfter =
            h.ctxAfter === null ||
            (pos + h.newLines.length < working.length && working[pos + h.newLines.length] === h.ctxAfter)
          return okBefore && okAfter
        })
        if (refined.length !== 1) return { ok: false }
        chosen = refined[0]
      }
      working.splice(chosen, h.newLines.length, ...h.oldLines)
    } else if (h.oldLines.length > 0) {
      // 纯删除 hunk：依赖相邻上下文锚点把被删行还原回来
      let insertAt = -1
      if (h.ctxBefore !== null && h.ctxAfter !== null) {
        for (let pos = 0; pos < working.length - 1; pos++) {
          if (working[pos] === h.ctxBefore && working[pos + 1] === h.ctxAfter) {
            if (insertAt !== -1) return { ok: false }
            insertAt = pos + 1
          }
        }
      } else if (h.ctxBefore !== null) {
        const idx = working.lastIndexOf(h.ctxBefore)
        if (idx !== -1) insertAt = idx + 1
      } else if (h.ctxAfter !== null) {
        const idx = working.indexOf(h.ctxAfter)
        if (idx !== -1) insertAt = idx
      }
      if (insertAt === -1) return { ok: false }
      working.splice(insertAt, 0, ...h.oldLines)
    }
  }

  return { ok: true, md: working.join('\n') }
}

/** 单步精准撤回（支持 cherry-pick 仅撤回该步，或 rollback-to-before 回退至该步之前） */
export async function revertResumeActivityStep(
  d1: D1Database,
  input: {
    resumeId: string
    userId: string
    activityId: number
    mode: 'cherry-pick' | 'rollback-to-before'
  },
): Promise<RevertActivityResult> {
  const { resumeId, userId, activityId, mode } = input
  const ownerRow = await d1
    .prepare('SELECT id FROM resume WHERE id = ? AND user_id = ? LIMIT 1')
    .bind(resumeId, userId)
    .first<{ id: string }>()
  if (!ownerRow) {
    return { ok: false, reason: '无权操作该简历或简历不存在' }
  }

  const targetRow = await d1
    .prepare(
      `SELECT id, action, summary, before_state_json, after_state_json, reverted_at
       FROM resume_activity WHERE id = ? AND resume_id = ? LIMIT 1`,
    )
    .bind(activityId, resumeId)
    .first<{
      id: number
      action: string
      summary: string
      before_state_json: string
      after_state_json: string
      reverted_at: number | null
    }>()
  if (!targetRow) {
    return { ok: false, reason: '未找到对应的操作步骤' }
  }

  const beforeState = parseStepStateJson(targetRow.before_state_json)
  const afterState = parseStepStateJson(targetRow.after_state_json)
  if (!beforeState) {
    return { ok: false, reason: '该历史步骤未记录修改前快照（旧版轨迹），不支持单步撤回' }
  }

  const currentState = await captureLiveStepState(d1, resumeId)
  if (!currentState) {
    return { ok: false, reason: '当前简历状态不可用' }
  }

  const laterRow = await d1
    .prepare(
      `SELECT COUNT(*) AS cnt FROM resume_activity
       WHERE resume_id = ? AND id > ? AND before_state_json != '' AND reverted_at IS NULL`,
    )
    .bind(resumeId, activityId)
    .first<{ cnt?: number }>()
  const subsequentCount = Number(laterRow?.cnt ?? 0)

  let nextState: LiveStepState
  let appliedMode: 'cherry-pick' | 'rollback-to-before' = mode

  if (subsequentCount === 0 || mode === 'rollback-to-before') {
    appliedMode = subsequentCount === 0 ? 'cherry-pick' : 'rollback-to-before'
    nextState = {
      ...beforeState,
      templateId: safeTemplateId(beforeState.templateId),
      photo: beforeState.photo ?? currentState.photo,
    }
  } else {
    // 仅剥离 targetRow 这一步的文字与样式/属性改动，保留后续不冲突步骤
    let nextMd = currentState.contentMd
    if (afterState && beforeState.contentMd !== afterState.contentMd) {
      const reversed = reversePatchTextCherryPick(beforeState.contentMd, afterState.contentMd, currentState.contentMd)
      if (!reversed.ok) {
        return {
          ok: false,
          conflict: true,
          subsequentCount,
          reason: `后续 ${subsequentCount} 步改写了同一区域的文字，无法单独剥离此步。你可以选择「回退至该步之前（连同后续 ${subsequentCount} 步一起撤销）」。`,
        }
      }
      nextMd = reversed.md
    }

    const nextOpts: Record<string, unknown> = { ...currentState.opts }
    let styleConflict = false
    if (afterState) {
      const bOpts = beforeState.opts ?? {}
      const aOpts = afterState.opts ?? {}
      const keys = new Set([...Object.keys(bOpts), ...Object.keys(aOpts)])
      for (const k of keys) {
        if (JSON.stringify(bOpts[k] ?? null) === JSON.stringify(aOpts[k] ?? null)) continue
        if (JSON.stringify(currentState.opts[k] ?? null) === JSON.stringify(aOpts[k] ?? null)) {
          if (bOpts[k] === undefined) delete nextOpts[k]
          else nextOpts[k] = bOpts[k]
        } else {
          styleConflict = true
        }
      }
    }

    let nextTpl = currentState.templateId
    if (afterState && beforeState.templateId !== afterState.templateId) {
      if (currentState.templateId === afterState.templateId) nextTpl = beforeState.templateId
      else styleConflict = true
    }

    let nextTitle = currentState.title
    if (afterState && beforeState.title !== afterState.title) {
      if (currentState.title === afterState.title) nextTitle = beforeState.title
      else styleConflict = true
    }

    let nextTargetPages = currentState.targetPages
    if (afterState && beforeState.targetPages !== afterState.targetPages) {
      if (currentState.targetPages === afterState.targetPages) nextTargetPages = beforeState.targetPages
      else styleConflict = true
    }

    if (
      styleConflict &&
      nextMd === currentState.contentMd &&
      JSON.stringify(nextOpts) === JSON.stringify(currentState.opts) &&
      nextTpl === currentState.templateId &&
      nextTitle === currentState.title &&
      nextTargetPages === currentState.targetPages
    ) {
      return {
        ok: false,
        conflict: true,
        subsequentCount,
        reason: `该步修改的样式/属性已被后续步骤覆盖。如需彻底恢复，请选择「回退至该步之前」。`,
      }
    }

    nextState = {
      contentMd: nextMd,
      templateId: safeTemplateId(nextTpl),
      title: nextTitle,
      targetPages: nextTargetPages,
      opts: nextOpts,
      photo: currentState.photo,
    }
  }

  const ts = now()
  if (currentState.contentMd && currentState.contentMd !== nextState.contentMd) {
    await snapshotResumeVersion(d1, resumeId, currentState.contentMd)
  }

  await d1
    .prepare('UPDATE resume SET content_md = ?, template_id = ?, title = ?, target_pages = ?, updated_at = ? WHERE id = ? AND user_id = ?')
    .bind(nextState.contentMd, nextState.templateId, nextState.title, nextState.targetPages, ts, resumeId, userId)
    .run()

  if (JSON.stringify(nextState.opts) !== JSON.stringify(currentState.opts)) {
    await upsertResumeExtra(d1, resumeId, 'paper_opts', JSON.stringify(nextState.opts))
  }

  const revertSummary =
    appliedMode === 'rollback-to-before'
      ? `回退至 #${activityId}「${targetRow.summary.slice(0, 32)}」之前（含后续 ${subsequentCount} 步）`
      : `单步撤回 #${activityId}「${targetRow.summary.slice(0, 36)}」`

  const newActivityId = await recordResumeActivity(d1, {
    resumeId,
    actor: 'user',
    action: 'restore',
    summary: revertSummary,
    changedLines: computeChangedLines(currentState.contentMd, nextState.contentMd),
    beforeState: currentState,
    afterState: nextState,
  })

  try {
    await d1
      .prepare('UPDATE resume_activity SET reverted_at = ?, reverted_by_activity_id = ? WHERE id = ? AND resume_id = ?')
      .bind(ts, newActivityId ?? 0, activityId, resumeId)
      .run()
  } catch {
    // ignore if older schema
  }

  return {
    ok: true,
    mode: appliedMode,
    activityId,
    newActivityId: newActivityId ?? undefined,
    summary: revertSummary,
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
  before_state_json?: string | null
  after_state_json?: string | null
  reverted_at?: number | null
  reverted_by_activity_id?: number | null
  created_at: number
}

function parseStepStateJson(raw: string | null | undefined): LiveStepState | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as LiveStepState
    if (!parsed || typeof parsed !== 'object' || typeof parsed.contentMd !== 'string') return null
    return {
      contentMd: parsed.contentMd,
      templateId: safeTemplateId(parsed.templateId),
      title: String(parsed.title ?? ''),
      targetPages: typeof parsed.targetPages === 'number' ? parsed.targetPages : null,
      opts: parsed.opts && typeof parsed.opts === 'object' ? parsed.opts : {},
      ...(typeof parsed.photo === 'string' && parsed.photo ? { photo: parsed.photo } : {}),
    }
  } catch {
    return null
  }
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
  const beforeState = parseStepStateJson(row.before_state_json)
  const afterState = parseStepStateJson(row.after_state_json)
  return {
    id: Number(row.id),
    resumeId: row.resume_id,
    actor: row.actor === 'user' ? 'user' : 'agent',
    action: row.action,
    summary: row.summary,
    changedLines,
    beforeState,
    afterState,
    diffStats: computeStepDiffStats(beforeState, afterState),
    revertedAt: row.reverted_at ? Number(row.reverted_at) : null,
    revertedByActivityId: row.reverted_by_activity_id ? Number(row.reverted_by_activity_id) : null,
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
        `SELECT id, resume_id, actor, action, summary, changed_lines_json,
                before_state_json, after_state_json, reverted_at, reverted_by_activity_id, created_at
         FROM resume_activity WHERE resume_id = ? ORDER BY id DESC LIMIT ?`,
      )
      .bind(resumeId, limit)
      .all<ActivityRow>()
    return (res.results ?? []).map(mapActivityRow)
  } catch {
    // 兼容未执行 0027 迁移的环境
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
}

// ---- 画布框选交互指导（Live Guidance）CRUD ----
interface GuidanceRow {
  id: string
  resume_id: string
  user_id: string
  kind: string
  rect_json: string
  line_start: number | null
  line_end: number | null
  section_title: string
  excerpt: string
  css_hint: string
  image_data_url: string
  comment: string
  status: string
  resolution_note: string
  created_at: number
  resolved_at: number | null
}

function mapGuidanceRow(row: GuidanceRow): ResumeLiveGuidanceItem {
  let rect: LiveGuidanceRect | null = null
  if (row.rect_json) {
    try {
      const p = JSON.parse(row.rect_json) as LiveGuidanceRect
      if (p && typeof p.leftPct === 'number' && typeof p.topPct === 'number') rect = p
    } catch {
      rect = null
    }
  }
  return {
    id: row.id,
    resumeId: row.resume_id,
    kind: row.kind === 'general' ? 'general' : 'region',
    rect,
    lineStart: row.line_start !== null && row.line_start !== undefined ? Number(row.line_start) : null,
    lineEnd: row.line_end !== null && row.line_end !== undefined ? Number(row.line_end) : null,
    sectionTitle: row.section_title || '',
    excerpt: row.excerpt || '',
    cssHint: row.css_hint || '',
    ...(row.image_data_url ? { imageDataUrl: row.image_data_url } : {}),
    comment: row.comment,
    status: row.status === 'resolved' ? 'resolved' : 'open',
    resolutionNote: row.resolution_note || '',
    createdAt: Number(row.created_at),
    resolvedAt: row.resolved_at ? Number(row.resolved_at) : null,
  }
}

export async function listLiveGuidance(
  d1: D1Database,
  resumeId: string,
  opts?: { onlyOpen?: boolean; limit?: number },
): Promise<ResumeLiveGuidanceItem[]> {
  try {
    const limit = opts?.limit ?? MAX_GUIDANCE_PER_RESUME
    const sql = opts?.onlyOpen
      ? `SELECT * FROM resume_live_guidance WHERE resume_id = ? AND status = 'open' ORDER BY created_at DESC LIMIT ?`
      : `SELECT * FROM resume_live_guidance WHERE resume_id = ? ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END, created_at DESC LIMIT ?`
    const res = await d1.prepare(sql).bind(resumeId, limit).all<GuidanceRow>()
    return (res.results ?? []).map(mapGuidanceRow)
  } catch {
    return []
  }
}

export async function listOpenGuidanceForMcp(
  d1: D1Database,
  resumeId: string,
): Promise<
  Array<{
    id: string
    kind: string
    lineRange: string
    sectionTitle: string
    excerpt: string
    cssHint: string
    comment: string
    hasScreenshot: boolean
  }>
> {
  const open = await listLiveGuidance(d1, resumeId, { onlyOpen: true, limit: 10 })
  return open.map(g => ({
    id: g.id,
    kind: g.kind,
    lineRange:
      g.lineStart && g.lineEnd && g.lineEnd !== g.lineStart
        ? `L${g.lineStart}-L${g.lineEnd}`
        : g.lineStart
          ? `L${g.lineStart}`
          : '',
    sectionTitle: g.sectionTitle,
    excerpt: g.excerpt.slice(0, 260),
    cssHint: g.cssHint.slice(0, 320),
    comment: g.comment,
    hasScreenshot: Boolean(g.imageDataUrl),
  }))
}

export async function createLiveGuidance(
  d1: D1Database,
  input: {
    resumeId: string
    userId: string
    kind: 'region' | 'general'
    rect?: LiveGuidanceRect | null
    lineStart?: number | null
    lineEnd?: number | null
    sectionTitle?: string
    excerpt?: string
    cssHint?: string
    imageDataUrl?: string
    comment: string
  },
): Promise<ResumeLiveGuidanceItem> {
  const id = `gd_${uid().slice(0, 14)}`
  const ts = now()
  const rectJson = input.rect ? JSON.stringify(input.rect) : ''
  await execBatch(d1, [
    d1
      .prepare(
        `INSERT INTO resume_live_guidance
         (id, resume_id, user_id, kind, rect_json, line_start, line_end, section_title, excerpt, css_hint, image_data_url, comment, status, resolution_note, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,'open','',?)`,
      )
      .bind(
        id,
        input.resumeId,
        input.userId,
        input.kind,
        rectJson,
        input.lineStart ?? null,
        input.lineEnd ?? null,
        (input.sectionTitle || '').slice(0, 120),
        (input.excerpt || '').slice(0, 1600),
        (input.cssHint || '').slice(0, 1200),
        (input.imageDataUrl || '').slice(0, 220_000),
        input.comment.slice(0, 1500),
        ts,
      ),
    d1.prepare('UPDATE resume SET updated_at = ? WHERE id = ?').bind(ts, input.resumeId),
    d1
      .prepare(
        `DELETE FROM resume_live_guidance WHERE resume_id = ? AND id NOT IN
         (SELECT id FROM resume_live_guidance WHERE resume_id = ? ORDER BY created_at DESC LIMIT ?)`,
      )
      .bind(input.resumeId, input.resumeId, MAX_GUIDANCE_PER_RESUME),
  ])
  return {
    id,
    resumeId: input.resumeId,
    kind: input.kind,
    rect: input.rect ?? null,
    lineStart: input.lineStart ?? null,
    lineEnd: input.lineEnd ?? null,
    sectionTitle: input.sectionTitle || '',
    excerpt: input.excerpt || '',
    cssHint: input.cssHint || '',
    ...(input.imageDataUrl ? { imageDataUrl: input.imageDataUrl } : {}),
    comment: input.comment,
    status: 'open',
    resolutionNote: '',
    createdAt: ts,
    resolvedAt: null,
  }
}

export async function updateLiveGuidance(
  d1: D1Database,
  input: {
    resumeId: string
    userId: string
    guidanceId: string
    status?: 'open' | 'resolved'
    resolutionNote?: string
    comment?: string
  },
): Promise<ResumeLiveGuidanceItem | null> {
  const cur = await d1
    .prepare('SELECT * FROM resume_live_guidance WHERE id = ? AND resume_id = ? AND user_id = ? LIMIT 1')
    .bind(input.guidanceId, input.resumeId, input.userId)
    .first<GuidanceRow>()
  if (!cur) return null

  const ts = now()
  const nextStatus = input.status ?? (cur.status === 'resolved' ? 'resolved' : 'open')
  const nextNote = input.resolutionNote !== undefined ? input.resolutionNote.slice(0, 400) : cur.resolution_note
  const nextComment = input.comment !== undefined ? input.comment.slice(0, 1500) : cur.comment
  const nextResolvedAt = nextStatus === 'resolved' ? (cur.resolved_at ?? ts) : null

  await execBatch(d1, [
    d1
      .prepare(
        'UPDATE resume_live_guidance SET status = ?, resolution_note = ?, comment = ?, resolved_at = ? WHERE id = ? AND resume_id = ?',
      )
      .bind(nextStatus, nextNote, nextComment, nextResolvedAt, input.guidanceId, input.resumeId),
    d1.prepare('UPDATE resume SET updated_at = ? WHERE id = ?').bind(ts, input.resumeId),
  ])

  return mapGuidanceRow({
    ...cur,
    status: nextStatus,
    resolution_note: nextNote,
    comment: nextComment,
    resolved_at: nextResolvedAt,
  })
}

export async function deleteLiveGuidance(
  d1: D1Database,
  resumeId: string,
  userId: string,
  guidanceId: string,
): Promise<boolean> {
  const ts = now()
  const res = await d1
    .prepare('DELETE FROM resume_live_guidance WHERE id = ? AND resume_id = ? AND user_id = ?')
    .bind(guidanceId, resumeId, userId)
    .run()
  const changed = (res.meta?.changes ?? 0) > 0
  if (changed) {
    await d1.prepare('UPDATE resume SET updated_at = ? WHERE id = ?').bind(ts, resumeId).run()
  }
  return changed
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
  env: Pick<Bindings, 'DB'> & { UPSTASH_KV?: KVNamespace },
  resumeId: string,
  opts?: { sinceRev?: number; sinceUpdatedAt?: number; canControl?: boolean },
): Promise<{ userId: string; payload: ResumeLivePayload } | null> {
  const row = await env.DB.prepare(
    'SELECT id, user_id, title, template_id, content_md, target_pages, updated_at FROM resume WHERE id = ? LIMIT 1',
  )
    .bind(resumeId)
    .first<LiveResumeRow>()
  if (!row) return null

  const [topActivity, liveStatus] = await Promise.all([
    env.DB.prepare('SELECT id FROM resume_activity WHERE resume_id = ? ORDER BY id DESC LIMIT 1')
      .bind(resumeId)
      .first<{ id?: number }>()
      .catch(() => null),
    getLiveAgentStatus(env.UPSTASH_KV, resumeId),
  ])

  const latestRev = Number(topActivity?.id ?? 0)
  const updatedAt = Number(row.updated_at ?? 0)
  if (
    opts?.sinceRev !== undefined &&
    opts.sinceRev === latestRev &&
    (opts.sinceUpdatedAt === undefined || opts.sinceUpdatedAt === updatedAt)
  ) {
    return {
      userId: row.user_id,
      payload: {
        changed: false,
        rev: latestRev,
        updatedAt,
        liveStatus,
        ...(opts.canControl !== undefined ? { canControl: opts.canControl } : {}),
      },
    }
  }

  const [extras, activities, guidance, rawVersions] = await Promise.all([
    loadResumeExtras(env.DB, resumeId),
    listResumeActivities(env.DB, resumeId, 30),
    listLiveGuidance(env.DB, resumeId),
    env.DB.prepare(
      'SELECT id, content_md, created_at FROM resume_version WHERE resume_id = ? ORDER BY created_at DESC LIMIT 10',
    )
      .bind(resumeId)
      .all<{ id: string; content_md: string; created_at: number }>()
      .then(r => r.results ?? [])
      .catch(() => [] as Array<{ id: string; content_md: string; created_at: number }>),
  ])

  const currentMd = migrateLegacyCodeCvMd(row.content_md ?? '')
  const versionSnapshots: LiveVersionSnapshot[] = []
  let prevMd = ''
  for (const v of [...rawVersions].reverse()) {
    const md = migrateLegacyCodeCvMd(String(v.content_md ?? ''))
    if (!md || md === prevMd) continue
    prevMd = md
    versionSnapshots.push({
      id: String(v.id),
      contentMd: md.slice(0, MAX_SNAPSHOT_MD_LEN),
      createdAt: Number(v.created_at ?? 0),
    })
  }

  return {
    userId: row.user_id,
    payload: {
      changed: true,
      rev: latestRev,
      updatedAt,
      liveStatus,
      ...(opts?.canControl !== undefined ? { canControl: opts.canControl } : {}),
      resume: {
        id: row.id,
        title: row.title ?? '',
        templateId: safeTemplateId(row.template_id),
        contentMd: currentMd,
        targetPages: row.target_pages ?? null,
        opts: extras.opts as Record<string, unknown>,
        photo: extras.photo,
        shared: extras.shared,
      },
      activities,
      guidance,
      ...(versionSnapshots.length > 0 ? { versionSnapshots } : {}),
    },
  }
}
