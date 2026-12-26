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
    async createMaster(
      nameOrOpts:
        | string
        | { name: string; defaultTemplateId?: string; headerMd?: string; defaultPaperOptsJson?: string },
    ) {
      const opts = typeof nameOrOpts === 'string' ? { name: nameOrOpts } : nameOrOpts
      const row = { id: nextId('m'), ...opts }
      state.masters.push(row)
      return row
    },
    async createItem(
      masterId: string,
      b: { section: string; title: string; period?: string; unified?: boolean; sort?: number },
    ) {
      const row = { id: nextId('i'), masterId, ...b }
      state.items.push(row)
      return row
    },
    async createVariant(itemId: string, b: { label: string; kind?: 'origin' | 'branch'; contentMd: string }) {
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
    const r = store.createResume({ masterId: m.id, templateId: 'fg_26_cn_tech_senior', title: '我的前端', targetPages: 1 })
    store.updateResume(r.id, { contentMd: '## 我的前端' })
    store.saveSelections(r.id, [{ itemId: it.id, variantId: v.id, ord: 0 }])
    store.saveExtras(r.id, { photo: 'data:image/jpeg;base64,AAAA' })
    store.setFavorite('fg_26_cn_tech_senior', true)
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
    expect(cloud._state.favorites.has('fg_26_cn_tech_senior')).toBe(true)
    expect(cloud._state.progress[0].resumeId).toBe(cloudR.id)
  })

  it('retains local master and progress links when Free 3-resume quota is reached, and retries without duplicating master', async () => {
    const store = createLocalStore(makeMemoryStorage())
    const m = store.masters()[0]
    const it1 = store.createItem(m.id, { section: 'project', title: 'P1' })
    const v1 = store.createVariant(it1.id, { label: '默认', contentMd: '- 量化成果' })
    const ids: string[] = []
    for (let i = 0; i < 5; i++) {
      const r = store.createResume({ masterId: m.id, templateId: 'fg_26_cn_tech_senior', title: `本地简历 ${i}` })
      store.updateResume(r.id, { contentMd: `## 草稿 ${i}` })
      store.saveSelections(r.id, [{ itemId: it1.id, variantId: v1.id, ord: 0 }])
      ids.push(r.id)
    }
    store.addProgress({ name: '阿里', post: '前端', resumeId: ids[3] })

    const cloud = makeFakeCloudApi({ resumeQuota: 3 })
    const res = await syncAllLocalToCloud(cloud, store)

    expect(res.syncedResumes).toBe(3)
    expect(res.skippedResumes).toBe(2)
    expect(res.quotaReached).toBe(true)
    expect(store.resumes()).toHaveLength(2)
    // Critical #2: local master, items, variants, and progress linked to unsynced local resume MUST remain intact
    expect(store.items(m.id)).toHaveLength(1)
    expect(store.variants(it1.id)).toHaveLength(1)
    expect(store.progressList()).toHaveLength(1)
    expect(store.progressList()[0].resumeId).toBe(ids[3])

    // Hybrid repo keeps leftover local resumes readable without 404
    const repo = createRepo(true, cloud as any, store)
    const combined = await repo.resumes()
    expect(combined).toHaveLength(5)
    expect(combined.filter(x => x.storage === 'local')).toHaveLength(2)
    const loaded = await repo.resume(ids[3])
    expect(loaded.contentMd).toBe('## 草稿 3')

    // After quota increases (e.g. upgraded to Pro), retrying reuses existing cloud master (no duplicate!) and links progress
    const upgradedCloud = makeFakeCloudApi({ resumeQuota: 20 })
    upgradedCloud._state.masters.push(...cloud._state.masters)
    upgradedCloud._state.items.push(...cloud._state.items)
    upgradedCloud._state.variants.push(...cloud._state.variants)
    const res2 = await syncAllLocalToCloud(upgradedCloud, store)
    expect(res2.syncedResumes).toBe(2)
    expect(upgradedCloud._state.masters).toHaveLength(1)
    expect(upgradedCloud._state.progress).toHaveLength(1)
    expect(upgradedCloud._state.progress[0].resumeId).toBe(res2.idMap[ids[3]])
    expect(store.hasSyncableData()).toBe(false)
  })

  it('syncs single resumes idempotently without duplicating shared master and remaps local progress', async () => {
    const store = createLocalStore(makeMemoryStorage())
    const m = store.masters()[0]
    const it1 = store.createItem(m.id, { section: 'project', title: 'P1' })
    const v1 = store.createVariant(it1.id, { label: '默认', contentMd: '- X' })
    const r1 = store.createResume({ masterId: m.id, templateId: 'fg_26_cn_tech_senior', title: 'R1' })
    const r2 = store.createResume({ masterId: m.id, templateId: 'fg_25_cn_campus_pro', title: 'R2' })
    store.updateResume(r1.id, { contentMd: '## R1' })
    store.saveSelections(r1.id, [{ itemId: it1.id, variantId: v1.id, ord: 0 }])
    store.saveSelections(r2.id, [{ itemId: it1.id, variantId: v1.id, ord: 0 }])
    store.addProgress({ name: '美团', post: '后端', resumeId: r1.id })

    const cloud = makeFakeCloudApi()
    const out1 = await syncSingleResumeToCloud(r1.id, cloud, store)
    expect(out1.cloudResumeId).toContain('r_cloud_')
    expect(store.progressList()[0].resumeId).toBe(out1.cloudResumeId)
    expect(store.items(m.id)).toHaveLength(1) // r2 still references m

    const out2 = await syncSingleResumeToCloud(r2.id, cloud, store)
    expect(out2.cloudResumeId).toContain('r_cloud_')
    expect(cloud._state.masters).toHaveLength(1) // master reused, NOT duplicated!
    expect(store.items(m.id)).toHaveLength(0) // cleaned up once last local resume synced
  })

  it('persists incremental sync on mid-flight error and retains failed favorites', async () => {
    const store = createLocalStore(makeMemoryStorage())
    const r1 = store.createResume({ templateId: 'fg_26_cn_tech_senior', title: 'R1' })
    const r2 = store.createResume({ templateId: 'fg_25_cn_campus_pro', title: 'R2' })
    store.setFavorite('fg_26_cn_tech_senior', true)

    let calls = 0
    const cloud = makeFakeCloudApi()
    const origCreate = cloud.createResume.bind(cloud)
    cloud.createResume = async (b: any) => {
      calls++
      if (calls === 2) throw new Error('transient 500')
      return origCreate(b)
    }
    cloud.setFavorite = async () => { throw new Error('fav fail') }

    await expect(syncAllLocalToCloud(cloud, store)).rejects.toThrow('transient 500')
    // R1 was already synced and removed so retry won't duplicate it; R2 and favorite remain
    expect(store.resumes().map(x => x.id)).toEqual([r2.id])
    expect(store.favorites()).toEqual(['fg_26_cn_tech_senior'])
  })

  it('syncs master workbench settings (defaultTemplateId, headerMd), item period/unified, variant kind, and resume originKind', async () => {
    const store = createLocalStore(makeMemoryStorage())
    const m = store.masters()[0]
    store.updateMaster(m.id, {
      name: '我的主库',
      defaultTemplateId: 'fg_06_london_minimal',
      headerMd: '# 林见微',
    })
    const it = store.createItem(m.id, { section: 'research', title: '顶会论文', period: '2024.01 - 2024.12', unified: true })
    store.createVariant(it.id, { label: '原始母本', kind: 'origin', contentMd: '- 详细实验' })
    store.createVariant(it.id, { label: '工程版', kind: 'branch', contentMd: '- 落地指标' })
    store.createResume({
      masterId: m.id,
      originKind: 'master_derived',
      templateId: 'fg_26_cn_tech_senior',
      title: '派生简历',
    })

    const cloud = makeFakeCloudApi()
    await syncAllLocalToCloud(cloud, store)
    expect(cloud._state.masters[0]).toMatchObject({
      name: '我的主库',
      defaultTemplateId: 'fg_06_london_minimal',
      headerMd: '# 林见微',
    })
    expect(cloud._state.items[0]).toMatchObject({
      section: 'research',
      period: '2024.01 - 2024.12',
      unified: true,
    })
    expect(cloud._state.variants.map((v: { kind?: string }) => v.kind)).toEqual(['origin', 'branch'])
    expect(cloud._state.resumes[0].originKind).toBe('master_derived')
  })

  it('detects customized header-only local master as syncable, filters unknown extras keys, and auto-creates cloud master for brand-new authed user', async () => {
    const store = createLocalStore(makeMemoryStorage())
    const m = store.masters()[0]
    store.updateMaster(m.id, { headerMd: '# 张敏\n:phone: 138-0000-0000' })
    expect(store.hasSyncableData()).toBe(true)

    const r = store.createResume({ templateId: 'fg_26_cn_tech_senior', title: '带扩展草稿' })
    store.saveExtras(r.id, { photo: '/i/abc123def456.webp', unknown_legacy_key: 'bad' })

    const cloud = makeFakeCloudApi()
    await syncAllLocalToCloud(cloud, store)
    expect(cloud._state.masters).toHaveLength(1)
    expect(cloud._state.masters[0].headerMd).toContain('张敏')
    expect(cloud._state.extras.get(cloud._state.resumes[0].id)).toEqual({ photo: '/i/abc123def456.webp' })
    expect(store.hasSyncableData()).toBe(false)

    // Brand-new authed user with 0 cloud masters & empty local store auto-initializes a cloud master
    const freshStore = createLocalStore(makeMemoryStorage())
    const emptyCloud = makeFakeCloudApi()
    const repo = createRepo(true, emptyCloud as any, freshStore)
    const masters = await repo.masters()
    expect(masters).toHaveLength(1)
    expect(masters[0].storage).toBe('cloud')
    expect(emptyCloud._state.masters).toHaveLength(1)
  })
})
