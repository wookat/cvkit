// 访客本地数据 → Z Account 云端幂等同步（增量落盘、复用 syncedCloudId、配额满完整保留本地母库与投递关联）
import { DEFAULT_TEMPLATE_ID } from '../../../shared/templateCatalogMeta'
import { CATALOG_MAP } from '../features/resume/composer'
import { api as defaultApi } from './api/client'
import { isLocalId, localStore as defaultLocalStore, type GuestStoreData, type LocalMaster, type LocalStore } from './localStore'

function safeSyncTemplateId(raw: unknown): string {
  const id = String(raw || '').trim()
  return id && id in CATALOG_MAP ? id : DEFAULT_TEMPLATE_ID
}

export interface CloudSyncApi {
  createMaster: (
    nameOrOpts:
      | string
      | { name: string; defaultTemplateId?: string; headerMd?: string; defaultPaperOptsJson?: string },
  ) => Promise<{ id: string }>
  createItem: (
    masterId: string,
    b: { section: string; title: string; period?: string; unified?: boolean; sort?: number },
  ) => Promise<{ id: string }>
  createVariant: (
    itemId: string,
    b: { label: string; kind?: 'origin' | 'branch'; contentMd: string },
  ) => Promise<{ id: string }>
  createResume: (b: {
    masterId?: string | null
    originKind?: 'standalone' | 'master_derived'
    templateId: string
    title?: string
    targetJd?: string
    contentMd?: string
    targetPages?: number | null
  }) => Promise<{ id: string }>
  updateResume: (id: string, b: { contentMd?: string; targetPages?: number | null }) => Promise<unknown>
  saveSelections: (id: string, list: Array<{ itemId: string; variantId: string | null; ord: number }>) => Promise<unknown>
  saveExtras: (id: string, map: Record<string, string>) => Promise<unknown>
  setFavorite: (tplId: string, on: boolean) => Promise<unknown>
  addProgress: (b: {
    name?: string
    post?: string
    workLocation?: string
    status?: string
    channel?: string
    link?: string
    mark?: string
    resumeId?: string | null
  }) => Promise<{ id: string }>
}

export interface SyncResult {
  syncedMasters: number
  syncedResumes: number
  skippedResumes: number
  syncedProgress: number
  quotaReached: boolean
  idMap: Record<string, string>
}

function collectReferencedMasterIds(snap: GuestStoreData): Set<string> {
  const itemMasterMap = new Map(snap.items.map(i => [i.id, i.masterId]))
  const refs = new Set<string>()
  for (const r of snap.resumes) {
    if (r.masterId) refs.add(r.masterId)
    for (const sel of r.selections ?? []) {
      const mid = itemMasterMap.get(sel.itemId)
      if (mid) refs.add(mid)
    }
  }
  return refs
}

async function ensureMasterSynced(
  m: LocalMaster,
  snap: GuestStoreData,
  cloudApi: CloudSyncApi,
  store: LocalStore,
  idMap: Record<string, string>,
): Promise<{ cloudMasterId: string; createdMaster: boolean }> {
  let cloudMasterId = m.syncedCloudId || idMap[m.id]
  let createdMaster = false
  if (!cloudMasterId) {
    const cm = await cloudApi.createMaster({
      name: m.name,
      defaultTemplateId: m.defaultTemplateId,
      headerMd: m.headerMd,
      defaultPaperOptsJson: m.defaultPaperOptsJson,
    })
    cloudMasterId = cm.id
    createdMaster = true
    idMap[m.id] = cloudMasterId
    store.markSyncedCloudIds({ [m.id]: cloudMasterId })
  } else {
    idMap[m.id] = cloudMasterId
  }

  const items = snap.items.filter(i => i.masterId === m.id).sort((a, b) => a.sort - b.sort)
  for (const it of items) {
    let cloudItemId = it.syncedCloudId || idMap[it.id]
    if (!cloudItemId) {
      const ci = await cloudApi.createItem(cloudMasterId, {
        section: it.section,
        title: it.title,
        period: it.period,
        unified: it.unified,
        sort: it.sort,
      })
      cloudItemId = ci.id
      idMap[it.id] = cloudItemId
      store.markSyncedCloudIds({ [it.id]: cloudItemId })
    } else {
      idMap[it.id] = cloudItemId
    }
    const vars = snap.variants.filter(v => v.itemId === it.id)
    for (const v of vars) {
      let cloudVarId = v.syncedCloudId || idMap[v.id]
      if (!cloudVarId) {
        const cv = await cloudApi.createVariant(cloudItemId, {
          label: v.label,
          kind: v.kind,
          contentMd: v.contentMd,
        })
        cloudVarId = cv.id
        idMap[v.id] = cloudVarId
        store.markSyncedCloudIds({ [v.id]: cloudVarId })
      } else {
        idMap[v.id] = cloudVarId
      }
    }
  }
  return { cloudMasterId, createdMaster }
}

