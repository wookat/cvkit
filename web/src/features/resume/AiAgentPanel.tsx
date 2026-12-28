// cvkit 内置原生 AI Resume Agent 工作台（三合一右侧工作坞 + 浮动宽屏双态 + 有序流式时间线 + GFM/CVMD 渲染 + 行号定位 + 持久化 Diff/撤销）
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { resolveBrandOrigin } from '../../../../shared/brand'
import { compactDiffLines, computeSimpleLineDiff } from '../../../../shared/cvmdPrompt'
import { detectRegionProfile, readEdgeGeoCountry } from '../../../../shared/localeRegion'
import {
  getPersonaById,
  getPersonaHint,
  getPersonaLabel,
  getScenarioById,
  getScenarioGroupLabel,
  getScenarioHint,
  getScenarioLabel,
  getVisiblePersonasForLocale,
  getVisibleScenariosForLocale,
  SCENARIO_GROUPS,
} from '../../../../shared/resumeScenarios'
import type {
  AgentMutation,
  AgentPageMetrics,
  AgentQuoteItem,
  AgentReviewComment,
  AgentSelectionContext,
  AgentSseEvent,
  BridgeDevice,
  PublicAiInfo,
} from '../../../../shared/types'
import { ByokSettingsDialog } from '../../components/ByokSettingsCard'
import RichMarkdown from '../../components/RichMarkdown'
import { api, ApiError, type ChatTurn } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useByokConfig } from '../../core/byok'
import { fmtEditor, getEditorCopy } from '../../core/editorCopy'
import { useI18n } from '../../core/i18n'
import { Alert, Badge, Button, Combobox, Icon, IconButton, Select, Textarea } from '../../design-system'
import {
  buildCursorDeepLink,
  buildOneSentencePrompt,
  buildTerminalSetupCmd,
  buildVsCodeDeepLink,
  detectDefaultShell,
  ensureAutoMcpToken,
} from '../account/agentOneClick'
import { analyzeResumeAts } from './atsAnalyzer'
import { resolvePaperSize, type PaperOptions, type TemplateSeed } from './renderContract'

export interface AgentWorkspaceCheckpoint {
  md: string
  opts: PaperOptions
  tplId: string
  title: string
  targetPages: number | null
}

export interface AgentLaunchPrompt {
  id: number
  prompt: string
  autoSend?: boolean
  selection?: AgentSelectionContext | null
  jd?: string
}

interface ToolStepView {
  id: string
  name: string
  label: string
  status: 'running' | 'done' | 'error'
  summary?: string
  changedLines?: number[]
}

type AgentTurnSegment =
  | { id: string; kind: 'thinking'; text: string; done?: boolean }
  | { id: string; kind: 'text'; text: string }
  | { id: string; kind: 'tool_group'; tools: ToolStepView[] }

interface AgentTurnView {
  id: string
  role: 'user' | 'assistant'
  content: string
  segments?: AgentTurnSegment[]
  thinking?: string
  tools?: ToolStepView[]
  model?: string
  beforeCheckpoint?: AgentWorkspaceCheckpoint
  afterMd?: string
  mutationCount?: number
  reverted?: boolean
  superseded?: boolean
  followUps?: string[]
  error?: string
  requireLogin?: boolean
}

const STORAGE_PREFIX = 'cvkit_agent_chat_v2:'
const LEGACY_STORAGE_PREFIX = 'cvkit_agent_chat_v1:'

function hydrateTurnSegments(t: AgentTurnView): AgentTurnView {
  if (t.role !== 'assistant' || (t.segments && t.segments.length > 0)) return t
  const segments: AgentTurnSegment[] = []
  if (t.thinking) segments.push({ id: `${t.id}_th`, kind: 'thinking', text: t.thinking, done: true })
  if (t.tools && t.tools.length > 0) {
    segments.push({
      id: `${t.id}_tg`,
      kind: 'tool_group',
      tools: t.tools.map(x => ({ ...x, status: x.status === 'running' ? 'done' : x.status })),
    })
  }
  if (t.content) segments.push({ id: `${t.id}_tx`, kind: 'text', text: t.content })
  return { ...t, segments }
}

function loadStoredTurns(key: string): AgentTurnView[] {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key) || localStorage.getItem(LEGACY_STORAGE_PREFIX + key)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (x): x is AgentTurnView =>
          Boolean(x) &&
          typeof x === 'object' &&
          ((x as AgentTurnView).role === 'user' || (x as AgentTurnView).role === 'assistant') &&
          typeof (x as AgentTurnView).content === 'string',
      )
      .slice(-20)
      .map(rawTurn => {
        const clean: AgentTurnView = {
          ...rawTurn,
          id: typeof rawTurn.id === 'string' && rawTurn.id ? rawTurn.id : `t_${Math.random().toString(36).slice(2)}`,
          segments: Array.isArray(rawTurn.segments)
            ? rawTurn.segments.filter(
                (seg): seg is AgentTurnSegment =>
                  Boolean(seg) &&
                  typeof seg === 'object' &&
                  ((seg.kind === 'text' && typeof seg.text === 'string') ||
                    (seg.kind === 'thinking' && typeof seg.text === 'string') ||
                    (seg.kind === 'tool_group' && Array.isArray(seg.tools))),
              )
            : undefined,
          tools: Array.isArray(rawTurn.tools) ? rawTurn.tools : undefined,
          followUps: Array.isArray(rawTurn.followUps)
            ? rawTurn.followUps.filter((s): s is string => typeof s === 'string')
            : undefined,
          beforeCheckpoint:
            rawTurn.beforeCheckpoint &&
            typeof rawTurn.beforeCheckpoint === 'object' &&
            typeof rawTurn.beforeCheckpoint.md === 'string' &&
            typeof rawTurn.beforeCheckpoint.tplId === 'string'
              ? rawTurn.beforeCheckpoint
              : undefined,
        }
        return hydrateTurnSegments(clean)
      })
  } catch {
    return []
  }
}

function saveStoredTurns(key: string, turns: AgentTurnView[]): void {
  const recent = turns.slice(-20)
  // 保留最近 4 轮含改动会话的完整检查点，刷新后仍可展开 Diff 与一键撤销
  const mutatingIds = new Set(
    recent
      .filter(t => t.role === 'assistant' && Boolean(t.mutationCount && t.mutationCount > 0 && t.beforeCheckpoint))
      .slice(-4)
      .map(t => t.id),
  )

  const buildPayload = (includeCheckpoints: boolean) =>
    recent.map(t => {
      const keepCp = includeCheckpoints && mutatingIds.has(t.id)
      const segments = t.segments?.map(seg => {
        if (seg.kind === 'thinking') return { ...seg, done: true }
        if (seg.kind === 'tool_group') {
          return {
            ...seg,
            tools: seg.tools.map(x => ({ ...x, status: x.status === 'running' ? 'done' : x.status })),
          }
        }
        return seg
      })
      return {
        id: t.id,
        role: t.role,
        content: t.content,
        segments,
        model: t.model,
        mutationCount: t.mutationCount,
        reverted: t.reverted,
        superseded: t.superseded,
        followUps: t.followUps,
        ...(keepCp ? { beforeCheckpoint: t.beforeCheckpoint, afterMd: t.afterMd } : {}),
      }
    })

  try {
    const json = JSON.stringify(buildPayload(true))
    if (json.length <= 220_000) {
      localStorage.setItem(STORAGE_PREFIX + key, json)
      return
    }
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(buildPayload(false)))
  } catch {
    try {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(buildPayload(false)))
    } catch {
      // ignore quota errors
    }
  }
}

function extractTurnText(turn: AgentTurnView): string {
  if (turn.segments && turn.segments.length > 0) {
    const joined = turn.segments
      .filter((s): s is Extract<AgentTurnSegment, { kind: 'text' }> => s.kind === 'text' && Boolean(s.text.trim()))
      .map(s => s.text.trim())
      .join('\n\n')
    if (joined) return joined
  }
  return turn.content.trim()
}

function appendThinkingSegment(segments: AgentTurnSegment[], text: string): AgentTurnSegment[] {
  if (!text) return segments
  const next = [...segments]
  const last = next[next.length - 1]
  if (last && last.kind === 'thinking' && !last.done) {
    next[next.length - 1] = { ...last, text: last.text + text }
    return next
  }
  next.push({ id: `th_${next.length}_${Date.now()}`, kind: 'thinking', text, done: false })
  return next
}

function closeOpenThinking(segments: AgentTurnSegment[]): AgentTurnSegment[] {
  let changed = false
  const next = segments.map(s => {
    if (s.kind === 'thinking' && !s.done) {
      changed = true
      return { ...s, done: true }
    }
    return s
  })
  return changed ? next : segments
}

function appendDeltaSegment(segments: AgentTurnSegment[], text: string): AgentTurnSegment[] {
  if (!text) return segments
  const next = closeOpenThinking(segments)
  const last = next[next.length - 1]
  if (last && last.kind === 'text') {
    next[next.length - 1] = { ...last, text: last.text + text }
    return next
  }
  next.push({ id: `tx_${next.length}_${Date.now()}`, kind: 'text', text })
  return next
}

function appendToolStartSegment(segments: AgentTurnSegment[], step: ToolStepView): AgentTurnSegment[] {
  const next = closeOpenThinking(segments)
  const last = next[next.length - 1]
  if (last && last.kind === 'tool_group') {
    next[next.length - 1] = { ...last, tools: [...last.tools, step] }
    return next
  }
  next.push({ id: `tg_${next.length}_${Date.now()}`, kind: 'tool_group', tools: [step] })
  return next
}

function attachMutationLines(segments: AgentTurnSegment[], changedLines: number[]): AgentTurnSegment[] {
  if (!changedLines.length) return segments
  const next = [...segments]
  for (let i = next.length - 1; i >= 0; i--) {
    const seg = next[i]
    if (seg.kind !== 'tool_group') continue
    const tools = [...seg.tools]
    const targetIdx =
      tools.findIndex(t => t.status === 'running') >= 0
        ? tools.map(t => t.status).lastIndexOf('running')
        : tools.length - 1
    if (targetIdx >= 0) {
      const merged = Array.from(new Set([...(tools[targetIdx].changedLines ?? []), ...changedLines])).sort(
        (a, b) => a - b,
      )
      tools[targetIdx] = { ...tools[targetIdx], changedLines: merged }
      next[i] = { ...seg, tools }
      return next
    }
  }
  return segments
}

