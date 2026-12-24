// cvkit 内置原生常驻 AI Resume Agent 面板（Figma UI3 零投影扁平设计 + SSE 流式字流 + 12 工具实时直控画布 + Diff 对比 + 一键撤销回滚 + 免登录可用）
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { compactDiffLines, computeSimpleLineDiff } from '../../../../shared/cvmdPrompt'
import type {
  AgentMutation,
  AgentPageMetrics,
  AgentSelectionContext,
  AgentSseEvent,
  PublicAiInfo,
} from '../../../../shared/types'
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
}

interface AgentTurnView {
  id: string
  role: 'user' | 'assistant'
  content: string
  thinking?: string
  tools?: ToolStepView[]
  model?: string
  beforeCheckpoint?: AgentWorkspaceCheckpoint
  afterMd?: string
  mutationCount?: number
  reverted?: boolean
  followUps?: string[]
  error?: string
  requireLogin?: boolean
}

const STORAGE_PREFIX = 'cvkit_agent_chat_v1:'

function loadStoredTurns(key: string): AgentTurnView[] {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key)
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
  } catch {
    return []
  }
}

function saveStoredTurns(key: string, turns: AgentTurnView[]): void {
  try {
    // 仅持久化轻量文本与工具摘要，避免 checkpoint 大块快照占满 localStorage
    const compact = turns.slice(-20).map(t => ({
      id: t.id,
      role: t.role,
      content: t.content,
      model: t.model,
      tools: t.tools?.map(x => ({ ...x, status: x.status === 'running' ? 'done' : x.status })),
      mutationCount: t.mutationCount,
      reverted: t.reverted,
      followUps: t.followUps,
    }))
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(compact))
  } catch {
    // ignore quota errors
  }
}

