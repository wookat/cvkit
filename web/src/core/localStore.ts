// 免登录本地优先存储（localStorage['cvkit:guest:v1']），所有本地资源统一带 local_* 前缀
import { STORAGE_KEYS } from './storage'

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface LocalMaster {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  storage: 'local'
  syncedCloudId?: string
}

export interface LocalItem {
  id: string
  masterId: string
  section: string
  title: string
  sort: number
  metaJson: string
  createdAt: number
  updatedAt: number
  syncedCloudId?: string
}

export interface LocalVariant {
  id: string
  itemId: string
  label: string
  contentMd: string
  createdAt: number
  syncedCloudId?: string
}

export interface LocalSelection {
  itemId: string
  variantId: string | null
  ord: number
  overridesJson?: string
}

export interface LocalVersion {
  id: string
  contentMd: string
  created_at: number
}

export interface LocalResume {
  id: string
  masterId: string | null
  templateId: string
  title: string
  targetJd: string
  contentMd: string
  targetPages: number | null
  selections: LocalSelection[]
  extras: Record<string, string>
  versions: LocalVersion[]
  createdAt: number
  updatedAt: number
  storage: 'local'
}

export interface LocalProgress {
  id: string
  name: string
  post: string
  workLocation: string
  status: string
  channel: string
  link: string
  mark: string
  resumeId: string | null
  update_time: number
  createdAt: number
  storage: 'local'
}

export interface GuestStoreData {
  version: 1
  dirty: boolean
  masters: LocalMaster[]
  items: LocalItem[]
  variants: LocalVariant[]
  resumes: LocalResume[]
  favorites: string[]
  progress: LocalProgress[]
}

const KEY = STORAGE_KEYS.guest
const MAX_VERSIONS = 20

export function isLocalId(id?: string | null): boolean {
  return Boolean(id && id.startsWith('local_'))
}

function genId(prefix: 'm' | 'i' | 'v' | 'r' | 'p' | 'ver'): string {
  const rand = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
    : Math.random().toString(36).slice(2) + Date.now().toString(36)
  return `local_${prefix}_${rand}`
}

function defaultStorage(): StorageLike {
  if (typeof localStorage !== 'undefined') return localStorage
  const mem = new Map<string, string>()
  return {
    getItem: k => mem.get(k) ?? null,
    setItem: (k, v) => { mem.set(k, v) },
    removeItem: k => { mem.delete(k) },
  }
}

function emptyStore(): GuestStoreData {
  const ts = Date.now()
  return {
    version: 1,
    dirty: false,
    masters: [{ id: genId('m'), name: '我的大简历', createdAt: ts, updatedAt: ts, storage: 'local' }],
    items: [],
    variants: [],
    resumes: [],
    favorites: [],
    progress: [],
  }
}

