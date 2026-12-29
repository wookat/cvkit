// 单一云端 API client —— 强类型零 any、动态携带 Z Account JWT、401 自动刷新重试、RFC 9457 错误解析
import { detectRegionProfile, readEdgeGeoCountry } from '../../../../shared/localeRegion'
import type {
  AdminCommunityPayload,
  AdminEvent,
  AdminStats,
  AdminUser,
  AgentSseEvent,
  AgentWorkspaceContext,
  ApiProblem,
  BridgeDevice,
  BridgeTaskView,
  CommunityOutcomesPayload,
  CommunityPostType,
  CommunityReportStatus,
  CommunityReportTarget,
  CommunityTemplateItem,
  CommunityTrack,
  CritiqueMeta,
  GalleryResumeSummary,
  GuideEngagement,
  ItemVariant,
  LiveGuidanceRect,
  LiveTokenResponse,
  MasterActivityActor,
  MasterActivityItem,
  MasterAgentSseEvent,
  MasterBundle,
  MasterItem,
  MasterSnapshotPayload,
  MasterSummary,
  McpTokenMeta,
  MeProfile,
  MianjingDetail,
  MianjingEntry,
  PostDetail,
  PostSummary,
  ProblemFieldError,
  ProgressEvent,
  ProgressRecord,
  PublicAiInfo,
  ResumeDetail,
  ResumeLiveGuidanceItem,
  ResumeLivePayload,
  ResumeOriginKind,
  ResumeSnapshotDetail,
  ResumeSnapshotSummary,
  ResumeSummary,
  ResumeVersion,
  RevertActivityResult,
  SelectionRef,
  SnapshotReviewPin,
  SnapshotReviewTag,
  TemplateStatEntry,
  UserNotificationItem,
  VariantKind,
} from '../../../../shared/types'
import type { TemplateLang } from '../../../../shared/templateCatalogMeta'
import { buildByokHeaders, isAiRequestPath } from '../byok'
import { zalizeAuth } from '../zalize'
import type { PaperOptions } from '../../features/resume/renderContract'

const BASE = '/api'

// 并发 401 刷新去重：避免 15 分钟 Access JWT 过期时并发请求重复轮换 Refresh Token
let inFlightRefresh: Promise<boolean> | null = null