function cleanupUnreferencedSyncedMasters(store: LocalStore): void {
  const after = store.snapshot()
  const referenced = collectReferencedMasterIds(after)
  const removable: string[] = []
  for (const m of after.masters) {
    if (!m.syncedCloudId) continue
    if (referenced.has(m.id)) continue
    const items = after.items.filter(i => i.masterId === m.id)
    const allItemsSynced = items.every(i => Boolean(i.syncedCloudId))
    if (allItemsSynced) removable.push(m.id)
  }
  if (removable.length) {
    store.removeSynced({ masterIds: removable })
  }
}

export async function syncAllLocalToCloud(
  cloudApi: CloudSyncApi = defaultApi,
  store: LocalStore = defaultLocalStore,
): Promise<SyncResult> {
  const snap = store.snapshot()
  const idMap: Record<string, string> = {}
  for (const m of snap.masters) if (m.syncedCloudId) idMap[m.id] = m.syncedCloudId
  for (const it of snap.items) if (it.syncedCloudId) idMap[it.id] = it.syncedCloudId
  for (const v of snap.variants) if (v.syncedCloudId) idMap[v.id] = v.syncedCloudId

  let syncedMasters = 0
  let syncedResumes = 0
  let skippedResumes = 0
  let syncedProgress = 0
  let quotaReached = false

  // 1. 幂等同步包含条目、已自定义抬头/默认皮肤/名称（或非唯一默认）的本地大简历母库；每条立即记录 syncedCloudId
  for (const m of snap.masters) {
    const items = snap.items.filter(i => i.masterId === m.id)
    const hasCustomSettings = Boolean(
      (m.headerMd || '').trim() ||
        (m.defaultTemplateId && m.defaultTemplateId !== 'plain') ||
        (m.defaultPaperOptsJson && m.defaultPaperOptsJson !== '{}') ||
        (m.name && m.name !== '我的大简历'),
    )
    if (!items.length && !hasCustomSettings && snap.masters.length === 1) continue
    const res = await ensureMasterSynced(m, snap, cloudApi, store, idMap)
    if (res.createdMaster) syncedMasters++
  }

  // 2. 逐份同步本地简历：成功一份即刻 remap progress 并从 localStore 移除，避免中途报错导致重试重复建份
  for (const r of snap.resumes) {
    if (quotaReached) {
      skippedResumes++
      continue
    }
    try {
      const cloudMasterId = r.masterId ? (idMap[r.masterId] ?? null) : null
      const cr = await cloudApi.createResume({
        masterId: cloudMasterId,
        originKind: r.originKind,
        templateId: safeSyncTemplateId(r.templateId),
        title: r.title,
        targetJd: r.targetJd,
        contentMd: r.contentMd,
        targetPages: r.targetPages,
      })
      const mappedSels = (r.selections ?? [])
        .map((s, idx) => ({
          itemId: idMap[s.itemId],
          variantId: s.variantId ? (idMap[s.variantId] ?? null) : null,
          ord: s.ord ?? idx,
        }))
        .filter(s => Boolean(s.itemId))
      if (mappedSels.length) {
        await cloudApi.saveSelections(cr.id, mappedSels)
      }
      if (r.extras && Object.keys(r.extras).length) {
        const cleanExtras: Record<string, string> = {}
        for (const k of ['photo', 'paper_opts', 'share_on'] as const) {
          if (typeof r.extras[k] === 'string') cleanExtras[k] = r.extras[k]
        }
        if (Object.keys(cleanExtras).length) {
          await cloudApi.saveExtras(cr.id, cleanExtras)
        }
      }
      idMap[r.id] = cr.id
      syncedResumes++
      store.remapProgressResume(r.id, cr.id)
      store.removeSynced({ resumeIds: [r.id] })
    } catch (e: unknown) {
      const err = e as { status?: number; code?: string }
      if (err?.status === 403 || err?.code === 'quota' || err?.code === 'quota_exceeded') {
        quotaReached = true
        skippedResumes++
      } else {
        throw e
      }
    }
  }

  // 3. 逐条合并收藏：仅移除云端确认成功的收藏，失败项保留待重试
  for (const tplId of snap.favorites) {
    if (!(tplId in CATALOG_MAP)) {
      store.removeSynced({ favoriteIds: [tplId] })
      continue
    }
    try {
      await cloudApi.setFavorite(tplId, true)
      store.removeSynced({ favoriteIds: [tplId] })
    } catch {
      // Keep failed favorite in localStore for retry
    }
  }

  // 4. 合并投递记录：绑定未同步本地简历的投递记录原样保留在 localStore，避免关联被清零
  const curSnap = store.snapshot()
  const remainingLocalResumes = new Set(curSnap.resumes.map(r => r.id))
  for (const p of curSnap.progress) {
    if (p.resumeId && isLocalId(p.resumeId) && remainingLocalResumes.has(p.resumeId)) {
      continue
    }
    const resumeId = p.resumeId && isLocalId(p.resumeId) ? null : (p.resumeId ?? null)
    await cloudApi.addProgress({
      name: p.name,
      post: p.post,
      workLocation: p.workLocation,
      status: p.status,
      channel: p.channel,
      link: p.link,
      mark: p.mark,
      resumeId,
    })
    syncedProgress++
    store.removeSynced({ progressIds: [p.id] })
  }

  // 5. 仅当已同步母库不再被任何残留本地简历引用时，才从 localStore 清理该母库
  cleanupUnreferencedSyncedMasters(store)

  return {
    syncedMasters,
    syncedResumes,
    skippedResumes,
    syncedProgress,
    quotaReached,
    idMap,
  }
}

