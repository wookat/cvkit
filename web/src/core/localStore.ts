// 免登录本地优先存储（localStorage['cvkit:guest:v1']），所有本地资源统一带 local_* 前缀
import { migrateLegacyCodeCvMd } from '../../../shared/cvmdMigrate'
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
  createdAt: number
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

export interface LocalProgressEvent {
  status: string
  time: number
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
  events?: LocalProgressEvent[]
  updatedAt: number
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

export function dedupeResumeTitle(base: string, existingTitles: Iterable<string>): string {
  const clean = base.trim() || '未命名简历'
  const used = new Set<string>()
  for (const t of existingTitles) {
    const trimmed = String(t || '').trim()
    if (trimmed) used.add(trimmed)
  }
  if (!used.has(clean)) return clean
  let idx = 2
  while (used.has(`${clean} #${idx}`)) idx += 1
  return `${clean} #${idx}`
}

export function createLocalStore(backing?: StorageLike) {
  const storage = backing ?? defaultStorage()
  let memCache: GuestStoreData | null = null

  if (!backing && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', (ev) => {
      if (!ev.key || ev.key === KEY) memCache = null
    })
  }

  function cloneResume(r: LocalResume): LocalResume {
    const rawVersions = Array.isArray(r.versions) ? r.versions : []
    return {
      ...r,
      contentMd: migrateLegacyCodeCvMd(r.contentMd ?? ''),
      selections: Array.isArray(r.selections) ? r.selections.map(s => ({ ...s })) : [],
      extras: r.extras && typeof r.extras === 'object' ? { ...r.extras } : {},
      versions: rawVersions.map(v => {
        const leg = v as unknown as { created_at?: number; createdAt?: number }
        return {
          id: v.id,
          contentMd: migrateLegacyCodeCvMd(v.contentMd ?? ''),
          createdAt: leg.createdAt ?? leg.created_at ?? Date.now(),
        }
      }),
    }
  }

  function normalizeProgress(p: LocalProgress): LocalProgress {
    const leg = p as unknown as { update_time?: number; updatedAt?: number }
    const updatedAt = Number.isFinite(leg.updatedAt)
      ? leg.updatedAt!
      : Number.isFinite(leg.update_time)
        ? leg.update_time!
        : Date.now()
    const events =
      Array.isArray(p.events) && p.events.length > 0
        ? p.events.map(ev => ({ status: String(ev.status || p.status), time: Number(ev.time || updatedAt) }))
        : [{ status: p.status || '已投递', time: p.createdAt || updatedAt }]
    return {
      ...p,
      events,
      updatedAt,
    }
  }

  function cloneData(d: GuestStoreData): GuestStoreData {
    return {
      ...d,
      masters: d.masters.map(m => ({ ...m })),
      items: d.items.map(i => ({ ...i })),
      variants: d.variants.map(v => ({ ...v })),
      resumes: d.resumes.map(cloneResume),
      favorites: [...d.favorites],
      progress: d.progress.map(normalizeProgress),
    }
  }

  function isPlainObj(v: unknown): v is Record<string, unknown> {
    return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
  }

  function validateBackupPayload(payload: unknown): GuestStoreData {
    if (
      !isPlainObj(payload) ||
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
    const ts = Date.now()
    const masters: LocalMaster[] = payload.masters.map((m: unknown) => {
      if (!isPlainObj(m) || typeof m.id !== 'string' || !isLocalId(m.id) || typeof m.name !== 'string') {
        throw new Error('备份文件中的母库记录无效（ID 必须为本地 local_* 格式）')
      }
      return {
        id: m.id,
        name: m.name,
        createdAt: typeof m.createdAt === 'number' && Number.isFinite(m.createdAt) ? m.createdAt : ts,
        updatedAt: typeof m.updatedAt === 'number' && Number.isFinite(m.updatedAt) ? m.updatedAt : ts,
        storage: 'local',
        ...(typeof m.syncedCloudId === 'string' ? { syncedCloudId: m.syncedCloudId } : {}),
      }
    })
    const items: LocalItem[] = payload.items.map((it: unknown) => {
      if (
        !isPlainObj(it) || typeof it.id !== 'string' || !isLocalId(it.id) ||
        typeof it.masterId !== 'string' || !isLocalId(it.masterId) ||
        typeof it.section !== 'string' || typeof it.title !== 'string'
      ) {
        throw new Error('备份文件中的母库条目记录无效')
      }
      return {
        id: it.id,
        masterId: it.masterId,
        section: it.section,
        title: it.title,
        sort: typeof it.sort === 'number' && Number.isFinite(it.sort) ? it.sort : 0,
        metaJson: typeof it.metaJson === 'string' ? it.metaJson : '{}',
        createdAt: typeof it.createdAt === 'number' && Number.isFinite(it.createdAt) ? it.createdAt : ts,
        updatedAt: typeof it.updatedAt === 'number' && Number.isFinite(it.updatedAt) ? it.updatedAt : ts,
        ...(typeof it.syncedCloudId === 'string' ? { syncedCloudId: it.syncedCloudId } : {}),
      }
    })
    const variants: LocalVariant[] = payload.variants.map((v: unknown) => {
      if (
        !isPlainObj(v) || typeof v.id !== 'string' || !isLocalId(v.id) ||
        typeof v.itemId !== 'string' || !isLocalId(v.itemId) ||
        typeof v.label !== 'string' || typeof v.contentMd !== 'string'
      ) {
        throw new Error('备份文件中的条目版本记录无效')
      }
      return {
        id: v.id,
        itemId: v.itemId,
        label: v.label,
        contentMd: v.contentMd,
        createdAt: typeof v.createdAt === 'number' && Number.isFinite(v.createdAt) ? v.createdAt : ts,
        ...(typeof v.syncedCloudId === 'string' ? { syncedCloudId: v.syncedCloudId } : {}),
      }
    })
    const resumes: LocalResume[] = payload.resumes.map((r: unknown) => {
      if (
        !isPlainObj(r) || typeof r.id !== 'string' || !isLocalId(r.id) ||
        typeof r.templateId !== 'string' ||
        !Array.isArray(r.selections) || !Array.isArray(r.versions) ||
        (r.extras !== undefined && !isPlainObj(r.extras))
      ) {
        throw new Error('备份文件中的简历记录无效（缺少必要字段或 ID 非本地格式）')
      }
      const extras: Record<string, string> = {}
      if (isPlainObj(r.extras)) {
        for (const [k, v] of Object.entries(r.extras)) {
          if (typeof v === 'string') extras[k] = v
        }
      }
      return {
        id: r.id,
        masterId: typeof r.masterId === 'string' && isLocalId(r.masterId) ? r.masterId : null,
        templateId: r.templateId,
        title: typeof r.title === 'string' ? r.title : '',
        targetJd: typeof r.targetJd === 'string' ? r.targetJd : '',
        contentMd: typeof r.contentMd === 'string' ? r.contentMd : '',
        targetPages: typeof r.targetPages === 'number' && r.targetPages >= 1 && r.targetPages <= 10 ? r.targetPages : null,
        selections: r.selections.map((s: unknown, idx: number) => {
          if (!isPlainObj(s) || typeof s.itemId !== 'string') throw new Error('备份文件中的简历选取记录无效')
          return {
            itemId: s.itemId,
            variantId: typeof s.variantId === 'string' ? s.variantId : null,
            ord: typeof s.ord === 'number' && Number.isFinite(s.ord) ? s.ord : idx,
          }
        }),
        extras,
        versions: r.versions.slice(0, MAX_VERSIONS).map((v: unknown) => {
          if (!isPlainObj(v) || typeof v.id !== 'string' || typeof v.contentMd !== 'string') {
            throw new Error('备份文件中的历史版本记录无效')
          }
          const cAt = typeof v.createdAt === 'number' && Number.isFinite(v.createdAt)
            ? v.createdAt
            : typeof v.created_at === 'number' && Number.isFinite(v.created_at)
              ? v.created_at
              : ts
          return { id: v.id, contentMd: v.contentMd, createdAt: cAt }
        }),
        createdAt: typeof r.createdAt === 'number' && Number.isFinite(r.createdAt) ? r.createdAt : ts,
        updatedAt: typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? r.updatedAt : ts,
        storage: 'local',
      }
    })
    const favorites: string[] = payload.favorites.map((f: unknown) => {
      if (typeof f !== 'string') throw new Error('备份文件中的收藏列表无效')
      return f
    })
    const progress: LocalProgress[] = payload.progress.map((p: unknown) => {
      if (!isPlainObj(p) || typeof p.id !== 'string' || !isLocalId(p.id) || typeof p.status !== 'string') {
        throw new Error('备份文件中的投递记录无效')
      }
      const uAt = typeof p.updatedAt === 'number' && Number.isFinite(p.updatedAt)
        ? p.updatedAt
        : typeof p.update_time === 'number' && Number.isFinite(p.update_time)
          ? p.update_time
          : ts
      const events: LocalProgressEvent[] = Array.isArray(p.events)
        ? p.events
            .filter(
              (ev: unknown): ev is LocalProgressEvent =>
                isPlainObj(ev) &&
                typeof ev.status === 'string' &&
                typeof ev.time === 'number' &&
                Number.isFinite(ev.time),
            )
            .map(ev => ({ status: ev.status, time: ev.time }))
        : []
      return {
        id: p.id,
        name: typeof p.name === 'string' ? p.name : '',
        post: typeof p.post === 'string' ? p.post : '',
        workLocation: typeof p.workLocation === 'string' ? p.workLocation : '',
        status: p.status,
        channel: typeof p.channel === 'string' ? p.channel : '',
        link: typeof p.link === 'string' ? p.link : '',
        mark: typeof p.mark === 'string' ? p.mark : '',
        resumeId: typeof p.resumeId === 'string' ? p.resumeId : null,
        events: events.length ? events : [{ status: p.status, time: uAt }],
        updatedAt: uAt,
        createdAt: typeof p.createdAt === 'number' && Number.isFinite(p.createdAt) ? p.createdAt : ts,
        storage: 'local',
      }
    })
    return {
      version: 1,
      dirty: true,
      masters: masters.length ? masters : emptyStore().masters,
      items,
      variants,
      resumes,
      favorites,
      progress,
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
          masters: parsed.masters.filter(isPlainObj).length ? (parsed.masters.filter(isPlainObj) as LocalMaster[]) : emptyStore().masters,
          items: Array.isArray(parsed.items) ? (parsed.items.filter(isPlainObj) as LocalItem[]) : [],
          variants: Array.isArray(parsed.variants) ? (parsed.variants.filter(isPlainObj) as LocalVariant[]) : [],
          resumes: Array.isArray(parsed.resumes) ? (parsed.resumes.filter(isPlainObj) as LocalResume[]).map(cloneResume) : [],
          favorites: Array.isArray(parsed.favorites) ? parsed.favorites.filter((x): x is string => typeof x === 'string') : [],
          progress: Array.isArray(parsed.progress) ? (parsed.progress.filter(isPlainObj) as unknown as LocalProgress[]).map(normalizeProgress) : [],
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
    } catch (err: unknown) {
      const e = err as { name?: string; message?: string }
      if (e?.name === 'QuotaExceededError' || /quota/i.test(String(e?.message))) {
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
      return cloneData(read())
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
      let parsed: unknown
      try {
        parsed = JSON.parse(rawJson)
      } catch {
        throw new Error('备份文件不是合法的 JSON 格式')
      }
      const next = validateBackupPayload(isPlainObj(parsed) && 'data' in parsed ? parsed.data : parsed)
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
      return read().masters.map(m => ({ ...m }))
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
      const items = d.items.filter(i => i.masterId === masterId).map(i => ({ ...i })).sort((a, b) => a.sort - b.sort)
      const variantsByItem: Record<string, LocalVariant[]> = {}
      for (const it of items) variantsByItem[it.id] = []
      for (const v of d.variants) {
        if (v.itemId in variantsByItem) variantsByItem[v.itemId].push({ ...v })
      }
      return { items, variantsByItem }
    },

    // ---- Items & Variants ----
    items(masterId: string): LocalItem[] {
      return read().items.filter(i => i.masterId === masterId).map(i => ({ ...i })).sort((a, b) => a.sort - b.sort)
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
      return read().variants.filter(v => v.itemId === itemId).map(v => ({ ...v }))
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
      return read().resumes.slice().sort((a, b) => b.updatedAt - a.updatedAt).map(cloneResume)
    },
    resume(id: string): (LocalResume & { extrasList: Array<{ fieldKey: string; valueMd: string }> }) | null {
      const r = read().resumes.find(x => x.id === id)
      if (!r) return null
      const copy = cloneResume(r)
      return {
        ...copy,
        extrasList: Object.entries(copy.extras || {}).map(([fieldKey, valueMd]) => ({ fieldKey, valueMd })),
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
          r.versions.unshift({ id: genId('ver'), contentMd: r.contentMd, createdAt: ts })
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
    resumeVersions(id: string): Array<{ id: string; preview: string; contentMd: string; createdAt: number }> {
      const r = read().resumes.find(x => x.id === id)
      return (r?.versions ?? []).map(v => ({
        id: v.id,
        preview: v.contentMd.slice(0, 80),
        contentMd: v.contentMd,
        createdAt: v.createdAt,
      }))
    },
    createVersion(id: string, contentMd?: string): Array<{ id: string; preview: string; contentMd: string; createdAt: number }> {
      return mutate(d => {
        const r = d.resumes.find(x => x.id === id)
        if (!r) return []
        const snap = (contentMd ?? r.contentMd ?? '').trim()
        if (snap) {
          r.versions.unshift({ id: genId('ver'), contentMd: contentMd ?? r.contentMd, createdAt: Date.now() })
          if (r.versions.length > MAX_VERSIONS) r.versions = r.versions.slice(0, MAX_VERSIONS)
        }
        return r.versions.map(v => ({
          id: v.id,
          preview: v.contentMd.slice(0, 80),
          contentMd: v.contentMd,
          createdAt: v.createdAt,
        }))
      })
    },
    restoreVersion(id: string, vid: string): { ok: true; contentMd: string } {
      return mutate(d => {
        const r = d.resumes.find(x => x.id === id)
        const v = r?.versions.find(x => x.id === vid)
        if (!r || !v) throw new Error('历史版本不存在')
        const targetMd = v.contentMd
        if (r.contentMd && r.contentMd !== targetMd) {
          r.versions.unshift({ id: genId('ver'), contentMd: r.contentMd, createdAt: Date.now() })
          if (r.versions.length > MAX_VERSIONS) r.versions = r.versions.slice(0, MAX_VERSIONS)
        }
        r.contentMd = targetMd
        r.updatedAt = Date.now()
        return { ok: true as const, contentMd: targetMd }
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
      return [...read().favorites]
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
      return read()
        .progress.slice()
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map(p => ({ ...p, events: (p.events ?? []).map(ev => ({ ...ev })) }))
    },
    progressEvents(id: string): LocalProgressEvent[] {
      const p = read().progress.find(x => x.id === id)
      if (!p) return []
      const evs = p.events && p.events.length > 0 ? p.events : [{ status: p.status, time: p.updatedAt }]
      return [...evs].reverse()
    },
    addProgress(b: Partial<LocalProgress>): LocalProgress {
      return mutate(d => {
        const ts = Date.now()
        const initialStatus = b.status || '已投递'
        const row: LocalProgress = {
          id: genId('p'),
          name: b.name || '',
          post: b.post || '',
          workLocation: b.workLocation || '',
          status: initialStatus,
          channel: b.channel || '',
          link: b.link || '',
          mark: b.mark || '',
          resumeId: b.resumeId || null,
          events: [{ status: initialStatus, time: ts }],
          updatedAt: ts,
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
        const ts = Date.now()
        const prevStatus = p.status
        const prevEvents =
          Array.isArray(p.events) && p.events.length > 0
            ? [...p.events]
            : [{ status: prevStatus, time: p.createdAt || p.updatedAt }]
        if (b.status && b.status !== prevStatus) {
          prevEvents.push({ status: b.status, time: ts })
        }
        Object.assign(p, b, { events: prevEvents, updatedAt: ts })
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