export async function refreshFirstPartySession(): Promise<boolean> {
  if (inFlightRefresh) return inFlightRefresh
  inFlightRefresh = (async () => {
    try {
      const res = await fetch(`${BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'same-origin',
      })
      return res.ok
    } catch {
      return false
    } finally {
      inFlightRefresh = null
    }
  })()
  return inFlightRefresh
}

function isLegacyZalizeSubdomain(): boolean {
  try {
    return typeof window !== 'undefined' && window.location.hostname.endsWith('.zalize.com')
  } catch {
    return false
  }
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly requestId?: string
  readonly errors?: ProblemFieldError[]

  constructor(message: string, status: number, code: string, requestId?: string, errors?: ProblemFieldError[]) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.requestId = requestId
    this.errors = errors
  }
}

async function doFetch(path: string, init: RequestInit | undefined, forceRefresh: boolean): Promise<Response> {
  if (forceRefresh) {
    await refreshFirstPartySession()
  }
  const legacyToken = isLegacyZalizeSubdomain()
    ? await zalizeAuth.getToken({ forceRefresh }).catch(() => null)
    : null
  const method = (init?.method || 'GET').toUpperCase()
  const hasBody = init?.body !== undefined && method !== 'GET' && method !== 'HEAD'
  const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData
  const byokHeaders = isAiRequestPath(path) ? buildByokHeaders() : {}
  const headers: Record<string, string> = {
    ...(hasBody && !isFormData ? { 'content-type': 'application/json' } : {}),
    ...(legacyToken ? { Authorization: `Bearer ${legacyToken}` } : {}),
    ...byokHeaders,
    ...(init?.headers as Record<string, string> | undefined),
  }
  try {
    return await fetch(BASE + path, { ...init, credentials: 'same-origin', headers })
  } catch (err: unknown) {
    if ((err as { name?: string })?.name === 'AbortError') throw err
    throw new ApiError('网络连接中断或服务器暂时不可达，请检查网络后重试', 0, 'network_error')
  }
}

async function parseError(res: Response, fallbackPrefix = ''): Promise<ApiError> {
  let msg = fallbackPrefix ? `${fallbackPrefix} (${res.status})` : `${res.status}`
  let code = ''
  let requestId = res.headers.get('x-request-id') || undefined
  let errors: ProblemFieldError[] | undefined
  const raw = await res.text().catch(() => '')
  if (raw) {
    try {
      const body = JSON.parse(raw) as Partial<ApiProblem> & { error?: string }
      msg = body.detail || body.error || body.title || msg
      code = body.code || ''
      if (body.requestId) requestId = body.requestId
      if (Array.isArray(body.errors)) errors = body.errors
    } catch {
      msg = `${res.status} ${raw.slice(0, 120)}`
    }
  }
  return new ApiError(msg, res.status, code, requestId, errors)
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  let res = await doFetch(path, init, false)
  if (res.status === 401) {
    res = await doFetch(path, init, true)
  }
  if (!res.ok) throw await parseError(res)
  return (await res.json()) as T
}

export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatStructuredItem {
  section?: string
  title?: string
  variants?: Array<{ label?: string; contentMd?: string }>
}

export interface JdBatchItemResult {
  jd: string
  ok: boolean
  id?: string
  title?: string
  count?: number
  error?: string
}

export const api = {
  me: (refresh = false) => req<MeProfile>(refresh ? '/me?refresh=1' : '/me'),
  checkin: () => req<{ ok: true; first: boolean; aiCredits: number; streak: number }>('/checkin', { method: 'POST', body: '{}' }),
  claimBetaGift: (tier: 'pro' | 'max') =>
    req<{ ok: true; tier: 'free' | 'pro' | 'max'; isPro: boolean; betaGiftTier: 'pro' | 'max' | null; cvQuota: number }>(
      '/beta-gift',
      { method: 'POST', body: JSON.stringify({ tier }) },
    ),

  // MCP 个人长期令牌
  mcpTokens: () => req<McpTokenMeta[]>('/mcp-tokens'),
  createMcpToken: (name: string) =>
    req<{ id: string; name: string; token: string; prefix: string; createdAt: number }>('/mcp-tokens', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  deleteMcpToken: (id: string) => req<{ ok: true }>(`/mcp-tokens/${id}`, { method: 'DELETE' }),

  // 投递进度
  progressList: () => req<ProgressRecord[]>('/progress'),
  progressEvents: (id: string) => req<ProgressEvent[]>(`/progress/${id}/events`),
  addProgress: (b: Partial<Omit<ProgressRecord, 'id' | 'updatedAt' | 'storage'>>) =>
    req<{ id: string }>('/progress', { method: 'POST', body: JSON.stringify(b) }),
  updateProgress: (id: string, b: Partial<Omit<ProgressRecord, 'id' | 'updatedAt' | 'storage'>>) =>
    req<{ ok: true }>(`/progress/${id}`, { method: 'PATCH', body: JSON.stringify(b) }),
  delProgress: (id: string) => req<{ ok: true }>(`/progress/${id}`, { method: 'DELETE' }),

  // 广场 & 社区
  gallery: () => req<GalleryResumeSummary[]>('/gallery'),
  posts: (params?: { type?: CommunityPostType | ''; track?: CommunityTrack; lang?: string; q?: string; limit?: number }) => {
    const qs = new URLSearchParams()
    if (params?.type) qs.set('type', params.type)
    if (params?.track) qs.set('track', params.track)
    if (params?.lang) qs.set('lang', params.lang)
    if (params?.q) qs.set('q', params.q)
    if (params?.limit) qs.set('limit', String(params.limit))
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return req<PostSummary[]>(`/posts${suffix}`)
  },
  post: (id: string) => req<PostDetail>(`/posts/${encodeURIComponent(id)}`),
  createPost: (b: {
    title: string
    postType: CommunityPostType
    track?: CommunityTrack
    lang?: string
    tags?: string
    contentMd: string
    resumeId?: string | null
    snapshotId?: string | null
    critiqueMeta?: CritiqueMeta
    templateId?: string | null
  }) => req<{ id: string }>('/posts', { method: 'POST', body: JSON.stringify(b) }),
  updatePost: (
    id: string,
    b: {
      title?: string
      postType?: CommunityPostType
      track?: CommunityTrack
      tags?: string
      contentMd?: string
      resumeId?: string | null
      templateId?: string | null
    },
  ) => req<{ ok: true }>(`/posts/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(b) }),
  deletePost: (id: string) => req<{ ok: true }>(`/posts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  commentPost: (id: string, content: string) =>
    req<{ ok: true; id: string }>(`/posts/${encodeURIComponent(id)}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
  deleteComment: (cid: string) => req<{ ok: true }>(`/comments/${encodeURIComponent(cid)}`, { method: 'DELETE' }),
  likePost: (id: string) => req<{ liked: boolean; likes: number }>(`/posts/${encodeURIComponent(id)}/like`, { method: 'POST' }),
  guideEngagement: (slug: string) => req<GuideEngagement>(`/guides/${encodeURIComponent(slug)}/engagement`),
  mianjing: (params?: { track?: CommunityTrack; lang?: string; q?: string; limit?: number }) => {
    const qs = new URLSearchParams()
    if (params?.track) qs.set('track', params.track)
    if (params?.lang) qs.set('lang', params.lang)
    if (params?.q) qs.set('q', params.q)
    if (params?.limit) qs.set('limit', String(params.limit))
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return req<MianjingEntry[]>(`/mianjing${suffix}`)
  },
  mianjingDetail: (id: string) => req<MianjingDetail>(`/mianjing/${encodeURIComponent(id)}`),
  submitMianjing: (b: {
    title: string
    track?: CommunityTrack
    lang?: string
    roleName?: string
    resumeClaim?: string
    companyName?: string
    grade?: string
    batch?: string
    round?: string
    result?: string
    school?: string
    major?: string
    progressId?: string | null
    resumeId?: string | null
    anonymous?: boolean
    contentMd?: string
  }) => req<{ ok: true; id: string }>('/mianjing', { method: 'POST', body: JSON.stringify(b) }),
  deleteMianjing: (id: string) => req<{ ok: true }>(`/mianjing/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  reportCommunityContent: (b: { targetType: CommunityReportTarget; targetId: string; reason: string }) =>
    req<{ ok: true; id: string; duplicate?: boolean }>('/community/report', {
      method: 'POST',
      body: JSON.stringify(b),
    }),

  // Admin（Z Account Staff RBAC）
  adminStats: () => req<AdminStats>('/admin/stats'),
  adminUsers: () => req<AdminUser[]>('/admin/users'),
  adminUpdateUser: (userId: string, b: { aiCredits?: number; betaGiftTier?: 'free' | 'pro' | 'max' | null }) =>
    req<{ ok: true }>(`/admin/users/${encodeURIComponent(userId)}`, { method: 'PATCH', body: JSON.stringify(b) }),
  adminEvents: () => req<AdminEvent[]>('/admin/events'),
  adminCommunity: () => req<AdminCommunityPayload>('/admin/community'),
  adminUpdatePost: (id: string, b: { pinned?: boolean; status?: 'published' | 'hidden'; deleted?: boolean }) =>
    req<{ ok: true }>(`/admin/posts/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(b) }),
  adminUpdateMianjing: (id: string, b: { status?: 'published' | 'hidden'; deleted?: boolean }) =>
    req<{ ok: true }>(`/admin/mianjing/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(b) }),
  adminDeleteComment: (id: string) =>
    req<{ ok: true }>(`/admin/comments/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  adminUpdateReport: (id: string, b: { status: CommunityReportStatus }) =>
    req<{ ok: true }>(`/admin/reports/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(b) }),
  adminTemplateSubmissions: () => req<CommunityTemplateItem[]>('/admin/template-submissions'),
  adminReviewTemplate: (id: string, b: { status: 'approved' | 'rejected' | 'pending'; reviewNote?: string }) =>
    req<{ ok: true; id: string; status: string }>(`/admin/template-submissions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(b),
    }),

  // 官方旗舰模板统计（使用最多 / 最热门）与使用打点
  templateStats: () => req<Record<string, TemplateStatEntry>>('/template-stats'),
  trackTemplateUse: (templateId: string) =>
    req<{ ok: true }>(`/templates/${encodeURIComponent(templateId)}/use`, { method: 'POST', body: '{}' }),

  // 创作者自定义模板社区 & 投稿
  communityTemplates: () => req<CommunityTemplateItem[]>('/community-templates'),
  communityTemplate: (id: string) => req<CommunityTemplateItem>(`/community-templates/${encodeURIComponent(id)}`),
  myTemplateSubmissions: () => req<CommunityTemplateItem[]>('/my-template-submissions'),
  submitCommunityTemplate: (b: {
    name: string
    description?: string
    baseTemplateId: string
    category?: string
    tags?: string[]
    lang?: TemplateLang
    paperSize?: 'a4' | 'letter'
    primaryColor?: string
    customCss?: string
    sampleMd: string
    paperOptsJson?: string
  }) =>
    req<CommunityTemplateItem>('/template-submissions', {
      method: 'POST',
      body: JSON.stringify(b),
    }),
  deleteTemplateSubmission: (id: string) =>
    req<{ ok: true }>(`/template-submissions/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // 收藏
  favorites: () => req<string[]>('/favorites'),
  setFavorite: (tplId: string, on: boolean) =>
    req<{ ok: true }>('/favorites', { method: 'PUT', body: JSON.stringify({ tplId, on }) }),

  // 大简历母库 & AI
  masters: () => req<MasterSummary[]>('/master'),
  createMaster: (
    nameOrOpts:
      | string
      | { name: string; defaultTemplateId?: string; headerMd?: string; defaultPaperOptsJson?: string },
  ) =>
    req<MasterSummary>('/master', {
      method: 'POST',
      body: JSON.stringify(typeof nameOrOpts === 'string' ? { name: nameOrOpts } : nameOrOpts),
    }),
  renameMaster: (id: string, name: string) =>
    req<{ ok: true }>(`/master/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) }),
  updateMaster: (
    id: string,
    patch: { name?: string; defaultTemplateId?: string; headerMd?: string; defaultPaperOptsJson?: string },
  ) => req<{ ok: true }>(`/master/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  cloneMaster: (id: string, name?: string) =>
    req<MasterSummary>(`/master/${id}/clone`, {
      method: 'POST',
      body: JSON.stringify(name ? { name } : {}),
    }),
  deleteMaster: (id: string) => req<{ ok: true }>(`/master/${id}`, { method: 'DELETE' }),
  masterBundle: (masterId: string) => req<MasterBundle>(`/master/${masterId}/bundle`),
  masterPreview: (masterId: string, mode: 'primary' | 'all_branches' = 'primary') =>
    req<{
      masterId: string
      name: string
      defaultTemplateId: string
      defaultPaperOptsJson: string
      md: string
      itemCount: number
      variantCount: number
    }>(`/master/${masterId}/preview?mode=${mode}`),
  masterActivities: (
    masterId: string,
    opts?: { order?: 'asc' | 'desc'; actor?: MasterActivityActor | 'all'; limit?: number; beforeId?: number },
  ) => {
    const qs = new URLSearchParams()
    if (opts?.order) qs.set('order', opts.order)
    if (opts?.actor && opts.actor !== 'all') qs.set('actor', opts.actor)
    if (opts?.limit) qs.set('limit', String(opts.limit))
    if (opts?.beforeId) qs.set('beforeId', String(opts.beforeId))
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return req<MasterActivityItem[]>(`/master/${masterId}/activities${suffix}`)
  },
  importMaster: (b: { name?: string; filename: string; data: string }) =>
    req<{ id: string; name: string; items: number }>('/master/import', { method: 'POST', body: JSON.stringify(b) }),
  masterChat: (messages: ChatTurn[], opts?: { locale?: string; regionCode?: string }) =>
    req<{ reply: string; items: ChatStructuredItem[] | null }>('/master/chat', {
      method: 'POST',
      body: JSON.stringify({ messages, ...(opts?.locale ? { locale: opts.locale } : {}), ...(opts?.regionCode ? { regionCode: opts.regionCode } : {}) }),
    }),
  items: (masterId: string) => req<MasterItem[]>(`/master/${masterId}/items`),
  createItem: (
    masterId: string,
    b: { section: string; title: string; period?: string; unified?: boolean; sort?: number },
  ) => req<MasterItem>(`/master/${masterId}/items`, { method: 'POST', body: JSON.stringify(b) }),
  updateItem: (
    itemId: string,
    b: { section?: string; title?: string; period?: string; unified?: boolean; sort?: number },
  ) => req<{ ok: true }>(`/items/${itemId}`, { method: 'PATCH', body: JSON.stringify(b) }),
  deleteItem: (itemId: string) => req<{ ok: true }>(`/items/${itemId}`, { method: 'DELETE' }),
  variants: (itemId: string) => req<ItemVariant[]>(`/items/${itemId}/variants`),
  createVariant: (itemId: string, b: { label: string; kind?: VariantKind; contentMd: string }) =>
    req<ItemVariant>(`/items/${itemId}/variants`, { method: 'POST', body: JSON.stringify(b) }),
  updateVariant: (variantId: string, b: { label?: string; kind?: VariantKind; contentMd?: string }) =>
    req<{ ok: true }>(`/variants/${variantId}`, { method: 'PATCH', body: JSON.stringify(b) }),
  deleteVariant: (variantId: string) => req<{ ok: true }>(`/variants/${variantId}`, { method: 'DELETE' }),

  // 双模免登录母库 AI 合成（云端直写 D1，本地/访客通过 snapshot 返回结构化载荷写 localStore）
  ingestMasterNotes: (b: {
    masterId?: string
    snapshot?: MasterSnapshotPayload
    notes: string
    targetItemId?: string
    keepOriginNotes?: boolean
    dryRun?: boolean
    model?: string
  }) =>
    req<{
      mode: 'cloud' | 'local'
      dryRun: boolean
      draft: {
        action: 'new_item' | 'append_branch'
        targetItemId?: string
        section: string
        title: string
        period: string
        unified: boolean
        originLabel: string
        originContentMd: string
        proLabel: string
        proContentMd: string
        summary: string
      }
      committed?: { itemId: string; variantIds: string[] }
    }>('/ai/master/ingest-notes', { method: 'POST', body: JSON.stringify(b) }),

  commitMasterNotes: (
    masterId: string,
    b: {
      action: 'new_item' | 'append_branch'
      targetItemId?: string
      section: string
      title: string
      period?: string
      unified?: boolean
      keepOriginNotes?: boolean
      originLabel?: string
      originContentMd?: string
      proLabel?: string
      proContentMd: string
      summary?: string
    },
  ) =>
    req<{ itemId: string; variantIds: string[] }>(`/master/${encodeURIComponent(masterId)}/commit-notes`, {
      method: 'POST',
      body: JSON.stringify(b),
    }),

  deriveMasterVariant: (b: {
    itemId?: string
    sourceVariantId?: string
    itemSnapshot?: {
      section: string
      title: string
      period?: string
      sourceLabel?: string
      sourceContentMd: string
    }
    targetRole: string
    styleHint?: string
    label?: string
    dryRun?: boolean
    model?: string
  }) =>
    req<{
      mode: 'cloud' | 'local'
      dryRun: boolean
      label: string
      contentMd: string
      variant?: ItemVariant
    }>('/ai/master/derive-variant', { method: 'POST', body: JSON.stringify(b) }),

  jdTailorMaster: (b: {
    mode: 'select' | 'generate' | 'gap'
    masterId?: string
    snapshot?: MasterSnapshotPayload
    jd: string
    templateId?: string
    title?: string
    targetPages?: number | null
    includeUnified?: boolean
    model?: string
  }) =>
    req<{
      mode: 'cloud' | 'local'
      selections?: Array<{ itemId: string; variantId: string; ord: number; reason: string }>
      report?: string
      resume?: {
        id: string
        title: string
        count: number
        editorUrl?: string
        liveWatchUrl?: string
      }
      localResumeDraft?: {
        title: string
        templateId: string
        targetJd: string
        targetPages: number | null
        contentMd: string
        selections: SelectionRef[]
        neutralPaperOpts: Record<string, unknown>
        count: number
      }
    }>('/ai/master/jd-tailor', { method: 'POST', body: JSON.stringify(b) }),

  streamMasterAgent: async (
    body: {
      messages: ChatTurn[]
      model?: string
      masterId?: string
      snapshot?: MasterSnapshotPayload
      locale?: 'zh' | 'zh-TW' | 'en' | 'ja' | 'ko' | 'de' | 'fr'
      regionCode?: string
    },
    opts: {
      signal?: AbortSignal
      onEvent: (ev: MasterAgentSseEvent) => void
    },
  ): Promise<void> => {
    const init: RequestInit = {
      method: 'POST',
      body: JSON.stringify(body),
      signal: opts.signal,
    }
    let res = await doFetch('/agent/master-chat', init, false)
    if (res.status === 401) {
      res = await doFetch('/agent/master-chat', init, true)
    }
    if (!res.ok) throw await parseError(res, '母库 AI Agent 请求失败')
    if (!res.body) throw new ApiError('浏览器不支持流式响应', 500, 'stream_unsupported')

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''
    const dispatchBlock = (rawBlock: string) => {
      for (const rawLine of rawBlock.split(/\r?\n/)) {
        const line = rawLine.trim()
        if (!line.startsWith('data:')) continue
        const payload = line.slice(5).trim()
        if (!payload || payload === '[DONE]') continue
        try {
          opts.onEvent(JSON.parse(payload) as MasterAgentSseEvent)
        } catch {
          // ignore malformed keepalive
        }
      }
    }
    try {
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        const blocks = buf.split(/\r?\n\r?\n/)
        buf = blocks.pop() ?? ''
        for (const block of blocks) dispatchBlock(block)
      }
      buf += decoder.decode()
      if (buf.trim()) dispatchBlock(buf)
    } finally {
      reader.releaseLock()
    }
  },

  testByok: (overrideHeaders: Record<string, string>) =>
    req<{ ok: true; model: string; latencyMs: number }>('/ai/test-byok', {
      method: 'POST',
      body: '{}',
      headers: overrideHeaders,
    }),

  // JD 智能选取 / 成稿 / 批量 / 差距 / AI 助手
  jdBatch: (masterId: string, templateId: string, jds: string[], targetPages?: number | null) =>
    req<{ results: JdBatchItemResult[] }>('/jd/batch', {
      method: 'POST',
      body: JSON.stringify({ masterId, templateId, jds, targetPages: targetPages ?? null }),
    }),
  jdGenerate: (masterId: string, jd: string, templateId: string, targetPages?: number | null) =>
    req<{ id: string; title: string; count: number }>('/jd/generate', {
      method: 'POST',
      body: JSON.stringify({ masterId, jd, templateId, targetPages: targetPages ?? null }),
    }),
  jdGap: (masterId: string, jd: string) =>
    req<{ report: string }>('/jd/gap', { method: 'POST', body: JSON.stringify({ masterId, jd }) }),
  jdSelect: (masterId: string, jd: string, targetPages?: number | null) =>
    req<{ selections: Array<{ itemId: string; variantId: string; ord: number; reason: string }> }>('/jd/select', {
      method: 'POST',
      body: JSON.stringify({ masterId, jd, targetPages: targetPages ?? null }),
    }),
  aiHealth: () => req<{ ok: boolean; ai?: PublicAiInfo }>('/health'),
  ai: (action: string, text: string, jd?: string, model?: string, opts?: { locale?: string; regionCode?: string }) => {
    const rawLang = opts?.locale || (typeof document !== 'undefined' ? document.documentElement.lang : '')
    const normLoc =
      rawLang === 'zh-TW'
        ? 'zh-TW'
        : rawLang.startsWith('zh')
          ? 'zh'
          : rawLang.startsWith('ja')
            ? 'ja'
            : rawLang.startsWith('ko')
              ? 'ko'
              : rawLang.startsWith('de')
                ? 'de'
                : rawLang.startsWith('fr')
                  ? 'fr'
                  : rawLang.startsWith('en')
                    ? 'en'
                    : undefined
    const regionCode =
      opts?.regionCode ||
      (normLoc
        ? detectRegionProfile(typeof navigator !== 'undefined' ? navigator.language : '', normLoc, readEdgeGeoCountry())
            .code
        : undefined)
    return req<{
      text: string
      model?: string
      isGuest?: boolean
      creditsRemaining?: number | null
      guestRemaining?: number
    }>('/ai', {
      method: 'POST',
      body: JSON.stringify({
        action,
        text,
        jd,
        ...(model ? { model } : {}),
        ...(normLoc ? { locale: normLoc } : {}),
        ...(regionCode ? { regionCode } : {}),
      }),
    })
  },
  agentChatStream: async (
    body: {
      messages: ChatTurn[]
      model?: string
      context: AgentWorkspaceContext
    },
    opts: {
      signal?: AbortSignal
      onEvent: (ev: AgentSseEvent) => void
    },
  ): Promise<void> => {
    const init: RequestInit = {
      method: 'POST',
      body: JSON.stringify(body),
      signal: opts.signal,
    }
    let res = await doFetch('/agent/chat', init, false)
    if (res.status === 401) {
      res = await doFetch('/agent/chat', init, true)
    }
    if (!res.ok) throw await parseError(res, 'AI Agent 请求失败')
    if (!res.body) throw new ApiError('浏览器不支持流式响应', 500, 'stream_unsupported')

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''
    const dispatchBlock = (rawBlock: string) => {
      for (const rawLine of rawBlock.split(/\r?\n/)) {
        const line = rawLine.trim()
        if (!line.startsWith('data:')) continue
        const payload = line.slice(5).trim()
        if (!payload || payload === '[DONE]') continue
        try {
          opts.onEvent(JSON.parse(payload) as AgentSseEvent)
        } catch {
          // ignore malformed keepalive
        }
      }
    }
    try {
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        const blocks = buf.split(/\r?\n\r?\n/)
        buf = blocks.pop() ?? ''
        for (const block of blocks) dispatchBlock(block)
      }
      buf += decoder.decode()
      if (buf.trim()) dispatchBlock(buf)
    } finally {
      reader.releaseLock()
    }
  },

  // 简历 CRUD
  resumes: () => req<ResumeSummary[]>('/resumes'),
  resume: (id: string) => req<ResumeDetail>(`/resumes/${id}`),
  createResume: (b: {
    masterId?: string | null
    originKind?: ResumeOriginKind
    templateId: string
    title?: string
    targetJd?: string
    contentMd?: string
    targetPages?: number | null
  }) => req<ResumeSummary>('/resumes', { method: 'POST', body: JSON.stringify(b) }),
  resumeVersions: (id: string) => req<ResumeVersion[]>(`/resumes/${id}/versions`),
  createVersion: (id: string, contentMd?: string) =>
    req<ResumeVersion[]>(`/resumes/${id}/versions`, {
      method: 'POST',
      body: JSON.stringify(contentMd !== undefined ? { contentMd } : {}),
    }),
  restoreVersion: (id: string, vid: string) =>
    req<{ ok: true; contentMd: string }>(`/resumes/${id}/versions/${vid}/restore`, { method: 'POST' }),
  updateResume: (
    id: string,
    b: { title?: string; contentMd?: string; templateId?: string; targetJd?: string; targetPages?: number | null },
  ) => req<{ ok: true }>(`/resumes/${id}`, { method: 'PATCH', body: JSON.stringify(b) }),
  deleteResume: (id: string) => req<{ ok: true }>(`/resumes/${id}`, { method: 'DELETE' }),
  saveExtras: (id: string, map: Record<string, string>) =>
    req<{ ok: true }>(`/resumes/${id}/extras`, { method: 'PUT', body: JSON.stringify(map) }),
  saveSelections: (id: string, list: SelectionRef[]) =>
    req<{ ok: true }>(`/resumes/${id}/selections`, { method: 'PUT', body: JSON.stringify(list) }),
  liveToken: (id: string) => req<LiveTokenResponse>(`/resumes/${id}/live-token`, { method: 'POST', body: '{}' }),
  liveResume: async (
    id: string,
    params?: { token?: string; since?: number; updatedAt?: number; signal?: AbortSignal },
  ): Promise<ResumeLivePayload> => {
    const qs = new URLSearchParams()
    if (params?.token) qs.set('t', params.token)
    if (typeof params?.since === 'number') qs.set('since', String(params.since))
    if (typeof params?.updatedAt === 'number') qs.set('u', String(params.updatedAt))
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const path = `/live/${encodeURIComponent(id)}${suffix}`
    if (params?.token) {
      // 携带可选登录态 JWT：已登录的简历所有者自动激活导演台控制权（单步撤回/框选指导/现场派单），未登录访客保持只读观摩
      const res = await doFetch(path, { signal: params.signal, cache: 'no-store' }, false)
      if (!res.ok) throw await parseError(res)
      return (await res.json()) as ResumeLivePayload
    }
    return req<ResumeLivePayload>(path, { signal: params?.signal, cache: 'no-store' })
  },
  revertResumeActivity: async (
    resumeId: string,
    activityId: number,
    mode: 'cherry-pick' | 'rollback-to-before' = 'cherry-pick',
  ): Promise<RevertActivityResult> => {
    const path = `/resumes/${encodeURIComponent(resumeId)}/activities/${activityId}/revert`
    const init: RequestInit = { method: 'POST', body: JSON.stringify({ mode }) }
    let r = await doFetch(path, init, false)
    if (r.status === 401) r = await doFetch(path, init, true)
    const body = (await r.json().catch(() => null)) as RevertActivityResult | null
    if (r.status === 409 && body?.conflict) return body
    if (!r.ok) throw new ApiError(body?.reason || `撤回失败 (${r.status})`, r.status, 'revert_failed')
    return body ?? { ok: true }
  },
  listLiveGuidance: (resumeId: string, onlyOpen = false) =>
    req<ResumeLiveGuidanceItem[]>(
      `/resumes/${encodeURIComponent(resumeId)}/guidance${onlyOpen ? '?status=open' : ''}`,
    ),
  createLiveGuidance: (
    resumeId: string,
    b: {
      kind: 'region' | 'general'
      rect?: LiveGuidanceRect | null
      lineStart?: number | null
      lineEnd?: number | null
      sectionTitle?: string
      excerpt?: string
      cssHint?: string
      imageDataUrl?: string
      comment: string
    },
  ) =>
    req<ResumeLiveGuidanceItem>(`/resumes/${encodeURIComponent(resumeId)}/guidance`, {
      method: 'POST',
      body: JSON.stringify(b),
    }),
  updateLiveGuidance: (
    resumeId: string,
    guidanceId: string,
    b: { status?: 'open' | 'resolved'; resolutionNote?: string; comment?: string },
  ) =>
    req<ResumeLiveGuidanceItem>(
      `/resumes/${encodeURIComponent(resumeId)}/guidance/${encodeURIComponent(guidanceId)}`,
      { method: 'PATCH', body: JSON.stringify(b) },
    ),
  deleteLiveGuidance: (resumeId: string, guidanceId: string) =>
    req<{ ok: true }>(`/resumes/${encodeURIComponent(resumeId)}/guidance/${encodeURIComponent(guidanceId)}`, {
      method: 'DELETE',
    }),

  // 免登录 5 秒旧简历解析导入
  importDraft: (b: { filename: string; data: string }) =>
    req<{
      title: string
      md: string
      detectedLang: 'zh' | 'en'
      suggestedTemplateId: string
      suggestedPaperSize: 'a4' | 'letter'
    }>('/import-draft', { method: 'POST', body: JSON.stringify(b) }),

  // R2 同源图床上传（免登录按 IP 10次/分可用，登录用户 30次/分，返回极简短链 /i/<hex12>.<ext>）
  uploadMedia: (file: Blob, filename = 'image.webp') => {
    const fd = new FormData()
    fd.append('file', file, filename)
    return req<{ id: string; path: string; url: string; bytes: number; contentType: string }>('/media', {
      method: 'POST',
      body: fd,
    })
  },

  // 服务端安全导出（免登录按 IP 限流可用，已登录自动 401 刷新重试）与测量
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
    const init: RequestInit = { method: 'POST', body: JSON.stringify(b) }
    let r = await doFetch('/export', init, false)
    if (r.status === 401) r = await doFetch('/export', init, true)
    if (!r.ok) throw await parseError(r, '导出失败')
    return r.blob()
  },

  // 本地 Agent Bridge（仅网页登录态 JWT 可查询在线设备与派单）
  bridgeDevices: () => req<BridgeDevice[]>('/bridge/devices'),
  bridgeDeleteDevice: (id: string) =>
    req<{ ok: true }>(`/bridge/devices/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  bridgeCreateTask: (b: {
    prompt: string
    bridgeId?: string
    resumeId?: string
    context?: {
      targetKind?: 'resume' | 'master'
      masterId?: string
      masterName?: string
      title?: string
      templateId?: string
      targetPages?: number | null
      jd?: string
      selectionText?: string
      selectionLine?: number
      sectionTitle?: string
    }
  }) =>
    req<{ taskId: string; bridgeId: string; status: 'queued'; expiresAt: number }>('/bridge/tasks', {
      method: 'POST',
      body: JSON.stringify(b),
    }),
  bridgeGetTask: (taskId: string, afterId = 0, signal?: AbortSignal) =>
    req<BridgeTaskView>(`/bridge/tasks/${encodeURIComponent(taskId)}?afterId=${afterId}`, {
      signal,
      cache: 'no-store',
    }),
  bridgeCancelTask: (taskId: string) =>
    req<{ ok: true }>(`/bridge/tasks/${encodeURIComponent(taskId)}/cancel`, {
      method: 'POST',
      body: '{}',
    }),

  // 社区 v2 画布 PR 诊所快照、同行红笔图钉、采纳结算、站内通知与实盘 Give-to-Get 情报
  snapshots: (params?: { lang?: string; track?: string; limit?: number }) => {
    const qs = new URLSearchParams()
    if (params?.lang) qs.set('lang', params.lang)
    if (params?.track) qs.set('track', params.track)
    if (params?.limit) qs.set('limit', String(params.limit))
    const s = qs.toString()
    return req<ResumeSnapshotSummary[]>(`/snapshots${s ? `?${s}` : ''}`)
  },
  snapshot: (id: string) =>
    req<ResumeSnapshotDetail>(`/snapshots/${encodeURIComponent(id)}`, { cache: 'no-store' }),
  createSnapshot: (
    resumeId: string,
    b: {
      templateId?: string
      title?: string
      lang?: 'zh' | 'en' | 'ja' | 'ko' | 'de' | 'fr'
      track?: CommunityTrack
      contentMd?: string
      paperOpts?: Record<string, unknown>
      anonymize?: boolean
      generalizeCompanies?: boolean
      hideAvatar?: boolean
      visibility?: 'unlisted' | 'public'
      expiresInDays?: number | null
      atsSummary?: Record<string, unknown>
      critiqueMeta?: CritiqueMeta
    },
  ) =>
    req<{ id: string; reviewUrl: string; templateId: string; title: string; contentMd: string; replacements: string[] }>(
      `/resumes/${encodeURIComponent(resumeId || 'draft')}/snapshot`,
      { method: 'POST', body: JSON.stringify(b) },
    ),
  createSnapshotPin: (
    snapshotId: string,
    b: {
      postId?: string | null
      tag: SnapshotReviewTag
      lineStart?: number | null
      lineEnd?: number | null
      sectionTitle?: string
      excerpt?: string
      rect?: LiveGuidanceRect | null
      comment: string
      suggestedMd?: string
    },
  ) =>
    req<SnapshotReviewPin>(`/snapshots/${encodeURIComponent(snapshotId)}/pins`, {
      method: 'POST',
      body: JSON.stringify(b),
    }),
  adoptSnapshotPin: (snapshotId: string, pinId: string) =>
    req<{ ok: true; adoptedGuidanceId: string | null; rewardGranted: boolean; rewardCredits: number }>(
      `/snapshots/${encodeURIComponent(snapshotId)}/pins/${encodeURIComponent(pinId)}/adopt`,
      { method: 'POST', body: '{}' },
    ),
  notifications: (limit = 20) =>
    req<{ items: UserNotificationItem[]; unreadCount: number }>(`/notifications?limit=${limit}`, { cache: 'no-store' }),
  markNotificationsRead: (ids?: string[]) =>
    req<{ ok: true }>('/notifications/read', { method: 'POST', body: JSON.stringify(ids ? { ids } : {}) }),
  communityOutcomes: () => req<CommunityOutcomesPayload>('/community/outcomes', { cache: 'no-store' }),
}