export async function syncSingleResumeToCloud(
  localResumeId: string,
  cloudApi: CloudSyncApi = defaultApi,
  store: LocalStore = defaultLocalStore,
): Promise<{ cloudResumeId: string }> {
  const snap = store.snapshot()
  const r = snap.resumes.find(x => x.id === localResumeId)
  if (!r) throw new Error('本地简历不存在')

  const idMap: Record<string, string> = {}
  for (const m of snap.masters) if (m.syncedCloudId) idMap[m.id] = m.syncedCloudId
  for (const it of snap.items) if (it.syncedCloudId) idMap[it.id] = it.syncedCloudId
  for (const v of snap.variants) if (v.syncedCloudId) idMap[v.id] = v.syncedCloudId

  let cloudMasterId: string | null = r.masterId && !isLocalId(r.masterId) ? r.masterId : null
  const referencedItems = snap.items.filter(i => r.selections.some(s => s.itemId === i.id))
  if (r.masterId && isLocalId(r.masterId) && (referencedItems.length || snap.items.some(i => i.masterId === r.masterId))) {
    const m = snap.masters.find(x => x.id === r.masterId)
    if (m) {
      const res = await ensureMasterSynced(m, snap, cloudApi, store, idMap)
      cloudMasterId = res.cloudMasterId
    }
  }

  const cr = await cloudApi.createResume({
    masterId: cloudMasterId,
    originKind: r.originKind,
    templateId: safeSyncTemplateId(r.templateId),
    title: r.title,
    targetJd: r.targetJd,
    contentMd: r.contentMd,
    targetPages: r.targetPages,
  })
  const mappedSels = r.selections
    .map((s, idx) => ({
      itemId: isLocalId(s.itemId) ? idMap[s.itemId] : s.itemId,
      variantId: s.variantId ? (isLocalId(s.variantId) ? (idMap[s.variantId] ?? null) : s.variantId) : null,
      ord: s.ord ?? idx,
    }))
    .filter(s => Boolean(s.itemId))
  if (mappedSels.length) await cloudApi.saveSelections(cr.id, mappedSels)
  if (r.extras && Object.keys(r.extras).length) await cloudApi.saveExtras(cr.id, r.extras)

  store.remapProgressResume(localResumeId, cr.id)
  store.removeSynced({ resumeIds: [localResumeId] })
  cleanupUnreferencedSyncedMasters(store)
  return { cloudResumeId: cr.id }
}
