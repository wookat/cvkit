// 大简历母库统一领域服务层（REST API / 网页云端 Agent / MCP v3 100% 共享，自动写 master_activity 时间线）
import { and, asc, eq } from 'drizzle-orm'
import catalogJson from '../../web/src/features/templates/catalog.json'
import { composeMasterResumeMd, composeResumeMd, pickNeutralPaperOpts } from '../../shared/compose'
import { stripSensitiveHeaderForResume } from '../../shared/masterProfile'
import { adaptMarkdownToArchetype } from '../../shared/resumeBlocks'
import { SECTION_KEYS } from '../../shared/schemas'
import type {
  ItemVariant,
  MasterActivityAction,
  MasterActivityActor,
  MasterActivityItem,
  MasterBundle,
  MasterDerivedResumeRef,
  MasterItem,
  MasterSummary,
  SelectionRef,
  VariantKind,
} from '../../shared/types'
import { resolveEffectiveEntitlements } from '../_auth'
import { callLlm, extractJsonObject, type ByokOverride, type LlmEnv } from '../_llm'
import { sanitizePaperOptions } from '../_paper'
import { enforceResumeQuota } from '../_quota'
import * as s from '../schema'
import {
  execBatch,
  isValidMasterTemplateId,
  isValidTemplateId,
  loadMasterBundle,
  now,
  ownItemBy,
  ownMasterBy,
  ownVariantBy,
  parsePaperOptsJson,
  safeWaitUntil,
  uid,
  type ApiContext,
  type getDb,
} from './_ctx'
import { buildResumeLinks, getOrCreateLiveWatchToken, upsertResumeExtra } from './_live'
import type { ErrorCode } from './_errors'

const VALID_SECTIONS = new Set<string>(SECTION_KEYS)

export class MasterServiceError extends Error {
  constructor(
    message: string,
    readonly status: 400 | 403 | 404 | 502 | 503 | 504 = 400,
    readonly code: ErrorCode = 'validation_error',
  ) {
    super(message)
    this.name = 'MasterServiceError'
  }
}

function truncateDetail(detail?: Record<string, unknown>): string {
  if (!detail) return '{}'
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(detail)) {
    if (typeof v === 'string') out[k] = v.slice(0, 1200)
    else if (v !== undefined) out[k] = v
  }
  const raw = JSON.stringify(out)
  return raw.length <= 4000 ? raw : JSON.stringify({ note: raw.slice(0, 3800) })
}

function toMasterSummary(
  row: typeof s.masterResume.$inferSelect,
  stats?: { itemCount?: number; variantCount?: number; derivedResumeCount?: number },
): MasterSummary {
  return {
    id: row.id,
    name: row.name,
    defaultTemplateId: row.defaultTemplateId || 'plain',
    headerMd: row.headerMd || '',
    defaultPaperOptsJson: row.defaultPaperOptsJson || '{}',
    ...(stats?.itemCount !== undefined ? { itemCount: stats.itemCount } : {}),
    ...(stats?.variantCount !== undefined ? { variantCount: stats.variantCount } : {}),
    ...(stats?.derivedResumeCount !== undefined ? { derivedResumeCount: stats.derivedResumeCount } : {}),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    storage: 'cloud',
  }
}

