// 混合双源仓库层：强类型零 any；local_* ID 一律走 localStore，已登录时合并云端与未同步本地草稿
import type {
  ItemVariant,
  MasterActivityActor,
  MasterActivityItem,
  MasterBundle,
  MasterItem,
  MasterSummary,
  ProgressEvent,
  ProgressRecord,
  ResumeDetail,
  ResumeOriginKind,
  ResumeSummary,
  ResumeVersion,
  SelectionRef,
  VariantKind,
} from '../../../shared/types'
import { api as defaultApi } from './api/client'
import { isLocalId, localStore as defaultLocalStore, type LocalStore } from './localStore'

export function createRepo(isAuthed: boolean, cloudApi = defaultApi, store: LocalStore = defaultLocalStore) {
  return {
    isAuthed,

    // ---- Masters ----
    async masters(): Promise<MasterSummary[]> {
      if (!isAuthed) return store.masters()
      let cloud = (await cloudApi.masters()).map(m => ({ ...m, storage: 'cloud' as const }))
      const isCustomLocal = (m: MasterSummary) =>
        store.items(m.id).length > 0 ||
        Boolean((m.headerMd || '').trim()) ||
        Boolean(m.defaultTemplateId && m.defaultTemplateId !== 'plain') ||
        Boolean(m.defaultPaperOptsJson && m.defaultPaperOptsJson !== '{}') ||
        Boolean(m.name && m.name !== '我的大简历')
      const localsWithContent = store.masters().filter(isCustomLocal)
      // 已登录新用户既无云端母库也无未同步本地草稿时，自动初始化云端默认「我的大简历」，避免卡死在 (本地)
      if (cloud.length === 0 && localsWithContent.length === 0) {
        try {
          const created = await cloudApi.createMaster({ name: '我的大简历', defaultTemplateId: 'plain' })
          cloud = [{ ...created, storage: 'cloud' as const }]
        } catch {
          return store.masters()
        }
      }
      return [...cloud, ...localsWithContent]
    },
    async createMaster(
      nameOrOpts:
        | string
        | { name: string; defaultTemplateId?: string; headerMd?: string; defaultPaperOptsJson?: string },
    ): Promise<MasterSummary> {
      if (!isAuthed) return store.createMaster(nameOrOpts)
      const m = await cloudApi.createMaster(nameOrOpts)
      return { ...m, storage: 'cloud' as const }
    },
    async renameMaster(id: string, name: string): Promise<{ ok: true }> {
      return isLocalId(id) || !isAuthed ? (store.renameMaster(id, name), { ok: true }) : cloudApi.renameMaster(id, name)
    },
    async updateMaster(
      id: string,
      patch: { name?: string; defaultTemplateId?: string; headerMd?: string; defaultPaperOptsJson?: string },
    ): Promise<{ ok: true }> {
      return isLocalId(id) || !isAuthed ? (store.updateMaster(id, patch), { ok: true }) : cloudApi.updateMaster(id, patch)
    },
    async cloneMaster(id: string, name?: string): Promise<MasterSummary> {
      if (isLocalId(id) || !isAuthed) return store.cloneMaster(id, name)
      const m = await cloudApi.cloneMaster(id, name)
      return { ...m, storage: 'cloud' as const }
    },
    async deleteMaster(id: string): Promise<{ ok: true }> {
      return isLocalId(id) || !isAuthed ? (store.deleteMaster(id), { ok: true }) : cloudApi.deleteMaster(id)
    },
    async masterBundle(masterId: string): Promise<MasterBundle> {
      if (!masterId) return { items: [], variantsByItem: {}, derivedResumes: [] }
      return isLocalId(masterId) || !isAuthed ? store.masterBundle(masterId) : cloudApi.masterBundle(masterId)
    },
    async masterActivities(
      masterId: string,
      opts?: { order?: 'asc' | 'desc'; actor?: MasterActivityActor | 'all'; limit?: number; beforeId?: number },
    ): Promise<MasterActivityItem[]> {
      if (!masterId) return []
      return isLocalId(masterId) || !isAuthed
        ? store.masterActivities(masterId, opts)
        : cloudApi.masterActivities(masterId, opts)
    },

    // ---- Items & Variants ----
    async items(masterId: string): Promise<MasterItem[]> {
      if (!masterId) return []
      return isLocalId(masterId) || !isAuthed ? store.items(masterId) : cloudApi.items(masterId)
    },
    async createItem(
      masterId: string,
      b: { section: string; title: string; period?: string; unified?: boolean; sort?: number },
    ): Promise<MasterItem> {
      return isLocalId(masterId) || !isAuthed ? store.createItem(masterId, b) : cloudApi.createItem(masterId, b)
    },
    async updateItem(
      itemId: string,
      b: { section?: string; title?: string; period?: string; unified?: boolean; sort?: number },
    ): Promise<{ ok: true }> {
      return isLocalId(itemId) || !isAuthed ? (store.updateItem(itemId, b), { ok: true }) : cloudApi.updateItem(itemId, b)
    },
    async deleteItem(itemId: string): Promise<{ ok: true }> {
      return isLocalId(itemId) || !isAuthed ? (store.deleteItem(itemId), { ok: true }) : cloudApi.deleteItem(itemId)
    },

    async variants(itemId: string): Promise<ItemVariant[]> {
      return isLocalId(itemId) || !isAuthed ? store.variants(itemId) : cloudApi.variants(itemId)
    },
    async createVariant(itemId: string, b: { label: string; kind?: VariantKind; contentMd: string }): Promise<ItemVariant> {
      return isLocalId(itemId) || !isAuthed ? store.createVariant(itemId, b) : cloudApi.createVariant(itemId, b)
    },
    async updateVariant(
      variantId: string,
      b: { label?: string; kind?: VariantKind; contentMd?: string },
    ): Promise<{ ok: true }> {
      return isLocalId(variantId) || !isAuthed
        ? (store.updateVariant(variantId, b), { ok: true })
        : cloudApi.updateVariant(variantId, b)
    },
    async deleteVariant(variantId: string): Promise<{ ok: true }> {
      return isLocalId(variantId) || !isAuthed ? (store.deleteVariant(variantId), { ok: true }) : cloudApi.deleteVariant(variantId)
    },

    // ---- Resumes ----
    async resumes(): Promise<ResumeSummary[]> {
      const locals = store.resumes()
      if (!isAuthed) return locals
      const cloud = (await cloudApi.resumes()).map(r => ({ ...r, storage: 'cloud' as const }))
      return [...cloud, ...locals]
    },
    async resume(id: string): Promise<ResumeDetail> {
      if (isLocalId(id) || !isAuthed) {
        const r = store.resume(id)
        if (!r) throw new Error('本地简历不存在')
        return { ...r, extras: r.extrasList }
      }
      const r = await cloudApi.resume(id)
      return { ...r, storage: 'cloud' as const }
    },
    async createResume(b: {
      masterId?: string | null
      originKind?: ResumeOriginKind
      templateId: string
      title?: string
      targetJd?: string
      contentMd?: string
      targetPages?: number | null
    }): Promise<ResumeSummary> {
      if (!isAuthed) return store.createResume(b)
      const safeMasterId = b.masterId && !isLocalId(b.masterId) ? b.masterId : undefined
      const r = await cloudApi.createResume({ ...b, masterId: safeMasterId })
      return { ...r, storage: 'cloud' as const }
    },
    async updateResume(
      id: string,
      b: { title?: string; contentMd?: string; templateId?: string; targetJd?: string; targetPages?: number | null },
    ): Promise<{ ok: true }> {
      return isLocalId(id) || !isAuthed ? (store.updateResume(id, b), { ok: true }) : cloudApi.updateResume(id, b)
    },
    async deleteResume(id: string): Promise<{ ok: true }> {
      return isLocalId(id) || !isAuthed ? (store.deleteResume(id), { ok: true }) : cloudApi.deleteResume(id)
    },
    async resumeVersions(id: string): Promise<ResumeVersion[]> {
      return isLocalId(id) || !isAuthed ? store.resumeVersions(id) : cloudApi.resumeVersions(id)
    },
    async createVersion(id: string, contentMd?: string): Promise<ResumeVersion[]> {
      return isLocalId(id) || !isAuthed ? store.createVersion(id, contentMd) : cloudApi.createVersion(id, contentMd)
    },
    async restoreVersion(id: string, vid: string): Promise<{ ok: true; contentMd: string }> {
      return isLocalId(id) || !isAuthed ? store.restoreVersion(id, vid) : cloudApi.restoreVersion(id, vid)
    },
    async saveSelections(id: string, list: SelectionRef[]): Promise<{ ok: true }> {
      if (isLocalId(id) || !isAuthed) {
        store.saveSelections(id, list)
        return { ok: true }
      }
      if (list.some(x => isLocalId(x.itemId) || (x.variantId && isLocalId(x.variantId)))) {
        throw new Error('当前所选母库为本地草稿，请先点击顶部「同步到云端」后再关联到云端简历')
      }
      return cloudApi.saveSelections(id, list)
    },
    async saveExtras(id: string, map: Record<string, string>): Promise<{ ok: true }> {
      return isLocalId(id) || !isAuthed ? (store.saveExtras(id, map), { ok: true }) : cloudApi.saveExtras(id, map)
    },

    // ---- Favorites ----
    async favorites(): Promise<string[]> {
      if (!isAuthed) return store.favorites()
      const cloud = await cloudApi.favorites()
      return [...new Set([...cloud, ...store.favorites()])]
    },
    async setFavorite(tplId: string, on: boolean): Promise<{ ok: true }> {
      if (!isAuthed) {
        store.setFavorite(tplId, on)
        return { ok: true }
      }
      return cloudApi.setFavorite(tplId, on)
    },

    // ---- Progress ----
    async progressList(): Promise<ProgressRecord[]> {
      const locals = store.progressList()
      if (!isAuthed) return locals
      const cloud = (await cloudApi.progressList()).map(p => ({ ...p, storage: 'cloud' as const }))
      return [...cloud, ...locals]
    },
    async addProgress(b: Partial<Omit<ProgressRecord, 'id' | 'updatedAt' | 'storage'>>): Promise<{ id: string }> {
      if (!isAuthed) return store.addProgress(b)
      return cloudApi.addProgress(b)
    },
    async updateProgress(
      id: string,
      b: Partial<Omit<ProgressRecord, 'id' | 'updatedAt' | 'storage'>>,
    ): Promise<{ ok: true }> {
      return isLocalId(id) || !isAuthed ? (store.updateProgress(id, b), { ok: true }) : cloudApi.updateProgress(id, b)
    },
    async delProgress(id: string): Promise<{ ok: true }> {
      return isLocalId(id) || !isAuthed ? (store.delProgress(id), { ok: true }) : cloudApi.delProgress(id)
    },
    async progressEvents(id: string): Promise<ProgressEvent[]> {
      if (isLocalId(id) || !isAuthed) {
        return store.progressEvents(id)
      }
      return cloudApi.progressEvents(id)
    },
  }
}

export type Repo = ReturnType<typeof createRepo>