export function createLocalStore(backing?: StorageLike) {
  const storage = backing ?? defaultStorage()
  let memCache: GuestStoreData | null = null

  if (!backing && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', (ev) => {
      if (!ev.key || ev.key === KEY) memCache = null
    })
  }

  function cloneData(d: GuestStoreData): GuestStoreData {
    return {
      ...d,
      masters: d.masters.map(m => ({ ...m })),
      items: d.items.map(i => ({ ...i })),
      variants: d.variants.map(v => ({ ...v })),
      resumes: d.resumes.map(r => ({
        ...r,
        selections: r.selections.map(s => ({ ...s })),
        extras: { ...(r.extras || {}) },
        versions: r.versions.map(v => ({ ...v })),
      })),
      favorites: [...d.favorites],
      progress: d.progress.map(p => ({ ...p })),
    }
  }

  function read(): GuestStoreData {
    if (memCache) return memCache
    try {
      const raw = storage.getItem(KEY)
      if (!raw) {
        const init = emptyStore()
        try { storage.setItem(KEY, JSON.stringify(init)) } catch {}
        memCache = init
        return init
      }
      const parsed = JSON.parse(raw) as Partial<GuestStoreData>
      if (parsed && parsed.version === 1 && Array.isArray(parsed.masters)) {
        const data: GuestStoreData = {
          version: 1,
          dirty: Boolean(parsed.dirty),
          masters: parsed.masters.length ? parsed.masters : emptyStore().masters,
          items: Array.isArray(parsed.items) ? parsed.items : [],
          variants: Array.isArray(parsed.variants) ? parsed.variants : [],
          resumes: Array.isArray(parsed.resumes) ? parsed.resumes : [],
          favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
          progress: Array.isArray(parsed.progress) ? parsed.progress : [],
        }
        memCache = data
        return data
      }
    } catch {}
    const init = emptyStore()
    memCache = init
    return init
  }

  function write(data: GuestStoreData): void {
    try {
      storage.setItem(KEY, JSON.stringify(data))
      memCache = data
    } catch (err: any) {
      if (err?.name === 'QuotaExceededError' || /quota/i.test(String(err?.message))) {
        throw new Error('本地存储空间已满，请压缩照片、删除旧草稿或登录 Zalize 账号同步到云端')
      }
      throw err
    }
  }

  function mutate<T>(fn: (data: GuestStoreData) => T, markDirty = true): T {
    const data = cloneData(read())
    const result = fn(data)
    if (markDirty) data.dirty = true
    write(data)
    return result
  }

  return {
    snapshot(): GuestStoreData {
      return read()
    },

    hasSyncableData(): boolean {
      const d = read()
      return d.resumes.length > 0 || d.items.length > 0 || d.favorites.length > 0 || d.progress.length > 0 || d.masters.length > 1
    },

    summary(): { resumes: number; items: number; favorites: number; progress: number; extraMasters: number } {
      const d = read()
      return {
        resumes: d.resumes.length,
        items: d.items.length,
        favorites: d.favorites.length,
        progress: d.progress.length,
        extraMasters: Math.max(0, d.masters.length - 1),
      }
    },

    clearAll(): void {
      memCache = null
      storage.removeItem(KEY)
    },

    exportBackup(): string {
      return JSON.stringify({
        app: 'cvkit',
        exportedAt: new Date().toISOString(),
        data: read(),
      }, null, 2)
    },

    importBackup(rawJson: string): { masters: number; items: number; resumes: number; progress: number } {
      let parsed: any
      try {
        parsed = JSON.parse(rawJson)
      } catch {
        throw new Error('备份文件不是合法的 JSON 格式')
      }
      const payload = parsed?.data ?? parsed
      if (
        !payload ||
        payload.version !== 1 ||
        !Array.isArray(payload.masters) ||
        !Array.isArray(payload.items) ||
        !Array.isArray(payload.variants) ||
        !Array.isArray(payload.resumes) ||
        !Array.isArray(payload.favorites) ||
        !Array.isArray(payload.progress)
      ) {
        throw new Error('备份文件结构无效或版本不兼容')
      }
      const next: GuestStoreData = {
        version: 1,
        dirty: true,
        masters: payload.masters.length ? payload.masters : emptyStore().masters,
        items: payload.items,
        variants: payload.variants,
        resumes: payload.resumes,
        favorites: payload.favorites,
        progress: payload.progress,
      }
      write(next)
      return {
        masters: next.masters.length,
        items: next.items.length,
        resumes: next.resumes.length,
        progress: next.progress.length,
      }
    },

    markSyncedCloudIds(idMap: Record<string, string>): void {
      const data = cloneData(read())
      let changed = false
      for (const m of data.masters) {
        if (idMap[m.id] && m.syncedCloudId !== idMap[m.id]) {
          m.syncedCloudId = idMap[m.id]
          changed = true
        }
      }
      for (const it of data.items) {
        if (idMap[it.id] && it.syncedCloudId !== idMap[it.id]) {
          it.syncedCloudId = idMap[it.id]
          changed = true
        }
      }
      for (const v of data.variants) {
        if (idMap[v.id] && v.syncedCloudId !== idMap[v.id]) {
          v.syncedCloudId = idMap[v.id]
          changed = true
        }
      }
      if (changed) write(data)
    },

    remapProgressResume(oldResumeId: string, newResumeId: string): void {
      const data = cloneData(read())
      let changed = false
      for (const p of data.progress) {
        if (p.resumeId === oldResumeId) {
          p.resumeId = newResumeId
          changed = true
        }
      }
      if (changed) write(data)
    },

    removeSynced(ids: {
      masterIds?: string[]
      resumeIds?: string[]
      progressIds?: string[]
      favoriteIds?: string[]
      clearFavorites?: boolean
    }): void {
      const data = cloneData(read())
      const mSet = new Set(ids.masterIds ?? [])
      const rSet = new Set(ids.resumeIds ?? [])
      const pSet = new Set(ids.progressIds ?? [])
      const fSet = new Set(ids.favoriteIds ?? [])

      if (mSet.size) {
        data.masters = data.masters.filter(m => !mSet.has(m.id))
        const removedItems = new Set(data.items.filter(i => mSet.has(i.masterId)).map(i => i.id))
        data.items = data.items.filter(i => !mSet.has(i.masterId))
        data.variants = data.variants.filter(v => !removedItems.has(v.itemId))
      }
      if (rSet.size) {
        data.resumes = data.resumes.filter(r => !rSet.has(r.id))
      }
      if (pSet.size) {
        data.progress = data.progress.filter(p => !pSet.has(p.id))
      }
      if (fSet.size) {
        data.favorites = data.favorites.filter(f => !fSet.has(f))
      }
      if (ids.clearFavorites) {
        data.favorites = []
      }
      if (!data.masters.length) {
        const ts = Date.now()
        data.masters = [{ id: genId('m'), name: '我的大简历', createdAt: ts, updatedAt: ts, storage: 'local' }]
      }
      data.dirty = data.resumes.length > 0 || data.items.length > 0 || data.favorites.length > 0 || data.progress.length > 0 || data.masters.length > 1
      write(data)
    },

    // ---- Masters ----
    masters(): LocalMaster[] {
      return read().masters
    },
    createMaster(name: string): LocalMaster {
      return mutate(d => {
        const ts = Date.now()
        const row: LocalMaster = { id: genId('m'), name: name || '我的大简历', createdAt: ts, updatedAt: ts, storage: 'local' }
        d.masters.push(row)
        return row
      })
    },
    renameMaster(id: string, name: string): void {
      mutate(d => {
        const m = d.masters.find(x => x.id === id)
        if (m) { m.name = name; m.updatedAt = Date.now() }
      })
    },
    deleteMaster(id: string): void {
      mutate(d => {
        d.masters = d.masters.filter(m => m.id !== id)
        const removedItems = new Set(d.items.filter(i => i.masterId === id).map(i => i.id))
        d.items = d.items.filter(i => i.masterId !== id)
        d.variants = d.variants.filter(v => !removedItems.has(v.itemId))
        for (const r of d.resumes) {
          if (r.masterId === id) r.masterId = null
          r.selections = r.selections.filter(s => !removedItems.has(s.itemId))
        }
        if (!d.masters.length) {
          const ts = Date.now()
          d.masters = [{ id: genId('m'), name: '我的大简历', createdAt: ts, updatedAt: ts, storage: 'local' }]
        }
      })
    },
    masterBundle(masterId: string): { items: LocalItem[]; variantsByItem: Record<string, LocalVariant[]> } {
      const d = read()
      const items = d.items.filter(i => i.masterId === masterId).sort((a, b) => a.sort - b.sort)
      const variantsByItem: Record<string, LocalVariant[]> = {}
      for (const it of items) variantsByItem[it.id] = []
      for (const v of d.variants) {
        if (v.itemId in variantsByItem) variantsByItem[v.itemId].push(v)
      }
      return { items, variantsByItem }
    },

    // ---- Items & Variants ----
    items(masterId: string): LocalItem[] {
      return read().items.filter(i => i.masterId === masterId).sort((a, b) => a.sort - b.sort)
    },
    createItem(masterId: string, b: { section: string; title: string; sort?: number }): LocalItem {
      return mutate(d => {
        const ts = Date.now()
        const row: LocalItem = {
          id: genId('i'), masterId, section: b.section, title: b.title,
          sort: b.sort ?? d.items.filter(x => x.masterId === masterId).length,
          metaJson: '{}', createdAt: ts, updatedAt: ts,
        }
        d.items.push(row)
        return row
      })
    },
    updateItem(itemId: string, b: { section?: string; title?: string; sort?: number }): void {
      mutate(d => {
        const it = d.items.find(x => x.id === itemId)
        if (!it) return
        if (b.section !== undefined) it.section = b.section
        if (b.title !== undefined) it.title = b.title
        if (b.sort !== undefined) it.sort = b.sort
        it.updatedAt = Date.now()
      })
    },
    deleteItem(itemId: string): void {
      mutate(d => {
        d.items = d.items.filter(x => x.id !== itemId)
        d.variants = d.variants.filter(v => v.itemId !== itemId)
        for (const r of d.resumes) {
          r.selections = r.selections.filter(s => s.itemId !== itemId)
        }
      })
    },

    variants(itemId: string): LocalVariant[] {
      return read().variants.filter(v => v.itemId === itemId)
    },
    createVariant(itemId: string, b: { label: string; contentMd: string }): LocalVariant {
      return mutate(d => {
        const row: LocalVariant = { id: genId('v'), itemId, label: b.label || '默认', contentMd: b.contentMd, createdAt: Date.now() }
        d.variants.push(row)
        return row
      })
    },
    updateVariant(variantId: string, b: { label?: string; contentMd?: string }): void {
      mutate(d => {
        const v = d.variants.find(x => x.id === variantId)
        if (!v) return
        if (b.label !== undefined) v.label = b.label
        if (b.contentMd !== undefined) v.contentMd = b.contentMd
      })
    },
    deleteVariant(variantId: string): void {
      mutate(d => {
        const target = d.variants.find(v => v.id === variantId)
        d.variants = d.variants.filter(v => v.id !== variantId)
        if (!target) return
        const fallback = d.variants.find(v => v.itemId === target.itemId)?.id ?? null
        for (const r of d.resumes) {
          for (const sel of r.selections) {
            if (sel.variantId === variantId) sel.variantId = fallback
          }
        }
      })
    },

    // ---- Resumes ----
    resumes(): LocalResume[] {
      return read().resumes.sort((a, b) => b.updatedAt - a.updatedAt)
    },
    resume(id: string): (LocalResume & { extrasList: Array<{ fieldKey: string; valueMd: string }> }) | null {
      const r = read().resumes.find(x => x.id === id)
      if (!r) return null
      return {
        ...r,
        extrasList: Object.entries(r.extras || {}).map(([fieldKey, valueMd]) => ({ fieldKey, valueMd })),
      }
    },
    createResume(b: {
      masterId?: string | null
      templateId: string
      title?: string
      targetJd?: string
      contentMd?: string
      targetPages?: number | null
    }): LocalResume {
      return mutate(d => {
        const ts = Date.now()
        const row: LocalResume = {
          id: genId('r'),
          masterId: b.masterId || null,
          templateId: b.templateId,
          title: b.title ?? '',
          targetJd: b.targetJd ?? '',
          contentMd: b.contentMd ?? '',
          targetPages: b.targetPages ?? null,
          selections: [],
          extras: {},
          versions: [],
          createdAt: ts,
          updatedAt: ts,
          storage: 'local',
        }
        d.resumes.push(row)
        return row
      })
    },
    updateResume(id: string, b: { title?: string; contentMd?: string; templateId?: string; targetJd?: string; targetPages?: number | null }): void {
      mutate(d => {
        const r = d.resumes.find(x => x.id === id)
        if (!r) return
        const ts = Date.now()
        if (b.contentMd !== undefined && r.contentMd && r.contentMd !== b.contentMd) {
          r.versions.unshift({ id: genId('ver'), contentMd: r.contentMd, created_at: ts })
          if (r.versions.length > MAX_VERSIONS) r.versions = r.versions.slice(0, MAX_VERSIONS)
        }
        if (b.title !== undefined) r.title = b.title
        if (b.contentMd !== undefined) r.contentMd = b.contentMd
        if (b.templateId !== undefined) r.templateId = b.templateId
        if (b.targetJd !== undefined) r.targetJd = b.targetJd
        if (b.targetPages !== undefined) r.targetPages = b.targetPages
        r.updatedAt = ts
      })
    },
    deleteResume(id: string): void {
      mutate(d => {
        d.resumes = d.resumes.filter(x => x.id !== id)
      })
    },
    resumeVersions(id: string): Array<{ id: string; preview: string; created_at: number }> {
      const r = read().resumes.find(x => x.id === id)
      return (r?.versions ?? []).map(v => ({ id: v.id, preview: v.contentMd.slice(0, 60), created_at: v.created_at }))
    },
    restoreVersion(id: string, vid: string): { ok: true; contentMd: string } {
      return mutate(d => {
        const r = d.resumes.find(x => x.id === id)
        const v = r?.versions.find(x => x.id === vid)
        if (!r || !v) throw new Error('历史版本不存在')
        r.contentMd = v.contentMd
        r.updatedAt = Date.now()
        return { ok: true as const, contentMd: v.contentMd }
      })
    },
    saveSelections(id: string, list: Array<{ itemId: string; variantId?: string | null; ord: number }>): void {
      mutate(d => {
        const r = d.resumes.find(x => x.id === id)
        if (!r) return
        r.selections = list.map(x => ({ itemId: x.itemId, variantId: x.variantId ?? null, ord: x.ord }))
        r.updatedAt = Date.now()
      })
    },
    saveExtras(id: string, map: Record<string, string>): void {
      mutate(d => {
        const r = d.resumes.find(x => x.id === id)
        if (!r) return
        r.extras = { ...map }
        r.updatedAt = Date.now()
      })
    },

    // ---- Favorites ----
    favorites(): string[] {
      return read().favorites
    },
    setFavorite(tplId: string, on: boolean): void {
      mutate(d => {
        const set = new Set(d.favorites)
        if (on) set.add(tplId)
        else set.delete(tplId)
        d.favorites = [...set]
      })
    },

    // ---- Progress ----
    progressList(): LocalProgress[] {
      return read().progress.sort((a, b) => b.update_time - a.update_time)
    },
    addProgress(b: Partial<LocalProgress>): LocalProgress {
      return mutate(d => {
        const ts = Date.now()
        const row: LocalProgress = {
          id: genId('p'),
          name: b.name || '',
          post: b.post || '',
          workLocation: b.workLocation || '',
          status: b.status || '已投递',
          channel: b.channel || '',
          link: b.link || '',
          mark: b.mark || '',
          resumeId: b.resumeId || null,
          update_time: ts,
          createdAt: ts,
          storage: 'local',
        }
        d.progress.push(row)
        return row
      })
    },
    updateProgress(id: string, b: Partial<LocalProgress>): void {
      mutate(d => {
        const p = d.progress.find(x => x.id === id)
        if (!p) return
        Object.assign(p, b, { update_time: Date.now() })
      })
    },
    delProgress(id: string): void {
      mutate(d => {
        d.progress = d.progress.filter(x => x.id !== id)
      })
    },
  }
}

export type LocalStore = ReturnType<typeof createLocalStore>
export const localStore = createLocalStore()
