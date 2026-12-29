// cvkit 前后端共享领域类型（100% 统一 camelCase 单一事实源）
import type { TemplateLang, TemplateRegion } from './templateCatalogMeta'

export type { TemplateLang, TemplateRegion }
export type SectionKey =
  | 'education'
  | 'work'
  | 'internship'
  | 'research'
  | 'project'
  | 'award'
  | 'skill'
  | 'selfeval'
  | 'other'

export type VariantKind = 'origin' | 'branch'

export type ResumeOriginKind = 'standalone' | 'master_derived'

export type MasterActivityActor = 'user' | 'web_agent' | 'mcp_agent'

export type MasterActivityAction =
  | 'create_master'
  | 'clone_master'
  | 'update_settings'
  | 'add_item'
  | 'update_item'
  | 'delete_item'
  | 'add_variant'
  | 'update_variant'
  | 'delete_variant'
  | 'derive_variant'
  | 'notes_ingest'
  | 'import_file'
  | 'generate_resume'
  | 'save_from_resume'

export type ByokPresetId = 'openai' | 'deepseek' | 'openrouter' | 'gemini' | 'siliconflow' | 'custom'

export interface ByokConfig {
  enabled: boolean
  preset: ByokPresetId
  baseUrl: string
  apiKey: string
  model: string
  label?: string
}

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
  defaultTemplateId?: string
  headerMd?: string
  defaultPaperOptsJson?: string
  itemCount?: number
  variantCount?: number
  derivedResumeCount?: number
  createdAt: number
  updatedAt: number
  storage?: 'local' | 'cloud'
}

export interface MasterItem {
  id: string
  masterId: string
  section: string
  title: string
  period?: string
  unified?: boolean
  sort: number
  metaJson?: string
  createdAt?: number
  updatedAt?: number
}

export interface ItemVariant {
  id: string
  itemId: string
  label: string
  kind?: VariantKind
  contentMd: string
  createdAt?: number
  updatedAt?: number
}

