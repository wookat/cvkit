// 混合双源仓库层：凡 local_* ID 一律走 localStore（即使已登录也不 404）；已登录时合并云端与残留本地草稿
import { api as defaultApi } from './api/client'
import { isLocalId, localStore as defaultLocalStore, type LocalStore } from './localStore'

export function createRepo(isAuthed: boolean, cloudApi = defaultApi, store: LocalStore = defaultLocalStore) {
  return {
    isAuthed,

    // ---- Masters ----
    async masters() {
      if (!isAuthed) return store.masters()
      const cloud = (await cloudApi.masters()).map((m: any) => ({ ...m, storage: 'cloud' as const }))
      const localsWithItems = store.masters().filter(m => store.items(m.id).length > 0 || cloud.length === 0)
      return [...cloud, ...localsWithItems]
    },
    async createMaster(name: string) {
      if (!isAuthed) return store.createMaster(name)
      const m = await cloudApi.createMaster(name)
      return { ...m, storage: 'cloud' as const }
    },
    async renameMaster(id: string, name: string) {
      return isLocalId(id) || !isAuthed ? (store.renameMaster(id, name), { ok: true }) : cloudApi.renameMaster(id, name)
    },
    async deleteMaster(id: string) {
      return isLocalId(id) || !isAuthed ? (store.deleteMaster(id), { ok: true }) : cloudApi.deleteMaster(id)
    },
    async masterBundle(masterId: string) {
      if (!masterId) return { items: [], variantsByItem: {} }
      return isLocalId(masterId) || !isAuthed ? store.masterBundle(masterId) : cloudApi.masterBundle(masterId)
    },

    // ---- Items & Variants ----
    async items(masterId: string) {
      if (!masterId) return []
      return isLocalId(masterId) || !isAuthed ? store.items(masterId) : cloudApi.items(masterId)
    },
    async createItem(masterId: string, b: { section: string; title: string; sort?: number }) {
      return isLocalId(masterId) || !isAuthed ? store.createItem(masterId, b) : cloudApi.createItem(masterId, b)
    },
    async updateItem(itemId: string, b: { section?: string; title?: string; sort?: number }) {
      return isLocalId(itemId) || !isAuthed ? (store.updateItem(itemId, b), { ok: true }) : cloudApi.updateItem(itemId, b)
    },
    async deleteItem(itemId: string) {
      return isLocalId(itemId) || !isAuthed ? (store.deleteItem(itemId), { ok: true }) : cloudApi.deleteItem(itemId)
    },

    async variants(itemId: string) {
      return isLocalId(itemId) || !isAuthed ? store.variants(itemId) : cloudApi.variants(itemId)
    },
    async createVariant(itemId: string, b: { label: string; contentMd: string }) {
      return isLocalId(itemId) || !isAuthed ? store.createVariant(itemId, b) : cloudApi.createVariant(itemId, b)
    },
    async updateVariant(variantId: string, b: { label?: string; contentMd?: string }) {
      return isLocalId(variantId) || !isAuthed ? (store.updateVariant(variantId, b), { ok: true }) : cloudApi.updateVariant(variantId, b)
    },
    async deleteVariant(variantId: string) {
      return isLocalId(variantId) || !isAuthed ? (store.deleteVariant(variantId), { ok: true }) : cloudApi.deleteVariant(variantId)
    },

    // ---- Resumes ----
    async resumes() {
      const locals = store.resumes()
      if (!isAuthed) return locals
      const cloud = (await cloudApi.resumes()).map((r: any) => ({ ...r, storage: 'cloud' as const }))
      return [...cloud, ...locals]
    },
    async resume(id: string) {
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
      templateId: string
      title?: string
      targetJd?: string
      contentMd?: string
      targetPages?: number | null
    }) {
      if (!isAuthed) return store.createResume(b)
      const safeMasterId = b.masterId && !isLocalId(b.masterId) ? b.masterId : undefined
      const r = await cloudApi.createResume({ ...b, masterId: safeMasterId })
      return { ...r, storage: 'cloud' as const }
    },
    async updateResume(id: string, b: { title?: string; contentMd?: string; templateId?: string; targetJd?: string; targetPages?: number | null }) {
      return isLocalId(id) || !isAuthed ? (store.updateResume(id, b), { ok: true }) : cloudApi.updateResume(id, b)
    },
    async deleteResume(id: string) {
      return isLocalId(id) || !isAuthed ? (store.deleteResume(id), { ok: true }) : cloudApi.deleteResume(id)
    },
    async resumeVersions(id: string) {
      return isLocalId(id) || !isAuthed ? store.resumeVersions(id) : cloudApi.resumeVersions(id)
    },
    async restoreVersion(id: string, vid: string) {
      return isLocalId(id) || !isAuthed ? store.restoreVersion(id, vid) : cloudApi.restoreVersion(id, vid)
    },
    async saveSelections(id: string, list: Array<{ itemId: string; variantId?: string | null; ord: number }>) {
      if (isLocalId(id) || !isAuthed) {
        store.saveSelections(id, list)
        return { ok: true }
      }
      if (list.some(x => isLocalId(x.itemId) || (x.variantId && isLocalId(x.variantId)))) {
        throw new Error('当前所选母库为本地草稿，请先点击顶部「一键同步到云端」后再关联到云端简历')
      }
      return cloudApi.saveSelections(id, list)
    },
    async saveExtras(id: string, map: Record<string, string>) {
      return isLocalId(id) || !isAuthed ? (store.saveExtras(id, map), { ok: true }) : cloudApi.saveExtras(id, map)
    },

    // ---- Favorites ----
    async favorites() {
      if (!isAuthed) return store.favorites()
      const cloud = await cloudApi.favorites()
      return [...new Set([...cloud, ...store.favorites()])]
    },
    async setFavorite(tplId: string, on: boolean) {
      if (!isAuthed) { store.setFavorite(tplId, on); return { ok: true } }
      return cloudApi.setFavorite(tplId, on)
    },

    // ---- Progress ----
    async progressList() {
      const locals = store.progressList()
      if (!isAuthed) return locals
      const cloud = (await cloudApi.progressList()).map((p: any) => ({ ...p, storage: 'cloud' as const }))
      return [...cloud, ...locals]
    },
    async addProgress(b: any) {
      if (!isAuthed) return store.addProgress(b)
      return cloudApi.addProgress(b)
    },
    async updateProgress(id: string, b: any) {
      return isLocalId(id) || !isAuthed ? (store.updateProgress(id, b), { ok: true }) : cloudApi.updateProgress(id, b)
    },
    async delProgress(id: string) {
      return isLocalId(id) || !isAuthed ? (store.delProgress(id), { ok: true }) : cloudApi.delProgress(id)
    },
    async progressEvents(id: string) {
      if (isLocalId(id) || !isAuthed) {
        const p = store.progressList().find(x => x.id === id)
        return p ? [{ status: p.status, time: p.update_time }] : []
      }
      return cloudApi.progressEvents(id)
    },
  }
}

export type Repo = ReturnType<typeof createRepo>
