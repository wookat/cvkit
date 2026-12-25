// cvkit 内置原生 AI Resume Agent 工作台（三合一右侧工作坞 + 浮动宽屏双态 + 有序流式时间线 + GFM/CVMD 渲染 + 行号定位 + 持久化 Diff/撤销）
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { resolveBrandOrigin } from '../../../../shared/brand'
import { compactDiffLines, computeSimpleLineDiff } from '../../../../shared/cvmdPrompt'
import type {
  AgentMutation,
  AgentPageMetrics,
  AgentSelectionContext,
  AgentSseEvent,
  BridgeDevice,
  PublicAiInfo,
} from '../../../../shared/types'
import RichMarkdown from '../../components/RichMarkdown'
import { api, ApiError, type ChatTurn } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { Alert, Badge, Button, Icon, IconButton, Textarea } from '../../design-system'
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
          <span>查看改写对比</span>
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
                  ⋯ 省略 {r.skipped} 行未改动内容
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
              ? `正在执行（${group.tools.filter(t => t.status !== 'running').length}/${group.tools.length}）`
              : errCount > 0
                ? `已完成 ${group.tools.length} 步操作（${errCount} 步异常）`
                : `已完成 ${group.tools.length} 步操作`}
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
  onApplyMutation: (mutation: AgentMutation) => void
  onRestoreCheckpoint: (cp: AgentWorkspaceCheckpoint) => void
  onJumpToLine?: (line: number) => void
  pendingLaunch?: AgentLaunchPrompt | null
  onConsumedLaunch?: (id: number) => void
  embedded?: boolean
  isPopout?: boolean
  onTogglePopout?: () => void
  onClose?: () => void
}

