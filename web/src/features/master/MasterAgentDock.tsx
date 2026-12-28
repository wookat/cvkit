// 大简历工作台右侧双引擎 Agent 工作坞（云端流式 Agent + 本地 Bridge Agent，支持云端 D1 实时刷新与本地/访客 localStore 同步）
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { detectRegionProfile, readEdgeGeoCountry } from '../../../../shared/localeRegion'
import { redactHeaderForAi } from '../../../../shared/masterProfile'
import type {
  BridgeDevice,
  BridgeTaskEvent,
  ItemVariant,
  MasterAgentMutation,
  MasterDerivedResumeRef,
  MasterItem,
  MasterSnapshotPayload,
  MasterSummary,
} from '../../../../shared/types'
import { ByokSettingsDialog } from '../../components/ByokSettingsCard'
import { useFeedback } from '../../components/Feedback'
import { api, type ChatTurn } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useByokConfig } from '../../core/byok'
import { useI18n } from '../../core/i18n'
import { navigate } from '../../core/router'
import { Badge, Button, Icon, IconButton, Select, Tabs, Textarea } from '../../design-system'
import {
  buildTerminalSetupCmd,
  copyTextReliable,
  detectDefaultShell,
  ensureAutoMcpToken,
} from '../account/agentOneClick'

interface ToolStepView {
  id: string
  name: string
  label: string
  status: 'running' | 'ok' | 'error'
  summary?: string
}

interface CreatedResumeCard {
  id: string
  title: string
  editorUrl?: string
  liveWatchUrl?: string
}

interface DockMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  thinking?: string
  tools?: ToolStepView[]
  createdResumes?: CreatedResumeCard[]
  followUps?: string[]
  error?: string
}

const STARTER_CHIPS_ZH = [
  '我刚做完一个核心项目，先用口语讲给你，帮我整理进大简历母库',
  '帮我把最核心的项目派生出「架构/高并发」与「一页精简」两个岗位分支',
  '贴一段目标岗位 JD，帮我挑合适模板一键生成一页定制简历',
  '按修改时间线总结我最近在大简历中沉淀的经历与成长',
] as const

const STARTER_CHIPS_EN = [
  'I just finished a major project — let me describe it in plain notes and structure it into my Master CV',
  'Branch my strongest project into a "Technical Depth" version and a "1-Page Executive" version',
  'Paste a target job description, pick the right regional template, and tailor a 1-page resume',
  'Summarize my recent career milestones and updates from my Master CV timeline',
] as const

const STARTER_CHIPS_JA = [
  '直近のプロジェクトを口語メモから整理してマスター経歴に追加してほしい',
  '主力プロジェクトを「技術深掘り版」と「1ページ要約版」の2ブランチに分岐してほしい',
  '求人票（JD）に合わせて最適なテンプレートを選び、職務経歴書を1クリック生成してほしい',
  '更新タイムラインから最近の経歴・実績の成長を要約してほしい',
] as const

function storageKey(masterId: string): string {
  return `cvkit_master_agent_v1:${masterId}`
}

function loadMessages(masterId: string): DockMessage[] {
  if (!masterId) return []
  try {
    const raw = localStorage.getItem(storageKey(masterId))
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? (parsed as DockMessage[]).slice(-24) : []
  } catch {
    return []
  }
}

function persistMessages(masterId: string, msgs: DockMessage[]): void {
  if (!masterId) return
  try {
    localStorage.setItem(storageKey(masterId), JSON.stringify(msgs.slice(-24)))
  } catch {
    // ignore quota errors
  }
}

export interface MasterAgentDockProps {
  masterId: string
  master: MasterSummary | null
  items: MasterItem[]
  variants: Record<string, ItemVariant[]>
  derivedResumes: MasterDerivedResumeRef[]
  isLocalMaster: boolean
  onApplyLocalMutation: (
    mutation: MasterAgentMutation,
    idMaps: { itemIds: Map<string, string>; variantIds: Map<string, string> },
  ) => CreatedResumeCard | null
  onRefreshCloud: () => void | Promise<void>
  onOpenResume: (resumeId: string) => void
  onClose: () => void
  headerExtra?: React.ReactNode
}

