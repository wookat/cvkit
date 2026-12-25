// cvkit 前后端共享领域类型（100% 统一 camelCase 单一事实源）
export type SectionKey = 'education' | 'internship' | 'project' | 'award' | 'skill' | 'selfeval' | 'other'

export type ProgressStage =
  | '已投递'
  | '筛选中'
  | '笔试'
  | '一面'
  | '二面'
  | '三面'
  | 'Offer'
  | '流程终止'

export interface SelectionRef {
  itemId: string
  variantId: string | null
  ord: number
}

export interface SelItem extends SelectionRef {
  contentMd: string
  section: string
  title: string
}

export interface MasterSummary {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  storage?: 'local' | 'cloud'
}

export interface MasterItem {
  id: string
  masterId: string
  section: string
  title: string
  sort: number
  metaJson?: string
  createdAt?: number
  updatedAt?: number
}

export interface ItemVariant {
  id: string
  itemId: string
  label: string
  contentMd: string
  createdAt?: number
}

export interface MasterBundle {
  items: MasterItem[]
  variantsByItem: Record<string, ItemVariant[]>
}

export interface ResumeExtraItem {
  fieldKey: string
  valueMd: string
}

export interface ResumeSummary {
  id: string
  masterId: string | null
  templateId: string
  title: string
  targetJd?: string
  contentMd?: string
  targetPages?: number | null
  shared?: boolean
  createdAt: number
  updatedAt: number
  storage?: 'local' | 'cloud'
}

export interface ResumeDetail extends ResumeSummary {
  selections: SelectionRef[]
  extras: ResumeExtraItem[]
  opts?: Record<string, unknown>
  photo?: string
}

export interface ResumeVersion {
  id: string
  preview: string
  contentMd?: string
  createdAt: number
}

export interface LiveStepState {
  contentMd: string
  templateId: string
  title: string
  targetPages: number | null
  opts: Record<string, unknown>
  photo?: string
}

export interface LiveStepDiffStats {
  addedLines: number
  removedLines: number
  styleChanges: string[]
  templateChanged: boolean
  titleChanged: boolean
}

export interface ResumeActivityItem {
  id: number
  resumeId: string
  actor: 'agent' | 'user'
  action: string
  summary: string
  changedLines: number[]
  beforeState?: LiveStepState | null
  afterState?: LiveStepState | null
  diffStats?: LiveStepDiffStats | null
  revertedAt?: number | null
  revertedByActivityId?: number | null
  createdAt: number
}

export interface LiveAgentStatus {
  phase: 'thinking' | 'editing' | 'styling' | 'inspecting' | 'exporting'
  tool: string
  label: string
  detail?: string
  sectionTitle?: string
  startedAt: number
  updatedAt: number
}

export interface LiveGuidanceRect {
  leftPct: number
  topPct: number
  widthPct: number
  heightPct: number
}

export interface ResumeLiveGuidanceItem {
  id: string
  resumeId: string
  kind: 'region' | 'general'
  rect?: LiveGuidanceRect | null
  lineStart?: number | null
  lineEnd?: number | null
  sectionTitle: string
  excerpt: string
  cssHint: string
  imageDataUrl?: string
  comment: string
  status: 'open' | 'resolved'
  resolutionNote: string
  createdAt: number
  resolvedAt?: number | null
}

export interface RevertActivityResult {
  ok: boolean
  conflict?: boolean
  reason?: string
  subsequentCount?: number
  mode?: 'cherry-pick' | 'rollback-to-before'
  activityId?: number
  newActivityId?: number
  summary?: string
}

export interface ResumeLiveSnapshot {
  id: string
  title: string
  templateId: string
  contentMd: string
  targetPages: number | null
  opts: Record<string, unknown>
  photo: string
  shared: boolean
}

export interface LiveVersionSnapshot {
  id: string
  contentMd: string
  createdAt: number
}