function toMasterItem(row: typeof s.resumeItem.$inferSelect): MasterItem {
  return {
    id: row.id,
    masterId: row.masterId,
    section: row.section,
    title: row.title,
    period: row.period || '',
    unified: Boolean(row.unified),
    sort: row.sort,
    metaJson: row.metaJson,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function toItemVariant(row: typeof s.itemVariant.$inferSelect): ItemVariant {
  return {
    id: row.id,
    itemId: row.itemId,
    label: row.label,
    kind: row.kind === 'origin' ? 'origin' : 'branch',
    contentMd: row.contentMd,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt || row.createdAt,
  }
}

export async function recordMasterActivity(
  d1: D1Database,
  entry: {
    masterId: string
    userId: string
    actor: MasterActivityActor
    action: MasterActivityAction
    targetItemId?: string | null
    targetVariantId?: string | null
    targetResumeId?: string | null
    summary: string
    detail?: Record<string, unknown>
    createdAt?: number
  },
): Promise<void> {
  await d1
    .prepare(
      `INSERT INTO master_activity
       (master_id, user_id, actor, action, target_item_id, target_variant_id, target_resume_id, summary, detail_json, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
    )
    .bind(
      entry.masterId,
      entry.userId,
      entry.actor,
      entry.action,
      entry.targetItemId ?? null,
      entry.targetVariantId ?? null,
      entry.targetResumeId ?? null,
      entry.summary.slice(0, 240),
      truncateDetail(entry.detail),
      entry.createdAt ?? now(),
    )
    .run()
}

export async function listMastersWithStats(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
): Promise<MasterSummary[]> {
  const masters = await db.select().from(s.masterResume).where(eq(s.masterResume.userId, userId))
  if (!masters.length) return []

  const derivedRows = await d1
    .prepare("SELECT id, master_id FROM resume WHERE user_id = ? AND origin_kind = 'master_derived' AND master_id IS NOT NULL")
    .bind(userId)
    .all<{ id: string; master_id: string }>()
  const derivedCountMap = new Map<string, number>()
  for (const r of derivedRows.results ?? []) {
    derivedCountMap.set(r.master_id, (derivedCountMap.get(r.master_id) ?? 0) + 1)
  }

  const out: MasterSummary[] = []
  for (const m of masters) {
    const bundle = await loadMasterBundle(db, m.id)
    let variantCount = 0
    for (const vs of Object.values(bundle.variantsByItem)) variantCount += vs.length
    out.push(
      toMasterSummary(m, {
        itemCount: bundle.items.length,
        variantCount,
        derivedResumeCount: derivedCountMap.get(m.id) ?? 0,
      }),
    )
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getMasterFullBundle(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
  masterId: string,
): Promise<MasterBundle | null> {
  const [m] = await db
    .select()
    .from(s.masterResume)
    .where(and(eq(s.masterResume.id, masterId), eq(s.masterResume.userId, userId)))
    .limit(1)
  if (!m) return null

  const { items: rawItems, variantsByItem: rawVariants } = await loadMasterBundle(db, masterId)
  const items = rawItems.map(toMasterItem)
  const variantsByItem: Record<string, ItemVariant[]> = {}
  let variantCount = 0
  for (const it of items) {
    const vs = (rawVariants[it.id] ?? []).map(toItemVariant)
    variantsByItem[it.id] = vs
    variantCount += vs.length
  }

  const derivedRes = await d1
    .prepare(
      `SELECT id, title, template_id, target_jd, updated_at
       FROM resume
       WHERE user_id = ? AND master_id = ? AND origin_kind = 'master_derived'
       ORDER BY updated_at DESC LIMIT 60`,
    )
    .bind(userId, masterId)
    .all<{ id: string; title: string; template_id: string; target_jd: string; updated_at: number }>()
  const derivedResumes: MasterDerivedResumeRef[] = (derivedRes.results ?? []).map(r => ({
    id: r.id,
    title: r.title || '',
    templateId: r.template_id,
    targetJd: r.target_jd || '',
    updatedAt: Number(r.updated_at || 0),
  }))
  let derivedTotal = derivedResumes.length
  if (derivedResumes.length >= 60) {
    const cntRow = await d1
      .prepare(`SELECT COUNT(*) AS c FROM resume WHERE user_id = ? AND master_id = ? AND origin_kind = 'master_derived'`)
      .bind(userId, masterId)
      .first<{ c?: number }>()
      .catch(() => null)
    if (typeof cntRow?.c === 'number' && cntRow.c > derivedTotal) derivedTotal = cntRow.c
  }

  return {
    master: toMasterSummary(m, {
      itemCount: items.length,
      variantCount,
      derivedResumeCount: derivedTotal,
    }),
    items,
    variantsByItem,
    derivedResumes,
  }
}

export async function createMaster(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
  params: { name?: string; defaultTemplateId?: string; headerMd?: string; defaultPaperOptsJson?: string },
  actor: MasterActivityActor = 'user',
): Promise<MasterSummary> {
  const tplId = (params.defaultTemplateId || 'plain').replace(/^cv-/, '')
  if (!isValidMasterTemplateId(tplId)) {
    throw new MasterServiceError(`无效的母库默认模板：${tplId}`, 400, 'validation_error')
  }
  const safePaperJson = JSON.stringify(parsePaperOptsJson(params.defaultPaperOptsJson))
  const ts = now()
  const row: typeof s.masterResume.$inferInsert = {
    id: uid(),
    userId,
    name: (params.name || '我的大简历').trim().slice(0, 80) || '我的大简历',
    defaultTemplateId: tplId,
    headerMd: (params.headerMd || '').slice(0, 12_000),
    defaultPaperOptsJson: safePaperJson,
    createdAt: ts,
    updatedAt: ts,
  }
  await db.insert(s.masterResume).values(row)
  await recordMasterActivity(d1, {
    masterId: row.id,
    userId,
    actor,
    action: 'create_master',
    summary: `创建母库「${row.name}」`,
    detail: { defaultTemplateId: tplId },
    createdAt: ts,
  })
  return toMasterSummary(row as typeof s.masterResume.$inferSelect, {
    itemCount: 0,
    variantCount: 0,
    derivedResumeCount: 0,
  })
}

export async function updateMasterSettings(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
  masterId: string,
  patch: { name?: string; defaultTemplateId?: string; headerMd?: string; defaultPaperOptsJson?: string },
  actor: MasterActivityActor = 'user',
): Promise<MasterSummary> {
  const [cur] = await db
    .select()
    .from(s.masterResume)
    .where(and(eq(s.masterResume.id, masterId), eq(s.masterResume.userId, userId)))
    .limit(1)
  if (!cur) throw new MasterServiceError('大简历母库不存在', 404, 'not_found')

  const set: Partial<typeof s.masterResume.$inferInsert> = { updatedAt: now() }
  const changed: string[] = []

  if (patch.name !== undefined) {
    const cleanName = patch.name.trim().slice(0, 80)
    if (!cleanName) throw new MasterServiceError('母库名称不能为空', 400, 'validation_error')
    set.name = cleanName
    if (cleanName !== cur.name) changed.push(`名称(${cleanName})`)
  }
  if (patch.defaultTemplateId !== undefined) {
    const tplId = patch.defaultTemplateId.replace(/^cv-/, '')
    if (!isValidMasterTemplateId(tplId)) {
      throw new MasterServiceError(`无效的母库默认模板：${tplId}`, 400, 'validation_error')
    }
    set.defaultTemplateId = tplId
    if (tplId !== cur.defaultTemplateId) changed.push(`默认模板(${tplId})`)
  }
  if (patch.headerMd !== undefined) {
    set.headerMd = patch.headerMd.slice(0, 12_000)
    if (set.headerMd !== cur.headerMd) changed.push('个人名片头')
  }
  if (patch.defaultPaperOptsJson !== undefined) {
    set.defaultPaperOptsJson = JSON.stringify(parsePaperOptsJson(patch.defaultPaperOptsJson))
    if (set.defaultPaperOptsJson !== cur.defaultPaperOptsJson) changed.push('版面设置')
  }

  await db
    .update(s.masterResume)
    .set(set)
    .where(and(eq(s.masterResume.id, masterId), eq(s.masterResume.userId, userId)))

  if (changed.length) {
    await recordMasterActivity(d1, {
      masterId,
      userId,
      actor,
      action: 'update_settings',
      summary: `更新母库设置：${changed.join('、')}`,
      detail: {
        defaultTemplateId: set.defaultTemplateId ?? cur.defaultTemplateId,
        headerUpdated: patch.headerMd !== undefined,
      },
      createdAt: set.updatedAt,
    })
  }
  return toMasterSummary({ ...cur, ...set })
}

export async function cloneMaster(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
  masterId: string,
  newName?: string,
  actor: MasterActivityActor = 'user',
): Promise<MasterSummary> {
  const [src] = await db
    .select()
    .from(s.masterResume)
    .where(and(eq(s.masterResume.id, masterId), eq(s.masterResume.userId, userId)))
    .limit(1)
  if (!src) throw new MasterServiceError('大简历母库不存在', 404, 'not_found')

  const { items, variantsByItem } = await loadMasterBundle(db, masterId)
  const ts = now()
  const nextId = uid()
  const title = (newName?.trim() || `${src.name} 副本`).slice(0, 80)

  const stmts: D1PreparedStatement[] = [
    d1
      .prepare(
        `INSERT INTO master_resume (id, user_id, name, default_template_id, header_md, default_paper_opts_json, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?)`,
      )
      .bind(nextId, userId, title, src.defaultTemplateId || 'plain', src.headerMd || '', src.defaultPaperOptsJson || '{}', ts, ts),
  ]

  let variantCount = 0
  for (const it of items) {
    const newItemId = uid()
    stmts.push(
      d1
        .prepare(
          `INSERT INTO resume_item (id, master_id, section, title, period, unified, sort, meta_json, created_at, updated_at)
           VALUES (?,?,?,?,?,?,?,?,?,?)`,
        )
        .bind(newItemId, nextId, it.section, it.title, it.period || '', it.unified ? 1 : 0, it.sort, it.metaJson || '{}', ts, ts),
    )
    for (const v of variantsByItem[it.id] ?? []) {
      stmts.push(
        d1
          .prepare(
            `INSERT INTO item_variant (id, item_id, label, kind, content_md, created_at, updated_at)
             VALUES (?,?,?,?,?,?,?)`,
          )
          .bind(uid(), newItemId, v.label, v.kind === 'origin' ? 'origin' : 'branch', v.contentMd, ts, ts),
      )
      variantCount++
    }
  }

  for (let i = 0; i < stmts.length; i += 50) {
    await execBatch(d1, stmts.slice(i, i + 50))
  }

  await recordMasterActivity(d1, {
    masterId: nextId,
    userId,
    actor,
    action: 'clone_master',
    summary: `从「${src.name}」复制整库（${items.length} 条经历 / ${variantCount} 个分支）`,
    detail: { sourceMasterId: masterId, itemCount: items.length, variantCount },
    createdAt: ts,
  })

  return {
    id: nextId,
    name: title,
    defaultTemplateId: src.defaultTemplateId || 'plain',
    headerMd: src.headerMd || '',
    defaultPaperOptsJson: src.defaultPaperOptsJson || '{}',
    itemCount: items.length,
    variantCount,
    derivedResumeCount: 0,
    createdAt: ts,
    updatedAt: ts,
    storage: 'cloud',
  }
}

export async function deleteMaster(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
  masterId: string,
): Promise<void> {
  if (!(await ownMasterBy(db, userId, masterId))) {
    throw new MasterServiceError('大简历母库不存在', 404, 'not_found')
  }
  await execBatch(d1, [
    d1
      .prepare("UPDATE resume SET master_id = NULL, origin_kind = 'standalone', updated_at = ? WHERE master_id = ? AND user_id = ?")
      .bind(now(), masterId, userId),
    d1.prepare('DELETE FROM master_activity WHERE master_id = ? AND user_id = ?').bind(masterId, userId),
    d1.prepare('DELETE FROM master_resume WHERE id = ? AND user_id = ?').bind(masterId, userId),
  ])
}

export async function createMasterItem(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
  params: {
    masterId: string
    section: string
    title: string
    period?: string
    unified?: boolean
    sort?: number
    meta?: Record<string, unknown>
  },
  actor: MasterActivityActor = 'user',
): Promise<MasterItem> {
  if (!(await ownMasterBy(db, userId, params.masterId))) {
    throw new MasterServiceError('大简历母库不存在', 404, 'not_found')
  }
  const sec = VALID_SECTIONS.has(params.section) ? params.section : 'other'
  const ts = now()
  const row: typeof s.resumeItem.$inferInsert = {
    id: uid(),
    masterId: params.masterId,
    section: sec,
    title: params.title.trim().slice(0, 120),
    period: (params.period ?? '').trim().slice(0, 80),
    unified: params.unified ? 1 : 0,
    sort: params.sort ?? 0,
    metaJson: JSON.stringify(params.meta ?? {}),
    createdAt: ts,
    updatedAt: ts,
  }
  await db.insert(s.resumeItem).values(row)
  await d1.prepare('UPDATE master_resume SET updated_at = ? WHERE id = ?').bind(ts, params.masterId).run()
  await recordMasterActivity(d1, {
    masterId: params.masterId,
    userId,
    actor,
    action: 'add_item',
    targetItemId: row.id,
    summary: `新增经历「${row.title}」`,
    detail: { section: sec, period: row.period, unified: Boolean(row.unified) },
    createdAt: ts,
  })
  return toMasterItem(row as typeof s.resumeItem.$inferSelect)
}

export async function updateMasterItem(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
  itemId: string,
  patch: { section?: string; title?: string; period?: string; unified?: boolean; sort?: number; meta?: Record<string, unknown> },
  actor: MasterActivityActor = 'user',
  expectedMasterId?: string,
): Promise<MasterItem> {
  if (!(await ownItemBy(db, userId, itemId))) {
    throw new MasterServiceError('条目不存在', 404, 'not_found')
  }
  const [cur] = await db.select().from(s.resumeItem).where(eq(s.resumeItem.id, itemId)).limit(1)
  if (!cur || (expectedMasterId && cur.masterId !== expectedMasterId)) {
    throw new MasterServiceError('条目不存在', 404, 'not_found')
  }

  const ts = now()
  const set: Partial<typeof s.resumeItem.$inferInsert> = { updatedAt: ts }
  if (patch.section !== undefined) set.section = VALID_SECTIONS.has(patch.section) ? patch.section : 'other'
  if (patch.title !== undefined) set.title = patch.title.trim().slice(0, 120)
  if (patch.period !== undefined) set.period = patch.period.trim().slice(0, 80)
  if (patch.unified !== undefined) set.unified = patch.unified ? 1 : 0
  if (patch.sort !== undefined) set.sort = patch.sort
  if (patch.meta !== undefined) set.metaJson = JSON.stringify(patch.meta)

  await db.update(s.resumeItem).set(set).where(eq(s.resumeItem.id, itemId))
  await d1.prepare('UPDATE master_resume SET updated_at = ? WHERE id = ?').bind(ts, cur.masterId).run()
  const merged = { ...cur, ...set }
  await recordMasterActivity(d1, {
    masterId: cur.masterId,
    userId,
    actor,
    action: 'update_item',
    targetItemId: itemId,
    summary: `更新经历「${merged.title}」`,
    detail: { prevTitle: cur.title, section: merged.section, period: merged.period, unified: Boolean(merged.unified) },
    createdAt: ts,
  })
  return toMasterItem(merged)
}

export async function deleteMasterItem(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
  itemId: string,
  actor: MasterActivityActor = 'user',
  expectedMasterId?: string,
): Promise<void> {
  if (!(await ownItemBy(db, userId, itemId))) {
    throw new MasterServiceError('条目不存在', 404, 'not_found')
  }
  const [cur] = await db.select().from(s.resumeItem).where(eq(s.resumeItem.id, itemId)).limit(1)
  if (!cur || (expectedMasterId && cur.masterId !== expectedMasterId)) {
    throw new MasterServiceError('条目不存在', 404, 'not_found')
  }
  const ts = now()
  await execBatch(d1, [
    d1.prepare('DELETE FROM item_variant WHERE item_id = ?').bind(itemId),
    d1.prepare('DELETE FROM resume_item WHERE id = ?').bind(itemId),
    d1.prepare('UPDATE master_resume SET updated_at = ? WHERE id = ?').bind(ts, cur.masterId),
  ])
  await recordMasterActivity(d1, {
    masterId: cur.masterId,
    userId,
    actor,
    action: 'delete_item',
    targetItemId: itemId,
    summary: `删除经历「${cur.title}」`,
    detail: { section: cur.section },
    createdAt: ts,
  })
}

export async function createMasterVariant(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
  params: { itemId: string; label: string; kind?: VariantKind; contentMd: string },
  actor: MasterActivityActor = 'user',
  action: MasterActivityAction = 'add_variant',
  expectedMasterId?: string,
): Promise<ItemVariant> {
  if (!(await ownItemBy(db, userId, params.itemId))) {
    throw new MasterServiceError('条目不存在', 404, 'not_found')
  }
  const [it] = await db.select().from(s.resumeItem).where(eq(s.resumeItem.id, params.itemId)).limit(1)
  if (!it || (expectedMasterId && it.masterId !== expectedMasterId)) {
    throw new MasterServiceError('条目不存在', 404, 'not_found')
  }

  const existing = await db.select().from(s.itemVariant).where(eq(s.itemVariant.itemId, params.itemId))
  const kind: VariantKind = params.kind ?? (existing.length === 0 ? 'origin' : 'branch')
  const ts = now()
  const row: typeof s.itemVariant.$inferInsert = {
    id: uid(),
    itemId: params.itemId,
    label: (params.label || '默认').trim().slice(0, 60) || '默认',
    kind,
    contentMd: params.contentMd.slice(0, 40_000),
    createdAt: ts,
    updatedAt: ts,
  }
  await db.insert(s.itemVariant).values(row)
  await d1.prepare('UPDATE resume_item SET updated_at = ? WHERE id = ?').bind(ts, it.id).run()
  await d1.prepare('UPDATE master_resume SET updated_at = ? WHERE id = ?').bind(ts, it.masterId).run()
  await recordMasterActivity(d1, {
    masterId: it.masterId,
    userId,
    actor,
    action,
    targetItemId: it.id,
    targetVariantId: row.id,
    summary: `${action === 'derive_variant' ? '派生分支' : action === 'save_from_resume' ? '从简历回存分支' : '新增版本'}「${it.title} · ${row.label}」`,
    detail: { label: row.label, kind, after: row.contentMd.slice(0, 600) },
    createdAt: ts,
  })
  return toItemVariant(row as typeof s.itemVariant.$inferSelect)
}

export async function updateMasterVariant(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
  variantId: string,
  patch: { label?: string; kind?: VariantKind; contentMd?: string },
  actor: MasterActivityActor = 'user',
  expectedMasterId?: string,
): Promise<ItemVariant> {
  if (!(await ownVariantBy(db, userId, variantId))) {
    throw new MasterServiceError('条目版本不存在', 404, 'not_found')
  }
  const [cur] = await db.select().from(s.itemVariant).where(eq(s.itemVariant.id, variantId)).limit(1)
  if (!cur) throw new MasterServiceError('条目版本不存在', 404, 'not_found')
  const [it] = await db.select().from(s.resumeItem).where(eq(s.resumeItem.id, cur.itemId)).limit(1)
  if (expectedMasterId && it?.masterId !== expectedMasterId) {
    throw new MasterServiceError('条目版本不存在', 404, 'not_found')
  }

  const ts = now()
  const set: Partial<typeof s.itemVariant.$inferInsert> = { updatedAt: ts }
  if (patch.label !== undefined) set.label = patch.label.trim().slice(0, 60) || cur.label
  if (patch.kind !== undefined) set.kind = patch.kind
  if (patch.contentMd !== undefined) set.contentMd = patch.contentMd.slice(0, 40_000)

  await db.update(s.itemVariant).set(set).where(eq(s.itemVariant.id, variantId))
  if (it) {
    await d1.prepare('UPDATE resume_item SET updated_at = ? WHERE id = ?').bind(ts, it.id).run()
    await d1.prepare('UPDATE master_resume SET updated_at = ? WHERE id = ?').bind(ts, it.masterId).run()
    await recordMasterActivity(d1, {
      masterId: it.masterId,
      userId,
      actor,
      action: 'update_variant',
      targetItemId: it.id,
      targetVariantId: variantId,
      summary: `修改版本「${it.title} · ${set.label ?? cur.label}」`,
      detail: {
        label: set.label ?? cur.label,
        before: cur.contentMd.slice(0, 500),
        after: (set.contentMd ?? cur.contentMd).slice(0, 500),
      },
      createdAt: ts,
    })
  }
  return toItemVariant({ ...cur, ...set })
}

export async function deleteMasterVariant(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
  variantId: string,
  actor: MasterActivityActor = 'user',
  expectedMasterId?: string,
): Promise<void> {
  if (!(await ownVariantBy(db, userId, variantId))) {
    throw new MasterServiceError('条目版本不存在', 404, 'not_found')
  }
  const [cur] = await db.select().from(s.itemVariant).where(eq(s.itemVariant.id, variantId)).limit(1)
  if (!cur) throw new MasterServiceError('条目版本不存在', 404, 'not_found')
  const [it] = await db.select().from(s.resumeItem).where(eq(s.resumeItem.id, cur.itemId)).limit(1)
  if (expectedMasterId && it?.masterId !== expectedMasterId) {
    throw new MasterServiceError('条目版本不存在', 404, 'not_found')
  }

  // 原子条件删除，消除并发删除导致条目归零的 TOCTOU 竞态
  const del = await d1
    .prepare('DELETE FROM item_variant WHERE id = ? AND (SELECT COUNT(*) FROM item_variant WHERE item_id = ?) > 1')
    .bind(variantId, cur.itemId)
    .run()
  if ((del.meta?.changes ?? 0) === 0) {
    throw new MasterServiceError('每条经历至少保留一个表达版本，无法删除最后一个版本', 400, 'validation_error')
  }

  const ts = now()
  if (it) {
    await d1.prepare('UPDATE resume_item SET updated_at = ? WHERE id = ?').bind(ts, it.id).run()
    await d1.prepare('UPDATE master_resume SET updated_at = ? WHERE id = ?').bind(ts, it.masterId).run()
    await recordMasterActivity(d1, {
      masterId: it.masterId,
      userId,
      actor,
      action: 'delete_variant',
      targetItemId: it.id,
      targetVariantId: variantId,
      summary: `删除版本「${it.title} · ${cur.label}」`,
      createdAt: ts,
    })
  }
}

export async function upsertMasterItem(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
  params: {
    masterId: string
    itemId?: string
    section: string
    title: string
    period?: string
    unified?: boolean
    sort?: number
    variantLabel?: string
    variantKind?: VariantKind
    contentMd: string
    action?: MasterActivityAction
  },
  actor: MasterActivityActor = 'user',
): Promise<{ itemId: string; variantId: string }> {
  if (!(await ownMasterBy(db, userId, params.masterId))) {
    throw new MasterServiceError('大简历母库不存在', 404, 'not_found')
  }
  let itemId = params.itemId
  if (!itemId) {
    const it = await createMasterItem(
      db,
      d1,
      userId,
      {
        masterId: params.masterId,
        section: params.section,
        title: params.title,
        period: params.period,
        unified: params.unified,
        sort: params.sort,
      },
      actor,
    )
    itemId = it.id
  } else {
    await updateMasterItem(
      db,
      d1,
      userId,
      itemId,
      {
        section: params.section,
        title: params.title,
        ...(params.period !== undefined ? { period: params.period } : {}),
        ...(params.unified !== undefined ? { unified: params.unified } : {}),
        ...(params.sort !== undefined ? { sort: params.sort } : {}),
      },
      actor,
    )
  }
  const v = await createMasterVariant(
    db,
    d1,
    userId,
    {
      itemId,
      label: params.variantLabel || '默认',
      kind: params.variantKind,
      contentMd: params.contentMd,
    },
    actor,
    params.action ?? 'add_variant',
  )
  return { itemId, variantId: v.id }
}

export async function listMasterActivities(
  d1: D1Database,
  userId: string,
  masterId: string,
  opts?: { order?: 'asc' | 'desc'; actor?: MasterActivityActor | 'all'; limit?: number; beforeId?: number },
): Promise<MasterActivityItem[]> {
  const orderSql = opts?.order === 'asc' ? 'ASC' : 'DESC'
  const limit = Math.min(100, Math.max(1, opts?.limit ?? 40))
  const clauses = ['master_id = ?', 'user_id = ?']
  const binds: unknown[] = [masterId, userId]
  if (opts?.actor && opts.actor !== 'all') {
    clauses.push('actor = ?')
    binds.push(opts.actor)
  }
  if (typeof opts?.beforeId === 'number' && Number.isFinite(opts.beforeId) && opts.beforeId > 0) {
    clauses.push('id < ?')
    binds.push(opts.beforeId)
  }
  binds.push(limit)
  const res = await d1
    .prepare(
      `SELECT id, master_id, actor, action, target_item_id, target_variant_id, target_resume_id, summary, detail_json, created_at
       FROM master_activity
       WHERE ${clauses.join(' AND ')}
       ORDER BY created_at ${orderSql}, id ${orderSql}
       LIMIT ?`,
    )
    .bind(...binds)
    .all<{
      id: number
      master_id: string
      actor: string
      action: string
      target_item_id: string | null
      target_variant_id: string | null
      target_resume_id: string | null
      summary: string
      detail_json: string
      created_at: number
    }>()

  return (res.results ?? []).map(r => {
    let detail: Record<string, unknown> | undefined
    try {
      const parsed = JSON.parse(r.detail_json || '{}') as Record<string, unknown>
      if (parsed && Object.keys(parsed).length > 0) detail = parsed
    } catch {
      detail = undefined
    }
    const actor: MasterActivityActor =
      r.actor === 'web_agent' || r.actor === 'mcp_agent' ? r.actor : 'user'
    return {
      id: r.id,
      masterId: r.master_id,
      actor,
      action: r.action,
      targetItemId: r.target_item_id,
      targetVariantId: r.target_variant_id,
      targetResumeId: r.target_resume_id,
      summary: r.summary,
      ...(detail ? { detail } : {}),
      createdAt: Number(r.created_at || 0),
    }
  })
}

export async function buildCloudMasterPreview(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
  masterId: string,
  mode: 'primary' | 'all_branches' = 'primary',
) {
  const bundle = await getMasterFullBundle(db, d1, userId, masterId)
  if (!bundle?.master) return null
  const md = composeMasterResumeMd({
    masterName: bundle.master.name,
    headerMd: bundle.master.headerMd,
    items: bundle.items,
    variantsByItem: bundle.variantsByItem,
    mode,
  })
  return {
    masterId,
    name: bundle.master.name,
    defaultTemplateId: bundle.master.defaultTemplateId || 'plain',
    defaultPaperOptsJson: bundle.master.defaultPaperOptsJson || '{}',
    md,
    itemCount: bundle.items.length,
    variantCount: bundle.master.variantCount ?? 0,
  }
}

// =========================================================================
// 纯 LLM 合成层（无 D1 依赖，云端母库与访客/未同步 local_* 母库 100% 同源共用）
// =========================================================================

export interface SpokenNotesDraft {
  action: 'new_item' | 'append_branch'
  targetItemId?: string
  section: string
  title: string
  period: string
  unified: boolean
  originLabel: string
  originContentMd: string
  proLabel: string
  proContentMd: string
  summary: string
}

export interface SynthesisCallOpts {
  model?: string
  userId?: string
  override?: ByokOverride | null
  waitUntil?: (p: Promise<unknown>) => void
  fetchFn?: typeof fetch
}

export async function synthesizeNotesIntoMasterDraft(
  env: LlmEnv,
  params: {
    notes: string
    existingItems: Array<{ id: string; section: string; title: string; period?: string }>
    targetItemId?: string
    keepOriginNotes?: boolean
  },
  opts?: SynthesisCallOpts,
): Promise<{ ok: true; draft: SpokenNotesDraft; model: string } | { ok: false; status: number; code: string; error: string }> {
  const existingHint = params.existingItems.length
    ? `\n已有母库经历目录（若用户明显是在补充已有某段经历的新角度或成果，可设 action="append_branch" 并填 targetItemId，否则设为 "new_item"）：\n${JSON.stringify(
        params.existingItems.slice(0, 35),
      )}`
    : ''
  const forcedTarget = params.targetItemId
    ? `\n用户明确指定将此段口语作为已有条目 targetItemId="${params.targetItemId}" 的新分支补充。`
    : ''

  const prompt = `你是顶级全行业简历顾问。用户用口语随手记录了一段个人经历、成绩、实习、工作、科研或项目内容，请帮他整理成结构化的大简历母库素材。
严格遵守以下规则：
1. 只返回严格 JSON（不要 Markdown 代码块、不要多余说明）：
{"action":"new_item|append_branch","targetItemId":"可选已有itemId","section":"education|work|internship|research|project|award|skill|selfeval|other","title":"简洁专业的条目标题（如 字节跳动 · 后端研发实习生 / 分布式索引引擎）","period":"识别出的时间段如 2024.06 - 2024.09，没提则留空字符串","unified":false,"proLabel":"专业表达版（或更贴合方向的标签如 后端高并发版）","proContentMd":"- **核心动作/亮点**：专业 STAR/XYZ 要点（2-4 条，每条以 - 开头，用 **加粗** 突出真实数字与技术）","summary":"一句话中文总结本次整理结果"}
2. 严禁编造用户未提供的公司、学校、论文或虚假绝对数字！若口语中缺具体量化指标，保留原事实并可用 [约 X%] 占位提示；
3. 如果属于教育背景/成绩/基础技能等所有岗位通用的内容，可将 unified 设为 true；${existingHint}${forcedTarget}

用户口语内容：
${params.notes.slice(0, 6_000)}`

  const llm = await callLlm(env, {
    messages: [{ role: 'user', content: prompt }],
    model: opts?.model,
    temperature: 0.25,
    tag: 'master_notes',
    userId: opts?.userId,
    override: opts?.override,
    waitUntil: opts?.waitUntil,
    fetchFn: opts?.fetchFn,
  })
  if (!llm.ok) return llm

  const parsed = extractJsonObject<Partial<SpokenNotesDraft>>(llm.text)
  if (!parsed?.proContentMd?.trim()) {
    return { ok: false, status: 502, code: 'llm_upstream_error', error: 'AI 未能解析出有效经历要点，请补充描述后重试' }
  }

  const targetItem = params.targetItemId
    ? params.existingItems.find(x => x.id === params.targetItemId)
    : parsed.targetItemId
      ? params.existingItems.find(x => x.id === parsed.targetItemId)
      : undefined
  const action: 'new_item' | 'append_branch' =
    params.targetItemId || (parsed.action === 'append_branch' && targetItem) ? 'append_branch' : 'new_item'
  const sec = parsed.section && VALID_SECTIONS.has(parsed.section) ? parsed.section : targetItem?.section || 'other'
  const rawOrigin = params.notes
    .trim()
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean)
    .map(l => (l.startsWith('-') ? l : `- ${l}`))
    .join('\n')

  return {
    ok: true,
    model: llm.model,
    draft: {
      action,
      ...(targetItem ? { targetItemId: targetItem.id } : {}),
      section: sec,
      title: String(parsed.title || targetItem?.title || '新增经历').trim().slice(0, 120),
      period: String(parsed.period || targetItem?.period || '').trim().slice(0, 80),
      unified: Boolean(parsed.unified),
      originLabel: '原始口语母本',
      originContentMd: rawOrigin,
      proLabel: String(parsed.proLabel || '专业表达版').trim().slice(0, 60),
      proContentMd: String(parsed.proContentMd).trim().slice(0, 20_000),
      summary: String(parsed.summary || '已整理为专业简历经历').trim().slice(0, 200),
    },
  }
}

export async function synthesizeDerivedVariant(
  env: LlmEnv,
  params: {
    section: string
    title: string
    period?: string
    sourceLabel?: string
    sourceContentMd: string
    targetRole: string
    styleHint?: string
    label?: string
  },
  opts?: SynthesisCallOpts,
): Promise<{ ok: true; label: string; contentMd: string; model: string } | { ok: false; status: number; code: string; error: string }> {
  const prompt = `你是顶级简历顾问。候选人的大简历母库里有一段原始/已有经历素材，请将其转化为面向目标方向的专业表达分支。
严格遵守以下规则：
1. 只输出严格 JSON（不要 Markdown 代码块、不要多余解释）：
{"label":"简洁分支名（如 后端高并发版 / 架构师版 / 英文专业版 / 一页精简版）","contentMd":"改写后的 Markdown 要点列表（每条以 - 开头，用 **加粗** 突出核心动词、技术与指标）"}
2. 绝对忠于原始事实，严禁编造公司、项目或虚假绝对数字；缺少指标处可保留原事实或用 [约 X%] 占位；
3. 不要输出 ## 章节标题，也不要重复输出公司名/职位头部（仅输出要点正文）。

所属分区：${params.section}
条目标题：${params.title}${params.period ? `（${params.period}）` : ''}
目标方向/岗位侧重：${params.targetRole}${params.styleHint ? `\n额外风格要求：${params.styleHint}` : ''}${params.label ? `\n期望分支标签名：${params.label}` : ''}
原始母本内容（${params.sourceLabel || '母本'}）：
${params.sourceContentMd.slice(0, 10_000)}`

  const llm = await callLlm(env, {
    messages: [{ role: 'user', content: prompt }],
    model: opts?.model,
    temperature: 0.3,
    tag: 'master_derive',
    userId: opts?.userId,
    override: opts?.override,
    waitUntil: opts?.waitUntil,
    fetchFn: opts?.fetchFn,
  })
  if (!llm.ok) return llm

  const parsed = extractJsonObject<{ label?: string; contentMd?: string }>(llm.text)
  if (!parsed?.contentMd?.trim()) {
    return { ok: false, status: 502, code: 'llm_upstream_error', error: 'AI 未返回有效改写分支，请稍后重试' }
  }
  return {
    ok: true,
    model: llm.model,
    label: (params.label?.trim() || parsed.label?.trim() || params.targetRole.trim()).slice(0, 60),
    contentMd: parsed.contentMd.trim().slice(0, 20_000),
  }
}

export interface PoolItemForTailor {
  id: string
  section: string
  title: string
  period?: string
  unified?: boolean
  variants: Array<{ id: string; label: string; kind?: VariantKind; contentMd: string }>
}

interface LlmPick {
  itemId: string
  variantId?: string
  section?: string
  contentMd?: string
  reason?: string
}

export async function synthesizeJdSelectionFromPool(
  env: LlmEnv,
  params: {
    items: PoolItemForTailor[]
    jd: string
    targetPages?: number | null
    includeUnified?: boolean
  },
  opts?: SynthesisCallOpts,
): Promise<
  | { ok: true; selections: Array<{ itemId: string; variantId: string; ord: number; reason: string }>; model: string }
  | { ok: false; status: number; code: string; error: string }
> {
  if (!params.items.length) {
    return { ok: false, status: 400, code: 'validation_error', error: '大简历为空，请先补充经历条目' }
  }
  const pool = params.items.map(it => ({
    itemId: it.id,
    section: it.section,
    title: it.title,
    period: it.period || '',
    unified: Boolean(it.unified),
    variants: it.variants.map(v => ({
      variantId: v.id,
      label: v.label,
      kind: v.kind || 'branch',
      preview: v.contentMd.slice(0, 240),
    })),
  }))
  const pageHint =
    typeof params.targetPages === 'number' && params.targetPages >= 1
      ? params.targetPages === 1
        ? '目标篇幅为 1 页 A4：严格精选 4-6 条最相关经历与精简版本，确保一页装下。'
        : `目标篇幅为 ${params.targetPages} 页 A4：精选约 ${Math.min(10, params.targetPages * 5)} 条高相关条目。`
      : '典型 4-8 条。'
  const unifiedHint = params.includeUnified !== false ? '标记 unified=true 的通用基础块应优先入选。' : ''

  const prompt = `你是求职简历顾问。下面是候选人的大简历条目池（每条含母本与多个岗位表达分支）和目标岗位 JD。
请挑选最合适的条目与分支。要求：覆盖池中存在的每一种核心 section，${unifiedHint}${pageHint}
输出严格 JSON：{"selections":[{"itemId":"...","variantId":"...","reason":"一句话理由"}]}，按简历顺序排列，只从给定 id 中选，最多 10 条。
JD：${params.jd.slice(0, 2000)}
条目池：${JSON.stringify(pool).slice(0, 14000)}`

  const llm = await callLlm(env, {
    messages: [{ role: 'user', content: prompt }],
    model: opts?.model,
    temperature: 0.2,
    tag: 'jdselect',
    userId: opts?.userId,
    override: opts?.override,
    waitUntil: opts?.waitUntil,
    fetchFn: opts?.fetchFn,
  })
  if (!llm.ok) return llm

  const parsed = extractJsonObject<{ selections?: LlmPick[] }>(llm.text)
  if (!parsed || !Array.isArray(parsed.selections)) {
    return { ok: false, status: 502, code: 'llm_upstream_error', error: 'AI JSON 解析失败，请重试' }
  }
  const vToItem = new Map(pool.flatMap(p => p.variants.map(v => [v.variantId, p.itemId] as const)))
  const firstVar = new Map(pool.filter(p => p.variants.length > 0).map(p => [p.itemId, p.variants[0].variantId]))
  const seen = new Set<string>()
  const selections: Array<{ itemId: string; variantId: string; ord: number; reason: string }> = []
  for (const p of parsed.selections) {
    if (!p.itemId || seen.has(p.itemId)) continue
    const vid = p.variantId && vToItem.get(p.variantId) === p.itemId ? p.variantId : firstVar.get(p.itemId)
    if (!vid) continue
    seen.add(p.itemId)
    selections.push({ itemId: p.itemId, variantId: vid, ord: selections.length, reason: String(p.reason || '') })
  }
  return { ok: true, selections, model: llm.model }
}

export async function synthesizeJdGapFromPool(
  env: LlmEnv,
  params: { items: PoolItemForTailor[]; jd: string },
  opts?: SynthesisCallOpts,
): Promise<{ ok: true; report: string; model: string } | { ok: false; status: number; code: string; error: string }> {
  const pool = params.items.map(it => ({
    section: it.section,
    title: it.title,
    period: it.period || '',
    previews: it.variants.map(v => `[${v.label}] ${v.contentMd.slice(0, 1200)}`),
  }))
  const prompt = `你是求职顾问。对照候选人「大简历素材库」和目标「岗位 JD」，输出差距分析报告，markdown 格式：
## 匹配现状
- 已覆盖的 JD 要点（最多5条，各一行）
## 关键缺口
- JD 要求但素材库没有的（每条注明：缺口 + 建议补法）
## 改写建议
- 现有素材如何向该 JD 靠拢表达（最多3条）
大简历素材库：${JSON.stringify(pool).slice(0, 22000) || '（空）'}
岗位 JD：${params.jd.slice(0, 3000)}`

  const llm = await callLlm(env, {
    messages: [{ role: 'user', content: prompt }],
    model: opts?.model,
    temperature: 0.3,
    tag: 'jdgap',
    userId: opts?.userId,
    override: opts?.override,
    waitUntil: opts?.waitUntil,
    fetchFn: opts?.fetchFn,
  })
  if (!llm.ok) return llm
  return { ok: true, report: llm.text, model: llm.model }
}

export interface SynthesizedTailoredResumeDraft {
  title: string
  templateId: string
  targetJd: string
  targetPages: number | null
  contentMd: string
  selections: SelectionRef[]
  neutralPaperOpts: Record<string, unknown>
  count: number
}

export async function synthesizeJdTailoredResumeFromPool(
  env: LlmEnv,
  params: {
    masterName: string
    headerMd?: string
    defaultPaperOptsJson?: string
    items: PoolItemForTailor[]
    jd: string
    templateId: string
    title?: string
    targetPages?: number | null
    includeUnified?: boolean
  },
  opts?: SynthesisCallOpts,
): Promise<
  | { ok: true; draft: SynthesizedTailoredResumeDraft; model: string }
  | { ok: false; status: number; code: string; error: string }
> {
  const normTpl = params.templateId.replace(/^cv-/, '')
  if (!isValidTemplateId(normTpl)) {
    return {
      ok: false,
      status: 400,
      code: 'validation_error',
      error: `生成投递简历需选择 265 套官方旗舰模板之一（不可使用 "${params.templateId}"）`,
    }
  }
  if (!params.items.length) {
    return { ok: false, status: 400, code: 'validation_error', error: '大简历为空，先用口语补充、AI 建库或导入简历' }
  }

  const vMap = new Map<string, { itemId: string; contentMd: string }>()
  for (const it of params.items) {
    for (const v of it.variants) vMap.set(v.id, { itemId: it.id, contentMd: v.contentMd })
  }
  const pool = params.items.map(it => ({
    itemId: it.id,
    section: it.section,
    title: it.title,
    period: it.period || '',
    unified: Boolean(it.unified),
    variants: it.variants.map(v => ({
      variantId: v.id,
      label: v.label,
      kind: v.kind || 'branch',
      contentMd: v.contentMd.slice(0, 500),
    })),
  }))

  const pageConstraint =
    typeof params.targetPages === 'number' && params.targetPages >= 1
      ? params.targetPages === 1
        ? '目标篇幅严格控制在 1 页 A4：精选 4-6 条最相关经历，每段正文精炼至 2-4 条要点，严禁啰嗦超页。'
        : `目标篇幅为 ${params.targetPages} 页 A4：精选约 ${Math.min(10, params.targetPages * 5)} 条高相关经历，合理展开量化细节以充实 ${params.targetPages} 页版面。`
      : '典型 4-8 条，最多 9 条。'
  const unifiedConstraint = params.includeUnified !== false ? '标记 unified=true 的基础经历应优先纳入。' : ''

  const prompt = `你是顶级简历写手。下面是候选人的「大简历条目池」（每条含母本与多岗位分支）和目标「岗位 JD」。
请完成：1) 选最合适的条目与分支（覆盖池中存在的核心 section，按简历顺序，${unifiedConstraint}）；2) ${pageConstraint} 3) 把每段内容按 JD 改写成最终专业简历文本（突出 JD 关键词、强动词与真实量化成果，严禁编造数字，删无关）；4) 起简历标题。
输出严格 JSON：{"title":"...","selections":[{"itemId":"...","variantId":"...","section":"...","contentMd":"改写后的 markdown（列表用 -，加粗 **）","reason":"一句"}]}。itemId/variantId 只能取自给定 id；contentMd 是正文要点，不要再写 ## 小节标题。
JD：${params.jd.slice(0, 2000)}
条目池：${JSON.stringify(pool).slice(0, 14000)}`

  const llm = await callLlm(env, {
    messages: [{ role: 'user', content: prompt }],
    model: opts?.model,
    temperature: 0.3,
    tag: 'jdgen',
    userId: opts?.userId,
    override: opts?.override,
    waitUntil: opts?.waitUntil,
    fetchFn: opts?.fetchFn,
  })
  if (!llm.ok) return llm

  const j = extractJsonObject<{ title?: string; selections?: LlmPick[] }>(llm.text)
  if (!j) return { ok: false, status: 502, code: 'llm_upstream_error', error: 'AI JSON 解析失败，请重试' }

  const byItem = new Map(params.items.map(x => [x.id, x]))
  const firstVar = new Map(params.items.filter(p => p.variants.length > 0).map(p => [p.id, p.variants[0].id]))
  const seen = new Set<string>()
  const picks: Array<LlmPick & { variantId: string }> = []
  for (const p of j.selections || []) {
    if (!p.itemId || seen.has(p.itemId) || !byItem.has(p.itemId)) continue
    const validVar = p.variantId && vMap.get(p.variantId)?.itemId === p.itemId ? p.variantId : firstVar.get(p.itemId)
    if (!validVar) continue
    seen.add(p.itemId)
    picks.push({ ...p, variantId: validVar })
  }
  if (!picks.length) {
    return { ok: false, status: 502, code: 'llm_upstream_error', error: 'AI 未产出有效选取，请重试' }
  }

  const resumeTitle = (params.title || j.title || `定制简历-${params.jd.slice(0, 12)}`).slice(0, 120)
  const cleanHeader = stripSensitiveHeaderForResume(params.headerMd || '')
  const headLine = cleanHeader
    ? /^:::\s*header\b/i.test(cleanHeader)
      ? cleanHeader
      : `::: header\n${cleanHeader}\n:::`
    : ''

  const composeItems = picks.map((p, i) => {
    const it = byItem.get(p.itemId)!
    const v = vMap.get(p.variantId)
    return {
      section: p.section && VALID_SECTIONS.has(p.section) ? p.section : it.section,
      title: it.title,
      period: it.period || '',
      contentMd: p.contentMd || v?.contentMd || '',
      ord: i,
    }
  })
  const rawContentMd = composeResumeMd({ title: resumeTitle, headLine, items: composeItems })
  const tplCatalog = catalogJson as Readonly<Record<string, { archetype?: string }>>
  const contentMd = adaptMarkdownToArchetype(rawContentMd, tplCatalog[normTpl]?.archetype)
  const neutralPaperOpts = pickNeutralPaperOpts(parsePaperOptsJson(params.defaultPaperOptsJson) as Record<string, unknown>)

  return {
    ok: true,
    model: llm.model,
    draft: {
      title: resumeTitle,
      templateId: normTpl,
      targetJd: params.jd.slice(0, 6_000),
      targetPages: params.targetPages ?? null,
      contentMd,
      selections: picks.map((p, i) => ({ itemId: p.itemId, variantId: p.variantId, ord: i })),
      neutralPaperOpts,
      count: picks.length,
    },
  }
}

export async function generateResumeFromCloudMaster(
  c: ApiContext,
  db: ReturnType<typeof getDb>,
  userId: string,
  params: {
    masterId: string
    jd: string
    templateId: string
    title?: string
    targetPages?: number | null
    includeUnified?: boolean
    model?: string
    override?: ByokOverride | null
    checkQuota?: boolean
    fetchFn?: typeof fetch
  },
  actor: MasterActivityActor = 'user',
): Promise<
  | { ok: true; id: string; title: string; count: number; editorUrl: string; liveWatchUrl: string }
  | { ok: false; status: 400 | 403 | 404 | 502 | 503 | 504; code: ErrorCode; error: string }
> {
  const normTpl = params.templateId.replace(/^cv-/, '')
  if (!isValidTemplateId(normTpl)) {
    return {
      ok: false,
      status: 400,
      code: 'validation_error',
      error: `生成投递简历需选择 265 套官方旗舰模板之一（不可使用 "${params.templateId}"）`,
    }
  }
  if (params.checkQuota !== false) {
    const principal = c.get('principal')
    if (principal) {
      const ent = await resolveEffectiveEntitlements(c.env, principal)
      const q = await enforceResumeQuota(c.env.DB, userId, ent.tier)
      if (!q.ok) {
        return { ok: false, status: 403, code: 'quota_exceeded', error: '云端简历份数已达上限，升级会员可建更多' }
      }
    }
  }
  const bundle = await getMasterFullBundle(db, c.env.DB, userId, params.masterId)
  if (!bundle?.master) {
    return { ok: false, status: 404, code: 'not_found', error: '大简历母库不存在' }
  }
  const poolItems: PoolItemForTailor[] = bundle.items.map(it => ({
    id: it.id,
    section: it.section,
    title: it.title,
    period: it.period,
    unified: it.unified,
    variants: (bundle.variantsByItem[it.id] ?? []).map(v => ({
      id: v.id,
      label: v.label,
      kind: v.kind,
      contentMd: v.contentMd,
    })),
  }))

  const synth = await synthesizeJdTailoredResumeFromPool(
    c.env,
    {
      masterName: bundle.master.name,
      headerMd: bundle.master.headerMd,
      defaultPaperOptsJson: bundle.master.defaultPaperOptsJson,
      items: poolItems,
      jd: params.jd,
      templateId: normTpl,
      title: params.title,
      targetPages: params.targetPages ?? null,
      includeUnified: params.includeUnified,
    },
    {
      model: params.model,
      userId,
      override: params.override,
      waitUntil: p => safeWaitUntil(c, p),
      fetchFn: params.fetchFn,
    },
  )
  if (!synth.ok) {
    const st: 400 | 502 | 503 | 504 =
      synth.status === 400 ? 400 : synth.status === 503 ? 503 : synth.status === 504 ? 504 : 502
    const code: ErrorCode =
      synth.code === 'validation_error' ||
      synth.code === 'llm_not_configured' ||
      synth.code === 'timeout' ||
      synth.code === 'quota_exceeded' ||
      synth.code === 'not_found'
        ? synth.code
        : 'llm_upstream_error'
    return { ok: false, status: st, code, error: synth.error }
  }

  const rid = uid()
  const ts = now()
  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `INSERT INTO resume (id, user_id, master_id, origin_kind, template_id, title, target_jd, content_md, target_pages, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    ).bind(
      rid,
      userId,
      params.masterId,
      'master_derived',
      synth.draft.templateId,
      synth.draft.title,
      synth.draft.targetJd,
      synth.draft.contentMd,
      synth.draft.targetPages,
      ts,
      ts,
    ),
    ...synth.draft.selections.map((p, i) =>
      c.env.DB.prepare(
        'INSERT INTO resume_selection (resume_id, item_id, variant_id, ord, overrides_json) VALUES (?,?,?,?,?)',
      ).bind(rid, p.itemId, p.variantId, i, '{}'),
    ),
  ]
  await execBatch(c.env.DB, stmts)

  if (Object.keys(synth.draft.neutralPaperOpts).length > 0) {
    const cleanOpts = sanitizePaperOptions(synth.draft.neutralPaperOpts)
    await upsertResumeExtra(c.env.DB, rid, 'paper_opts', JSON.stringify(cleanOpts))
  }

  await recordMasterActivity(c.env.DB, {
    masterId: params.masterId,
    userId,
    actor,
    action: 'generate_resume',
    targetResumeId: rid,
    summary: `按 JD 派生简历「${synth.draft.title}」（模板 ${synth.draft.templateId}）`,
    detail: { templateId: synth.draft.templateId, jd: params.jd.slice(0, 240), count: synth.draft.count },
    createdAt: ts,
  })

  const origin = new URL(c.req.url).origin
  const watchToken = await getOrCreateLiveWatchToken(c.env.UPSTASH_KV, rid, userId)
  const links = buildResumeLinks(origin, rid, watchToken, false)
  return {
    ok: true,
    id: rid,
    title: synth.draft.title,
    count: synth.draft.count,
    editorUrl: links.editorUrl,
    liveWatchUrl: links.liveWatchUrl,
  }
}

