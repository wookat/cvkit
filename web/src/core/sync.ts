// 访客本地数据 → Z Account 云端幂等同步（支持全量合并、配额满优雅保留未同步草稿、单份同步）
import { api as defaultApi } from './api/client'
import { localStore as defaultLocalStore, type LocalStore } from './localStore'

export interface CloudSyncApi {
  createMaster: (name: string) => Promise<{ id: string }>
  createItem: (masterId: string, b: { section: string; title: string; sort?: number }) => Promise<{ id: string }>
  createVariant: (itemId: string, b: { label: string; contentMd: string }) => Promise<{ id: string }>
  createResume: (b: { masterId?: string | null; templateId: string; title?: string; targetJd?: string; contentMd?: string; targetPages?: number | null }) => Promise<{ id: string }>
  updateResume: (id: string, b: { contentMd?: string; targetPages?: number | null }) => Promise<any>
  saveSelections: (id: string, list: Array<{ itemId: string; variantId?: string | null; ord: number }>) => Promise<any>
  saveExtras: (id: string, map: Record<string, string>) => Promise<any>
  setFavorite: (tplId: string, on: boolean) => Promise<any>
  addProgress: (b: any) => Promise<{ id: string }>
}

export interface SyncResult {
  syncedMasters: number
  syncedResumes: number
  skippedResumes: number
  syncedProgress: number
  quotaReached: boolean
  idMap: Record<string, string>
}

export async function syncAllLocalToCloud(
  cloudApi: CloudSyncApi = defaultApi,
  store: LocalStore = defaultLocalStore,
): Promise<SyncResult> {
  const snap = store.snapshot()
  const idMap: Record<string, string> = {}
  const syncedMasterIds: string[] = []
  const syncedResumeIds: string[] = []
  const syncedProgressIds: string[] = []
  let skippedResumes = 0
  let quotaReached = false

  // 1. 同步包含条目的本地大简历母库（或改过名的母库）
  for (const m of snap.masters) {
    const items = snap.items.filter(i => i.masterId === m.id).sort((a, b) => a.sort - b.sort)
    if (!items.length && snap.masters.length === 1) continue
    const cm = await cloudApi.createMaster(m.name)
    idMap[m.id] = cm.id
    for (const it of items) {
      const ci = await cloudApi.createItem(cm.id, { section: it.section, title: it.title, sort: it.sort })
      idMap[it.id] = ci.id
      const vars = snap.variants.filter(v => v.itemId === it.id)
      for (const v of vars) {
        const cv = await cloudApi.createVariant(ci.id, { label: v.label, contentMd: v.contentMd })
        idMap[v.id] = cv.id
      }
    }
    syncedMasterIds.push(m.id)
  }

  // 2. 逐份同步本地简历（遇到 Free 配额满优雅停止，未同步草稿原样保留在 localStore）
  for (const r of snap.resumes) {
    if (quotaReached) {
      skippedResumes++
      continue
    }
    try {
      const cloudMasterId = r.masterId ? (idMap[r.masterId] ?? null) : null
      const cr = await cloudApi.createResume({
        masterId: cloudMasterId,
        templateId: r.templateId,
        title: r.title,
        targetJd: r.targetJd,
        contentMd: r.contentMd,
        targetPages: r.targetPages,
      })
      if (r.contentMd) {
        await cloudApi.updateResume(cr.id, { contentMd: r.contentMd, targetPages: r.targetPages })
      }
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
        await cloudApi.saveExtras(cr.id, r.extras)
      }
      idMap[r.id] = cr.id
      syncedResumeIds.push(r.id)
    } catch (e: any) {
      if (e?.status === 403 || e?.code === 'quota') {
        quotaReached = true
        skippedResumes++
      } else {
        throw e
      }
    }
  }

  // 3. 合并收藏
  for (const tplId of snap.favorites) {
    await cloudApi.setFavorite(tplId, true).catch(() => {})
  }

  // 4. 合并投递记录（若绑定的本地简历尚未同步，保留原 local_* 或置空避免悬空）
  for (const p of snap.progress) {
    const mappedResumeId = p.resumeId ? (idMap[p.resumeId] ?? null) : null
    await cloudApi.addProgress({
      name: p.name,
      post: p.post,
      workLocation: p.workLocation,
      status: p.status,
      channel: p.channel,
      link: p.link,
      mark: p.mark,
      resumeId: mappedResumeId,
    })
    syncedProgressIds.push(p.id)
  }

  store.removeSynced({
    masterIds: syncedMasterIds,
    resumeIds: syncedResumeIds,
    progressIds: syncedProgressIds,
    clearFavorites: true,
  })

  return {
    syncedMasters: syncedMasterIds.length,
    syncedResumes: syncedResumeIds.length,
    skippedResumes,
    syncedProgress: syncedProgressIds.length,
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
  let cloudMasterId: string | null = null
  const referencedItems = snap.items.filter(i => r.selections.some(s => s.itemId === i.id))
  if (referencedItems.length && r.masterId) {
    const m = snap.masters.find(x => x.id === r.masterId)
    const cm = await cloudApi.createMaster(m?.name || '同步大简历')
    cloudMasterId = cm.id
    for (const it of referencedItems) {
      const ci = await cloudApi.createItem(cm.id, { section: it.section, title: it.title, sort: it.sort })
      idMap[it.id] = ci.id
      for (const v of snap.variants.filter(x => x.itemId === it.id)) {
        const cv = await cloudApi.createVariant(ci.id, { label: v.label, contentMd: v.contentMd })
        idMap[v.id] = cv.id
      }
    }
  }

  const cr = await cloudApi.createResume({
    masterId: cloudMasterId,
    templateId: r.templateId,
    title: r.title,
    targetJd: r.targetJd,
    contentMd: r.contentMd,
    targetPages: r.targetPages,
  })
  if (r.contentMd) {
    await cloudApi.updateResume(cr.id, { contentMd: r.contentMd, targetPages: r.targetPages })
  }
  const mappedSels = r.selections
    .map((s, idx) => ({
      itemId: idMap[s.itemId],
      variantId: s.variantId ? (idMap[s.variantId] ?? null) : null,
      ord: s.ord ?? idx,
    }))
    .filter(s => Boolean(s.itemId))
  if (mappedSels.length) await cloudApi.saveSelections(cr.id, mappedSels)
  if (r.extras && Object.keys(r.extras).length) await cloudApi.saveExtras(cr.id, r.extras)

  store.removeSynced({ resumeIds: [localResumeId] })
  return { cloudResumeId: cr.id }
}
