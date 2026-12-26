// 免登录本地优先存储（localStorage['cvkit:guest:v1']），所有本地资源统一带 local_* 前缀
import { migrateLegacyCodeCvMd } from '../../../shared/cvmdMigrate'
import { DEFAULT_TEMPLATE_ID } from '../../../shared/templateCatalogMeta'
import type {
  MasterActivityAction,
  MasterActivityActor,
  MasterActivityItem,
  MasterDerivedResumeRef,
  ResumeOriginKind,
  VariantKind,
} from '../../../shared/types'
import { CATALOG_MAP } from '../features/resume/composer'
import { STORAGE_KEYS } from './storage'

function safeLocalTemplateId(raw: unknown): string {
  const id = String(raw || '').trim()
  return id && id in CATALOG_MAP ? id : DEFAULT_TEMPLATE_ID
}

function safeMasterTemplateId(raw: unknown): string {
  const id = String(raw || '').trim()
  if (!id || id === 'plain') return 'plain'
  return id in CATALOG_MAP ? id : 'plain'
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface LocalMaster {
  id: string
  name: string
  defaultTemplateId: string
  headerMd: string
  defaultPaperOptsJson: string
  itemCount?: number
  variantCount?: number
  derivedResumeCount?: number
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
  period: string
  unified: boolean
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
  kind: VariantKind
  contentMd: string
  createdAt: number
  updatedAt: number
  syncedCloudId?: string
}

export interface LocalMasterActivity {
  id: string
  masterId: string
  actor: MasterActivityActor
  action: MasterActivityAction | string
  targetItemId?: string | null
  targetVariantId?: string | null
  targetResumeId?: string | null
  summary: string
  detail?: Record<string, unknown>
  createdAt: number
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
  originKind: ResumeOriginKind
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
  masterActivities?: LocalMasterActivity[]
  resumes: LocalResume[]
  favorites: string[]
  progress: LocalProgress[]
}

const KEY = STORAGE_KEYS.guest
const MAX_VERSIONS = 20
const MAX_MASTER_ACTIVITIES = 200

export function isLocalId(id?: string | null): boolean {
  return Boolean(id?.startsWith('local_'))
}

function genId(prefix: 'm' | 'i' | 'v' | 'r' | 'p' | 'ver' | 'act'): string {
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

function makeDefaultMaster(ts = Date.now(), name = '我的大简历'): LocalMaster {
  return {
    id: genId('m'),
    name,
    defaultTemplateId: 'plain',
    headerMd: '',
    defaultPaperOptsJson: '{}',
    createdAt: ts,
    updatedAt: ts,
    storage: 'local',
  }
}

function emptyStore(): GuestStoreData {
  const ts = Date.now()
  return {
    version: 1,
    dirty: false,
    masters: [makeDefaultMaster(ts)],
    items: [],
    variants: [],
    masterActivities: [],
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

  function normalizeMaster(m: Partial<LocalMaster> & { id: string; name: string }): LocalMaster {
    const ts = Date.now()
    return {
      id: m.id,
      name: m.name,
      defaultTemplateId: safeMasterTemplateId(m.defaultTemplateId),
      headerMd: typeof m.headerMd === 'string' ? m.headerMd : '',
      defaultPaperOptsJson: typeof m.defaultPaperOptsJson === 'string' && m.defaultPaperOptsJson ? m.defaultPaperOptsJson : '{}',
      createdAt: typeof m.createdAt === 'number' && Number.isFinite(m.createdAt) ? m.createdAt : ts,
      updatedAt: typeof m.updatedAt === 'number' && Number.isFinite(m.updatedAt) ? m.updatedAt : ts,
      storage: 'local',
      ...(typeof m.syncedCloudId === 'string' ? { syncedCloudId: m.syncedCloudId } : {}),
    }
  }

  function normalizeItem(it: Partial<LocalItem> & { id: string; masterId: string; section: string; title: string }): LocalItem {
    const ts = Date.now()
    return {
      id: it.id,
      masterId: it.masterId,
      section: it.section,
      title: it.title,
      period: typeof it.period === 'string' ? it.period : '',
      unified: Boolean(it.unified),
      sort: typeof it.sort === 'number' && Number.isFinite(it.sort) ? it.sort : 0,
      metaJson: typeof it.metaJson === 'string' ? it.metaJson : '{}',
      createdAt: typeof it.createdAt === 'number' && Number.isFinite(it.createdAt) ? it.createdAt : ts,
      updatedAt: typeof it.updatedAt === 'number' && Number.isFinite(it.updatedAt) ? it.updatedAt : ts,
      ...(typeof it.syncedCloudId === 'string' ? { syncedCloudId: it.syncedCloudId } : {}),
    }
  }

  function normalizeVariant(v: Partial<LocalVariant> & { id: string; itemId: string; label: string; contentMd: string }, isFirstForItem = false): LocalVariant {
    const ts = typeof v.createdAt === 'number' && Number.isFinite(v.createdAt) ? v.createdAt : Date.now()
    const kind: VariantKind = v.kind === 'origin' || v.kind === 'branch' ? v.kind : isFirstForItem ? 'origin' : 'branch'
    return {
      id: v.id,
      itemId: v.itemId,
      label: v.label,
      kind,
      contentMd: v.contentMd,
      createdAt: ts,
      updatedAt: typeof v.updatedAt === 'number' && Number.isFinite(v.updatedAt) ? v.updatedAt : ts,
      ...(typeof v.syncedCloudId === 'string' ? { syncedCloudId: v.syncedCloudId } : {}),
    }
  }

  function cloneResume(r: LocalResume): LocalResume {
    const rawVersions = Array.isArray(r.versions) ? r.versions : []
    const sels = Array.isArray(r.selections) ? r.selections.map(s => ({ ...s })) : []
    const inferredOrigin: ResumeOriginKind =
      r.originKind === 'master_derived' || r.originKind === 'standalone'
        ? r.originKind
        : r.masterId && (sels.length > 0 || (r.targetJd || '').trim())
          ? 'master_derived'
          : 'standalone'
    return {
      ...r,
      templateId: safeLocalTemplateId(r.templateId),
      originKind: inferredOrigin,
      contentMd: migrateLegacyCodeCvMd(r.contentMd ?? ''),
      selections: sels,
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
      masterActivities: (d.masterActivities ?? []).map(a => ({ ...a, ...(a.detail ? { detail: { ...a.detail } } : {}) })),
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
      return normalizeMaster(m as unknown as Partial<LocalMaster> & { id: string; name: string })
    })
    const items: LocalItem[] = payload.items.map((it: unknown) => {
      if (
        !isPlainObj(it) || typeof it.id !== 'string' || !isLocalId(it.id) ||
        typeof it.masterId !== 'string' || !isLocalId(it.masterId) ||
        typeof it.section !== 'string' || typeof it.title !== 'string'
      ) {
        throw new Error('备份文件中的母库条目记录无效')
      }
      return normalizeItem(it as unknown as Partial<LocalItem> & { id: string; masterId: string; section: string; title: string })
    })
    const seenVariantItems = new Set<string>()
    const variants: LocalVariant[] = payload.variants.map((v: unknown) => {
      if (
        !isPlainObj(v) || typeof v.id !== 'string' || !isLocalId(v.id) ||
        typeof v.itemId !== 'string' || !isLocalId(v.itemId) ||
        typeof v.label !== 'string' || typeof v.contentMd !== 'string'
      ) {
        throw new Error('备份文件中的条目版本记录无效')
      }
      const isFirst = !seenVariantItems.has(v.itemId)
      seenVariantItems.add(v.itemId)
      return normalizeVariant(v as unknown as Partial<LocalVariant> & { id: string; itemId: string; label: string; contentMd: string }, isFirst)
    })
    const masterActivities: LocalMasterActivity[] = Array.isArray(payload.masterActivities)
      ? payload.masterActivities
          .filter(
            (a: unknown): a is LocalMasterActivity =>
              isPlainObj(a) &&
              typeof a.id === 'string' &&
              typeof a.masterId === 'string' &&
              typeof a.action === 'string' &&
              typeof a.summary === 'string' &&
              typeof a.createdAt === 'number',
          )
          .slice(-MAX_MASTER_ACTIVITIES * 5)
      : []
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
      const rawOrigin = r.originKind === 'master_derived' || r.originKind === 'standalone' ? r.originKind : undefined
      const masterId = typeof r.masterId === 'string' && isLocalId(r.masterId) ? r.masterId : null
      const targetJd = typeof r.targetJd === 'string' ? r.targetJd : ''
      const originKind: ResumeOriginKind =
        rawOrigin ?? (masterId && (r.selections.length > 0 || targetJd.trim()) ? 'master_derived' : 'standalone')
      return {
        id: r.id,
        masterId,
        originKind,
        templateId: r.templateId,
        title: typeof r.title === 'string' ? r.title : '',
        targetJd,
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
      masterActivities,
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
        const rawMasters = parsed.masters.filter(isPlainObj) as Array<Partial<LocalMaster> & { id: string; name: string }>
        const rawItems = Array.isArray(parsed.items)
          ? (parsed.items.filter(isPlainObj) as Array<Partial<LocalItem> & { id: string; masterId: string; section: string; title: string }>)
          : []
        const seenItemVar = new Set<string>()
        const rawVariants = Array.isArray(parsed.variants)
          ? (parsed.variants.filter(isPlainObj) as Array<Partial<LocalVariant> & { id: string; itemId: string; label: string; contentMd: string }>).map(v => {
              const isFirst = !seenItemVar.has(v.itemId)
              seenItemVar.add(v.itemId)
              return normalizeVariant(v, isFirst)
            })
          : []
        const data: GuestStoreData = {
          version: 1,
          dirty: Boolean(parsed.dirty),
          masters: rawMasters.length ? rawMasters.map(normalizeMaster) : emptyStore().masters,
          items: rawItems.map(normalizeItem),
          variants: rawVariants,
          masterActivities: Array.isArray(parsed.masterActivities) ? (parsed.masterActivities.filter(isPlainObj) as unknown as LocalMasterActivity[]) : [],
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

  function pushActivity(
    d: GuestStoreData,
    entry: Omit<LocalMasterActivity, 'id' | 'createdAt'> & { createdAt?: number },
  ): void {
    const list = d.masterActivities ?? []
    list.push({
      ...entry,
      id: genId('act'),
      createdAt: entry.createdAt ?? Date.now(),
    })
    const counts = new Map<string, number>()
    const kept: LocalMasterActivity[] = []
    for (let i = list.length - 1; i >= 0; i--) {
      const a = list[i]
      const c = counts.get(a.masterId) ?? 0
      if (c < MAX_MASTER_ACTIVITIES) {
        kept.push(a)
        counts.set(a.masterId, c + 1)
      }
    }
    kept.reverse()
    d.masterActivities = kept
  }

  function enrichMaster(d: GuestStoreData, m: LocalMaster): LocalMaster {
    const items = d.items.filter(i => i.masterId === m.id)
    const itemIdSet = new Set(items.map(i => i.id))
    const variantCount = d.variants.filter(v => itemIdSet.has(v.itemId)).length
    const derivedResumeCount = d.resumes.filter(r => r.masterId === m.id && r.originKind === 'master_derived').length
    return {
      ...m,
      itemCount: items.length,
      variantCount,
      derivedResumeCount,
    }
  }

  function isMasterCustomized(m: LocalMaster): boolean {
    return Boolean(
      (m.headerMd || '').trim() ||
        (m.defaultTemplateId && m.defaultTemplateId !== 'plain') ||
        (m.defaultPaperOptsJson && m.defaultPaperOptsJson !== '{}') ||
        (m.name && m.name !== '我的大简历'),
    )
  }

  return {
    snapshot(): GuestStoreData {
      return cloneData(read())
    },

    hasSyncableData(): boolean {
      const d = read()
      return (
        d.resumes.length > 0 ||
        d.items.length > 0 ||
        d.favorites.length > 0 ||
        d.progress.length > 0 ||
        d.masters.length > 1 ||
        d.masters.some(isMasterCustomized)
      )
    },

    summary(): {
      resumes: number
      items: number
      favorites: number
      progress: number
      extraMasters: number
      customMasters: number
    } {
      const d = read()
      return {
        resumes: d.resumes.length,
        items: d.items.length,
        favorites: d.favorites.length,
        progress: d.progress.length,
        extraMasters: Math.max(0, d.masters.length - 1),
        customMasters: d.masters.filter(isMasterCustomized).length,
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
        data.masterActivities = (data.masterActivities ?? []).filter(a => !mSet.has(a.masterId))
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
        data.masters = [makeDefaultMaster(Date.now())]
      }
      data.dirty =
        data.resumes.length > 0 ||
        data.items.length > 0 ||
        data.favorites.length > 0 ||
        data.progress.length > 0 ||
        data.masters.length > 1 ||
        data.masters.some(isMasterCustomized)
      write(data)
    },

    // ---- Masters ----
    masters(): LocalMaster[] {
      const d = read()
      return d.masters.map(m => enrichMaster(d, m))
    },
    createMaster(
      nameOrOpts:
        | string
        | { name?: string; defaultTemplateId?: string; headerMd?: string; defaultPaperOptsJson?: string },
    ): LocalMaster {
      return mutate(d => {
        const ts = Date.now()
        const opts = typeof nameOrOpts === 'string' ? { name: nameOrOpts } : nameOrOpts
        const row: LocalMaster = {
          id: genId('m'),
          name: opts.name?.trim() || '我的大简历',
          defaultTemplateId: opts.defaultTemplateId?.trim() || 'plain',
          headerMd: opts.headerMd ?? '',
          defaultPaperOptsJson: opts.defaultPaperOptsJson ?? '{}',
          createdAt: ts,
          updatedAt: ts,
          storage: 'local',
        }
        d.masters.push(row)
        pushActivity(d, {
          masterId: row.id,
          actor: 'user',
          action: 'create_master',
          summary: `创建母库「${row.name}」`,
          createdAt: ts,
        })
        return enrichMaster(d, row)
      })
    },
    renameMaster(id: string, name: string): void {
      mutate(d => {
        const m = d.masters.find(x => x.id === id)
        if (!m) return
        const prev = m.name
        m.name = name
        m.updatedAt = Date.now()
        pushActivity(d, {
          masterId: id,
          actor: 'user',
          action: 'update_settings',
          summary: `重命名母库「${prev}」→「${name}」`,
        })
      })
    },
    updateMaster(
      id: string,
      patch: { name?: string; defaultTemplateId?: string; headerMd?: string; defaultPaperOptsJson?: string },
      actor: MasterActivityActor = 'user',
    ): void {
      mutate(d => {
        const m = d.masters.find(x => x.id === id)
        if (!m) return
        const changed: string[] = []
        if (patch.name !== undefined && patch.name !== m.name) {
          m.name = patch.name
          changed.push('名称')
        }
        if (patch.defaultTemplateId !== undefined && patch.defaultTemplateId !== m.defaultTemplateId) {
          m.defaultTemplateId = patch.defaultTemplateId
          changed.push(`默认模板(${patch.defaultTemplateId})`)
        }
        if (patch.headerMd !== undefined && patch.headerMd !== m.headerMd) {
          m.headerMd = patch.headerMd
          changed.push('个人名片头')
        }
        if (patch.defaultPaperOptsJson !== undefined && patch.defaultPaperOptsJson !== m.defaultPaperOptsJson) {
          m.defaultPaperOptsJson = patch.defaultPaperOptsJson
          changed.push('版面设置')
        }
        m.updatedAt = Date.now()
        if (changed.length) {
          pushActivity(d, {
            masterId: id,
            actor,
            action: 'update_settings',
            summary: `更新母库设置：${changed.join('、')}`,
          })
        }
      })
    },
    cloneMaster(id: string, newName?: string): LocalMaster {
      return mutate(d => {
        const src = d.masters.find(x => x.id === id)
        if (!src) throw new Error('大简历母库不存在')
        const ts = Date.now()
        const copy: LocalMaster = {
          id: genId('m'),
          name: newName?.trim() || `${src.name} 副本`,
          defaultTemplateId: src.defaultTemplateId,
          headerMd: src.headerMd,
          defaultPaperOptsJson: src.defaultPaperOptsJson,
          createdAt: ts,
          updatedAt: ts,
          storage: 'local',
        }
        d.masters.push(copy)
        const srcItems = d.items.filter(i => i.masterId === id).sort((a, b) => a.sort - b.sort)
        for (const it of srcItems) {
          const nextItemId = genId('i')
          d.items.push({
            ...it,
            id: nextItemId,
            masterId: copy.id,
            syncedCloudId: undefined,
            createdAt: ts,
            updatedAt: ts,
          })
          for (const v of d.variants.filter(x => x.itemId === it.id)) {
            d.variants.push({
              ...v,
              id: genId('v'),
              itemId: nextItemId,
              syncedCloudId: undefined,
              createdAt: ts,
              updatedAt: ts,
            })
          }
        }
        pushActivity(d, {
          masterId: copy.id,
          actor: 'user',
          action: 'clone_master',
          summary: `从「${src.name}」复制整库（共 ${srcItems.length} 条经历）`,
          createdAt: ts,
        })
        return enrichMaster(d, copy)
      })
    },
    deleteMaster(id: string): void {
      mutate(d => {
        d.masters = d.masters.filter(m => m.id !== id)
        const removedItems = new Set(d.items.filter(i => i.masterId === id).map(i => i.id))
        d.items = d.items.filter(i => i.masterId !== id)
        d.variants = d.variants.filter(v => !removedItems.has(v.itemId))
        d.masterActivities = (d.masterActivities ?? []).filter(a => a.masterId !== id)
        for (const r of d.resumes) {
          if (r.masterId === id) {
            r.masterId = null
            r.originKind = 'standalone'
          }
          r.selections = r.selections.filter(s => !removedItems.has(s.itemId))
        }
        if (!d.masters.length) {
          d.masters = [makeDefaultMaster(Date.now())]
        }
      })
    },
    masterBundle(masterId: string): {
      master?: LocalMaster
      items: LocalItem[]
      variantsByItem: Record<string, LocalVariant[]>
      derivedResumes: MasterDerivedResumeRef[]
    } {
      const d = read()
      const found = d.masters.find(m => m.id === masterId)
      const items = d.items.filter(i => i.masterId === masterId).map(i => ({ ...i })).sort((a, b) => a.sort - b.sort)
      const variantsByItem: Record<string, LocalVariant[]> = {}
      for (const it of items) variantsByItem[it.id] = []
      for (const v of d.variants) {
        if (v.itemId in variantsByItem) variantsByItem[v.itemId].push({ ...v })
      }
      const derivedResumes: MasterDerivedResumeRef[] = d.resumes
        .filter(r => r.masterId === masterId && r.originKind === 'master_derived')
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map(r => ({
          id: r.id,
          title: r.title,
          templateId: r.templateId,
          targetJd: r.targetJd,
          updatedAt: r.updatedAt,
        }))
      return {
        ...(found ? { master: enrichMaster(d, found) } : {}),
        items,
        variantsByItem,
        derivedResumes,
      }
    },
    masterActivities(
      masterId: string,
      opts?: { order?: 'asc' | 'desc'; actor?: MasterActivityActor | 'all'; limit?: number },
    ): MasterActivityItem[] {
      const d = read()
      let rows = (d.masterActivities ?? []).filter(a => a.masterId === masterId)
      if (opts?.actor && opts.actor !== 'all') {
        rows = rows.filter(a => a.actor === opts.actor)
      }
      rows = [...rows].sort((a, b) => (opts?.order === 'asc' ? a.createdAt - b.createdAt : b.createdAt - a.createdAt))
      if (opts?.limit && opts.limit > 0) rows = rows.slice(0, opts.limit)
      return rows.map(a => ({ ...a }))
    },
    recordMasterActivity(
      entry: Omit<LocalMasterActivity, 'id' | 'createdAt'> & { createdAt?: number },
    ): void {
      mutate(d => {
        pushActivity(d, entry)
      })
    },

    // ---- Items & Variants ----
    items(masterId: string): LocalItem[] {
      return read().items.filter(i => i.masterId === masterId).map(i => ({ ...i })).sort((a, b) => a.sort - b.sort)
    },
    createItem(
      masterId: string,
      b: { section: string; title: string; period?: string; unified?: boolean; sort?: number },
      actor: MasterActivityActor = 'user',
    ): LocalItem {
      return mutate(d => {
        const ts = Date.now()
        const row: LocalItem = {
          id: genId('i'),
          masterId,
          section: b.section,
          title: b.title,
          period: b.period ?? '',
          unified: Boolean(b.unified),
          sort: b.sort ?? d.items.filter(x => x.masterId === masterId).length,
          metaJson: '{}',
          createdAt: ts,
          updatedAt: ts,
        }
        d.items.push(row)
        const m = d.masters.find(x => x.id === masterId)
        if (m) m.updatedAt = ts
        pushActivity(d, {
          masterId,
          actor,
          action: 'add_item',
          targetItemId: row.id,
          summary: `新增经历「${row.title}」`,
          detail: { section: row.section, period: row.period },
          createdAt: ts,
        })
        return row
      })
    },
    updateItem(
      itemId: string,
      b: { section?: string; title?: string; period?: string; unified?: boolean; sort?: number },
      actor: MasterActivityActor = 'user',
    ): void {
      mutate(d => {
        const it = d.items.find(x => x.id === itemId)
        if (!it) return
        const prevTitle = it.title
        if (b.section !== undefined) it.section = b.section
        if (b.title !== undefined) it.title = b.title
        if (b.period !== undefined) it.period = b.period
        if (b.unified !== undefined) it.unified = b.unified
        if (b.sort !== undefined) it.sort = b.sort
        it.updatedAt = Date.now()
        const m = d.masters.find(x => x.id === it.masterId)
        if (m) m.updatedAt = it.updatedAt
        pushActivity(d, {
          masterId: it.masterId,
          actor,
          action: 'update_item',
          targetItemId: it.id,
          summary: `更新经历「${it.title}」`,
          detail: { prevTitle, section: it.section, period: it.period, unified: it.unified },
          createdAt: it.updatedAt,
        })
      })
    },
    deleteItem(itemId: string, actor: MasterActivityActor = 'user'): void {
      mutate(d => {
        const it = d.items.find(x => x.id === itemId)
        d.items = d.items.filter(x => x.id !== itemId)
        d.variants = d.variants.filter(v => v.itemId !== itemId)
        for (const r of d.resumes) {
          r.selections = r.selections.filter(s => s.itemId !== itemId)
        }
        if (it) {
          const ts = Date.now()
          const m = d.masters.find(x => x.id === it.masterId)
          if (m) m.updatedAt = ts
          pushActivity(d, {
            masterId: it.masterId,
            actor,
            action: 'delete_item',
            targetItemId: it.id,
            summary: `删除经历「${it.title}」`,
            detail: { section: it.section },
            createdAt: ts,
          })
        }
      })
    },

    variants(itemId: string): LocalVariant[] {
      return read().variants.filter(v => v.itemId === itemId).map(v => ({ ...v }))
    },
    createVariant(
      itemId: string,
      b: { label: string; kind?: VariantKind; contentMd: string },
      actor: MasterActivityActor = 'user',
      action: MasterActivityAction = 'add_variant',
    ): LocalVariant {
      return mutate(d => {
        const ts = Date.now()
        const existingCount = d.variants.filter(v => v.itemId === itemId).length
        const kind: VariantKind = b.kind ?? (existingCount === 0 ? 'origin' : 'branch')
        const row: LocalVariant = {
          id: genId('v'),
          itemId,
          label: b.label || '默认',
          kind,
          contentMd: b.contentMd,
          createdAt: ts,
          updatedAt: ts,
        }
        d.variants.push(row)
        const it = d.items.find(x => x.id === itemId)
        if (it) {
          it.updatedAt = ts
          const m = d.masters.find(x => x.id === it.masterId)
          if (m) m.updatedAt = ts
          pushActivity(d, {
            masterId: it.masterId,
            actor,
            action,
            targetItemId: it.id,
            targetVariantId: row.id,
            summary: `${action === 'derive_variant' ? '派生分支' : '新增版本'}「${it.title} · ${row.label}」`,
            detail: { label: row.label, kind: row.kind, after: row.contentMd.slice(0, 600) },
            createdAt: ts,
          })
        }
        return row
      })
    },
    updateVariant(
      variantId: string,
      b: { label?: string; kind?: VariantKind; contentMd?: string },
      actor: MasterActivityActor = 'user',
    ): void {
      mutate(d => {
        const v = d.variants.find(x => x.id === variantId)
        if (!v) return
        const before = v.contentMd
        const ts = Date.now()
        if (b.label !== undefined) v.label = b.label
        if (b.kind !== undefined) v.kind = b.kind
        if (b.contentMd !== undefined) v.contentMd = b.contentMd
        v.updatedAt = ts
        const it = d.items.find(x => x.id === v.itemId)
        if (it) {
          it.updatedAt = ts
          const m = d.masters.find(x => x.id === it.masterId)
          if (m) m.updatedAt = ts
          pushActivity(d, {
            masterId: it.masterId,
            actor,
            action: 'update_variant',
            targetItemId: it.id,
            targetVariantId: v.id,
            summary: `修改版本「${it.title} · ${v.label}」`,
            detail: { label: v.label, before: before.slice(0, 500), after: v.contentMd.slice(0, 500) },
            createdAt: ts,
          })
        }
      })
    },
    deleteVariant(variantId: string, actor: MasterActivityActor = 'user'): void {
      mutate(d => {
        const target = d.variants.find(v => v.id === variantId)
        if (!target) return
        const siblings = d.variants.filter(v => v.itemId === target.itemId)
        if (siblings.length <= 1) {
          throw new Error('每条经历至少保留一个表达版本')
        }
        d.variants = d.variants.filter(v => v.id !== variantId)
        const fallback = d.variants.find(v => v.itemId === target.itemId)?.id ?? null
        for (const r of d.resumes) {
          for (const sel of r.selections) {
            if (sel.variantId === variantId) sel.variantId = fallback
          }
        }
        const it = d.items.find(x => x.id === target.itemId)
        if (it) {
          const ts = Date.now()
          it.updatedAt = ts
          const m = d.masters.find(x => x.id === it.masterId)
          if (m) m.updatedAt = ts
          pushActivity(d, {
            masterId: it.masterId,
            actor,
            action: 'delete_variant',
            targetItemId: it.id,
            targetVariantId: target.id,
            summary: `删除版本「${it.title} · ${target.label}」`,
            createdAt: ts,
          })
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
      originKind?: ResumeOriginKind
      templateId: string
      title?: string
      targetJd?: string
      contentMd?: string
      targetPages?: number | null
    }): LocalResume {
      return mutate(d => {
        const ts = Date.now()
        const masterId = b.masterId || null
        const originKind: ResumeOriginKind = b.originKind ?? (masterId && (b.targetJd || '').trim() ? 'master_derived' : 'standalone')
        const row: LocalResume = {
          id: genId('r'),
          masterId,
          originKind,
          templateId: safeLocalTemplateId(b.templateId),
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
        if (masterId && originKind === 'master_derived') {
          pushActivity(d, {
            masterId,
            actor: 'user',
            action: 'generate_resume',
            targetResumeId: row.id,
            summary: `派生简历「${row.title || row.templateId}」`,
            detail: { templateId: row.templateId, jd: (row.targetJd || '').slice(0, 200) },
            createdAt: ts,
          })
        }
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
        if (b.templateId !== undefined) r.templateId = safeLocalTemplateId(b.templateId)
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
        if (r.selections.length > 0) {
          const firstItem = d.items.find(i => i.id === r.selections[0].itemId)
          if (firstItem) {
            r.masterId = firstItem.masterId
            r.originKind = 'master_derived'
          }
        }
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
      return read().favorites.filter(id => id in CATALOG_MAP)
    },
    setFavorite(tplId: string, on: boolean): void {
      if (on && !(tplId in CATALOG_MAP)) return
      mutate(d => {
        const set = new Set(d.favorites.filter(id => id in CATALOG_MAP))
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