export async function deriveVariantOnCloudItem(
  c: ApiContext,
  db: ReturnType<typeof getDb>,
  userId: string,
  params: {
    itemId: string
    expectedMasterId?: string
    sourceVariantId?: string
    targetRole: string
    styleHint?: string
    label?: string
    model?: string
    override?: ByokOverride | null
    fetchFn?: typeof fetch
  },
  actor: MasterActivityActor = 'web_agent',
): Promise<
  | { ok: true; itemId: string; masterId: string; variant: ItemVariant; model: string }
  | { ok: false; status: 400 | 404 | 502 | 503 | 504; code: ErrorCode; error: string }
> {
  if (!(await ownItemBy(db, userId, params.itemId))) {
    return { ok: false, status: 404, code: 'not_found', error: '母库条目不存在' }
  }
  const [it] = await db.select().from(s.resumeItem).where(eq(s.resumeItem.id, params.itemId)).limit(1)
  if (!it || (params.expectedMasterId && it.masterId !== params.expectedMasterId)) {
    return { ok: false, status: 404, code: 'not_found', error: '母库条目不存在' }
  }
  const variants = await db.select().from(s.itemVariant).where(eq(s.itemVariant.itemId, params.itemId))
  const source =
    (params.sourceVariantId ? variants.find(v => v.id === params.sourceVariantId) : null) ??
    variants.find(v => v.kind === 'origin') ??
    variants[0]
  if (!source) {
    return { ok: false, status: 400, code: 'validation_error', error: '该条目下暂无可改写的源内容' }
  }
  const synth = await synthesizeDerivedVariant(
    c.env,
    {
      section: it.section,
      title: it.title,
      period: it.period || '',
      sourceLabel: source.label,
      sourceContentMd: source.contentMd,
      targetRole: params.targetRole,
      styleHint: params.styleHint,
      label: params.label,
    },
    {
      model: params.model,
      userId,
      override: params.override,
      waitUntil: p => safeWaitUntil(c, p),
      fetchFn: params.fetchFn,
    },
  )
  if (!synth.ok) {
    const st: 400 | 502 | 503 | 504 =
      synth.status === 400 ? 400 : synth.status === 503 ? 503 : synth.status === 504 ? 504 : 502
    const code: ErrorCode =
      synth.code === 'validation_error' || synth.code === 'llm_not_configured' || synth.code === 'timeout'
        ? synth.code
        : 'llm_upstream_error'
    return { ok: false, status: st, code, error: synth.error }
  }
  const created = await createMasterVariant(
    db,
    c.env.DB,
    userId,
    {
      itemId: it.id,
      label: synth.label,
      kind: 'branch',
      contentMd: synth.contentMd,
    },
    actor,
    'derive_variant',
  )
  return { ok: true, itemId: it.id, masterId: it.masterId, variant: created, model: synth.model }
}

