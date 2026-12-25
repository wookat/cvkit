import { beforeEach, describe, expect, it } from 'vitest'
import { createLocalStore, dedupeResumeTitle, isLocalId } from './localStore'

function makeMemoryStorage() {
  const map = new Map<string, string>()
  return {
    map,
    quotaFail: false,
    getItem(k: string) { return map.get(k) ?? null },
    setItem(k: string, v: string) {
      if (this.quotaFail) {
        const err: any = new Error('QuotaExceededError')
        err.name = 'QuotaExceededError'
        throw err
      }
      map.set(k, v)
    },
    removeItem(k: string) { map.delete(k) },
  }
}

describe('web/src/core/localStore', () => {
  let mem: ReturnType<typeof makeMemoryStorage>
  let store: ReturnType<typeof createLocalStore>

  beforeEach(() => {
    mem = makeMemoryStorage()
    store = createLocalStore(mem)
  })

  it('initializes with a default local_m_* master and hasSyncableData() = false', () => {
    const masters = store.masters()
    expect(masters).toHaveLength(1)
    expect(isLocalId(masters[0].id)).toBe(true)
    expect(masters[0].id.startsWith('local_m_')).toBe(true)
    expect(store.hasSyncableData()).toBe(false)
  })

  it('creates local_r_* resumes, caps version history at 20, and restores snapshots', () => {
    const m = store.masters()[0]
    const r = store.createResume({ masterId: m.id, templateId: 'fg_26_cn_tech_senior', title: '前端简历', targetPages: 1 })
    expect(r.id.startsWith('local_r_')).toBe(true)
    expect(store.hasSyncableData()).toBe(true)

    store.updateResume(r.id, { contentMd: '## v0' })
    for (let i = 1; i <= 24; i++) {
      store.updateResume(r.id, { contentMd: `## v${i}` })
    }
    const versions = store.resumeVersions(r.id)
    expect(versions).toHaveLength(20)
    expect(versions[0].preview).toContain('## v23')

    const restored = store.restoreVersion(r.id, versions[0].id)
    expect(restored.contentMd).toBe('## v23')
    expect(store.resume(r.id)?.contentMd).toBe('## v23')
  })

  it('supports master item/variant CRUD, favorites, and progress with local_* IDs', () => {
    const m = store.masters()[0]
    const it = store.createItem(m.id, { section: 'project', title: '项目一' })
    expect(it.id.startsWith('local_i_')).toBe(true)
    const v = store.createVariant(it.id, { label: '前端版', contentMd: '- React' })
    expect(v.id.startsWith('local_v_')).toBe(true)

    store.updateItem(it.id, { title: '项目一改' })
    store.updateVariant(v.id, { contentMd: '- React 19' })
    expect(store.items(m.id)[0].title).toBe('项目一改')
    expect(store.variants(it.id)[0].contentMd).toBe('- React 19')

    // Deleting a selected variant falls back cleanly without leaving dangling variantId
    const v2 = store.createVariant(it.id, { label: '精简版', contentMd: '- React' })
    const r = store.createResume({ masterId: m.id, templateId: 'fg_26_cn_tech_senior', title: 'T' })
    store.saveSelections(r.id, [{ itemId: it.id, variantId: v.id, ord: 0 }])
    store.deleteVariant(v.id)
    expect(store.resume(r.id)?.selections[0].variantId).toBe(v2.id)

    store.setFavorite('fg_26_cn_tech_senior', true)
    expect(store.favorites()).toEqual(['fg_26_cn_tech_senior'])

    const p = store.addProgress({ name: '字节', post: '前端', status: '一面' })
    expect(p.id.startsWith('local_p_')).toBe(true)
    store.updateProgress(p.id, { status: 'Offer' })
    expect(store.progressList()[0].status).toBe('Offer')
  })

  it('throws a friendly Chinese error on QuotaExceededError without corrupting saved state', () => {
    const r = store.createResume({ templateId: 'fg_26_cn_tech_senior', title: '草稿' })
    const beforeRaw = mem.map.get('cvkit:guest:v1')
    mem.quotaFail = true
    expect(() => store.updateResume(r.id, { contentMd: 'big' })).toThrow(/本地存储空间已满/)
    expect(mem.map.get('cvkit:guest:v1')).toBe(beforeRaw)
  })

  it('caches snapshots in memory, deletes masters safely, and round-trips JSON backups with strict validation', () => {
    let reads = 0
    const origGet = mem.getItem.bind(mem)
    mem.getItem = (k: string) => { reads++; return origGet(k) }

    const s2 = createLocalStore(mem)
    const m1 = s2.masters()[0]
    const m2 = s2.createMaster('后端母库')
    const it = s2.createItem(m2.id, { section: 'project', title: '高并发网关' })
    const v = s2.createVariant(it.id, { label: '默认', contentMd: '- QPS 10w' })
    const r = s2.createResume({ masterId: m2.id, templateId: 'fg_26_cn_tech_senior', title: '后端简历' })
    s2.saveSelections(r.id, [{ itemId: it.id, variantId: v.id, ord: 0 }])

    // In-memory cache avoids re-reading storage on consecutive reads
    const readsBefore = reads
    s2.masters()
    s2.resumes()
    s2.masterBundle(m2.id)
    expect(reads).toBe(readsBefore)

    // Bundle returns items + variantsByItem
    const bundle = s2.masterBundle(m2.id)
    expect(bundle.items).toHaveLength(1)
    expect(bundle.variantsByItem[it.id]).toHaveLength(1)

    // JSON backup round-trip + malformed backup protection
    const json = s2.exportBackup()
    expect(() => s2.importBackup('{bad json')).toThrow()
    expect(() => s2.importBackup(JSON.stringify({ version: 999 }))).toThrow()
    expect(s2.resumes()).toHaveLength(1) // existing state untouched after failed import

    const s3 = createLocalStore(makeMemoryStorage())
    const stats = s3.importBackup(json)
    expect(stats.resumes).toBe(1)
    expect(stats.items).toBe(1)
    expect(s3.resumes()[0].title).toBe('后端简历')

    // Deleting a master unlinks resume.masterId without deleting the resume
    s2.deleteMaster(m2.id)
    expect(s2.masters().map(x => x.id)).toEqual([m1.id])
    expect(s2.resume(r.id)?.masterId).toBeNull()
  })

  it('rejects nested malformed backups / non-local IDs and isolates memCache from external mutations', () => {
    const r = store.createResume({ templateId: 'fg_26_cn_tech_senior', title: '安全草稿' })
    store.setFavorite('fg_26_cn_tech_senior', true)

    // Nested null & cloud-ID poisoning must be rejected without corrupting state
    expect(() => store.importBackup(JSON.stringify({
      version: 1,
      masters: [null],
      items: [],
      variants: [],
      resumes: [{ id: 'r_cloud' }],
      favorites: [],
      progress: [],
    }))).toThrow()
    expect(() => store.importBackup(JSON.stringify({
      version: 1,
      masters: [{ id: 'cloud_m1', name: 'bad', createdAt: 1, updatedAt: 1 }],
      items: [],
      variants: [],
      resumes: [],
      favorites: [],
      progress: [],
    }))).toThrow()
    expect(store.resumes()).toHaveLength(1)
    expect(store.resume(r.id)?.title).toBe('安全草稿')

    // Mutating returned references must not poison memCache
    const favs = store.favorites()
    favs.push('hacked')
    expect(store.favorites()).toEqual(['fg_26_cn_tech_senior'])

    const snap = store.snapshot()
    snap.resumes.length = 0
    expect(store.resumes()).toHaveLength(1)

    // Unknown/deleted legacy templateId normalizes defensively to DEFAULT_TEMPLATE_ID
    const leg = store.createResume({ templateId: '22', title: '旧模板草稿' })
    expect(leg.templateId).toBe('fg_26_cn_tech_senior')

    // Legacy v1 backup with snake_case update_time migrates cleanly to camelCase updatedAt
    const legacyBackup = JSON.stringify({
      version: 1,
      masters: [{ id: 'local_m_leg', name: '旧母库', createdAt: 100, updatedAt: 100 }],
      items: [],
      variants: [],
      resumes: [],
      favorites: [],
      progress: [{ id: 'local_p_leg', name: '旧公司', post: '前端', status: '一面', update_time: 1700000000000 }],
    })
    store.importBackup(legacyBackup)
    expect(store.progressList()[0].updatedAt).toBe(1700000000000)
    expect(store.progressEvents('local_p_leg')).toEqual([{ status: '一面', time: 1700000000000 }])
  })

  it('preserves progress transition events across backup export/import and deduplicates default titles', () => {
    const p = store.addProgress({ name: '字节跳动', post: '前端', status: '已投递' })
    store.updateProgress(p.id, { status: '一面' })
    store.updateProgress(p.id, { status: 'Offer' })
    const raw = store.exportBackup()

    const restored = createLocalStore(makeMemoryStorage())
    restored.importBackup(raw)
    expect(restored.progressEvents(p.id).map(e => e.status)).toEqual(['Offer', '一面', '已投递'])

    expect(dedupeResumeTitle('社招前端', [])).toBe('社招前端')
    expect(dedupeResumeTitle('社招前端', ['社招前端'])).toBe('社招前端 #2')
    expect(dedupeResumeTitle('社招前端', ['社招前端', '社招前端 #2'])).toBe('社招前端 #3')
  })

  it('supports master workbench settings, clone, period/unified/kind, last-variant guard, activities cap, and resume originKind', () => {
    const m = store.masters()[0]
    expect(m.defaultTemplateId).toBe('plain')
    expect(m.headerMd).toBe('')

    store.updateMaster(m.id, {
      name: '林见微的大简历',
      defaultTemplateId: 'fg_06_london_minimal',
      headerMd: '# 林见微\n:email: lin@example.com',
      defaultPaperOptsJson: JSON.stringify({ paperSize: 'letter', atsBlind: true }),
    })
    const updated = store.masters()[0]
    expect(updated.defaultTemplateId).toBe('fg_06_london_minimal')
    expect(updated.headerMd).toContain('# 林见微')

    const it = store.createItem(m.id, {
      section: 'work',
      title: '字节跳动 · 后端研发',
      period: '2023.07 - 至今',
      unified: true,
    })
    expect(it.period).toBe('2023.07 - 至今')
    expect(it.unified).toBe(true)

    const vOrigin = store.createVariant(it.id, { label: '原始母本', contentMd: '- 完整细节' })
    expect(vOrigin.kind).toBe('origin')
    expect(() => store.deleteVariant(vOrigin.id)).toThrow(/至少保留/)

    const vBranch = store.createVariant(it.id, { label: '架构师版', kind: 'branch', contentMd: '- 架构视角' })
    expect(vBranch.kind).toBe('branch')
    store.deleteVariant(vBranch.id)
    expect(store.variants(it.id)).toHaveLength(1)

    // Clone copies settings, items, and variants into a new local master
    const cloned = store.cloneMaster(m.id, '算法方向副本')
    expect(cloned.name).toBe('算法方向副本')
    expect(cloned.defaultTemplateId).toBe('fg_06_london_minimal')
    expect(cloned.headerMd).toContain('# 林见微')
    const clonedBundle = store.masterBundle(cloned.id)
    expect(clonedBundle.items).toHaveLength(1)
    expect(clonedBundle.items[0].period).toBe('2023.07 - 至今')
    expect(clonedBundle.items[0].unified).toBe(true)
    expect(clonedBundle.variantsByItem[clonedBundle.items[0].id][0].kind).toBe('origin')

    // Activities recorded chronologically (desc default, asc supported) and capped at 200
    const actsDesc = store.masterActivities(m.id)
    expect(actsDesc.length).toBeGreaterThanOrEqual(3)
    expect(actsDesc[0].createdAt).toBeGreaterThanOrEqual(actsDesc[actsDesc.length - 1].createdAt)
    const actsAsc = store.masterActivities(m.id, { order: 'asc' })
    expect(actsAsc[0].createdAt).toBeLessThanOrEqual(actsAsc[actsAsc.length - 1].createdAt)

    // Explicit originKind separation on derived vs standalone resumes
    const standalone = store.createResume({ templateId: 'fg_26_cn_tech_senior', title: '模板独立简历' })
    expect(standalone.originKind).toBe('standalone')
    const derived = store.createResume({
      masterId: m.id,
      originKind: 'master_derived',
      templateId: 'fg_26_cn_tech_senior',
      title: '字节定制简历',
      targetJd: '高级后端',
    })
    expect(derived.originKind).toBe('master_derived')
    const bundle = store.masterBundle(m.id)
    expect(bundle.derivedResumes?.map(x => x.id)).toEqual([derived.id])
  })
})