export interface ResumeLivePayload {
  changed: boolean
  rev: number
  updatedAt: number
  canControl?: boolean
  liveStatus?: LiveAgentStatus | null
  resume?: ResumeLiveSnapshot
  activities?: ResumeActivityItem[]
  guidance?: ResumeLiveGuidanceItem[]
  versionSnapshots?: LiveVersionSnapshot[]
}

export interface LiveTokenResponse {
  token: string
  expiresInSec: number
  editorUrl: string
  liveWatchUrl: string
}

export interface ProgressRecord {
  id: string
  name: string
  post: string
  workLocation: string
  status: string
  channel: string
  link: string
  mark: string
  resumeId: string | null
  updatedAt: number
  storage?: 'local' | 'cloud'
}

export interface ProgressEvent {
  id?: number
  status: string
  time: number
}

export interface PostSummary {
  id: string
  title: string
  category: string
  tags: string
  summary: string
  author: string
  createdAt: number
}

export interface PostComment {
  id: string
  authorName: string
  content: string
  createdAt: number
}

export interface PostDetail {
  id: string
  title: string
  contentMd: string
  category: string
  tags: string
  author: string
  createdAt: number
  likes: number
  comments: PostComment[]
}

export interface MianjingEntry {
  id: string
  title: string
  companyName: string
  grade: string
  batch: string
  round: string
  result: string
  school: string
  major: string
  createdAt: number
}

export interface GalleryResumeSummary {
  id: string
  title: string
  templateId: string
  updatedAt: number
}

export interface McpTokenMeta {
  id: string
  name: string
  prefix: string
  lastUsedAt: number | null
  createdAt: number
}

export interface AiModelOption {
  id: string
  label: string
}

export interface PublicAiInfo {
  configured: boolean
  provider: string
  defaultModel: string
  models: AiModelOption[]
}

export interface MeProfile {
  userId: string
  email: string
  name: string
  tier: 'free' | 'pro' | 'max'
  isPro: boolean
  plan: string | null
  expiresAt: string | null
  isLifetime: boolean
  resumeCount: number
  cvQuota: number
  aiCredits: number
  checkedToday: boolean
  streak: number
  canReadAdmin: boolean
  canWriteAdmin: boolean
  ai?: PublicAiInfo
}

export interface AdminStats {
  users: number
  resumes: number
  masters: number
  progress: number
  mcpTokens: number
  posts: number
  mianjing: number
}

export interface AdminUser {
  userId: string
  email: string
  name: string
  aiCredits: number
  cachedTier: string
  createdAt: number
  updatedAt: number
}

export interface AdminEvent {
  kind: string
  detail: string
  username: string
  createdAt: number
}

export interface ProblemFieldError {
  field: string
  message: string
}

export interface ApiProblem {
  type: string
  title: string
  status: number
  code: string
  detail: string
  requestId?: string
  errors?: ProblemFieldError[]
}

// ---- 内置原生 AI Agent 流式协议与工作区上下文 ----
export interface AgentSectionHeight {
  title: string
  heightPx: number
}

export interface AgentPageMetrics {
  pageCount: number
  contentHeightPx: number
  overflowPx: number
  fits: boolean
  sectionHeights?: AgentSectionHeight[]
}

export interface AgentSelectionContext {
  text: string
  line?: number
  sectionTitle?: string
}

export interface AgentQuoteItem {
  id: string
  /** text: 文字选区引用；region: 画布视觉框选区域引用 */
  kind: 'text' | 'region'
  source: 'canvas' | 'md' | 'source' | 'form'
  text: string
  line?: number
  endLine?: number
  sectionTitle?: string
  /** 框选区域内涉及的 DOM 选择器与计算样式摘要（供 Agent 精准写 customCss 或改版式） */
  cssHint?: string
  /** 可选：框选区域在 A4 纸张中的百分比矩形坐标（用于观摩页渲染编号定位钉） */
  rectPct?: LiveGuidanceRect
  /** 可选：框选区域或局部画布的 PNG/JPEG Data URL（多模态模型直接看图） */
  imageDataUrl?: string
}