export async function commitSpokenNotesToCloudMaster(
  db: ReturnType<typeof getDb>,
  d1: D1Database,
  userId: string,
  masterId: string,
  draft: {
    action: 'new_item' | 'append_branch'
    targetItemId?: string
    section: string
    title: string
    period?: string
    unified?: boolean
    keepOriginNotes?: boolean
    originLabel?: string
    originContentMd?: string
    proLabel?: string
    proContentMd: string
    summary?: string
  },
): Promise<{ itemId: string; variantIds: string[] }> {
  if (!(await ownMasterBy(db, userId, masterId))) {
    throw new MasterServiceError('大简历母库不存在', 404, 'not_found')
  }
  const variantIds: string[] = []
  let itemId = draft.targetItemId

  if (draft.action === 'append_branch') {
    if (!itemId) {
      throw new MasterServiceError('缺少目标条目 ID', 400, 'validation_error')
    }
    const v = await createMasterVariant(
      db,
      d1,
      userId,
      {
        itemId,
        label: (draft.proLabel || '专业表达版').trim().slice(0, 60),
        kind: 'branch',
        contentMd: draft.proContentMd.trim().slice(0, 20_000),
      },
      'web_agent',
      'notes_ingest',
      masterId,
    )
    variantIds.push(v.id)
    return { itemId, variantIds }
  }

  const it = await createMasterItem(
    db,
    d1,
    userId,
    {
      masterId,
      section: draft.section,
      title: draft.title.trim().slice(0, 120) || '新增经历',
      period: (draft.period ?? '').trim().slice(0, 80),
      unified: Boolean(draft.unified),
    },
    'web_agent',
  )
  itemId = it.id
  const keepOrigin = Boolean(draft.keepOriginNotes && draft.originContentMd?.trim())
  if (keepOrigin) {
    const vOrigin = await createMasterVariant(
      db,
      d1,
      userId,
      {
        itemId,
        label: (draft.originLabel || '原始口语母本').trim().slice(0, 60),
        kind: 'origin',
        contentMd: draft.originContentMd!.trim().slice(0, 20_000),
      },
      'web_agent',
      'notes_ingest',
      masterId,
    )
    variantIds.push(vOrigin.id)
  }
  const vPro = await createMasterVariant(
    db,
    d1,
    userId,
    {
      itemId,
      label: (draft.proLabel || '专业表达版').trim().slice(0, 60),
      kind: keepOrigin ? 'branch' : 'origin',
      contentMd: draft.proContentMd.trim().slice(0, 20_000),
    },
    'web_agent',
    'notes_ingest',
    masterId,
  )
  variantIds.push(vPro.id)
  return { itemId, variantIds }
}

export async function listMasterItemsOnly(db: ReturnType<typeof getDb>, masterId: string): Promise<MasterItem[]> {
  const rows = await db
    .select()
    .from(s.resumeItem)
    .where(eq(s.resumeItem.masterId, masterId))
    .orderBy(asc(s.resumeItem.sort))
  return rows.map(toMasterItem)
}

export async function listItemVariantsOnly(db: ReturnType<typeof getDb>, itemId: string): Promise<ItemVariant[]> {
  const rows = await db.select().from(s.itemVariant).where(eq(s.itemVariant.itemId, itemId))
  return rows.map(toItemVariant)
}
