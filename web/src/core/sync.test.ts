import { describe, expect, it } from 'vitest'
import { createLocalStore } from './localStore'
import { createRepo } from './repo'
import { syncAllLocalToCloud, syncSingleResumeToCloud, type CloudSyncApi } from './sync'

function makeMemoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, v) },
    removeItem: (k: string) => { map.delete(k) },
  }
}

function makeFakeCloudApi(opts: { resumeQuota?: number } = {}) {
  let seq = 0
  const nextId = (p: string) => `${p}_cloud_${++seq}`
  const state = {
    masters: [] as any[],
    items: [] as any[],
    variants: [] as any[],
    resumes: [] as any[],
    selections: new Map<string, any[]>(),
    extras: new Map<string, Record<string, string>>(),
    favorites: new Set<string>(),
    progress: [] as any[],
  }

  const cloud: CloudSyncApi & Record<string, any> = {
    _state: state,
    async masters() { return state.masters },
    async createMaster(name: string) {
      const row = { id: nextId('m'), name }
      state.masters.push(row)
      return row
    },
    async createItem(masterId: string, b: { section: string; title: string; sort?: number }) {
      const row = { id: nextId('i'), masterId, ...b }
      state.items.push(row)
      return row
    },
    async createVariant(itemId: string, b: { label: string; contentMd: string }) {
      const row = { id: nextId('v'), itemId, ...b }
      state.variants.push(row)
      return row
    },
    async resumes() { return state.resumes },
    async resume(id: string) {
      const r = state.resumes.find(x => x.id === id)
      if (!r) throw new Error('not found')
      return { ...r, selections: state.selections.get(id) ?? [], extras: Object.entries(state.extras.get(id) ?? {}).map(([fieldKey, valueMd]) => ({ fieldKey, valueMd })) }
    },
    async createResume(b: any) {
      if (opts.resumeQuota !== undefined && state.resumes.length >= opts.resumeQuota) {
        const err: any = new Error('云端简历份数已达上限')
        err.status = 403
        err.code = 'quota'
        throw err
      }
      const row = { id: nextId('r'), ...b }
      state.resumes.push(row)
      return row
    },
    async updateResume(id: string, b: any) {
      const r = state.resumes.find(x => x.id === id)
      if (r) Object.assign(r, b)
      return { ok: true }
    },
    async saveSelections(id: string, list: any[]) {
      state.selections.set(id, list)
      return { ok: true }
    },
    async saveExtras(id: string, map: Record<string, string>) {
      state.extras.set(id, map)
      return { ok: true }
    },
    async setFavorite(tplId: string, on: boolean) {
      if (on) state.favorites.add(tplId)
      else state.favorites.delete(tplId)
      return { ok: true }
    },
    async addProgress(b: any) {
      const row = { id: nextId('p'), ...b }
      state.progress.push(row)
      return row
    },
  }
  return cloud
}

describe('Guest -> Cloud sync and hybrid repo', () => {
  it('syncs all local masters, items, variants, resumes, selections, extras, favorites, and progress with ID remapping', async () => {
    const store = createLocalStore(makeMemoryStorage())
    const m = store.masters()[0]
    const it = store.createItem(m.id, { section: 'project', title: '核心项目' })
    const v = store.createVariant(it.id, { label: '默认', contentMd: '- 提升 50%' })
    const r = store.createResume({ masterId: m.id, templateId: '22', title: '我的前端', targetPages: 1 })
    store.updateResume(r.id, { contentMd: '## 我的前端' })
    store.saveSelections(r.id, [{ itemId: it.id, variantId: v.id, ord: 0 }])
    store.saveExtras(r.id, { photo: 'data:image/jpeg;base64,AAAA' })
    store.setFavorite('22', true)
    store.addProgress({ name: '腾讯', post: '前端', resumeId: r.id })

    const cloud = makeFakeCloudApi()
    const res = await syncAllLocalToCloud(cloud, store)

    expect(res.syncedResumes).toBe(1)
    expect(res.skippedResumes).toBe(0)
    expect(res.quotaReached).toBe(false)
    expect(store.hasSyncableData()).toBe(false)

    const cloudR = cloud._state.resumes[0]
    expect(cloudR.contentMd).toBe('## 我的前端')
    expect(cloudR.targetPages).toBe(1)
    expect(cloud._state.selections.get(cloudR.id)).toEqual([
      { itemId: cloud._state.items[0].id, variantId: cloud._state.variants[0].id, ord: 0 },
    ])
    expect(cloud._state.extras.get(cloudR.id)).toEqual({ photo: 'data:image/jpeg;base64,AAAA' })
    expect(cloud._state.favorites.has('22')).toBe(true)
    expect(cloud._state.progress[0].resumeId).toBe(cloudR.id)
  })

  it('retains unsynced local resumes intact when Free 3-resume quota is reached and hybrid repo keeps them readable', async () => {
    const store = createLocalStore(makeMemoryStorage())
    const ids: string[] = []
    for (let i = 0; i < 5; i++) {
      const r = store.createResume({ templateId: '22', title: `本地简历 ${i}` })
      store.updateResume(r.id, { contentMd: `## 草稿 ${i}` })
      ids.push(r.id)
    }

    const cloud = makeFakeCloudApi({ resumeQuota: 3 })
    const res = await syncAllLocalToCloud(cloud, store)

    expect(res.syncedResumes).toBe(3)
    expect(res.skippedResumes).toBe(2)
    expect(res.quotaReached).toBe(true)
    expect(store.resumes()).toHaveLength(2)
    expect(store.hasSyncableData()).toBe(true)

    // Hybrid repo when authenticated lists 3 cloud + 2 remaining local, and reads local_* without 404
    const repo = createRepo(true, cloud as any, store)
    const combined = await repo.resumes()
    expect(combined).toHaveLength(5)
    expect(combined.filter(x => x.storage === 'cloud')).toHaveLength(3)
    expect(combined.filter(x => x.storage === 'local')).toHaveLength(2)

    const leftoverLocal = combined.find(x => x.storage === 'local')!
    const loaded = await repo.resume(leftoverLocal.id)
    expect(loaded.contentMd).toContain('## 草稿')
  })

  it('syncs a single targeted local resume via syncSingleResumeToCloud', async () => {
    const store = createLocalStore(makeMemoryStorage())
    const r1 = store.createResume({ templateId: '22', title: 'R1' })
    const r2 = store.createResume({ templateId: '26', title: 'R2' })
    store.updateResume(r1.id, { contentMd: '## R1' })

    const cloud = makeFakeCloudApi()
    const { cloudResumeId } = await syncSingleResumeToCloud(r1.id, cloud, store)
    expect(cloudResumeId).toContain('r_cloud_')
    expect(store.resumes().map(x => x.id)).toEqual([r2.id])
  })
})