export interface AgentReviewComment {
  id: string
  /** 来源：画布直改行 / MD 预览 / 源码 / 表单模块或条目 */
  source: 'canvas' | 'md' | 'source' | 'form'
  /** 1-based 源码行号（画布直改/源码可精确定位） */
  line?: number
  endLine?: number
  /** 模块标题 */
  sectionTitle?: string
  /** 被批注的原文摘录 */
  excerpt: string
  /** 用户的审阅批注/修改要求 */
  comment: string
  status: 'pending' | 'applied'
  createdAt: number
}

export interface AgentWorkspaceContext {
  md: string
  templateId: string
  templateName?: string
  title: string
  targetPages?: number | null
  opts?: Record<string, unknown>
  jd?: string
  locale?: 'zh' | 'en'
  hasPhoto?: boolean
  resumeId?: string
  masterId?: string | null
  scenarioId?: string
  personas?: string[]
  pageMetrics?: AgentPageMetrics | null
  selection?: AgentSelectionContext | null
  quotes?: AgentQuoteItem[]
}

export interface CommunityTemplateItem {
  id: string
  name: string
  description: string
  baseTemplateId: string
  authorId: string
  authorName: string
  category: string
  tags: string[]
  lang: 'zh' | 'en' | 'bilingual'
  paperSize: 'a4' | 'letter'
  primaryColor: string
  customCss: string
  sampleMd: string
  paperOptsJson: string
  status: 'pending' | 'approved' | 'rejected'
  reviewNote: string
  usesCount: number
  createdAt: number
  updatedAt: number
}

export type AgentMutation =
  | { kind: 'md'; md: string; changedLines: number[]; summary: string }
  | { kind: 'opts'; opts: Record<string, unknown>; summary: string }
  | { kind: 'template'; templateId: string; templateName: string; summary: string }
  | { kind: 'title'; title: string; summary: string }
  | { kind: 'targetPages'; targetPages: number | null; summary: string }
  | { kind: 'export'; format: 'pdf' | 'png' | 'docx' | 'md'; summary: string }
  | { kind: 'share'; shared: boolean; summary: string }

export type AgentSseEvent =
  | { type: 'meta'; model: string; isGuest: boolean; creditsRemaining: number | null; guestRemaining?: number }
  | { type: 'thinking'; text: string }
  | { type: 'delta'; text: string }
  | { type: 'tool_start'; id: string; name: string; label: string }
  | { type: 'tool_end'; id: string; name: string; ok: boolean; summary: string }
  | { type: 'mutation'; mutation: AgentMutation }
  | {
      type: 'done'
      model: string
      mutationCount: number
      isGuest: boolean
      creditsRemaining: number | null
      guestRemaining?: number
      followUps?: string[]
    }
  | { type: 'error'; code: string; message: string }

// ---- 本地 Agent Bridge（网页端安全调度用户本机 Coding Agent） ----
export type BridgeRunner = 'claude' | 'codex' | 'opencode' | 'antigravity' | 'custom'
export type BridgeSandboxMode = 'cvkit-only' | 'workspace-ro'
export type BridgeTaskStatus = 'queued' | 'running' | 'done' | 'error' | 'cancelled' | 'expired'

export interface BridgeDevice {
  id: string
  deviceName: string
  runner: BridgeRunner
  mode: BridgeSandboxMode
  workspaceLabel: string
  platform: string
  lastSeenAt: number
  createdAt: number
  online: boolean
}

export interface BridgeTaskEvent {
  id: number
  kind: 'status' | 'thinking' | 'tool_start' | 'tool_end' | 'delta' | 'done' | 'error'
  payload: Record<string, unknown>
  createdAt: number
}

export interface BridgeTaskView {
  id: string
  status: BridgeTaskStatus
  bridgeId: string | null
  claimedBy: string | null
  resumeId: string | null
  resultMd: string
  error: string
  createdAt: number
  updatedAt: number
  expiresAt: number
  events: BridgeTaskEvent[]
}
