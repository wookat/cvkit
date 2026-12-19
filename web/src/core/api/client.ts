// 单一云端 API client —— 动态携带 Z Account EdDSA JWT，过期自动刷新一次
import { zalizeAuth } from '../zalize'
import type { PaperOptions } from '../../features/resume/renderContract'

const BASE = '/api'

async function doFetch(path: string, init: RequestInit | undefined, forceRefresh: boolean): Promise<Response> {
  const token = await zalizeAuth.getToken({ forceRefresh }).catch(() => null)
  return fetch(BASE + path, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  })
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  let res = await doFetch(path, init, false)
  if (res.status === 401) {
    res = await doFetch(path, init, true)
  }
  if (!res.ok) {
    let msg = `${res.status}`
    let code = ''
    try {
      const body = await res.json()
      msg = body.error || msg
      code = body.code || ''
    } catch {
      msg = `${res.status} ${(await res.text()).slice(0, 120)}`
    }
    const e: any = new Error(msg)
    e.status = res.status
    e.code = code
    throw e
  }
  return res.json()
}

export const api = {
  me: (refresh = false) => req<any>(refresh ? '/me?refresh=1' : '/me'),
  checkin: () => req<any>('/checkin', { method: 'POST', body: '{}' }),

  // MCP 个人长期令牌
  mcpTokens: () => req<Array<{ id: string; name: string; prefix: string; lastUsedAt: number | null; createdAt: number }>>('/mcp-tokens'),
  createMcpToken: (name: string) =>
    req<{ id: string; name: string; token: string; prefix: string; createdAt: number }>('/mcp-tokens', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  deleteMcpToken: (id: string) => req<any>(`/mcp-tokens/${id}`, { method: 'DELETE' }),

  // 投递进度
  progressList: () => req<any[]>('/progress'),
  progressEvents: (id: string) => req<Array<{ id: number; status: string; time: number }>>(`/progress/${id}/events`),
  addProgress: (b: any) => req<any>('/progress', { method: 'POST', body: JSON.stringify(b) }),
  updateProgress: (id: string, b: any) => req<any>(`/progress/${id}`, { method: 'PATCH', body: JSON.stringify(b) }),
  delProgress: (id: string) => req<any>(`/progress/${id}`, { method: 'DELETE' }),

  // 广场 & 社区
  gallery: () => req<any[]>('/gallery'),
  posts: () => req<any[]>('/posts'),
  post: (id: string) => req<any>(`/posts/${id}`),
  commentPost: (id: string, content: string) => req<any>(`/posts/${id}/comments`, { method: 'POST', body: JSON.stringify({ content }) }),
  likePost: (id: string) => req<any>(`/posts/${id}/like`, { method: 'POST' }),
  mianjing: () => req<any[]>('/mianjing'),
  submitMianjing: (b: any) => req<any>('/mianjing', { method: 'POST', body: JSON.stringify(b) }),

  // Admin（Z Account Staff RBAC）
  adminStats: () => req<any>('/admin/stats'),
  adminUsers: () => req<any[]>('/admin/users'),
  adminUpdateUser: (userId: string, b: { aiCredits: number }) =>
    req<any>(`/admin/users/${encodeURIComponent(userId)}`, { method: 'PATCH', body: JSON.stringify(b) }),
  adminEvents: () => req<any[]>('/admin/events'),

  // 收藏
  favorites: () => req<string[]>('/favorites'),
  setFavorite: (tplId: string, on: boolean) => req<any>('/favorites', { method: 'PUT', body: JSON.stringify({ tplId, on }) }),

  // 大简历母库 & AI
  masters: () => req<any[]>('/master'),
  createMaster: (name: string) => req<any>('/master', { method: 'POST', body: JSON.stringify({ name }) }),
  renameMaster: (id: string, name: string) => req<any>(`/master/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) }),
  deleteMaster: (id: string) => req<any>(`/master/${id}`, { method: 'DELETE' }),
  masterBundle: (masterId: string) => req<{ items: any[]; variantsByItem: Record<string, any[]> }>(`/master/${masterId}/bundle`),
  importMaster: (b: { name?: string; filename: string; data: string }) =>
    req<any>('/master/import', { method: 'POST', body: JSON.stringify(b) }),
  masterChat: (messages: any[]) => req<any>('/master/chat', { method: 'POST', body: JSON.stringify({ messages }) }),
  items: (masterId: string) => req<any[]>(`/master/${masterId}/items`),
  createItem: (masterId: string, b: { section: string; title: string; sort?: number }) =>
    req<any>(`/master/${masterId}/items`, { method: 'POST', body: JSON.stringify(b) }),
  updateItem: (itemId: string, b: { section?: string; title?: string; sort?: number }) =>
    req<any>(`/items/${itemId}`, { method: 'PATCH', body: JSON.stringify(b) }),
  deleteItem: (itemId: string) => req<any>(`/items/${itemId}`, { method: 'DELETE' }),
  variants: (itemId: string) => req<any[]>(`/items/${itemId}/variants`),
  createVariant: (itemId: string, b: { label: string; contentMd: string }) =>
    req<any>(`/items/${itemId}/variants`, { method: 'POST', body: JSON.stringify(b) }),
  updateVariant: (variantId: string, b: { label?: string; contentMd?: string }) =>
    req<any>(`/variants/${variantId}`, { method: 'PATCH', body: JSON.stringify(b) }),
  deleteVariant: (variantId: string) => req<any>(`/variants/${variantId}`, { method: 'DELETE' }),

  // JD 智能选取 / 成稿 / 批量 / 差距 / AI 助手
  jdBatch: (masterId: string, templateId: string, jds: string[], targetPages?: number | null) =>
    req<any>('/jd/batch', { method: 'POST', body: JSON.stringify({ masterId, templateId, jds, targetPages: targetPages ?? null }) }),
  jdGenerate: (masterId: string, jd: string, templateId: string, targetPages?: number | null) =>
    req<any>('/jd/generate', { method: 'POST', body: JSON.stringify({ masterId, jd, templateId, targetPages: targetPages ?? null }) }),
  jdGap: (masterId: string, jd: string) => req<any>('/jd/gap', { method: 'POST', body: JSON.stringify({ masterId, jd }) }),
  jdSelect: (masterId: string, jd: string, targetPages?: number | null) =>
    req<any>('/jd/select', { method: 'POST', body: JSON.stringify({ masterId, jd, targetPages: targetPages ?? null }) }),
  ai: (action: string, text: string, jd?: string) =>
    req<{ text: string }>('/ai', { method: 'POST', body: JSON.stringify({ action, text, jd }) }),

  // 简历 CRUD
  resumes: () => req<any[]>('/resumes'),
  resume: (id: string) => req<any>(`/resumes/${id}`),
  createResume: (b: { masterId?: string | null; templateId: string; title?: string; targetJd?: string; contentMd?: string; targetPages?: number | null }) =>
    req<any>('/resumes', { method: 'POST', body: JSON.stringify(b) }),
  resumeVersions: (id: string) => req<any[]>(`/resumes/${id}/versions`),
  restoreVersion: (id: string, vid: string) => req<any>(`/resumes/${id}/versions/${vid}/restore`, { method: 'POST' }),
  updateResume: (id: string, b: { title?: string; contentMd?: string; templateId?: string; targetJd?: string; targetPages?: number | null }) =>
    req<any>(`/resumes/${id}`, { method: 'PATCH', body: JSON.stringify(b) }),
  deleteResume: (id: string) => req<any>(`/resumes/${id}`, { method: 'DELETE' }),
  saveExtras: (id: string, map: Record<string, string>) =>
    req<any>(`/resumes/${id}/extras`, { method: 'PUT', body: JSON.stringify(map) }),
  saveSelections: (id: string, list: { itemId: string; variantId?: string | null; ord: number }[]) =>
    req<any>(`/resumes/${id}/selections`, { method: 'PUT', body: JSON.stringify(list) }),

  // 服务端安全导出（免登录按 IP 限流可用）与测量
  measure: (b: { md: string; templateId: string; opts?: PaperOptions; photo?: string; targetPages?: number | null }) =>
    req<{ pageCount: number; contentHeightPx: number; overflowPx: number; fits: boolean }>('/measure', {
      method: 'POST',
      body: JSON.stringify(b),
    }),
  exportFile: async (b: {
    md: string
    templateId: string
    opts?: PaperOptions
    photo?: string
    name?: string
    type: 'pdf' | 'png'
    targetPages?: number | null
  }): Promise<Blob> => {
    const token = await zalizeAuth.getToken().catch(() => null)
    const r = await fetch(`${BASE}/export`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(b),
    })
    if (!r.ok) {
      let msg = `导出失败 (${r.status})`
      try { msg = (await r.json()).error || msg } catch {}
      throw new Error(msg)
    }
    return r.blob()
  },
}