function updateToolSummaryInSegments(
  segments: AgentTurnSegment[],
  id: string,
  summary: string,
): AgentTurnSegment[] {
  return segments.map(seg => {
    if (seg.kind !== 'tool_group') return seg
    const hasMatch = seg.tools.some(t => t.id === id)
    if (!hasMatch) return seg
    return {
      ...seg,
      tools: seg.tools.map(t => (t.id === id ? { ...t, summary } : t)),
    }
  })
}

function finishToolInSegments(
  segments: AgentTurnSegment[],
  id: string,
  ok: boolean,
  summary: string,
): AgentTurnSegment[] {
  return segments.map(seg => {
    if (seg.kind !== 'tool_group') return seg
    const hasMatch = seg.tools.some(t => t.id === id)
    if (!hasMatch) return seg
    return {
      ...seg,
      tools: seg.tools.map(t => (t.id === id ? { ...t, status: ok ? 'done' : 'error', summary } : t)),
    }
  })
}

function finalizeSegmentsOnEnd(segments: AgentTurnSegment[], interruptedMsg?: string): AgentTurnSegment[] {
  return closeOpenThinking(segments).map(seg => {
    if (seg.kind !== 'tool_group') return seg
    return {
      ...seg,
      tools: seg.tools.map(t =>
        t.status === 'running'
          ? { ...t, status: interruptedMsg ? 'error' : 'done', summary: t.summary || interruptedMsg }
          : t,
      ),
    }
  })
}