export default function AiAgentPanel({
  resumeKey,
  resumeId,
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
  onApplyMutation,
  onRestoreCheckpoint,
  onJumpToLine,
  pendingLaunch,
  onConsumedLaunch,
  embedded = false,
  isPopout = false,
  onTogglePopout,
  onClose,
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
  const [guestRemaining, setGuestRemaining] = useState<number | null>(null)
  const [thinkingOverrides, setThinkingOverrides] = useState<Record<string, boolean>>({})
  const [toolGroupOverrides, setToolGroupOverrides] = useState<Record<string, boolean>>({})
  const [copiedTurnId, setCopiedTurnId] = useState<string | null>(null)
  const [engine, setEngine] = useState<'cloud' | 'local'>('cloud')
  const [bridgeDevices, setBridgeDevices] = useState<BridgeDevice[]>([])
  const [selectedBridgeId, setSelectedBridgeId] = useState('')
  const [bridgeCopied, setBridgeCopied] = useState(false)
  const [promptCopied, setPromptCopied] = useState(false)
  const activeBridgeTaskRef = useRef<string | null>(null)
  const onApplyMutationRef = useRef(onApplyMutation)
  onApplyMutationRef.current = onApplyMutation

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
  const bridgeQuickCmd = isWin
    ? `irm "${origin}/skills/cvkit/cvkit-bridge.mjs" -OutFile cvkit-bridge.mjs; node cvkit-bridge.mjs --token cvk_你的令牌 --runner claude`
    : `curl -fsSL "${origin}/skills/cvkit/cvkit-bridge.mjs" -o cvkit-bridge.mjs && node cvkit-bridge.mjs --token cvk_你的令牌 --runner claude`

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
    async (rawText: string, overrideSelection?: AgentSelectionContext | null, overrideJd?: string) => {
      const text = rawText.trim()
      if (!text || streaming) return

      const snap = liveRef.current
      const effectiveJd = overrideJd !== undefined ? overrideJd : snap.targetJd
      const effectiveSel = overrideSelection !== undefined ? overrideSelection : selectionCtx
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

      const patchAssistant = (updater: (cur: AgentTurnView) => AgentTurnView) => {
        setTurns(prev => prev.map(t => (t.id === assistantId ? updater(t) : t)))
      }

      try {
        if (engine === 'local') {
          if (!isAuthed) {
            patchAssistant(cur => ({
              ...cur,
              error: '调用本机 Agent 桥接需要先登录 Zalize 账号并将简历同步上云。',
              requireLogin: true,
            }))
            return
          }
          if (!snap.resumeId) {
            patchAssistant(cur => ({
              ...cur,
              error: '当前是本地未同步草稿，请先点击顶栏「··· → 同步到云端」，本地 Agent 才能通过 MCP 实时修改你的画布。',
            }))
            return
          }
          if (!activeBridgeDevice) {
            patchAssistant(cur => ({
              ...cur,
              error: '当前没有检测到在线的本地 Agent 桥接设备，请先在终端运行 cvkit-bridge 启动命令，或切换回「云端 Agent」。',
            }))
            return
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
          return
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
              hasPhoto: snap.hasPhoto,
              resumeId: snap.resumeId,
              masterId: snap.masterId,
              pageMetrics: snap.pageMetrics,
              selection: effectiveSel,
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
      icon: 'sparkles' | 'check' | 'sliders' | 'layout-grid' | 'file-text' | 'wand'
      label: string
      prompt: string
    }> = []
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
        icon: 'layout-grid',
        label: '为我的方向推荐并换一套高级皮肤',
        prompt: '请分析我这份简历的岗位方向，从 160 套模板库中挑一套最专业清爽的旗舰皮肤帮我一键切换，并顺手把主题色和版式微调到最佳状态。',
      },
      {
        icon: 'file-text',
        label: '整份翻译为专业英文简历 + US Letter',
        prompt: '请把这份简历完整翻译为地道专业的英文简历（保持 CVMD 1.0 排版结构），并自动把纸张切换为 US Letter。',
      },
      {
        icon: 'wand',
        label: '从零开始：先问我背景，帮我写整份简历',
        prompt: '我想重新做一份高分简历，请你像专业求职顾问一样先问我 3 个最关键的背景问题，收集完信息后直接帮我生成完整 CVMD 1.0 简历。',
      },
    )
    return items.slice(0, 4)
  }, [atsBaseline.jdMatch?.percent, pageMetrics, targetJd, targetPages])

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
      aria-label="AI 简历 Agent 工作台"
      className={`h-full flex flex-col bg-[var(--surface-card)] text-[var(--ink-primary)] ${
        embedded || isPopout ? '' : 'border-l border-[var(--border-default)]'
      }`}
    >
      {/* 顶栏：身份 / 宽屏弹出 / 新对话 + 模型与额度 + 实时工作区感知 */}
      <div className="px-3 py-2 border-b border-[var(--border-default)] shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-fg)] shrink-0" />
            <h2 className="text-[13px] font-semibold truncate">AI 简历 Agent</h2>
            <Badge tone="accent" className="font-studio-mono text-[11px]">
              直控画布
            </Badge>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {onTogglePopout && (
              <IconButton
                icon={isPopout ? 'minimize' : 'maximize'}
                label={isPopout ? '停靠回右侧栏' : '浮动宽屏查看表格与 Diff'}
                size="sm"
                onClick={onTogglePopout}
              />
            )}
            {turns.length > 0 && (
              <IconButton
                icon="refresh"
                label="开启新对话"
                size="sm"
                disabled={streaming}
                onClick={() => setTurns([])}
              />
            )}
            {onClose && <IconButton icon="x" label="关闭 AI Agent" size="sm" onClick={onClose} />}
          </div>
        </div>

        {/* 执行引擎切换：云端免安装 DeepSeek vs 本机 Agent Bridge */}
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
            <span>云端 Agent</span>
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
            <span>本地 Agent</span>
            {bridgeDevices.length > 0 && (
              <span
                className="w-1.5 h-1.5 rounded-full bg-[var(--status-success-fg)] shrink-0"
                title={`${bridgeDevices.length} 台本机设备在线`}
              />
            )}
          </button>
        </div>

        {/* 本地 Agent 在线状态或引导条 / 云端模型与额度条 */}
        {engine === 'local' ? (
          <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/70 p-2 space-y-1.5 text-[11px]">
            {activeBridgeDevice ? (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <span className="w-2 h-2 rounded-full bg-[var(--status-success-fg)] shrink-0" />
                  {bridgeDevices.length > 1 ? (
                    <select
                      aria-label="选择本机桥接设备"
                      value={activeBridgeDevice.id}
                      onChange={e => setSelectedBridgeId(e.target.value)}
                      className="h-6 max-w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface-card)] px-1.5 text-[11px] font-medium text-[var(--ink-primary)] outline-none"
                    >
                      {bridgeDevices.map(d => (
                        <option key={d.id} value={d.id}>
                          {d.deviceName} · {d.runner}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="font-medium text-[var(--ink-primary)] truncate">
                      {activeBridgeDevice.deviceName} · {activeBridgeDevice.runner}
                    </span>
                  )}
                </div>
                <Badge tone={activeBridgeDevice.mode === 'workspace-ro' ? 'warning' : 'success'}>
                  {activeBridgeDevice.mode === 'workspace-ro' ? '只读目录' : 'MCP 沙箱'}
                </Badge>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="text-[var(--ink-secondary)] leading-snug">
                  在终端运行 1 行命令即可从网页直接指挥本机 Claude Code / Codex 读本地代码写简历：
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard
                        ?.writeText(bridgeQuickCmd)
                        .then(() => {
                          setBridgeCopied(true)
                          setTimeout(() => setBridgeCopied(false), 1800)
                        })
                        .catch(() => {})
                    }}
                    className="h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] text-[var(--ink-primary)] font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Icon name={bridgeCopied ? 'check' : 'terminal'} size={12} />
                    <span>{bridgeCopied ? '已复制启动命令' : '复制启动命令'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const promptCtx = [
                        `请用 cvkit MCP 编辑我的简历：`,
                        resumeId ? `- resumeId: ${resumeId}` : `- 当前模板: ${templateId}（本地草稿，建议先同步云端）`,
                        targetJd.trim() ? `- 目标 JD:\n${targetJd.slice(0, 800)}` : '',
                        input.trim() ? `- 我的指令: ${input.trim()}` : '- 我的指令: 请读取我本地项目仓库并提炼量化经历写入简历',
                      ]
                        .filter(Boolean)
                        .join('\n')
                      void navigator.clipboard
                        ?.writeText(promptCtx)
                        .then(() => {
                          setPromptCopied(true)
                          setTimeout(() => setPromptCopied(false), 1800)
                        })
                        .catch(() => {})
                    }}
                    className="h-6 px-2 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] text-[var(--accent-fg)] font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Icon name={promptCopied ? 'check' : 'copy'} size={12} />
                    <span>{promptCopied ? '已复制提示词' : '零安装复制提示词'}</span>
                  </button>
                  <a
                    href="/account#agent"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--accent-fg)] hover:underline ml-auto"
                  >
                    获取令牌 →
                  </a>
                </div>
              </div>
            )}
          </div>
        ) : (
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          {models.length > 1 ? (
            <div className="flex items-center gap-0.5 p-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border border-[var(--border-default)] max-w-full">
              {models.map(m => {
                const lockedForGuest = !isAuthed && m.id !== defaultModelId
                const active = activeModel === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    title={lockedForGuest ? '登录 Zalize 账号后可切换旗舰 Pro 模型' : m.label}
                    onClick={() => {
                      if (lockedForGuest) {
                        login()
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
                    <span>{m.label}</span>
                  </button>
                )
              })}
            </div>
          ) : (
            <span className="text-[11px] text-[var(--ink-muted)] truncate">
              {aiInfo?.configured ? `${aiInfo.provider} 引擎` : 'AI 引擎'}
            </span>
          )}

          {isAuthed && me ? (
            <Badge tone={me.isPro ? 'accent' : 'neutral'} className="shrink-0">
              {me.isPro ? 'Pro 无限次' : `余 ${me.aiCredits} 次`}
            </Badge>
          ) : (
            <button
              type="button"
              onClick={() => login()}
              className="text-[11px] font-medium text-[var(--accent-fg)] hover:underline cursor-pointer shrink-0"
              title="未登录每日免费体验 5 次，登录立领 10 次"
            >
              {guestRemaining !== null ? `免登录余 ${guestRemaining}/5 次` : '免登录免费用 · 登录领 10 次'}
            </button>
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
              {pageMetrics.pageCount}页{targetPages && !pageMetrics.fits ? ` +${pageMetrics.overflowPx}px` : ''}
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
            {targetJd.trim() ? '已关联 JD ▾' : '+ 粘贴目标 JD'}
          </button>
        </div>

        {jdOpen && (
          <div className="pt-1 space-y-1">
            <Textarea
              aria-label="目标岗位 JD（与 ATS 体检联动）"
              rows={3}
              className="text-[12px]"
              placeholder="粘贴目标岗位 JD，Agent 改稿与 ATS 体检将自动同步使用这份 JD…"
              value={targetJd}
              onChange={e => onTargetJdChange(e.target.value)}
            />
            {targetJd.trim() && (
              <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                <span>
                  当前关键词命中 <strong className="text-[var(--accent-fg)]">{atsBaseline.jdMatch?.percent ?? 0}%</strong>
                  {atsBaseline.jdMatch?.missing.length ? ` · 缺 ${atsBaseline.jdMatch.missing.length} 词` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => onTargetJdChange('')}
                  className="text-[var(--status-danger-fg)] hover:underline cursor-pointer"
                >
                  清空 JD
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
            <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/60 p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-primary)]">
                <Icon name="sparkles" size={14} className="text-[var(--accent-fg)]" />
                <span>直接说目标，我会动手改好画布</span>
              </div>
              <p className="text-[12px] leading-relaxed text-[var(--ink-secondary)]">
                支持直接改写 CVMD 1.0 简历、切换 160 套模板、精调字号/页边距控页、调整头像边框与水印、执行 ATS 体检，并支持每轮修改 Diff 对比与一键撤销。
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] px-0.5">
                快捷任务
              </div>
              {quickMissions.map(m => (
                <button
                  key={m.label}
                  type="button"
                  disabled={streaming}
                  onClick={() => void sendMessage(m.prompt)}
                  className="w-full text-left px-2.5 py-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:bg-[var(--accent-soft)]/50 transition-colors cursor-pointer flex items-center gap-2"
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
                            <span>{seg.done ? '已完成思考' : '正在深度思考…'}</span>
                          </span>
                          <span className="font-studio-mono tabular-nums">{seg.text.length} 字</span>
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
                      className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/40 px-3 py-2.5"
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
                      <span>{copiedTurnId === turn.id ? '已复制全文' : '复制回复'}</span>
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
                          ? '已撤销本轮改动'
                          : turn.superseded
                            ? '已被更早撤销覆盖'
                            : `已实时应用 ${turn.mutationCount} 项改动至画布`}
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
                          撤销本轮改动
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
                        <Button variant="primary" size="sm" onClick={() => login()}>
                          登录 Zalize 账号领 10 次免费额度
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
                        className="px-2 py-1 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:text-[var(--accent-fg)] text-[11px] text-[var(--ink-secondary)] cursor-pointer transition-colors text-left"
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

      {/* 底部输入坞：选中焦点芯片 + 输入框 + 发送/停止 */}
      <div className="p-2.5 border-t border-[var(--border-default)] bg-[var(--surface-card)] shrink-0 space-y-2">
        {selectionCtx && (
          <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-[var(--radius-md)] bg-[var(--accent-soft)] border border-[var(--brand-ring)]/40 text-[11px] text-[var(--accent-fg)]">
            <span className="truncate">
              已聚焦{selectionCtx.sectionTitle ? `「${selectionCtx.sectionTitle}」` : ''}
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
            aria-label="向 AI 简历 Agent 下达指令"
            rows={2}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                void sendMessage(input)
              }
            }}
            placeholder={
              locale === 'en'
                ? 'Tell the Agent what to edit, style, tailor, or check… (Enter to send)'
                : '直接吩咐：如「帮我量化字节实习、字号压回 1 页、换套极简皮肤」…'
            }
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
              停止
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
              执行
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}