export default function MasterAgentDock({
  masterId,
  master,
  items,
  variants,
  derivedResumes,
  isLocalMaster,
  onApplyLocalMutation,
  onRefreshCloud,
  onOpenResume,
  onClose,
  headerExtra,
}: MasterAgentDockProps) {
  const { isAuthed } = useAuth()
  const { locale } = useI18n()
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const regionProfile = useMemo(
    () => detectRegionProfile(typeof navigator !== 'undefined' ? navigator.language : '', locale, readEdgeGeoCountry()),
    [locale],
  )
  const starterChips = locale === 'ja' ? STARTER_CHIPS_JA : isEn ? STARTER_CHIPS_EN : STARTER_CHIPS_ZH
  const { toast } = useFeedback()
  const { config: byokCfg, active: byokActive } = useByokConfig()
  const [byokOpen, setByokOpen] = useState(false)
  const [copyingBridgeCmd, setCopyingBridgeCmd] = useState(false)
  const [shell] = useState(() => detectDefaultShell())
  const [engine, setEngine] = useState<'cloud' | 'local'>('cloud')

  // ---- 云端流式 Agent 状态 ----
  const [messages, setMessages] = useState<DockMessage[]>(() => loadMessages(masterId))
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [expandedThinking, setExpandedThinking] = useState<Record<string, boolean>>({})
  const abortRef = useRef<AbortController | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  // ---- 本地 Bridge Agent 状态 ----
  const [devices, setDevices] = useState<BridgeDevice[]>([])
  const [devicesLoading, setDevicesLoading] = useState(false)
  const [selectedBridgeId, setSelectedBridgeId] = useState('')
  const [bridgePrompt, setBridgePrompt] = useState('')
  const [bridgeTaskId, setBridgeTaskId] = useState<string | null>(null)
  const [bridgeStatus, setBridgeStatus] = useState<string>('')
  const [bridgeEvents, setBridgeEvents] = useState<BridgeTaskEvent[]>([])
  const [bridgeResult, setBridgeResult] = useState('')
  const [bridgeError, setBridgeError] = useState('')
  const bridgePollAbortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setStreaming(false)
    setMessages(loadMessages(masterId))
  }, [masterId])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
      bridgePollAbortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (!scrollRef.current) return
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages, streaming])

  const loadBridgeDevices = useCallback(async () => {
    if (!isAuthed || isLocalMaster) {
      setDevices([])
      return
    }
    setDevicesLoading(true)
    try {
      const list = await api.bridgeDevices()
      const online = list.filter(d => d.online)
      setDevices(online)
      setSelectedBridgeId(prev => (prev && online.some(d => d.id === prev) ? prev : online[0]?.id ?? ''))
    } catch {
      setDevices([])
    } finally {
      setDevicesLoading(false)
    }
  }, [isAuthed, isLocalMaster])

  useEffect(() => {
    if (engine === 'local') {
      void loadBridgeDevices()
    }
  }, [engine, loadBridgeDevices])

  const buildSnapshot = useCallback((): MasterSnapshotPayload => {
    return {
      name: master?.name || '我的大简历',
      defaultTemplateId: master?.defaultTemplateId || 'plain',
      headerMd: redactHeaderForAi(master?.headerMd || ''),
      defaultPaperOptsJson: master?.defaultPaperOptsJson || '{}',
      items: items.map(it => ({
        id: it.id,
        section: it.section,
        title: it.title,
        period: it.period || '',
        unified: Boolean(it.unified),
        sort: it.sort ?? 0,
        variants: (variants[it.id] ?? []).map(v => ({
          id: v.id,
          label: v.label,
          kind: v.kind || 'branch',
          contentMd: v.contentMd,
        })),
      })),
    }
  }, [master, items, variants])

  const sendCloudMessage = async (promptOverride?: string) => {
    const text = (promptOverride ?? input).trim()
    if (!text || streaming) return
    if (!promptOverride) setInput('')

    const userMsg: DockMessage = { id: `u_${Date.now()}`, role: 'user', content: text }
    const assistantId = `a_${Date.now() + 1}`
    const assistantMsg: DockMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      thinking: '',
      tools: [],
      createdResumes: [],
    }
    const nextHistory = [...messages, userMsg, assistantMsg]
    setMessages(nextHistory)
    setStreaming(true)

    const ac = new AbortController()
    abortRef.current = ac
    const idMaps = { itemIds: new Map<string, string>(), variantIds: new Map<string, string>() }

    const chatTurns: ChatTurn[] = [...messages, userMsg]
      .filter(m => m.content.trim())
      .slice(-16)
      .map(m => ({ role: m.role, content: m.content }))

    const patchAssistant = (updater: (cur: DockMessage) => DockMessage) => {
      setMessages(prev => {
        const updated = prev.map(m => (m.id === assistantId ? updater(m) : m))
        persistMessages(masterId, updated)
        return updated
      })
    }

    try {
      await api.streamMasterAgent(
        {
          messages: chatTurns,
          masterId: masterId || undefined,
          ...(isLocalMaster ? { snapshot: buildSnapshot() } : {}),
          locale,
          regionCode: regionProfile.code,
        },
        {
          signal: ac.signal,
          onEvent: ev => {
            if (ev.type === 'thinking') {
              patchAssistant(m => ({ ...m, thinking: (m.thinking ?? '') + ev.text }))
            } else if (ev.type === 'delta') {
              patchAssistant(m => ({ ...m, content: m.content + ev.text }))
            } else if (ev.type === 'tool_start') {
              patchAssistant(m => ({
                ...m,
                tools: [...(m.tools ?? []), { id: ev.id, name: ev.name, label: ev.label, status: 'running' }],
              }))
            } else if (ev.type === 'tool_end') {
              patchAssistant(m => ({
                ...m,
                tools: (m.tools ?? []).map(t =>
                  t.id === ev.id ? { ...t, status: ev.ok ? 'ok' : 'error', summary: ev.summary } : t,
                ),
              }))
            } else if (ev.type === 'master_mutation') {
              const mut = ev.mutation
              if (mut.kind === 'refresh_cloud') {
                void onRefreshCloud()
                if (mut.resumeCreated) {
                  const created = mut.resumeCreated
                  patchAssistant(m => ({
                    ...m,
                    createdResumes: [...(m.createdResumes ?? []), created],
                  }))
                }
              } else {
                const localCard = onApplyLocalMutation(mut, idMaps)
                if (localCard) {
                  patchAssistant(m => ({
                    ...m,
                    createdResumes: [...(m.createdResumes ?? []), localCard],
                  }))
                }
              }
            } else if (ev.type === 'done') {
              if (ev.followUps?.length) {
                patchAssistant(m => ({ ...m, followUps: ev.followUps }))
              }
            } else if (ev.type === 'error') {
              patchAssistant(m => ({ ...m, error: ev.message }))
            }
          },
        },
      )
    } catch (e: unknown) {
      if ((e as { name?: string })?.name !== 'AbortError') {
        const msg = e instanceof Error ? e.message : String(e)
        patchAssistant(m => ({ ...m, error: msg }))
      }
    } finally {
      const wasAborted = ac.signal.aborted
      abortRef.current = null
      setStreaming(false)
      if (!wasAborted) {
        setMessages(prev => {
          const cleaned = prev.map(m =>
            m.id === assistantId && !m.content.trim() && !(m.tools && m.tools.length) && !m.error
              ? { ...m, error: '连接已中断或未收到回复，请重新发送。' }
              : m,
          )
          persistMessages(masterId, cleaned)
          return cleaned
        })
      }
    }
  }

  const dispatchBridgeTask = async () => {
    const prompt = bridgePrompt.trim()
    if (!prompt || !selectedBridgeId || isLocalMaster || !isAuthed) return
    bridgePollAbortRef.current?.abort()
    setBridgeError('')
    setBridgeResult('')
    setBridgeEvents([])
    setBridgeStatus('queued')
    try {
      const created = await api.bridgeCreateTask({
        prompt,
        bridgeId: selectedBridgeId,
        context: {
          targetKind: 'master',
          masterId,
          masterName: master?.name || '我的大简历',
          templateId: master?.defaultTemplateId || 'plain',
        },
      })
      setBridgeTaskId(created.taskId)
      setBridgePrompt('')

      const pollAc = new AbortController()
      bridgePollAbortRef.current = pollAc
      let afterId = 0

      while (!pollAc.signal.aborted) {
        const view = await api.bridgeGetTask(created.taskId, afterId, pollAc.signal)
        setBridgeStatus(view.status)
        if (view.events.length > 0) {
          afterId = view.events[view.events.length - 1].id
          setBridgeEvents(prev => [...prev, ...view.events])
        }
        if (view.status === 'done') {
          setBridgeResult(view.resultMd || '本地 Agent 已完成大简历更新。')
          await onRefreshCloud()
          toast('本地 Agent 已完成大简历更新并刷新', 'success')
          break
        }
        if (view.status === 'error' || view.status === 'cancelled' || view.status === 'expired') {
          setBridgeError(view.error || `任务状态：${view.status}`)
          break
        }
        await new Promise(resolve => setTimeout(resolve, 1400))
      }
    } catch (e: unknown) {
      if ((e as { name?: string })?.name !== 'AbortError') {
        setBridgeError(e instanceof Error ? e.message : String(e))
        setBridgeStatus('error')
      }
    }
  }

  const cancelBridgeTask = async () => {
    if (!bridgeTaskId) return
    try {
      await api.bridgeCancelTask(bridgeTaskId)
      bridgePollAbortRef.current?.abort()
      setBridgeStatus('cancelled')
      toast('已取消本地 Agent 任务')
    } catch (e: unknown) {
      toast(`取消失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const fallbackMcpPrompt = useMemo(() => {
    const goal = bridgePrompt.trim() || '帮我把本地仓库里的最新项目提炼写入大简历母库，并派生一个针对高级研发岗位的专业分支'
    return [
      `请通过 cvkit MCP 操作我的大简历母库「${master?.name || '我的大简历'}」${!isLocalMaster ? `（masterId: ${masterId}）` : ''}：`,
      `1. 先调用 ${!isLocalMaster ? `master_get({ masterId: "${masterId}" })` : 'master_list()'} 读取最新母库经历；`,
      `2. 目标任务：${goal}；`,
      '3. 用 item_upsert / variant_update 保留原始母本并新增岗位分支，需要时可用 master_preview 或 template_list + resume_select 派生岗位简历。',
    ].join('\n')
  }, [bridgePrompt, master?.name, isLocalMaster, masterId])

  const copyText = async (txt: string, label: string) => {
    try {
      await navigator.clipboard.writeText(txt)
      toast(`已复制${label}`, 'success')
    } catch {
      toast('复制失败，请手动选中复制', 'error')
    }
  }

  return (
    <div className="flex flex-col h-full rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden">
      {/* 顶部控制条 */}
      <div className="px-3.5 py-2.5 border-b border-[var(--border-default)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Icon name="sparkles" size={14} className="text-[var(--accent-fg)] shrink-0" />
          <span className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">大简历 AI Agent</span>
          <Badge tone={isLocalMaster ? 'neutral' : 'accent'}>{isLocalMaster ? '本地模式' : '云端同步'}</Badge>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {headerExtra}
          {engine === 'cloud' && messages.length > 0 && (
            <IconButton
              icon="trash"
              label="清空对话记录"
              size="sm"
              onClick={() => {
                setMessages([])
                persistMessages(masterId, [])
              }}
            />
          )}
          <IconButton icon="x" label="收起 Agent 工作坞" size="sm" onClick={onClose} />
        </div>
      </div>

      {/* 双引擎切换 */}
      <div className="px-3 py-2 border-b border-[var(--border-default)] bg-[var(--surface-subtle)]/40 flex items-center justify-between gap-2 shrink-0">
        <Tabs
          size="sm"
          ariaLabel={isEn ? 'Select Master Agent engine' : '选择大简历 Agent 执行引擎'}
          value={engine}
          onChange={setEngine}
          options={[
            { value: 'cloud', label: isEn ? 'Cloud Agent' : '云端 Agent', icon: 'cloud' },
            { value: 'local', label: isEn ? 'Local Agent' : '本地 Agent', icon: 'laptop' },
          ]}
        />
        <div className="flex items-center gap-1.5 shrink-0">
          {engine === 'cloud' && (
            <button
              type="button"
              onClick={() => setByokOpen(true)}
              className={`h-6 px-2 rounded-[var(--radius-md)] border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer max-w-[140px] ${
                byokActive
                  ? 'border-[var(--comp-border)] bg-[var(--comp-soft)] text-[var(--comp-fg)]'
                  : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
              title={
                byokActive
                  ? isEn
                    ? `BYOK model: ${byokCfg.model}`
                    : `自接模型：${byokCfg.model}（点击管理）`
                  : isEn
                    ? 'Bring your own OpenAI-compatible API key'
                    : '接入自己的 OpenAI 兼容模型'
              }
            >
              <Icon name="key" size={11} />
              <span className="truncate">
                {byokActive ? `${isEn ? 'BYOK: ' : '自接：'}${byokCfg.model}` : isEn ? 'BYOK' : '自接模型'}
              </span>
            </button>
          )}
          <span className="text-[11px] text-[var(--ink-muted)] font-studio-mono">
            {isEn ? `${items.length} items · ${derivedResumes.length} derived` : `${items.length} 条 · ${derivedResumes.length} 派生`}
          </span>
        </div>
      </div>

      {engine === 'cloud' ? (
        <>
          <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
            {messages.length === 0 ? (
              <div className="space-y-3 py-2">
                <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-sky)] p-3.5 space-y-1">
                  <div className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                    直接对话维护你的“个人大简历”
                  </div>
                  <p className="text-[11.5px] text-[var(--ink-secondary)] leading-relaxed">
                    支持口语入库（自动保留母本 + 专业版）、AI 派生岗位分支、修改个人名片与默认模板、查阅修改时间线，以及结合 JD 选模板一键生成投递简历。
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">快捷指令</div>
                  {starterChips.map(chip => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void sendCloudMessage(chip)}
                      className="w-full text-left px-3 py-2.5 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:bg-[var(--surface-sky)] text-[12px] text-[var(--ink-primary)] cursor-pointer transition-colors"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map(m => (
                <div key={m.id} className={`flex flex-col gap-1.5 ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                  {m.role === 'user' ? (
                    <div className="max-w-[90%] rounded-[var(--radius-lg)] bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] px-3.5 py-2 text-[12.5px] leading-relaxed whitespace-pre-wrap">
                      {m.content}
                    </div>
                  ) : (
                    <div className="w-full space-y-2">
                      {m.thinking && (
                        <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedThinking(prev => ({ ...prev, [m.id]: !prev[m.id] }))
                            }
                            className="w-full px-2.5 py-1.5 flex items-center justify-between text-[11px] text-[var(--ink-secondary)] cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1">
                              <Icon name="sparkles" size={11} />
                              思考过程
                            </span>
                            <Icon name={expandedThinking[m.id] ? 'chevron-up' : 'chevron-down'} size={12} />
                          </button>
                          {expandedThinking[m.id] && (
                            <div className="px-2.5 pb-2 text-[11px] text-[var(--ink-muted)] whitespace-pre-wrap leading-relaxed border-t border-[var(--border-default)] pt-1.5">
                              {m.thinking}
                            </div>
                          )}
                        </div>
                      )}

                      {m.tools && m.tools.length > 0 && (
                        <div className="space-y-1">
                          {m.tools.map(t => (
                            <div
                              key={t.id}
                              className="px-2.5 py-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/40 flex items-center justify-between gap-2 text-[11.5px]"
                            >
                              <span className="inline-flex items-center gap-1.5 min-w-0 text-[var(--ink-primary)]">
                                <Icon
                                  name={t.status === 'running' ? 'refresh' : t.status === 'ok' ? 'check-circle' : 'alert-circle'}
                                  size={12}
                                  className={
                                    t.status === 'running'
                                      ? 'animate-spin text-[var(--accent-fg)]'
                                      : t.status === 'ok'
                                        ? 'text-[var(--status-success-fg)]'
                                        : 'text-[var(--status-danger-fg)]'
                                  }
                                />
                                <span className="font-medium truncate">{t.label}</span>
                              </span>
                              {t.summary && (
                                <span className="text-[11px] text-[var(--ink-muted)] truncate max-w-[160px]">
                                  {t.summary}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {m.createdResumes && m.createdResumes.length > 0 && (
                        <div className="space-y-1.5">
                          {m.createdResumes.map(r => (
                            <div
                              key={r.id}
                              className="p-3 rounded-[var(--radius-lg)] border border-[var(--brand-ring)] bg-[var(--surface-sky)] flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-[12px] font-semibold text-[var(--ink-primary)] truncate">
                                  已生成：{r.title}
                                </div>
                                <div className="text-[11px] text-[var(--ink-secondary)]">
                                  已自动记录至「母库派生」谱系
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <Button variant="primary" size="sm" onClick={() => onOpenResume(r.id)}>
                                  打开编辑
                                </Button>
                                {r.liveWatchUrl && (
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => window.open(r.liveWatchUrl, '_blank', 'noopener,noreferrer')}
                                  >
                                    观摩页
                                  </Button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {m.content && (
                        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-sky)]/70 px-3 py-2 text-[12.5px] text-[var(--ink-primary)] leading-relaxed whitespace-pre-wrap">
                          {m.content}
                        </div>
                      )}

                      {m.error && (
                        <div className="rounded-[var(--radius-md)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-2.5 py-2 text-[12px] text-[var(--status-danger-fg)]">
                          {m.error}
                        </div>
                      )}

                      {m.followUps && m.followUps.length > 0 && !streaming && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {m.followUps.map(f => (
                            <button
                              key={f}
                              type="button"
                              onClick={() => void sendCloudMessage(f)}
                              className="px-2.5 py-1 rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--brand-ring)] hover:bg-[var(--surface-sky)] text-[11px] text-[var(--ink-secondary)] hover:text-[var(--accent-fg)] cursor-pointer transition-colors"
                            >
                              {f}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="p-2.5 border-t border-[var(--border-default)] bg-[var(--surface-card)] space-y-2 shrink-0">
            <Textarea
              aria-label={isEn ? 'Send instruction to Master Cloud Agent' : '向大简历云端 Agent 下达指令'}
              className="h-20 text-[12.5px]"
              placeholder={
                isEn
                  ? 'Describe an experience, ask AI to derive role branches, or paste a JD to tailor a resume… (Ctrl/Cmd + Enter)'
                  : '说一段口语经历入库、让 AI 派生岗位分支，或贴 JD 指定模板一键生成简历…（Ctrl/Cmd + Enter 发送）'
              }
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault()
                  void sendCloudMessage()
                }
              }}
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--ink-muted)]">
                {isEn ? '12 live master CV tools' : '支持 12 项母库实时操作'}
              </span>
              {streaming ? (
                <Button
                  variant="secondary"
                  size="sm"
                  icon="x"
                  onClick={() => {
                    abortRef.current?.abort()
                    setStreaming(false)
                  }}
                >
                  {isEn ? 'Stop' : '停止生成'}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  icon="sparkles"
                  disabled={!input.trim()}
                  onClick={() => void sendCloudMessage()}
                >
                  {isEn ? 'Send' : '发送指令'}
                </Button>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
          {!isAuthed || isLocalMaster ? (
            <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50 p-3 space-y-2">
              <div className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                {!isAuthed ? '登录后可直连本机 Coding Agent' : '当前为本地未同步母库'}
              </div>
              <p className="text-[11.5px] text-[var(--ink-secondary)] leading-relaxed">
                本地 Agent Bridge 通过云端 MCP 安全操作你的云端大简历母库（支持只读本地代码/论文仓库沉淀真实经历）。你也可以直接复制下方提示词到 Claude Code / Codex / OpenCode / Antigravity 使用。
              </p>
              <Button variant="secondary" size="sm" icon="external-link" onClick={() => navigate({ page: 'account' })}>
                前往「账号与接入」配置本地 Agent
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[var(--ink-primary)]">在线本机桥接设备</span>
                <Button
                  variant="ghost"
                  size="sm"
                  icon="refresh"
                  loading={devicesLoading}
                  onClick={() => void loadBridgeDevices()}
                >
                  刷新
                </Button>
              </div>

              {devices.length > 0 ? (
                <>
                  <Select
                    aria-label="选择在线本机 Agent 设备"
                    controlSize="sm"
                    value={selectedBridgeId}
                    onChange={e => setSelectedBridgeId(e.target.value)}
                  >
                    {devices.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.deviceName} · {d.runner} ({d.mode === 'workspace-ro' ? '只读本地仓库' : '仅操作 cvkit'})
                      </option>
                    ))}
                  </Select>

                  <Textarea
                    label="给本机 Agent 的母库指令"
                    className="h-24 text-[12.5px]"
                    placeholder="例：读取我本地的订单服务仓库，把核心架构与真实压测指标沉淀进大简历母库，并派生一个「后端架构师」分支…"
                    value={bridgePrompt}
                    onChange={e => setBridgePrompt(e.target.value)}
                  />

                  <div className="flex items-center justify-end gap-2">
                    {bridgeStatus === 'queued' || bridgeStatus === 'running' ? (
                      <Button variant="secondary" size="sm" onClick={() => void cancelBridgeTask()}>
                        取消任务
                      </Button>
                    ) : null}
                    <Button
                      variant="primary"
                      size="sm"
                      icon="laptop"
                      disabled={!bridgePrompt.trim() || !selectedBridgeId || bridgeStatus === 'running' || bridgeStatus === 'queued'}
                      onClick={() => void dispatchBridgeTask()}
                    >
                      派发给本机 Agent
                    </Button>
                  </div>

                  {bridgeStatus && (
                    <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/40 p-2.5 space-y-1.5 text-[11.5px]">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-[var(--ink-primary)]">执行状态</span>
                        <Badge tone={bridgeStatus === 'done' ? 'success' : bridgeStatus === 'error' ? 'danger' : 'accent'}>
                          {bridgeStatus}
                        </Badge>
                      </div>
                      {bridgeEvents.slice(-6).map(ev => (
                        <div key={ev.id} className="text-[11px] text-[var(--ink-secondary)] truncate">
                          [{ev.kind}] {String(ev.payload.text || ev.payload.summary || ev.payload.label || '')}
                        </div>
                      ))}
                      {bridgeResult && (
                        <div className="pt-1 border-t border-[var(--border-default)] text-[12px] text-[var(--ink-primary)] whitespace-pre-wrap">
                          {bridgeResult}
                        </div>
                      )}
                      {bridgeError && <div className="text-[12px] text-[var(--status-danger-fg)]">{bridgeError}</div>}
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/45 p-3 space-y-2">
                  <div className="text-[12px] font-semibold text-[var(--ink-primary)]">暂未检测到在线本机 Bridge</div>
                  <p className="text-[11.5px] text-[var(--ink-secondary)] leading-relaxed">
                    复制下方 1 行启动命令在终端运行，即可通过本机 Claude Code / Codex / OpenCode 在线修改大简历母库；也可直接复制下方提示词发给已接入 MCP 的本地 Agent。
                  </p>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Button
                      variant="primary"
                      size="sm"
                      icon="terminal"
                      loading={copyingBridgeCmd}
                      onClick={async () => {
                        setCopyingBridgeCmd(true)
                        try {
                          const { token } = await ensureAutoMcpToken()
                          const cmd = buildTerminalSetupCmd(window.location.origin, token, shell, true)
                          const ok = await copyTextReliable(cmd)
                          toast(ok ? '已复制 1 行本机 Bridge 启动命令（已内置密钥）' : '复制失败，请前往接入中心复制', ok ? 'success' : 'error')
                        } catch (e: unknown) {
                          toast(`签发密钥失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                        } finally {
                          setCopyingBridgeCmd(false)
                        }
                      }}
                    >
                      一键复制 Bridge 启动命令
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => navigate({ page: 'account' }, { hash: 'agent' })}>
                      前往接入中心
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 离线/通用 MCP 提示词兜底 */}
          <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] font-semibold text-[var(--ink-primary)]">本地 MCP 通用指令模板</span>
              <Button
                variant="ghost"
                size="sm"
                icon="copy"
                onClick={() => void copyText(fallbackMcpPrompt, 'MCP 提示词')}
              >
                复制
              </Button>
            </div>
            <pre className="text-[11px] font-studio-mono text-[var(--ink-secondary)] whitespace-pre-wrap break-all bg-[var(--surface-subtle)]/50 p-2 rounded-[var(--radius-md)]">
              {fallbackMcpPrompt}
            </pre>
          </div>
        </div>
      )}
      <ByokSettingsDialog open={byokOpen} onClose={() => setByokOpen(false)} />
    </div>
  )
}