function TurnDiffBox({ before, after }: { before: string; after: string }) {
  const { locale } = useI18n()
  const ec = getEditorCopy(locale).agent
  const isZh = locale === 'zh' || locale === 'zh-TW'
  const [open, setOpen] = useState(false)
  const { rows, added, removed } = useMemo(() => {
    const full = computeSimpleLineDiff(before, after)
    let add = 0
    let del = 0
    for (const r of full) {
      if (r.kind === 'add') add++
      else if (r.kind === 'del') del++
    }
    return { rows: compactDiffLines(full), added: add, removed: del }
  }, [before, after])

  if (added === 0 && removed === 0) return null

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="w-full h-7 px-2.5 flex items-center justify-between text-[11px] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
      >
        <span className="flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
          <Icon name={open ? 'chevron-down' : 'chevron-right'} size={12} />
          <span>{open ? ec.hideDiff : ec.viewDiff}</span>
        </span>
        <span className="font-studio-mono text-[11px] tabular-nums flex items-center gap-1.5">
          {added > 0 && <span className="text-[var(--status-success-fg)]">+{added}</span>}
          {removed > 0 && <span className="text-[var(--status-danger-fg)]">-{removed}</span>}
        </span>
      </button>
      {open && (
        <div className="border-t border-[var(--border-default)] max-h-56 overflow-auto font-studio-mono text-[11px] leading-[1.55] bg-[var(--surface-canvas)]">
          {rows.map((r, i) => {
            if (r.kind === 'ellipsis') {
              return (
                <div key={`e_${i}`} className="px-2 py-0.5 text-[var(--ink-muted)] bg-[var(--surface-subtle)]/50">
                  {isZh ? `⋯ 省略 ${r.skipped} 行未改动内容` : `⋯ ${r.skipped} unchanged lines omitted`}
                </div>
              )
            }
            const cls =
              r.kind === 'add'
                ? 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)]'
                : r.kind === 'del'
                  ? 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] line-through opacity-85'
                  : 'text-[var(--ink-muted)]'
            const sign = r.kind === 'add' ? '+' : r.kind === 'del' ? '-' : ' '
            return (
              <div key={`d_${i}`} className={`px-2 py-[1px] whitespace-pre-wrap break-all ${cls}`}>
                <span className="inline-block w-3 select-none opacity-75">{sign}</span>
                {r.text || ' '}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function ToolGroupCard({
  group,
  expanded,
  onToggle,
  onJumpToLine,
}: {
  group: Extract<AgentTurnSegment, { kind: 'tool_group' }>
  expanded: boolean
  onToggle: () => void
  onJumpToLine?: (line: number) => void
}) {
  const { locale } = useI18n()
  const ec = getEditorCopy(locale).agent
  const isZh = locale === 'zh' || locale === 'zh-TW'
  const hasRunning = group.tools.some(t => t.status === 'running')
  const errCount = group.tools.filter(t => t.status === 'error').length
  const isOpen = hasRunning || expanded
  const allLines = useMemo(() => {
    const s = new Set<number>()
    for (const t of group.tools) {
      for (const l of t.changedLines ?? []) s.add(l)
    }
    return Array.from(s)
      .sort((a, b) => a - b)
      .slice(0, 4)
  }, [group.tools])

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/60 overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full min-h-7 px-2.5 py-1 flex items-center justify-between gap-2 text-[11px] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
      >
        <span className="flex items-center gap-1.5 min-w-0 font-medium text-[var(--ink-secondary)]">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              hasRunning
                ? 'bg-[var(--accent-fg)] animate-pulse'
                : errCount > 0
                  ? 'bg-[var(--status-danger-solid)]'
                  : 'bg-[var(--status-success-fg)]'
            }`}
          />
          <span className="truncate">
            {hasRunning
              ? fmtEditor(ec.runningSteps, { count: group.tools.length })
              : errCount > 0
                ? isZh
                  ? `已完成 ${group.tools.length} 步操作（${errCount} 步异常）`
                  : `${fmtEditor(ec.doneSteps, { count: group.tools.length })} (${errCount} failed)`
                : fmtEditor(ec.doneSteps, { count: group.tools.length })}
          </span>
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {!isOpen && allLines.length > 0 && onJumpToLine && (
            <span className="font-studio-mono text-[11px] text-[var(--accent-fg)]">
              L{allLines[0]}
              {allLines.length > 1 ? `…` : ''}
            </span>
          )}
          <Icon name={isOpen ? 'chevron-down' : 'chevron-right'} size={12} className="text-[var(--ink-muted)]" />
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-[var(--border-default)] divide-y divide-[var(--border-default)]/70">
          {group.tools.map(step => (
            <div key={step.id} className="px-2.5 py-1.5 flex items-start gap-2 text-[12px]">
              <span
                className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                  step.status === 'running'
                    ? 'bg-[var(--accent-fg)] animate-pulse'
                    : step.status === 'done'
                      ? 'bg-[var(--status-success-fg)]'
                      : 'bg-[var(--status-danger-solid)]'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="font-medium text-[var(--ink-primary)] truncate">{step.label}</div>
                {step.summary && (
                  <div className="text-[11px] text-[var(--ink-secondary)] leading-snug mt-0.5">{step.summary}</div>
                )}
                {step.changedLines && step.changedLines.length > 0 && onJumpToLine && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {step.changedLines.slice(0, 6).map(line => (
                      <button
                        key={line}
                        type="button"
                        onClick={() => onJumpToLine(line)}
                        className="px-1.5 h-5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] font-studio-mono text-[11px] text-[var(--ink-secondary)] cursor-pointer transition-colors"
                        title={`定位到第 ${line} 行`}
                      >
                        L{line}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export interface AiAgentPanelProps {
  resumeKey: string
  resumeId?: string
  isLocalDraft?: boolean
  syncingCloud?: boolean
  onSyncToCloud?: () => void
  masterId?: string | null
  md: string
  templateId: string
  templateName: string
  title: string
  targetPages: number | null
  opts: PaperOptions
  seed?: TemplateSeed
  hasPhoto: boolean
  pageMetrics: AgentPageMetrics | null
  targetJd: string
  onTargetJdChange: (jd: string) => void
  scenarioId?: string
  onScenarioChange?: (id: string) => void
  personas?: string[]
  onPersonasChange?: (next: string[]) => void
  reviewComments?: AgentReviewComment[]
  onDeleteReviewComment?: (id: string) => void
  onMarkCommentsApplied?: (ids: string[]) => void
  onClearAppliedComments?: () => void
  quotedItems?: AgentQuoteItem[]
  onRemoveQuote?: (id: string) => void
  onClearQuotes?: () => void
  onApplyMutation: (mutation: AgentMutation) => void
  onRestoreCheckpoint: (cp: AgentWorkspaceCheckpoint) => void
  onJumpToLine?: (line: number) => void
  pendingLaunch?: AgentLaunchPrompt | null
  onConsumedLaunch?: (id: number) => void
  embedded?: boolean
  isPopout?: boolean
  onTogglePopout?: () => void
  onClose?: () => void
  onRequireLogin?: (reason: string) => void
}

export default function AiAgentPanel({
  resumeKey,
  resumeId,
  isLocalDraft = false,
  syncingCloud = false,
  onSyncToCloud,
  masterId,
  md,
  templateId,
  templateName,
  title,
  targetPages,
  opts,
  seed,
  hasPhoto,
  pageMetrics,
  targetJd,
  onTargetJdChange,
  scenarioId = '',
  onScenarioChange,
  personas = [],
  onPersonasChange,
  reviewComments = [],
  onDeleteReviewComment,
  onMarkCommentsApplied,
  onClearAppliedComments,
  quotedItems = [],
  onRemoveQuote,
  onClearQuotes,
  onApplyMutation,
  onRestoreCheckpoint,
  onJumpToLine,
  pendingLaunch,
  onConsumedLaunch,
  embedded = false,
  isPopout = false,
  onTogglePopout,
  onClose,
  onRequireLogin,
}: AiAgentPanelProps) {
  const { isAuthed, me, login, refreshMe } = useAuth()
  const { locale } = useI18n()

  const [turns, setTurns] = useState<AgentTurnView[]>(() =>
    resumeKey.startsWith('tpl:') ? [] : loadStoredTurns(resumeKey),
  )
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [jdOpen, setJdOpen] = useState(false)
  const [selectionCtx, setSelectionCtx] = useState<AgentSelectionContext | null>(null)
  const [publicAi, setPublicAi] = useState<PublicAiInfo | null>(null)
  const [selectedModel, setSelectedModel] = useState('')
  const [byokOpen, setByokOpen] = useState(false)
  const { config: byokCfg, active: byokActive } = useByokConfig()
  const [guestRemaining, setGuestRemaining] = useState<number | null>(null)
  const [thinkingOverrides, setThinkingOverrides] = useState<Record<string, boolean>>({})
  const [toolGroupOverrides, setToolGroupOverrides] = useState<Record<string, boolean>>({})
  const [copiedTurnId, setCopiedTurnId] = useState<string | null>(null)
  const [engine, setEngine] = useState<'cloud' | 'local'>('cloud')
  const [bridgeDevices, setBridgeDevices] = useState<BridgeDevice[]>([])
  const [selectedBridgeId, setSelectedBridgeId] = useState('')
  const [personaOpen, setPersonaOpen] = useState(false)
  const [commentsOpen, setCommentsOpen] = useState(true)
  const [autoToken, setAutoToken] = useState(() => {
    try {
      return sessionStorage.getItem('cvkit_auto_mcp_token_v1') || ''
    } catch {
      return ''
    }
  })
  const [mintingToken, setMintingToken] = useState(false)
  const [copiedAction, setCopiedAction] = useState<'' | 'install' | 'bridge' | 'prompt'>('')
  const [tokenErr, setTokenErr] = useState('')
  const activeBridgeTaskRef = useRef<string | null>(null)
  const onApplyMutationRef = useRef(onApplyMutation)
  onApplyMutationRef.current = onApplyMutation

  const pendingComments = useMemo(
    () => reviewComments.filter(c => c.status === 'pending'),
    [reviewComments],
  )
  const appliedCommentsCount = reviewComments.length - pendingComments.length
  const activeScenario = useMemo(() => getScenarioById(scenarioId), [scenarioId])

  const scrollRef = useRef<HTMLDivElement>(null)
  const stickToBottomRef = useRef(true)
  const loadedKeyRef = useRef(resumeKey)
  const abortRef = useRef<AbortController | null>(null)
  const handledLaunchRef = useRef<number>(0)

  const liveRef = useRef({
    md,
    templateId,
    templateName,
    title,
    targetPages,
    opts,
    hasPhoto,
    pageMetrics,
    targetJd,
    scenarioId,
    personas,
    quotedItems,
    resumeId,
    masterId,
    locale,
  })
  liveRef.current = {
    md,
    templateId,
    templateName,
    title,
    targetPages,
    opts,
    hasPhoto,
    pageMetrics,
    targetJd,
    scenarioId,
    personas,
    quotedItems,
    resumeId,
    masterId,
    locale,
  }

  useEffect(() => {
    const prevKey = loadedKeyRef.current
    if (prevKey === resumeKey) return
    loadedKeyRef.current = resumeKey
    // 模板草稿或本地草稿一键同步到云端 UUID 时，完整保留当前会话与 Diff 检查点
    const isSyncPromotion =
      (prevKey.startsWith('tpl:') || prevKey.startsWith('local_')) &&
      !resumeKey.startsWith('tpl:') &&
      !resumeKey.startsWith('local_')
    if (isSyncPromotion) return
    // 切换到另一份简历时，安全中止未完成的旧流
    abortRef.current?.abort()
    setTurns(resumeKey.startsWith('tpl:') ? [] : loadStoredTurns(resumeKey))
  }, [resumeKey])

  useEffect(() => {
    if (loadedKeyRef.current !== resumeKey) return
    if (resumeKey.startsWith('tpl:')) return
    saveStoredTurns(resumeKey, turns)
  }, [resumeKey, turns])

  useEffect(() => {
    if (me?.ai) return
    let cancelled = false
    api
      .aiHealth()
      .then(r => {
        if (!cancelled && r.ai) setPublicAi(r.ai)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [me?.ai])

  useEffect(() => {
    const el = scrollRef.current
    if (!el || !stickToBottomRef.current) return
    el.scrollTop = el.scrollHeight
  }, [turns, streaming])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  // 登录态下自动探测在线的本机 Agent 桥接设备（本地模式下每 15s 刷新）
  useEffect(() => {
    if (!isAuthed) {
      setBridgeDevices([])
      return
    }
    let cancelled = false
    const refresh = () => {
      api
        .bridgeDevices()
        .then(list => {
          if (cancelled) return
          setBridgeDevices(list)
          setSelectedBridgeId(cur => (list.some(d => d.id === cur) ? cur : (list[0]?.id ?? '')))
        })
        .catch(() => {})
    }
    refresh()
    if (engine !== 'local')
      return () => {
        cancelled = true
      }
    const timer = setInterval(refresh, 15_000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [isAuthed, engine])

  const activeBridgeDevice = bridgeDevices.find(d => d.id === selectedBridgeId) ?? bridgeDevices[0] ?? null
  const origin = resolveBrandOrigin(typeof location !== 'undefined' ? location.origin : '')
  const isWin = typeof navigator !== 'undefined' && /win/i.test(navigator.platform || navigator.userAgent)

  const ensureRealToken = useCallback(async (): Promise<string | null> => {
    if (!isAuthed) {
      if (onRequireLogin) {
        onRequireLogin(
          locale === 'zh' || locale === 'zh-TW'
            ? '登录后自动签发个人 MCP 接入令牌，1 键连通本地 Codex / Claude Code / Antigravity / Cursor。'
            : 'Sign in to mint a personal MCP token and connect Codex, Claude Code, Antigravity, or Cursor.',
        )
      } else {
        login()
      }
      return null
    }
    setMintingToken(true)
    setTokenErr('')
    try {
      const { token } = await ensureAutoMcpToken(autoToken, `Web 一键接入 (${new Date().toLocaleDateString()})`)
      if (token !== autoToken) setAutoToken(token)
      return token
    } catch (e: unknown) {
      setTokenErr(e instanceof Error ? e.message : '自动签发令牌失败，请前往账号页管理旧令牌')
      return null
    } finally {
      setMintingToken(false)
    }
  }, [autoToken, isAuthed, locale, login, onRequireLogin])

  const buildOneSentenceInstallPrompt = (tok: string) => buildOneSentencePrompt(origin, tok, locale)

  const buildOneLineBridgeCmd = (tok: string) =>
    buildTerminalSetupCmd(origin, tok, detectDefaultShell(), true)

  const launchDeepLink = async (client: 'cursor' | 'vscode') => {
    const tok = await ensureRealToken()
    if (!tok) return
    window.location.href = client === 'cursor' ? buildCursorDeepLink(origin, tok) : buildVsCodeDeepLink(origin, tok)
  }

  const ec = getEditorCopy(locale).agent
  const isZhUi = locale === 'zh' || locale === 'zh-TW'
  const regionProfile = useMemo(
    () => detectRegionProfile(typeof navigator !== 'undefined' ? navigator.language : '', locale, readEdgeGeoCountry()),
    [locale],
  )
  const visibleScenarios = useMemo(
    () => getVisibleScenariosForLocale(locale, regionProfile.code),
    [locale, regionProfile.code],
  )
  const visiblePersonas = useMemo(() => getVisiblePersonasForLocale(locale), [locale])
  const groupLabelMap = useMemo(
    () => new Map(SCENARIO_GROUPS.map(g => [g.id, getScenarioGroupLabel(g, locale)])),
    [locale],
  )

  const buildDirectEditPrompt = () => {
    const scenarioText = activeScenario ? `${getScenarioLabel(activeScenario, locale)} (${activeScenario.id})` : ''
    const personaText = personas
      .map(id => {
        const p = getPersonaById(id)
        return p ? getPersonaLabel(p, locale) : ''
      })
      .filter(Boolean)
      .join(', ')
    if (!isZhUi) {
      const commentLines = pendingComments.map(
        (c, i) =>
          `  ${i + 1}. [${c.line ? `L${c.line}` : c.sectionTitle || 'Global'}] "${c.excerpt.slice(0, 60)}" -> ${c.comment}`,
      )
      return [
        `Use NoteCV MCP tools to edit my resume (follow regional norms, never fabricate numbers, use [~X%] placeholders for missing metrics):`,
        resumeId ? `- resumeId: ${resumeId}` : `- Local draft (template ${templateId}; sync to cloud first for resumeId)`,
        scenarioText ? `- Target Playbook: ${scenarioText}` : '',
        personaText ? `- Candidate Profile: ${personaText}` : '',
        targetJd.trim() ? `- Target JD:\n${targetJd.slice(0, 800)}` : '',
        commentLines.length > 0
          ? `- Apply these ${commentLines.length} review comments:\n${commentLines.join('\n')}`
          : input.trim()
            ? `- Instruction: ${input.trim()}`
            : `- Instruction: Extract quantified impact from my local repo/notes, patch this resume with resume_patch, and verify with resume_inspect.`,
      ]
        .filter(Boolean)
        .join('\n')
    }
    const commentLines = pendingComments.map(
      (c, i) =>
        `  ${i + 1}. [${c.line ? `L${c.line}` : c.sectionTitle || '全局'}] 原文「${c.excerpt.slice(0, 60)}」→ 修改意见：${c.comment}`,
    )
    return [
      `请用 NoteCV MCP 编辑我的简历并遵守四道出厂质量闸（不编造数字，缺指标用 [约 X%] 占位）：`,
      resumeId ? `- resumeId: ${resumeId}` : `- 当前为本地草稿（模板 ${templateId}，请先点击同步上云获取 resumeId）`,
      scenarioText ? `- 场景定位: ${scenarioText}` : '',
      personaText ? `- 特殊人群策略: ${personaText}` : '',
      targetJd.trim() ? `- 目标岗位 JD:\n${targetJd.slice(0, 800)}` : '',
      commentLines.length > 0
        ? `- 请逐条落实以下 ${commentLines.length} 条审阅批注：\n${commentLines.join('\n')}`
        : input.trim()
          ? `- 我的指令: ${input.trim()}`
          : `- 我的指令: 请结合我本地代码仓库/资料，提炼量化经历用 resume_patch 写入这份简历并执行 resume_inspect 自检。`,
    ]
      .filter(Boolean)
      .join('\n')
  }

  const copyWithAutoToken = async (kind: 'install' | 'bridge') => {
    const tok = await ensureRealToken()
    if (!tok) return
    const text = kind === 'install' ? buildOneSentenceInstallPrompt(tok) : buildOneLineBridgeCmd(tok)
    try {
      await navigator.clipboard.writeText(text)
      setCopiedAction(kind)
      setTimeout(() => setCopiedAction(cur => (cur === kind ? '' : cur)), 2200)
    } catch {
      setTokenErr('剪贴板写入被浏览器阻止，请手动复制')
    }
  }

  const aiInfo = me?.ai ?? publicAi
  const models = aiInfo?.models ?? []
  const defaultModelId = aiInfo?.defaultModel || models[0]?.id || ''
  const activeModel = !isAuthed ? defaultModelId : selectedModel || defaultModelId

  const atsBaseline = useMemo(
    () =>
      analyzeResumeAts(md, {
        jd: targetJd || undefined,
        pageCount: pageMetrics?.pageCount,
        targetPages,
        paperSize: resolvePaperSize(opts, seed),
        hasPhoto,
        atsBlind: Boolean(opts.atsBlind),
      }),
    [md, targetJd, pageMetrics?.pageCount, targetPages, opts, seed, hasPhoto],
  )

  const sendMessage = useCallback(
    async (rawText: string, overrideSelection?: AgentSelectionContext | null, overrideJd?: string): Promise<boolean> => {
      const text = rawText.trim()
      if (!text || streaming) return false

      const snap = liveRef.current
      const effectiveJd = overrideJd !== undefined ? overrideJd : snap.targetJd
      const effectiveSel = overrideSelection !== undefined ? overrideSelection : selectionCtx
      const activeQuotes = snap.quotedItems.slice(0, 6)
      const checkpoint: AgentWorkspaceCheckpoint = {
        md: snap.md,
        opts: JSON.parse(JSON.stringify(snap.opts)) as PaperOptions,
        tplId: snap.templateId,
        title: snap.title,
        targetPages: snap.targetPages,
      }

      const userTurn: AgentTurnView = {
        id: `u_${Date.now()}`,
        role: 'user',
        content: text,
      }
      const assistantId = `a_${Date.now() + 1}`
      const assistantTurn: AgentTurnView = {
        id: assistantId,
        role: 'assistant',
        content: '',
        segments: [],
        beforeCheckpoint: checkpoint,
        afterMd: snap.md,
        mutationCount: 0,
      }

      const historyForApi: ChatTurn[] = [
        ...turns
          .map(t => ({ role: t.role, content: extractTurnText(t) }))
          .filter(t => t.content.length > 0)
          .slice(-14),
        { role: 'user', content: text },
      ]

      stickToBottomRef.current = true
      setTurns(prev => [...prev, userTurn, assistantTurn])
      setInput('')
      setSelectionCtx(null)
      setStreaming(true)

      const ac = new AbortController()
      abortRef.current = ac

      let latestMutatedMd = snap.md
      let mutationCounter = 0
      let receivedTerminal = false
      let succeeded = false

      const patchAssistant = (updater: (cur: AgentTurnView) => AgentTurnView) => {
        setTurns(prev => prev.map(t => (t.id === assistantId ? updater(t) : t)))
      }

      try {
        if (engine === 'local') {
          if (!isAuthed) {
            patchAssistant(cur => ({
              ...cur,
              error: '调用本机 Agent 桥接需要先登录账号并将简历同步上云。',
              requireLogin: true,
            }))
            return false
          }
          if (!snap.resumeId) {
            patchAssistant(cur => ({
              ...cur,
              error: '当前是本地未同步草稿，请先点击上方「一键上云」，本地 Agent 才能通过 MCP 实时修改你的画布。',
            }))
            return false
          }
          if (!activeBridgeDevice) {
            patchAssistant(cur => ({
              ...cur,
              error: '当前没有检测到在线的本地 Agent 桥接设备，请先在终端运行 1 行命令启动 Bridge，或切换回「云端 Agent」。',
            }))
            return false
          }

          const created = await api.bridgeCreateTask({
            prompt: text,
            bridgeId: activeBridgeDevice.id,
            resumeId: snap.resumeId,
            context: {
              title: snap.title,
              templateId: snap.templateId,
              targetPages: snap.targetPages,
              jd: effectiveJd || undefined,
              selectionText: effectiveSel?.text,
              selectionLine: effectiveSel?.line,
              sectionTitle: effectiveSel?.sectionTitle,
            },
          })
          activeBridgeTaskRef.current = created.taskId
          patchAssistant(cur => ({
            ...cur,
            model: `${activeBridgeDevice.deviceName} · ${activeBridgeDevice.runner}`,
            segments: [
              {
                id: `b_st_${Date.now()}`,
                kind: 'tool_group',
                tools: [
                  {
                    id: created.taskId,
                    name: 'local_bridge',
                    label: `派发至本机 ${activeBridgeDevice.deviceName}（${activeBridgeDevice.runner}）`,
                    status: 'running',
                    summary: '等待本机桥接认领并执行 MCP 修改（画布将自动实时同步）…',
                  },
                ],
              },
            ],
          }))

          let afterId = 0
          while (!ac.signal.aborted) {
            const task = await api.bridgeGetTask(created.taskId, afterId, ac.signal)
            for (const ev of task.events) {
              if (ev.id > afterId) afterId = ev.id
              if (ev.kind === 'delta' && typeof ev.payload.text === 'string') {
                patchAssistant(cur => {
                  const nextSegs = appendDeltaSegment(cur.segments ?? [], String(ev.payload.text))
                  return {
                    ...cur,
                    segments: nextSegs,
                    content: extractTurnText({ ...cur, segments: nextSegs }),
                  }
                })
              } else if (ev.kind === 'status' && typeof ev.payload.text === 'string') {
                patchAssistant(cur => ({
                  ...cur,
                  segments: updateToolSummaryInSegments(cur.segments ?? [], created.taskId, String(ev.payload.text)),
                }))
              }
            }
            if (task.status === 'done') {
              receivedTerminal = true
              succeeded = true
              patchAssistant(cur => {
                const baseSegs = finishToolInSegments(
                  cur.segments ?? [],
                  created.taskId,
                  true,
                  `本机 ${activeBridgeDevice.runner} 已完成执行`,
                )
                const hasText = baseSegs.some(s => s.kind === 'text' && s.text.trim())
                const finalSegs =
                  !hasText && task.resultMd
                    ? appendDeltaSegment(baseSegs, task.resultMd)
                    : finalizeSegmentsOnEnd(baseSegs)
                return {
                  ...cur,
                  segments: finalSegs,
                  content: extractTurnText({ ...cur, segments: finalSegs }),
                }
              })
              break
            }
            if (task.status === 'error' || task.status === 'cancelled' || task.status === 'expired') {
              receivedTerminal = true
              patchAssistant(cur => ({
                ...cur,
                segments: finalizeSegmentsOnEnd(cur.segments ?? [], task.error || '任务终止'),
                error: task.error || '本地 Agent 任务未完成',
              }))
              break
            }
            await new Promise<void>(resolve => {
              const t = setTimeout(resolve, 900)
              ac.signal.addEventListener(
                'abort',
                () => {
                  clearTimeout(t)
                  resolve()
                },
                { once: true },
              )
            })
          }
          if (ac.signal.aborted && !receivedTerminal) {
            patchAssistant(cur => ({
              ...cur,
              segments: finalizeSegmentsOnEnd(cur.segments ?? [], '已手动停止'),
            }))
          }
          return succeeded
        }

        await api.agentChatStream(
          {
            messages: historyForApi,
            model: activeModel || undefined,
            context: {
              md: snap.md,
              templateId: snap.templateId,
              templateName: snap.templateName,
              title: snap.title,
              targetPages: snap.targetPages,
              opts: snap.opts as Record<string, unknown>,
              jd: effectiveJd || undefined,
              locale: snap.locale,
              regionCode: regionProfile.code,
              hasPhoto: snap.hasPhoto,
              resumeId: snap.resumeId,
              masterId: snap.masterId,
              scenarioId: snap.scenarioId || undefined,
              personas: snap.personas.length > 0 ? snap.personas : undefined,
              pageMetrics: snap.pageMetrics,
              selection: effectiveSel,
              ...(activeQuotes.length > 0 ? { quotes: activeQuotes } : {}),
            },
          },
          {
            signal: ac.signal,
            onEvent: (ev: AgentSseEvent) => {
              if (ev.type === 'meta') {
                if (ev.isGuest && typeof ev.guestRemaining === 'number') setGuestRemaining(ev.guestRemaining)
                patchAssistant(cur => ({ ...cur, model: ev.model }))
                return
              }
              if (ev.type === 'thinking') {
                patchAssistant(cur => ({
                  ...cur,
                  segments: appendThinkingSegment(cur.segments ?? [], ev.text),
                }))
                return
              }
              if (ev.type === 'delta') {
                patchAssistant(cur => {
                  const nextSegs = appendDeltaSegment(cur.segments ?? [], ev.text)
                  return {
                    ...cur,
                    content: extractTurnText({ ...cur, segments: nextSegs }),
                    segments: nextSegs,
                  }
                })
                return
              }
              if (ev.type === 'tool_start') {
                patchAssistant(cur => ({
                  ...cur,
                  segments: appendToolStartSegment(cur.segments ?? [], {
                    id: ev.id,
                    name: ev.name,
                    label: ev.label,
                    status: 'running',
                  }),
                }))
                return
              }
              if (ev.type === 'mutation') {
                mutationCounter += 1
                if (ev.mutation.kind === 'md') latestMutatedMd = ev.mutation.md
                onApplyMutationRef.current(ev.mutation)
                const lines = ev.mutation.kind === 'md' ? ev.mutation.changedLines.map(n => n + 1) : []
                patchAssistant(cur => ({
                  ...cur,
                  mutationCount: mutationCounter,
                  afterMd: latestMutatedMd,
                  segments: attachMutationLines(cur.segments ?? [], lines),
                }))
                return
              }
              if (ev.type === 'tool_end') {
                patchAssistant(cur => ({
                  ...cur,
                  segments: finishToolInSegments(cur.segments ?? [], ev.id, ev.ok, ev.summary),
                }))
                return
              }
              if (ev.type === 'done') {
                receivedTerminal = true
                succeeded = true
                if (activeQuotes.length > 0) onClearQuotes?.()
                if (ev.isGuest && typeof ev.guestRemaining === 'number') setGuestRemaining(ev.guestRemaining)
                patchAssistant(cur => {
                  const nextSegs = finalizeSegmentsOnEnd(cur.segments ?? [])
                  return {
                    ...cur,
                    model: ev.model || cur.model,
                    mutationCount: ev.mutationCount,
                    afterMd: latestMutatedMd,
                    followUps: ev.followUps,
                    segments: nextSegs,
                    content: extractTurnText({ ...cur, segments: nextSegs }),
                  }
                })
                if (isAuthed) void refreshMe()
                return
              }
              if (ev.type === 'error') {
                receivedTerminal = true
                patchAssistant(cur => ({
                  ...cur,
                  segments: finalizeSegmentsOnEnd(cur.segments ?? [], '已中断'),
                  error: ev.message,
                }))
              }
            },
          },
        )
        if (!receivedTerminal && !ac.signal.aborted) {
          patchAssistant(cur => ({
            ...cur,
            segments: finalizeSegmentsOnEnd(cur.segments ?? [], '连接意外中断'),
            error: cur.error || '与 AI 服务的连接意外中断，已保留此前完成的改动，可重新发送继续。',
          }))
        }
      } catch (e: unknown) {
        if ((e as { name?: string })?.name === 'AbortError') {
          patchAssistant(cur => {
            const nextSegs = finalizeSegmentsOnEnd(cur.segments ?? [], '已手动停止')
            const txt = extractTurnText({ ...cur, segments: nextSegs })
            return {
              ...cur,
              segments: txt ? nextSegs : [...nextSegs, { id: `ab_${Date.now()}`, kind: 'text', text: '已停止本轮生成。' }],
              content: txt || '已停止本轮生成。',
            }
          })
        } else if (e instanceof ApiError && e.code === 'guest_quota_exceeded') {
          setGuestRemaining(0)
          patchAssistant(cur => ({
            ...cur,
            segments: finalizeSegmentsOnEnd(cur.segments ?? [], '额度已用完'),
            error: e.message,
            requireLogin: true,
          }))
        } else if (e instanceof ApiError && e.code === 'llm_not_configured') {
          patchAssistant(cur => ({
            ...cur,
            segments: finalizeSegmentsOnEnd(cur.segments ?? [], '未配置密钥'),
            error: '站点暂未配置 AI 密钥（LLM_API_KEY），请联系管理员。',
          }))
        } else {
          patchAssistant(cur => ({
            ...cur,
            segments: finalizeSegmentsOnEnd(cur.segments ?? [], '请求失败'),
            error: e instanceof Error ? e.message : String(e),
          }))
        }
      } finally {
        activeBridgeTaskRef.current = null
        abortRef.current = null
        setStreaming(false)
      }
      return succeeded
    },
    [activeBridgeDevice, activeModel, engine, isAuthed, onApplyMutation, refreshMe, selectionCtx, streaming, turns],
  )

  useEffect(() => {
    if (!pendingLaunch || pendingLaunch.id === handledLaunchRef.current) return
    if (streaming && pendingLaunch.autoSend) return
    handledLaunchRef.current = pendingLaunch.id
    if (pendingLaunch.jd !== undefined && pendingLaunch.jd !== targetJd) {
      onTargetJdChange(pendingLaunch.jd)
    }
    if (pendingLaunch.selection !== undefined) {
      setSelectionCtx(pendingLaunch.selection)
    }
    onConsumedLaunch?.(pendingLaunch.id)
    if (pendingLaunch.autoSend && pendingLaunch.prompt.trim()) {
      void sendMessage(pendingLaunch.prompt, pendingLaunch.selection ?? null, pendingLaunch.jd)
    } else if (pendingLaunch.prompt) {
      setInput(pendingLaunch.prompt)
    }
  }, [onConsumedLaunch, onTargetJdChange, pendingLaunch, sendMessage, streaming, targetJd])

  const quickMissions = useMemo(() => {
    const items: Array<{
      icon: 'sparkles' | 'check' | 'sliders' | 'layout-grid' | 'file-text' | 'wand' | 'palette'
      label: string
      prompt: string
    }> = []
    if (!isZhUi) {
      const targetPaperLabel = regionProfile.defaultPaper === 'letter' ? 'US Letter' : 'A4'
      if (pageMetrics && targetPages && !pageMetrics.fits) {
        items.push({
          icon: 'sliders',
          label: `Fit cleanly to ${targetPages} page(s) (+${pageMetrics.overflowPx}px over)`,
          prompt: `My resume targets ${targetPages} page(s) and currently overflows by ${pageMetrics.overflowPx}px. Tighten verbose bullets first, then gently tune spacing/margins to fit cleanly on ${targetPages} page(s) without losing key metrics.`,
        })
      }
      if (targetJd.trim()) {
        items.push({
          icon: 'check',
          label: `Tailor to pasted JD (${atsBaseline.jdMatch?.percent ?? 0}% match)`,
          prompt:
            'Tailor my experience wording to naturally align with the pasted target JD (never fabricate experience), then run run_ats_audit and report the updated match score.',
        })
      } else {
        items.push({
          icon: 'sparkles',
          label:
            locale === 'ja'
              ? '職務経歴書の表現・定量実績をプロ水準へ推敲'
              : locale === 'de'
                ? 'Berufserfahrung mit Kennzahlen & klaren Verben schärfen'
                : locale === 'fr'
                  ? 'Renforcer mes expériences avec des résultats chiffrés'
                  : locale === 'ko'
                    ? '경력 항목을 정량 성과 중심으로 업그레이드'
                    : 'Upgrade bullets with strong action verbs & XYZ metrics',
          prompt:
            locale === 'ja'
              ? '現在の履歴書・職務経歴書全体を見直し、敬語と定量実績（数値・規模・改善幅）が明確に伝わるよう直接修正してください。完了後に ATS チェックも実行してください。'
              : 'Review my entire resume and directly upgrade weak bullets using strong action verbs and quantified Google XYZ outcomes (use [~X%] placeholders if numbers are missing), then run run_ats_audit.',
        })
      }
      items.push(
        {
          icon: 'palette',
          label:
            locale === 'ja'
              ? '視覚プレビュー診断＋余白・デザイン微調整'
              : 'Visual review & subtle layout polish',
          prompt:
            'Call inspect_visual to visually inspect the rendered resume, diagnose spacing, hierarchy, and whitespace balance, then apply restrained layout/CSS refinements and confirm visually.',
        },
        {
          icon: 'layout-grid',
          label:
            locale === 'ja'
              ? '職種に最適な日本語テンプレートへ切替'
              : `Recommend & switch to a clean ${targetPaperLabel} ATS template`,
          prompt: `Analyze my target role and region (${regionProfile.code}, ${targetPaperLabel}), search our 200-template library in my language, switch to the cleanest recruiter-ready template, and fine-tune accent color and spacing.`,
        },
        {
          icon: 'file-text',
          label:
            regionProfile.photoNorm === 'avoid'
              ? `Check ${targetPaperLabel} & photo-free ATS compliance`
              : `Tailor formatting & tone for ${regionProfile.badgeEn}`,
          prompt:
            regionProfile.photoNorm === 'avoid'
              ? `Ensure this resume strictly follows ${targetPaperLabel} photo-free ATS / EEOC norms (atsBlind: true, paperSize: "${regionProfile.defaultPaper}", zero first-person pronouns, crisp 1-page flow), then run run_ats_audit.`
              : `Review layout, section order, and tone for ${regionProfile.badgeEn} hiring standards (${targetPaperLabel}), apply improvements directly, and verify with run_ats_audit.`,
        },
      )
      return items.slice(0, 4)
    }

    if (pageMetrics && targetPages && !pageMetrics.fits) {
      items.push({
        icon: 'sliders',
        label: `一键控回 ${targetPages} 页（当前超 ${pageMetrics.overflowPx}px）`,
        prompt: `我的简历目标 ${targetPages} 页，目前超出 ${pageMetrics.overflowPx}px。请先精简最占高度模块的冗余表述，再微调字号/行距与页边距，帮我稳稳控回 ${targetPages} 页并保留核心亮点。`,
      })
    }
    if (targetJd.trim()) {
      items.push({
        icon: 'check',
        label: `按当前 JD 深度定制（命中 ${atsBaseline.jdMatch?.percent ?? 0}%）`,
        prompt: '请对照我粘贴的目标岗位 JD，直接优化简历中相关经历的表达，自然融入真实匹配的关键词并执行 ATS 复检汇报提升幅度。',
      })
    } else {
      items.push({
        icon: 'sparkles',
        label: 'STAR 法则全面量化升级整份简历',
        prompt: '请全面审视我当前简历，直接用 STAR 法则精炼并量化薄弱要点，完成后做一次 ATS 体检告诉我提升了多少分。',
      })
    }
    items.push(
      {
        icon: 'palette',
        label: '视觉看图审阅 + 写自定义 CSS 精修版面',
        prompt: '请先调用 inspect_visual 亲眼审阅当前简历渲染成图，诊断整体留白、对齐与视觉层次，再通过 update_design 编写一套克制高级的 customCss 美化标题、标签与间距，完成后再看图确认效果。',
      },
      {
        icon: 'layout-grid',
        label: '为我的方向推荐并换一套高级皮肤',
        prompt: '请分析我这份简历的岗位方向，从 200 套官方旗舰模板库中挑一套最专业清爽的皮肤帮我一键切换，并顺手把主题色和版式微调到最佳状态。',
      },
      {
        icon: 'file-text',
        label: '整份翻译为专业英文简历 + US Letter',
        prompt: '请把这份简历完整翻译为地道专业的英文简历（保持 CVMD 1.0 排版结构），并自动把纸张切换为 US Letter。',
      },
    )
    return items.slice(0, 4)
  }, [atsBaseline.jdMatch?.percent, isZhUi, locale, pageMetrics, regionProfile, targetJd, targetPages])

  const handleExecuteAllComments = async () => {
    if (!pendingComments.length || streaming) return
    const ids = pendingComments.map(c => c.id)
    const lines = pendingComments.map((c, idx) => {
      const loc = [c.sectionTitle ? `模块「${c.sectionTitle}」` : '', c.line ? `第 L${c.line} 行` : '']
        .filter(Boolean)
        .join(' · ')
      return `${idx + 1}. 【${loc || '全文'}】针对原文「${c.excerpt.slice(0, 90)}」→ 批注要求：${c.comment}`
    })
    const batchPrompt = [
      `请按 Codex 审阅批注模式，逐条精准落实以下 ${pendingComments.length} 条批注（优先使用 patch_resume 局部修改，保持未提及内容与排版完整，不编造虚假数据；执行完成后用简洁表格汇报每条批注的修改结果）：`,
      ...lines,
    ].join('\n')
    const ok = await sendMessage(batchPrompt, null)
    if (ok) {
      onMarkCommentsApplied?.(ids)
    }
  }

  const handleRevertTurn = (turn: AgentTurnView) => {
    if (!turn.beforeCheckpoint) return
    onRestoreCheckpoint(turn.beforeCheckpoint)
    setTurns(prev => {
      const idx = prev.findIndex(t => t.id === turn.id)
      return prev.map((t, i) => {
        if (t.id === turn.id) return { ...t, reverted: true }
        if (idx >= 0 && i > idx && t.role === 'assistant' && t.mutationCount && t.mutationCount > 0) {
          return { ...t, superseded: true }
        }
        return t
      })
    })
  }

  const handleCopyTurn = (turn: AgentTurnView) => {
    const text = extractTurnText(turn)
    if (!text) return
    void navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedTurnId(turn.id)
        setTimeout(() => setCopiedTurnId(cur => (cur === turn.id ? null : cur)), 1600)
      })
      .catch(() => {})
  }

  return (
    <section
      aria-label={ec.ariaLabel}
      className={`h-full flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)] ${
        embedded || isPopout ? '' : 'border-l border-[var(--border-default)]'
      }`}
    >
      {/* 顶栏：身份 / 宽屏弹出 / 新对话 + 模型与额度 + 实时工作区感知 */}
      <div className="px-3 py-2 border-b border-[var(--border-default)] shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-fg)] shrink-0" />
            <h2 className="text-[13px] font-semibold truncate">{ec.title}</h2>
            <Badge tone="accent" className="font-studio-mono text-[11px]">
              {ec.liveBadge}
            </Badge>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {onTogglePopout && (
              <IconButton
                icon={isPopout ? 'minimize' : 'maximize'}
                label={isPopout ? ec.dockBack : ec.popoutWide}
                size="sm"
                onClick={onTogglePopout}
              />
            )}
            {turns.length > 0 && (
              <IconButton
                icon="refresh"
                label={ec.newChat}
                size="sm"
                disabled={streaming}
                onClick={() => setTurns([])}
              />
            )}
            {onClose && <IconButton icon="x" label={ec.close} size="sm" onClick={onClose} />}
          </div>
        </div>

        {/* 执行引擎切换：云端 Agent vs 本地 Agent */}
        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--border-default)]">
          <button
            type="button"
            aria-pressed={engine === 'cloud'}
            onClick={() => setEngine('cloud')}
            className={`h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5 ${
              engine === 'cloud'
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)] font-semibold'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Icon name="cloud" size={12} />
            <span>{ec.cloudAgent}</span>
          </button>
          <button
            type="button"
            aria-pressed={engine === 'local'}
            onClick={() => setEngine('local')}
            className={`h-6 px-2 rounded-[var(--radius-sm)] text-[11px] font-medium cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5 ${
              engine === 'local'
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-default)] font-semibold'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Icon name="laptop" size={12} />
            <span>{ec.localAgent}</span>
            {bridgeDevices.length > 0 && (
              <span
                className="w-1.5 h-1.5 rounded-full bg-[var(--status-success-fg)] shrink-0"
                title={fmtEditor(ec.devicesOnline, { count: bridgeDevices.length })}
              />
            )}
          </button>
        </div>

        {/* 本地 Agent 零门槛开箱即用区 / 云端模型与额度条 */}
        {engine === 'local' ? (
          <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/70 p-2 space-y-2 text-[11px]">
            {isLocalDraft && onSyncToCloud && (
              <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-[var(--radius-sm)] border border-[var(--brand-ring)]/60 bg-[var(--accent-soft)]/50 text-[var(--accent-fg)]">
                <span className="truncate font-medium">{ec.localDraftHint}</span>
                <Button
                  variant="primary"
                  size="sm"
                  icon="cloud"
                  loading={syncingCloud}
                  onClick={onSyncToCloud}
                  className="h-6 px-2 text-[11px] shrink-0"
                >
                  {ec.syncCloudBtn}
                </Button>
              </div>
            )}

            {activeBridgeDevice ? (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <span className="w-2 h-2 rounded-full bg-[var(--status-success-fg)] shrink-0" />
                  {bridgeDevices.length > 1 ? (
                    <Select
                      ariaLabel={ec.selectDevice}
                      controlSize="xs"
                      wrapperClassName="flex-1 min-w-0"
                      value={activeBridgeDevice.id}
                      onValueChange={setSelectedBridgeId}
                      options={bridgeDevices.map(d => ({ value: d.id, label: `${d.deviceName} · ${d.runner}` }))}
                    />
                  ) : (
                    <span className="font-medium text-[var(--ink-primary)] truncate">
                      {fmtEditor(ec.connectedDevice, {
                        name: activeBridgeDevice.deviceName,
                        runner: activeBridgeDevice.runner,
                      })}
                    </span>
                  )}
                </div>
                <Badge tone={activeBridgeDevice.mode === 'workspace-ro' ? 'warning' : 'success'}>
                  {activeBridgeDevice.mode === 'workspace-ro' ? ec.modeReadOnly : ec.modeSandbox}
                </Badge>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-[var(--ink-primary)]">{ec.localTitle}</span>
                  {autoToken && (
                    <span className="font-studio-mono text-[10px] text-[var(--status-success-fg)]">
                      {fmtEditor(ec.tokenReady, { prefix: autoToken.slice(0, 8) })}
                    </span>
                  )}
                </div>
                <div className="text-[var(--ink-secondary)] leading-snug">{ec.localDesc}</div>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    disabled={mintingToken}
                    onClick={() => void copyWithAutoToken('install')}
                    className="w-full h-7 px-2.5 rounded-[var(--radius-sm)] bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] hover:bg-[var(--action-primary-hover)] disabled:opacity-60 font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Icon name={copiedAction === 'install' ? 'check' : 'sparkles'} size={12} />
                    <span>
                      {mintingToken
                        ? ec.mintingToken
                        : copiedAction === 'install'
                          ? ec.copiedInstall
                          : ec.copyInstallBtn}
                    </span>
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={mintingToken}
                      onClick={() => void launchDeepLink('cursor')}
                      className="h-7 px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] text-[var(--ink-primary)] font-medium inline-flex items-center justify-center gap-1 cursor-pointer truncate"
                    >
                      <Icon name="external-link" size={11.5} />
                      <span className="truncate">{ec.launchCursor}</span>
                    </button>
                    <button
                      type="button"
                      disabled={mintingToken}
                      onClick={() => void launchDeepLink('vscode')}
                      className="h-7 px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] text-[var(--ink-primary)] font-medium inline-flex items-center justify-center gap-1 cursor-pointer truncate"
                    >
                      <Icon name="external-link" size={11.5} />
                      <span className="truncate">{ec.launchVsCode}</span>
                    </button>
                    <button
                      type="button"
                      disabled={mintingToken}
                      onClick={() => void copyWithAutoToken('bridge')}
                      className="h-7 px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] text-[var(--ink-primary)] font-medium inline-flex items-center justify-center gap-1 cursor-pointer truncate"
                    >
                      <Icon name={copiedAction === 'bridge' ? 'check' : 'terminal'} size={11.5} />
                      <span className="truncate">
                        {copiedAction === 'bridge' ? ec.copiedBridge : ec.copyBridgeBtn}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard
                          ?.writeText(buildDirectEditPrompt())
                          .then(() => {
                            setCopiedAction('prompt')
                            setTimeout(() => setCopiedAction(cur => (cur === 'prompt' ? '' : cur)), 2000)
                          })
                          .catch(() => {})
                      }}
                      className="h-7 px-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] text-[var(--accent-fg)] font-medium inline-flex items-center justify-center gap-1 cursor-pointer truncate"
                    >
                      <Icon name={copiedAction === 'prompt' ? 'check' : 'copy'} size={11.5} />
                      <span className="truncate">
                        {copiedAction === 'prompt' ? ec.copiedPrompt : ec.copyPromptBtn}
                      </span>
                    </button>
                  </div>
                </div>
                {tokenErr && <div className="text-[10.5px] text-[var(--status-danger-fg)]">{tokenErr}</div>}
                <div className="flex items-center justify-between text-[10.5px] text-[var(--ink-muted)] pt-0.5">
                  <span>{ec.localFooterNote}</span>
                  <a
                    href="/account#agent"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--accent-fg)] hover:underline"
                  >
                    {ec.manageTokens}
                  </a>
                </div>
              </div>
            )}
          </div>
        ) : (
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          {byokActive ? (
            <button
              type="button"
              onClick={() => setByokOpen(true)}
              className="h-6 px-2 rounded-[var(--radius-md)] border border-[var(--comp-border)] bg-[var(--comp-soft)] text-[11px] font-medium text-[var(--comp-fg)] inline-flex items-center gap-1 cursor-pointer max-w-[200px]"
              title={ec.byokActiveTitle}
            >
              <Icon name="key" size={11} />
              <span className="truncate">{ec.byokBadgePrefix}{byokCfg.model}</span>
            </button>
          ) : models.length > 1 ? (
            <div className="flex items-center gap-0.5 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--border-default)] max-w-full">
              {models.map(m => {
                const lockedForGuest = !isAuthed && m.id !== defaultModelId
                const active = activeModel === m.id
                const displayLabel = isZhUi
                  ? m.label
                  : m.id === 'deepseek-flash'
                    ? 'DeepSeek Fast'
                    : m.label.replace(/极速版/g, 'Fast').replace(/思考版/g, 'Reasoner')
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    title={lockedForGuest ? ec.loginForProModel : displayLabel}
                    onClick={() => {
                      if (lockedForGuest) {
                        if (onRequireLogin) {
                          onRequireLogin(
                            isZhUi
                              ? '登录后即可免费体验深度思考模型与更多云端 AI 额度。'
                              : 'Sign in to unlock the Deep Reasoning model and extra free AI credits.',
                          )
                        } else {
                          login()
                        }
                        return
                      }
                      setSelectedModel(m.id)
                    }}
                    className={`h-6 px-1.5 rounded-[var(--radius-sm)] text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap inline-flex items-center gap-1 ${
                      active
                        ? 'bg-[var(--surface-card)] text-[var(--accent-fg)] border border-[var(--brand-ring)]'
                        : lockedForGuest
                          ? 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {lockedForGuest && <Icon name="lock" size={12} />}
                    <span>{displayLabel}</span>
                  </button>
                )
              })}
            </div>
          ) : (
            <span className="text-[11px] text-[var(--ink-muted)] truncate">
              {aiInfo?.configured ? `${aiInfo.provider} ${ec.engineSuffix}` : ec.aiEngine}
            </span>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            {!byokActive && (
              <button
                type="button"
                onClick={() => setByokOpen(true)}
                className="h-6 px-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-subtle)] hover:border-[var(--brand-ring)] text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1 cursor-pointer"
                title={ec.byokBtnTitle}
              >
                <Icon name="key" size={11} />
                <span>{ec.byokBtn}</span>
              </button>
            )}
            {byokActive ? (
              <Badge tone="success" className="shrink-0">{ec.byokFreeQuota}</Badge>
            ) : isAuthed && me ? (
              <Badge tone={me.isPro ? 'accent' : 'neutral'} className="shrink-0">
                {me.isPro ? ec.proUnlimited : fmtEditor(ec.creditsLeft, { count: me.aiCredits })}
              </Badge>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (onRequireLogin) {
                    onRequireLogin(
                      isZhUi
                        ? '登录后自动云端同步简历，并解锁更多免费云端 AI 额度。'
                        : 'Sign in to sync your resumes to the cloud and unlock extra free AI credits.',
                    )
                  } else {
                    login()
                  }
                }}
                className="text-[11px] font-medium text-[var(--accent-fg)] hover:underline cursor-pointer shrink-0"
                title={ec.guestTooltip}
              >
                {guestRemaining !== null ? fmtEditor(ec.guestRemaining, { count: guestRemaining }) : ec.guestFreeCta}
              </button>
            )}
          </div>
          <ByokSettingsDialog open={byokOpen} onClose={() => setByokOpen(false)} />
        </div>
        )}

        {/* 按语言区域自动过滤排序的专业场景 Playbook 选择器 */}
        {onScenarioChange && (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1 flex-1 min-w-0">
                <Icon name="playbook" size={12} className="text-[var(--accent-fg)] shrink-0" />
                <Combobox
                  ariaLabel={ec.playbookAria}
                  controlSize="xs"
                  wrapperClassName="flex-1 min-w-0"
                  placeholder={ec.playbookPlaceholder}
                  value={scenarioId}
                  onValueChange={onScenarioChange}
                  options={[
                    { value: '', label: ec.playbookPlaceholder },
                    ...visibleScenarios.map(sc => ({
                      value: sc.id,
                      label: getScenarioLabel(sc, locale),
                      group: groupLabelMap.get(sc.group) ?? sc.group,
                    })),
                  ]}
                />
              </div>
              {onPersonasChange && (
                <button
                  type="button"
                  aria-expanded={personaOpen}
                  onClick={() => setPersonaOpen(v => !v)}
                  className={`h-6 px-1.5 rounded-[var(--radius-sm)] border text-[11px] font-medium cursor-pointer shrink-0 transition-colors ${
                    personas.length > 0 || personaOpen
                      ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                      : 'border-[var(--border-default)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {personas.length > 0 ? fmtEditor(ec.personaCount, { count: personas.length }) : ec.personaAdd}
                </button>
              )}
            </div>
            {activeScenario && (
              <div
                className="text-[10.5px] text-[var(--ink-muted)] truncate pl-4"
                title={getScenarioHint(activeScenario, locale)}
              >
                {getScenarioHint(activeScenario, locale)}
              </div>
            )}
            {personaOpen && onPersonasChange && (
              <div className="p-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/70 flex flex-wrap gap-1">
                {visiblePersonas.map(p => {
                  const selected = personas.includes(p.id)
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={selected}
                      title={getPersonaHint(p, locale)}
                      onClick={() =>
                        onPersonasChange(
                          selected ? personas.filter(x => x !== p.id) : [...personas, p.id].slice(0, 4),
                        )
                      }
                      className={`h-5 px-1.5 rounded-[var(--radius-sm)] border text-[10.5px] cursor-pointer transition-colors ${
                        selected
                          ? 'border-[var(--brand-ring)] bg-[var(--accent-soft)] text-[var(--accent-fg)] font-medium'
                          : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {getPersonaLabel(p, locale)}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* 实时工作区感知状态条 */}
        <div className="flex flex-wrap items-center gap-1 text-[11px]">
          <span className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] border border-[var(--border-default)] text-[var(--ink-secondary)] truncate max-w-[130px]">
            {templateName}
          </span>
          {pageMetrics && (
            <span
              className={`px-1.5 py-0.5 rounded-[var(--radius-sm)] border font-studio-mono tabular-nums ${
                targetPages && !pageMetrics.fits
                  ? 'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger-fg)]'
                  : 'bg-[var(--surface-subtle)] border-[var(--border-default)] text-[var(--ink-secondary)]'
              }`}
            >
              {pageMetrics.pageCount}
              {isZhUi ? '页' : 'p'}
              {targetPages && !pageMetrics.fits ? ` +${pageMetrics.overflowPx}px` : ''}
            </span>
          )}
          <span className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] border border-[var(--border-default)] font-studio-mono tabular-nums text-[var(--ink-secondary)]">
            ATS {atsBaseline.score}
          </span>
          <button
            type="button"
            onClick={() => setJdOpen(v => !v)}
            className={`ml-auto px-1.5 py-0.5 rounded-[var(--radius-sm)] border cursor-pointer transition-colors ${
              targetJd.trim()
                ? 'bg-[var(--accent-soft)] border-[var(--brand-ring)] text-[var(--accent-fg)] font-medium'
                : 'bg-[var(--surface-subtle)] border-[var(--border-default)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {targetJd.trim() ? `${ec.jdActive} ▾` : `+ ${ec.jdToggle}`}
          </button>
        </div>

        {jdOpen && (
          <div className="pt-1 space-y-1">
            <Textarea
              aria-label={ec.jdToggle}
              rows={3}
              className="text-[12px]"
              placeholder={ec.jdPlaceholder}
              value={targetJd}
              onChange={e => onTargetJdChange(e.target.value)}
            />
            {targetJd.trim() && (
              <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                <span>
                  {isZhUi ? '当前关键词命中 ' : 'Keyword match '}
                  <strong className="text-[var(--accent-fg)]">{atsBaseline.jdMatch?.percent ?? 0}%</strong>
                  {atsBaseline.jdMatch?.missing.length
                    ? isZhUi
                      ? ` · 缺 ${atsBaseline.jdMatch.missing.length} 词`
                      : ` · ${atsBaseline.jdMatch.missing.length} missing`
                    : ''}
                </span>
                <button
                  type="button"
                  onClick={() => onTargetJdChange('')}
                  className="text-[var(--status-danger-fg)] hover:underline cursor-pointer"
                >
                  {ec.clearComments}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 对话与有序流式执行时间线 */}
      <div
        ref={scrollRef}
        onScroll={e => {
          const el = e.currentTarget
          stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 72
        }}
        className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-3"
      >
        {turns.length === 0 ? (
          <div className="space-y-3 pt-1">
            <div className="rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-sky)] p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-primary)]">
                <Icon name="sparkles" size={14} className="text-[var(--accent-fg)]" />
                <span>{ec.emptyTitle}</span>
              </div>
              <p className="text-[12px] leading-relaxed text-[var(--ink-secondary)]">{ec.emptyDesc}</p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11.5px] font-semibold text-[var(--ink-muted)] px-0.5">
                {isZhUi ? '快捷任务' : 'Quick Actions'}
              </div>
              {quickMissions.map(m => (
                <button
                  key={m.label}
                  type="button"
                  disabled={streaming}
                  onClick={() => void sendMessage(m.prompt)}
                  className="w-full text-left px-3 py-2.5 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:bg-[var(--surface-sky)] transition-colors cursor-pointer flex items-center gap-2"
                >
                  <Icon name={m.icon} size={14} className="text-[var(--accent-fg)] shrink-0" />
                  <span className="text-[12px] font-medium text-[var(--ink-primary)] truncate">{m.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          turns.map((turn, idx) => {
            if (turn.role === 'user') {
              return (
                <div key={turn.id} className="flex justify-end">
                  <div className="max-w-[88%] rounded-[var(--radius-lg)] px-3 py-2 bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[13px] leading-[1.55] whitespace-pre-wrap break-words">
                    {turn.content}
                  </div>
                </div>
              )
            }

            const isLatest = idx === turns.length - 1
            const segments = turn.segments && turn.segments.length > 0 ? turn.segments : hydrateTurnSegments(turn).segments ?? []
            const fullText = extractTurnText(turn)
            const hasMutations = Boolean(turn.mutationCount && turn.mutationCount > 0 && turn.beforeCheckpoint)

            return (
              <div key={turn.id} className="space-y-2">
                {segments.length === 0 && streaming && isLatest && !turn.error && (
                  <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/40 px-3 py-2.5">
                    <div className="flex items-center gap-1.5 text-[12px] text-[var(--ink-muted)]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-fg)] animate-pulse" />
                      <span>Agent 正在分析工作区并规划执行步骤…</span>
                    </div>
                  </div>
                )}

                {segments.map(seg => {
                  if (seg.kind === 'thinking') {
                    const isOpen =
                      thinkingOverrides[seg.id] !== undefined ? thinkingOverrides[seg.id] : !seg.done
                    return (
                      <div
                        key={seg.id}
                        className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setThinkingOverrides(prev => ({
                              ...prev,
                              [seg.id]: !isOpen,
                            }))
                          }
                          className="w-full h-6 px-2.5 flex items-center justify-between text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                        >
                          <span className="flex items-center gap-1.5">
                            {!seg.done && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-fg)] animate-pulse" />
                            )}
                            <Icon name={isOpen ? 'chevron-down' : 'chevron-right'} size={12} />
                            <span>
                              {seg.done
                                ? isZhUi
                                  ? '已完成思考'
                                  : 'Thought complete'
                                : isZhUi
                                  ? '正在深度思考…'
                                  : 'Thinking…'}
                            </span>
                          </span>
                          <span className="font-studio-mono tabular-nums">
                            {isZhUi ? `${seg.text.length} 字` : `${seg.text.length} chars`}
                          </span>
                        </button>
                        {isOpen && (
                          <div className="px-2.5 py-1.5 border-t border-[var(--border-default)] text-[11px] leading-relaxed text-[var(--ink-muted)] whitespace-pre-wrap max-h-40 overflow-auto">
                            {seg.text}
                          </div>
                        )}
                      </div>
                    )
                  }

                  if (seg.kind === 'tool_group') {
                    return (
                      <ToolGroupCard
                        key={seg.id}
                        group={seg}
                        expanded={Boolean(toolGroupOverrides[seg.id])}
                        onToggle={() =>
                          setToolGroupOverrides(prev => ({ ...prev, [seg.id]: !prev[seg.id] }))
                        }
                        onJumpToLine={onJumpToLine}
                      />
                    )
                  }

                  return (
                    <div
                      key={seg.id}
                      className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-sky)]/70 px-3 py-2.5"
                    >
                      <RichMarkdown text={seg.text} compact={!isPopout} />
                    </div>
                  )
                })}

                {/* 回复工具条（复制全文） */}
                {Boolean(fullText) && (!streaming || !isLatest) && (
                  <div className="flex items-center justify-end gap-2 px-0.5">
                    <button
                      type="button"
                      onClick={() => handleCopyTurn(turn)}
                      className="inline-flex items-center gap-1 h-6 px-2 rounded-[var(--radius-sm)] text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                    >
                      <Icon name={copiedTurnId === turn.id ? 'check' : 'copy'} size={12} />
                      <span>{copiedTurnId === turn.id ? ec.copiedReply : ec.copyReply}</span>
                    </button>
                  </div>
                )}

                {/* 改写 Diff 对比 + 一键撤销回滚（严格布尔判断，杜绝 JSX 渲染 "0"） */}
                {hasMutations && turn.beforeCheckpoint && (
                  <div className="space-y-1.5">
                    {turn.afterMd !== undefined && turn.afterMd !== turn.beforeCheckpoint.md && (
                      <TurnDiffBox before={turn.beforeCheckpoint.md} after={turn.afterMd} />
                    )}
                    <div className="flex items-center justify-between gap-2 px-1">
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        {turn.reverted
                          ? ec.reverted
                          : turn.superseded
                            ? isZhUi
                              ? '已被更早撤销覆盖'
                              : 'Superseded by earlier undo'
                            : isZhUi
                              ? `已实时应用 ${turn.mutationCount} 项改动至画布`
                              : `Applied ${turn.mutationCount} edit(s) live to canvas`}
                      </span>
                      {!turn.reverted && !turn.superseded && (
                        <Button
                          variant="ghost"
                          size="sm"
                          icon="refresh"
                          className="h-6 px-2 text-[11px]"
                          disabled={streaming}
                          onClick={() => handleRevertTurn(turn)}
                        >
                          {ec.revertTurn}
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* 错误与访客引导登录 */}
                {turn.error && (
                  <Alert tone={turn.requireLogin ? 'info' : 'danger'}>
                    <div className="space-y-2">
                      <div>{turn.error}</div>
                      {turn.requireLogin && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            onRequireLogin
                              ? onRequireLogin(
                                  isZhUi
                                    ? '登录账号即可领取 10 次免费云端 AI 额度并同步历史简历。'
                                    : 'Sign in to claim 10 free AI credits and sync your resumes.',
                                )
                              : login()
                          }
                        >
                          {isZhUi ? '登录账号领 10 次免费额度' : 'Sign in for 10 Free Credits'}
                        </Button>
                      )}
                    </div>
                  </Alert>
                )}

                {/* 下一轮智能建议 */}
                {isLatest && !streaming && turn.followUps && turn.followUps.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {turn.followUps.map(fu => (
                      <button
                        key={fu}
                        type="button"
                        onClick={() => void sendMessage(fu)}
                        className="px-2.5 py-1 rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:bg-[var(--surface-sky)] hover:text-[var(--accent-fg)] text-[11px] text-[var(--ink-secondary)] cursor-pointer transition-colors text-left"
                      >
                        {fu}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* 底部输入坞：Codex 待处理批注队列 + 选中焦点芯片 + 输入框 + 发送/停止 */}
      <div className="p-2.5 border-t border-[var(--border-default)] bg-[var(--surface-card)] shrink-0 space-y-2">
        {(pendingComments.length > 0 || appliedCommentsCount > 0) && (
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-sky)] overflow-hidden">
            <div className="px-2 py-1.5 flex items-center justify-between gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => setCommentsOpen(v => !v)}
                className="flex items-center gap-1.5 font-semibold text-[var(--accent-fg)] cursor-pointer min-w-0"
              >
                <Icon name={commentsOpen ? 'chevron-down' : 'chevron-right'} size={12} />
                <Icon name="comment" size={12} />
                <span className="truncate">
                  {isZhUi
                    ? `待处理批注 (${pendingComments.length})${appliedCommentsCount > 0 ? ` · 已执行 ${appliedCommentsCount}` : ''}`
                    : `Pending comments (${pendingComments.length})${appliedCommentsCount > 0 ? ` · ${appliedCommentsCount} done` : ''}`}
                </span>
              </button>
              <div className="flex items-center gap-1 shrink-0">
                {appliedCommentsCount > 0 && onClearAppliedComments && (
                  <button
                    type="button"
                    onClick={onClearAppliedComments}
                    className="text-[10.5px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer px-1"
                  >
                    {isZhUi ? '清除已执行' : 'Clear done'}
                  </button>
                )}
                {pendingComments.length > 0 && (
                  <Button
                    variant="primary"
                    size="sm"
                    icon="check-check"
                    disabled={streaming}
                    className="h-6 px-2 text-[11px]"
                    onClick={() => void handleExecuteAllComments()}
                  >
                    {isZhUi ? `批量执行 (${pendingComments.length})` : `Apply All (${pendingComments.length})`}
                  </Button>
                )}
              </div>
            </div>
            {commentsOpen && pendingComments.length > 0 && (
              <div className="border-t border-[var(--brand-ring)]/30 max-h-36 overflow-y-auto divide-y divide-[var(--border-default)]/70 bg-[var(--surface-card)]">
                {pendingComments.map(c => (
                  <div key={c.id} className="px-2 py-1.5 flex items-start gap-1.5 text-[11px]">
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1 text-[10px] text-[var(--ink-muted)]">
                        {c.line && onJumpToLine ? (
                          <button
                            type="button"
                            onClick={() => onJumpToLine(c.line!)}
                            className="font-studio-mono px-1 rounded bg-[var(--accent-soft)] text-[var(--accent-fg)] hover:underline cursor-pointer"
                          >
                            L{c.line}
                          </button>
                        ) : null}
                        {c.sectionTitle && <span className="font-medium truncate">{c.sectionTitle}</span>}
                        <span className="truncate opacity-75">· {c.excerpt.slice(0, 32)}</span>
                      </div>
                      <div className="text-[var(--ink-primary)] leading-snug break-words">{c.comment}</div>
                    </div>
                    {onDeleteReviewComment && (
                      <button
                        type="button"
                        aria-label={isZhUi ? '删除批注' : 'Delete comment'}
                        onClick={() => onDeleteReviewComment(c.id)}
                        className="h-5 w-5 rounded flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--status-danger-fg)] cursor-pointer shrink-0"
                      >
                        <Icon name="x" size={11} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Codex 式显式引用上下文芯片（文字选区引用 + 画布视觉框选截图引用） */}
        {quotedItems.length > 0 && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px] text-[var(--ink-muted)] px-0.5">
              <span className="inline-flex items-center gap-1 font-medium text-[var(--accent-fg)]">
                <Icon name="quote" size={11} />
                <span>
                  {isZhUi
                    ? `已引用上下文 (${quotedItems.length}) · 本轮提问将随同发给多模态 Agent`
                    : `Quoted context (${quotedItems.length}) · sent with your next prompt`}
                </span>
              </span>
              {onClearQuotes && (
                <button
                  type="button"
                  onClick={onClearQuotes}
                  className="hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  {isZhUi ? '清空' : 'Clear'}
                </button>
              )}
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto">
              {quotedItems.map(q => (
                <div
                  key={q.id}
                  className="flex items-start gap-2 p-1.5 rounded-[var(--radius-md)] border border-[var(--brand-ring)]/50 bg-[var(--accent-soft)]/35 text-[11px]"
                >
                  {q.imageDataUrl && (
                    <img
                      src={q.imageDataUrl}
                      alt={isZhUi ? '画布框选区域预览' : 'Canvas selection preview'}
                      className="w-14 h-10 object-cover object-top rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-white shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1 flex-wrap text-[10px]">
                      <span className="px-1 py-[0.5px] rounded bg-[var(--surface-card)] border border-[var(--border-default)] font-medium text-[var(--accent-fg)]">
                        {q.kind === 'region'
                          ? isZhUi
                            ? '画布框选'
                            : 'Canvas Box'
                          : isZhUi
                            ? '文字引用'
                            : 'Text Quote'}
                      </span>
                      {q.sectionTitle && (
                        <span className="font-medium text-[var(--ink-primary)] truncate max-w-[110px]">
                          {q.sectionTitle}
                        </span>
                      )}
                      {q.line && (
                        <button
                          type="button"
                          onClick={() => onJumpToLine?.(q.line!)}
                          className="font-studio-mono text-[var(--accent-fg)] hover:underline cursor-pointer"
                        >
                          L{q.line}
                          {q.endLine && q.endLine > q.line ? `-L${q.endLine}` : ''}
                        </button>
                      )}
                    </div>
                    <div className="text-[var(--ink-secondary)] truncate">{q.text.slice(0, 72)}</div>
                    {q.cssHint && (
                      <div className="text-[10px] font-studio-mono text-[var(--ink-muted)] truncate">
                        {q.cssHint.slice(0, 68)}
                      </div>
                    )}
                  </div>
                  {onRemoveQuote && (
                    <button
                      type="button"
                      aria-label={isZhUi ? '移除该条引用' : 'Remove quote'}
                      onClick={() => onRemoveQuote(q.id)}
                      className="h-5 w-5 rounded flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--status-danger-fg)] cursor-pointer shrink-0"
                    >
                      <Icon name="x" size={11} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {selectionCtx && (
          <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-[var(--radius-md)] bg-[var(--accent-soft)] border border-[var(--brand-ring)]/40 text-[11px] text-[var(--accent-fg)]">
            <span className="truncate">
              {isZhUi ? '已聚焦' : 'Focused'}
              {selectionCtx.sectionTitle ? (isZhUi ? `「${selectionCtx.sectionTitle}」` : ` "${selectionCtx.sectionTitle}"`) : ''}
              {selectionCtx.line ? ` L${selectionCtx.line}` : ''}：{selectionCtx.text.slice(0, 48)}
            </span>
            <button
              type="button"
              aria-label="移除聚焦内容"
              onClick={() => setSelectionCtx(null)}
              className="shrink-0 hover:opacity-75 cursor-pointer"
            >
              <Icon name="x" size={12} />
            </button>
          </div>
        )}

        <div className="flex items-end gap-1.5">
          <textarea
            aria-label={ec.ariaLabel}
            rows={2}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                void sendMessage(input)
              }
            }}
            placeholder={ec.inputPlaceholder}
            className="flex-1 min-h-[54px] max-h-32 px-2.5 py-2 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-subtle)] focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-[13px] leading-[1.5] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] resize-none outline-none transition-colors"
          />
          {streaming ? (
            <Button
              variant="danger"
              size="md"
              className="h-[54px] px-3 shrink-0"
              onClick={() => {
                if (activeBridgeTaskRef.current) {
                  void api.bridgeCancelTask(activeBridgeTaskRef.current).catch(() => {})
                }
                abortRef.current?.abort()
              }}
            >
              {ec.stop}
            </Button>
          ) : (
            <Button
              variant="primary"
              size="md"
              icon="sparkles"
              disabled={!input.trim()}
              className="h-[54px] px-3 shrink-0"
              onClick={() => void sendMessage(input)}
            >
              {ec.send}
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}