/** 极简安全 Markdown 渲染（零 dangerouslySetInnerHTML：支持加粗、行内代码、标题与项目符号列表） */
function renderInlineNodes(text: string): ReactNode[] {
  const parts: ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let last = 0
  let k = 0
  for (const m of text.matchAll(re)) {
    const idx = m.index ?? 0
    if (idx > last) parts.push(text.slice(last, idx))
    const tok = m[0]
    if (tok.startsWith('**')) {
      parts.push(
        <strong key={`b_${k++}`} className="font-semibold text-[var(--ink-primary)]">
          {tok.slice(2, -2)}
        </strong>,
      )
    } else {
      parts.push(
        <code
          key={`c_${k++}`}
          className="px-1 py-[1px] rounded-[4px] bg-[var(--surface-hover)] font-studio-mono text-[11px] text-[var(--ink-primary)]"
        >
          {tok.slice(1, -1)}
        </code>,
      )
    }
    last = idx + tok.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}

function RichAgentText({ text }: { text: string }) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  return (
    <div className="space-y-1.5 text-[12.5px] leading-[1.65] text-[var(--ink-primary)] break-words">
      {lines.map((line, idx) => {
        const trimmed = line.trim()
        if (!trimmed) return <div key={idx} className="h-1" />
        if (/^#{1,3}\s+/.test(trimmed)) {
          return (
            <div key={idx} className="font-semibold text-[12.5px] text-[var(--ink-primary)] pt-1">
              {renderInlineNodes(trimmed.replace(/^#{1,3}\s+/, ''))}
            </div>
          )
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-0.5">
              <span className="mt-[7px] w-1 h-1 rounded-full bg-[var(--accent-fg)] shrink-0" />
              <span className="flex-1 min-w-0">{renderInlineNodes(trimmed.replace(/^[-*•]\s+/, ''))}</span>
            </div>
          )
        }
        if (/^\d+\.\s+/.test(trimmed)) {
          const num = trimmed.match(/^(\d+\.)\s+(.*)$/)
          if (num) {
            return (
              <div key={idx} className="flex items-start gap-1.5 pl-0.5">
                <span className="font-studio-mono text-[11px] font-semibold text-[var(--accent-fg)] shrink-0">
                  {num[1]}
                </span>
                <span className="flex-1 min-w-0">{renderInlineNodes(num[2])}</span>
              </div>
            )
          }
        }
        return <p key={idx}>{renderInlineNodes(trimmed)}</p>
      })}
    </div>
  )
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
        <span className="font-studio-mono text-[10.5px] flex items-center gap-1.5">
          {added > 0 && <span className="text-[var(--status-success-fg)]">+{added}</span>}
          {removed > 0 && <span className="text-[var(--status-danger-fg)]">-{removed}</span>}
        </span>
      </button>
      {open && (
        <div className="border-t border-[var(--border-default)] max-h-52 overflow-auto font-studio-mono text-[10.5px] leading-[1.55] bg-[var(--surface-canvas)]">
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
  pendingLaunch?: AgentLaunchPrompt | null
  onConsumedLaunch?: (id: number) => void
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
  pendingLaunch,
  onConsumedLaunch,
  onClose,
}: AiAgentPanelProps) {
  const { isAuthed, me, login, refreshMe } = useAuth()
  const { locale } = useI18n()

  const [turns, setTurns] = useState<AgentTurnView[]>(() => (resumeKey.startsWith('tpl:') ? [] : loadStoredTurns(resumeKey)))
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [jdOpen, setJdOpen] = useState(false)
  const [selectionCtx, setSelectionCtx] = useState<AgentSelectionContext | null>(null)
  const [publicAi, setPublicAi] = useState<PublicAiInfo | null>(null)
  const [selectedModel, setSelectedModel] = useState('')
  const [guestRemaining, setGuestRemaining] = useState<number | null>(null)
  const [expandedThinking, setExpandedThinking] = useState<Record<string, boolean>>({})

  const scrollRef = useRef<HTMLDivElement>(null)
  const stickToBottomRef = useRef(true)
  const loadedKeyRef = useRef(resumeKey)
  const abortRef = useRef<AbortController | null>(null)
  const handledLaunchRef = useRef<number>(0)

  // 最新工作区状态引用，确保发给 Agent 时始终是最新值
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
    // 从新建临时键 tpl:* 过渡到刚创建的真实 resumeId 时，无缝继承当前会话而不清空流式记录
    if (prevKey.startsWith('tpl:') && !resumeKey.startsWith('tpl:')) {
      return
    }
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

  const aiInfo = me?.ai ?? publicAi
  const models = aiInfo?.models ?? []
  const activeModel = selectedModel || aiInfo?.defaultModel || models[0]?.id || ''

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
        thinking: '',
        tools: [],
        beforeCheckpoint: checkpoint,
        afterMd: snap.md,
        mutationCount: 0,
      }

      const historyForApi: ChatTurn[] = [
        ...turns
          .filter(t => t.content.trim())
          .slice(-14)
          .map(t => ({ role: t.role, content: t.content })),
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
                patchAssistant(cur => ({ ...cur, thinking: (cur.thinking || '') + ev.text }))
                return
              }
              if (ev.type === 'delta') {
                patchAssistant(cur => ({ ...cur, content: cur.content + ev.text }))
                return
              }
              if (ev.type === 'tool_start') {
                patchAssistant(cur => ({
                  ...cur,
                  tools: [...(cur.tools ?? []), { id: ev.id, name: ev.name, label: ev.label, status: 'running' }],
                }))
                return
              }
              if (ev.type === 'mutation') {
                mutationCounter += 1
                if (ev.mutation.kind === 'md') latestMutatedMd = ev.mutation.md
                onApplyMutation(ev.mutation)
                patchAssistant(cur => ({
                  ...cur,
                  mutationCount: mutationCounter,
                  afterMd: latestMutatedMd,
                }))
                return
              }
              if (ev.type === 'tool_end') {
                patchAssistant(cur => ({
                  ...cur,
                  tools: (cur.tools ?? []).map(x =>
                    x.id === ev.id ? { ...x, status: ev.ok ? 'done' : 'error', summary: ev.summary } : x,
                  ),
                }))
                return
              }
              if (ev.type === 'done') {
                receivedTerminal = true
                if (ev.isGuest && typeof ev.guestRemaining === 'number') setGuestRemaining(ev.guestRemaining)
                patchAssistant(cur => ({
                  ...cur,
                  model: ev.model || cur.model,
                  mutationCount: ev.mutationCount,
                  afterMd: latestMutatedMd,
                  followUps: ev.followUps,
                }))
                if (isAuthed) void refreshMe()
                return
              }
              if (ev.type === 'error') {
                receivedTerminal = true
                patchAssistant(cur => ({
                  ...cur,
                  tools: (cur.tools ?? []).map(x =>
                    x.status === 'running' ? { ...x, status: 'error', summary: x.summary || '已中断' } : x,
                  ),
                  error: ev.message,
                }))
              }
            },
          },
        )
        if (!receivedTerminal && !ac.signal.aborted) {
          patchAssistant(cur => ({
            ...cur,
            tools: (cur.tools ?? []).map(x =>
              x.status === 'running' ? { ...x, status: 'error', summary: x.summary || '连接意外中断' } : x,
            ),
            error: cur.error || '与 AI 服务的连接意外中断，已保留此前完成的改动，可重新发送继续。',
          }))
        }
      } catch (e: unknown) {
        if ((e as { name?: string })?.name === 'AbortError') {
          patchAssistant(cur => ({
            ...cur,
            content: cur.content || '已停止本轮生成。',
          }))
        } else if (e instanceof ApiError && e.code === 'guest_quota_exceeded') {
          setGuestRemaining(0)
          patchAssistant(cur => ({
            ...cur,
            error: e.message,
            requireLogin: true,
          }))
        } else if (e instanceof ApiError && e.code === 'llm_not_configured') {
          patchAssistant(cur => ({
            ...cur,
            error: '站点暂未配置 AI 密钥（LLM_API_KEY），请联系管理员。',
          }))
        } else {
          patchAssistant(cur => ({
            ...cur,
            error: e instanceof Error ? e.message : String(e),
          }))
        }
      } finally {
        abortRef.current = null
        setStreaming(false)
      }
    },
    [activeModel, isAuthed, onApplyMutation, refreshMe, selectionCtx, streaming, turns],
  )

  // 响应外部一键唤起（ATS 面板 / 画布选中 / 填表卡片 / 落地页 / 旧简历导入整理）；流式进行中暂不丢弃，待完成后自动触发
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
    const items: Array<{ icon: 'sparkles' | 'check' | 'sliders' | 'layout-grid' | 'file-text' | 'wand'; label: string; prompt: string }> = []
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
    setTurns(prev => prev.map(t => (t.id === turn.id ? { ...t, reverted: true } : t)))
  }

  return (
    <section
      aria-label="AI 简历 Agent 工作台"
      className="h-full flex flex-col bg-[var(--surface-card)] border-l border-[var(--border-default)] text-[var(--ink-primary)]"
    >
      {/* 顶栏：身份标识 + 模型切换 + 新对话 + 关闭 */}
      <div className="px-3 py-2 border-b border-[var(--border-default)] shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-fg)] shrink-0" />
            <h2 className="text-[12.5px] font-semibold truncate">AI 简历 Agent</h2>
            <Badge tone="accent" className="font-studio-mono text-[10px]">
              12 工具直控
            </Badge>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {turns.length > 0 && (
              <IconButton
                icon="refresh"
                label="开启新对话"
                size="sm"
                disabled={streaming}
                onClick={() => setTurns([])}
              />
            )}
            {onClose && <IconButton icon="x" label="收起 AI Agent" size="sm" onClick={onClose} />}
          </div>
        </div>

        {/* 模型与额度条 */}
        <div className="flex items-center justify-between gap-2">
          {models.length > 1 ? (
            <div className="flex items-center gap-0.5 p-0.5 rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border-default)]">
              {models.map(m => {
                const active = activeModel === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedModel(m.id)}
                    className={`h-6 px-2 rounded-[4px] text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[var(--surface-card)] text-[var(--accent-fg)] border border-[var(--brand-ring)]'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {m.label}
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

        {/* 实时工作区感知状态条（证明 Agent 真正看见模板/页数/ATS/JD） */}
        <div className="flex flex-wrap items-center gap-1 text-[10.5px]">
          <span className="px-1.5 py-0.5 rounded-[4px] bg-[var(--surface-subtle)] border border-[var(--border-default)] text-[var(--ink-secondary)] truncate max-w-[120px]">
            {templateName}
          </span>
          {pageMetrics && (
            <span
              className={`px-1.5 py-0.5 rounded-[4px] border font-studio-mono ${
                targetPages && !pageMetrics.fits
                  ? 'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger-fg)]'
                  : 'bg-[var(--surface-subtle)] border-[var(--border-default)] text-[var(--ink-secondary)]'
              }`}
            >
              {pageMetrics.pageCount}页{targetPages && !pageMetrics.fits ? ` +${pageMetrics.overflowPx}px` : ''}
            </span>
          )}
          <span className="px-1.5 py-0.5 rounded-[4px] bg-[var(--surface-subtle)] border border-[var(--border-default)] font-studio-mono text-[var(--ink-secondary)]">
            ATS {atsBaseline.score}
          </span>
          <button
            type="button"
            onClick={() => setJdOpen(v => !v)}
            className={`ml-auto px-1.5 py-0.5 rounded-[4px] border cursor-pointer transition-colors ${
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
              className="text-[11.5px]"
              placeholder="粘贴目标岗位 JD，Agent 改稿与右侧 ATS 体检将自动同步使用这份 JD…"
              value={targetJd}
              onChange={e => onTargetJdChange(e.target.value)}
            />
            {targetJd.trim() && (
              <div className="flex items-center justify-between text-[10.5px] text-[var(--ink-muted)]">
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

      {/* 对话与实时工具执行流 */}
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
              <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--ink-primary)]">
                <Icon name="sparkles" size={14} className="text-[var(--accent-fg)]" />
                <span>直接说目标，我会动手改好画布</span>
              </div>
              <p className="text-[11.5px] leading-relaxed text-[var(--ink-secondary)]">
                我能直接读写当前 CVMD 1.0 简历、切换 160 套模板、精调字号/页边距控页、调整头像边框与水印、执行 ATS 体检，并支持每一轮修改一键撤销。
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] px-0.5">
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
                  <Icon name={m.icon} size={13.5} className="text-[var(--accent-fg)] shrink-0" />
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
                  <div className="max-w-[88%] rounded-[var(--radius-lg)] px-3 py-2 bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12.5px] leading-[1.55] whitespace-pre-wrap break-words">
                    {turn.content}
                  </div>
                </div>
              )
            }

            const isLatest = idx === turns.length - 1
            const thinkingOpen = Boolean(expandedThinking[turn.id])

            return (
              <div key={turn.id} className="space-y-2">
                {/* 思考过程折叠条 */}
                {turn.thinking && (
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setExpandedThinking(prev => ({ ...prev, [turn.id]: !prev[turn.id] }))}
                      className="w-full h-6 px-2 flex items-center justify-between text-[10.5px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                    >
                      <span className="flex items-center gap-1">
                        <Icon name={thinkingOpen ? 'chevron-down' : 'chevron-right'} size={11} />
                        <span>深度思考过程</span>
                      </span>
                      <span className="font-studio-mono">{turn.thinking.length} 字</span>
                    </button>
                    {thinkingOpen && (
                      <div className="px-2.5 py-1.5 border-t border-[var(--border-default)] text-[11px] leading-relaxed text-[var(--ink-muted)] whitespace-pre-wrap max-h-36 overflow-auto">
                        {turn.thinking}
                      </div>
                    )}
                  </div>
                )}

                {/* 实时工具执行轨迹卡片 */}
                {turn.tools && turn.tools.length > 0 && (
                  <div className="space-y-1">
                    {turn.tools.map(step => (
                      <div
                        key={step.id}
                        className="px-2.5 py-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/70 flex items-start gap-2 text-[11.5px]"
                      >
                        <span
                          className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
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
                            <div className="text-[11px] text-[var(--ink-secondary)] leading-snug mt-0.5">
                              {step.summary}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 主文本回复 */}
                {(turn.content || (streaming && isLatest && !turn.error)) && (
                  <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/40 px-3 py-2.5">
                    {turn.content ? (
                      <RichAgentText text={turn.content} />
                    ) : (
                      <div className="flex items-center gap-1.5 text-[11.5px] text-[var(--ink-muted)]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-fg)] animate-pulse" />
                        <span>Agent 正在分析工作区并执行操作…</span>
                      </div>
                    )}
                  </div>
                )}

                {/* 改写 Diff 对比 + 一键撤销回滚 */}
                {turn.mutationCount && turn.mutationCount > 0 && turn.beforeCheckpoint && (
                  <div className="space-y-1.5">
                    {turn.afterMd !== undefined && turn.afterMd !== turn.beforeCheckpoint.md && (
                      <TurnDiffBox before={turn.beforeCheckpoint.md} after={turn.afterMd} />
                    )}
                    <div className="flex items-center justify-between gap-2 px-1">
                      <span className="text-[10.5px] text-[var(--ink-muted)]">
                        {turn.reverted ? '已撤销本轮改动' : `已实时应用 ${turn.mutationCount} 项改动至画布`}
                      </span>
                      {!turn.reverted && (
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
                  <div className="flex flex-wrap gap-1 pt-0.5">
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
              已聚焦{selectionCtx.line ? ` L${selectionCtx.line}` : ''}：{selectionCtx.text.slice(0, 48)}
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
            className="flex-1 min-h-[54px] max-h-32 px-2.5 py-2 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-subtle)] focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-[12.5px] leading-[1.5] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] resize-none outline-none transition-colors"
          />
          {streaming ? (
            <Button
              variant="danger"
              size="md"
              className="h-[54px] px-3 shrink-0"
              onClick={() => abortRef.current?.abort()}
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