export interface MasterActivityItem {
  id: number | string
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

export interface MasterDerivedResumeRef {
  id: string
  title: string
  templateId: string
  targetJd?: string
  updatedAt: number
}

export interface MasterBundle {
  master?: MasterSummary
  items: MasterItem[]
  variantsByItem: Record<string, ItemVariant[]>
  derivedResumes?: MasterDerivedResumeRef[]
}

export interface MasterSnapshotPayload {
  name: string
  defaultTemplateId?: string
  headerMd?: string
  defaultPaperOptsJson?: string
  items: Array<{
    id: string
    section: string
    title: string
    period?: string
    unified?: boolean
    sort?: number
    variants: Array<{
      id: string
      label: string
      kind?: VariantKind
      contentMd: string
    }>
  }>
}

export interface ResumeExtraItem {
  fieldKey: string
  valueMd: string
}

export interface ResumeSummary {
  id: string
  masterId: string | null
  originKind?: ResumeOriginKind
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

export type CommunityPostType = 'critique' | 'rewrite' | 'experience' | 'discussion'
export type CommunityTrack = '' | 'campus' | 'tech' | 'public' | 'academic' | 'ops-pivot' | 'global'
export type CommunityReportTarget = 'post' | 'comment' | 'mianjing'
export type CommunityReportStatus = 'open' | 'resolved' | 'dismissed'

export interface PostSummary {
  id: string
  userId: string
  title: string
  postType: CommunityPostType
  track: CommunityTrack
  lang?: string
  category: string
  tags: string
  summary: string
  author: string
  resumeId: string | null
  snapshotId?: string | null
  critiqueMeta?: CritiqueMeta | null
  templateId: string | null
  pinned: boolean
  viewCount: number
  likes: number
  commentCount: number
  createdAt: number
}

export interface PostComment {
  id: string
  userId?: string
  authorName: string
  content: string
  createdAt: number
}

export interface AttachedSharedResume {
  id: string
  title: string
  templateId: string
  updatedAt: number
}

export interface CritiqueMeta {
  targetRole?: string
  yoe?: string
  market?: string
  funnel?: string
}

export type SnapshotReviewTag = 'quantify' | 'ai_slop' | 'weak_verb' | 'grill_risk' | 'layout' | 'other'

export interface SnapshotReviewPin {
  id: string
  snapshotId: string
  postId?: string | null
  authorId: string
  authorName: string
  authorRole: 'peer' | 'verified_mentor' | 'owner'
  tag: SnapshotReviewTag
  lineStart?: number | null
  lineEnd?: number | null
  sectionTitle: string
  excerpt: string
  rect?: LiveGuidanceRect | null
  comment: string
  suggestedMd: string
  upvotes: number
  adopted: boolean
  adoptedGuidanceId?: string | null
  adoptedAt?: number | null
  createdAt: number
}

export interface ResumeSnapshotSummary {
  id: string
  resumeId?: string | null
  templateId: string
  title: string
  lang: string
  track: CommunityTrack
  visibility: 'unlisted' | 'public'
  coverUrl?: string
  atsSummary?: Record<string, unknown>
  critiqueMeta?: CritiqueMeta
  pinCount?: number
  adoptedCount?: number
  createdAt: number
}

export interface ResumeSnapshotDetail extends ResumeSnapshotSummary {
  contentMd: string
  paperOpts: Record<string, unknown>
  anonymizeMode: string
  isOwner: boolean
  expiresAt?: number | null
  pins: SnapshotReviewPin[]
}

export interface UserNotificationItem {
  id: string
  kind: string
  title: string
  body: string
  linkUrl: string
  readAt: number | null
  createdAt: number
}

export interface CommunityOutcomesPayload {
  unlocked: boolean
  unlockReason: 'pro' | 'progress_contributor' | 'clinic_contributor' | 'mianjing_contributor' | 'locked'
  requirements: { progressNeeded: number; currentProgress: number; adoptedPins: number; mianjingCount: number }
  totalApplications: number
  sampleSizeSufficient: boolean
  stageBenchmarks: Array<{ stage: string; count: number; ratePct: number }>
  topTemplates: Array<{ templateId: string; applications: number; interviewRatePct: number }>
}

export interface PostDetail {
  id: string
  userId: string
  title: string
  postType: CommunityPostType
  track: CommunityTrack
  lang?: string
  contentMd: string
  category: string
  tags: string
  author: string
  resumeId: string | null
  snapshotId?: string | null
  critiqueMeta?: CritiqueMeta | null
  templateId: string | null
  pinned: boolean
  viewCount: number
  createdAt: number
  updatedAt: number
  likes: number
  likedByMe: boolean
  attachedResume: AttachedSharedResume | null
  comments: PostComment[]
}

export interface GuideEngagement {
  slug: string
  likes: number
  likedByMe: boolean
  comments: PostComment[]
}

export interface MianjingEntry {
  id: string
  userId?: string
  title: string
  track: CommunityTrack
  lang?: string
  roleName: string
  resumeClaim: string
  companyName: string
  grade: string
  batch: string
  round: string
  result: string
  school: string
  major: string
  progressId?: string | null
  resumeId?: string | null
  summary: string
  likes: number
  commentCount: number
  createdAt: number
}

export interface MianjingDetail extends MianjingEntry {
  anonymous: boolean
  isMine?: boolean
  contentMd: string
  likedByMe: boolean
  comments: PostComment[]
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
  betaMode?: boolean
  betaGiftTier?: 'pro' | 'max' | null
  betaGiftExpiresAt?: string | null
  entitlementSource?: 'zaccount' | 'beta_gift' | 'free'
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
  openReports?: number
}

export interface AdminCommunityPostItem {
  id: string
  userId: string
  title: string
  postType: CommunityPostType
  track: CommunityTrack
  author: string
  status: string
  deleted: boolean
  pinned: boolean
  viewCount: number
  createdAt: number
}

export interface AdminCommunityMianjingItem {
  id: string
  userId: string
  title: string
  track: CommunityTrack
  companyName: string
  roleName: string
  status: string
  deleted: boolean
  createdAt: number
}

export interface AdminContentReportItem {
  id: string
  targetType: CommunityReportTarget
  targetId: string
  reporterId: string
  reason: string
  status: CommunityReportStatus
  createdAt: number
}

export interface AdminCommunityPayload {
  posts: AdminCommunityPostItem[]
  mianjing: AdminCommunityMianjingItem[]
  reports: AdminContentReportItem[]
}

export interface AdminUser {
  userId: string
  email: string
  name: string
  aiCredits: number
  cachedTier: string
  betaGiftTier?: 'pro' | 'max' | null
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
  locale?: 'zh' | 'zh-TW' | 'en' | 'ja' | 'ko' | 'de' | 'fr'
  regionCode?: string
  hasPhoto?: boolean
  resumeId?: string
  masterId?: string | null
  scenarioId?: string
  personas?: string[]
  pageMetrics?: AgentPageMetrics | null
  selection?: AgentSelectionContext | null
  quotes?: AgentQuoteItem[]
}

export interface TemplateStatEntry {
  uses: number
  favs: number
  hot: number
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
  lang: TemplateLang
  region?: TemplateRegion
  scenarioGroup?: string
  style?: string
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
  | { type: 'meta'; model: string; isGuest: boolean; usingByok?: boolean; creditsRemaining: number | null; guestRemaining?: number }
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
      usingByok?: boolean
      creditsRemaining: number | null
      guestRemaining?: number
      followUps?: string[]
    }
  | { type: 'error'; code: string; message: string }

export type MasterAgentMutation =
  | {
      kind: 'settings'
      name?: string
      defaultTemplateId?: string
      headerMd?: string
      defaultPaperOptsJson?: string
      summary: string
    }
  | {
      kind: 'add_item'
      item: {
        id?: string
        section: SectionKey
        title: string
        period?: string
        unified?: boolean
        variants: Array<{ id?: string; label: string; kind?: VariantKind; contentMd: string }>
      }
      summary: string
    }
  | {
      kind: 'update_item'
      itemId: string
      patch: { section?: SectionKey; title?: string; period?: string; unified?: boolean }
      summary: string
    }
  | { kind: 'delete_item'; itemId: string; summary: string }
  | {
      kind: 'add_variant'
      itemId: string
      variant: { id?: string; label: string; kind?: VariantKind; contentMd: string }
      summary: string
    }
  | {
      kind: 'update_variant'
      itemId: string
      variantId: string
      patch: { label?: string; kind?: VariantKind; contentMd?: string }
      summary: string
    }
  | { kind: 'delete_variant'; itemId: string; variantId: string; summary: string }
  | {
      kind: 'create_local_resume'
      resume: {
        masterId: string
        templateId: string
        title: string
        targetJd: string
        contentMd: string
        targetPages: number | null
        selections: SelectionRef[]
        neutralPaperOpts?: Record<string, unknown>
      }
      summary: string
    }
  | {
      kind: 'refresh_cloud'
      resumeCreated?: { id: string; title: string; editorUrl: string; liveWatchUrl: string }
      summary: string
    }

export type MasterAgentSseEvent =
  | { type: 'meta'; model: string; isGuest: boolean; usingByok?: boolean; creditsRemaining: number | null; guestRemaining?: number }
  | { type: 'thinking'; text: string }
  | { type: 'delta'; text: string }
  | { type: 'tool_start'; id: string; name: string; label: string }
  | { type: 'tool_end'; id: string; name: string; ok: boolean; summary: string }
  | { type: 'master_mutation'; mutation: MasterAgentMutation }
  | {
      type: 'done'
      model: string
      mutationCount: number
      isGuest: boolean
      usingByok?: boolean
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
