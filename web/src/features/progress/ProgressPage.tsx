// 投递进度看板：3-KPI 扁平汇总条 + 8 阶段漏斗筛选 + 可折叠录入表单 + 带公司色标的高密度扁平表格
import { useCallback, useEffect, useMemo, useState } from 'react'
import { resolveBrandOrigin } from '../../../../shared/brand'
import { formatRegionalDate } from '../../../../shared/localeRegion'
import type { ProgressEvent, ProgressRecord, ProgressStage, ResumeSummary } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { isLocalId } from '../../core/localStore'
import { navigate } from '../../core/router'
import { useRepo } from '../../core/useRepo'
import { fmtCount, WORKSPACE_COPY } from '../../core/workspaceCopy'
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  FilterBar,
  Icon,
  IconButton,
  Input,
  PageHeader,
  PageShell,
  SearchInput,
  Select,
  Skeleton,
  Tabs,
  Textarea,
  type BadgeTone,
} from '../../design-system'
import { QuickAgentConnectBar } from '../account/AgentIntegrationHub'
import { copyTextReliable } from '../account/agentOneClick'

type ProgressTrack = 'job' | 'academic'

const TRACK_STORAGE_KEY = 'cvkit_progress_track_v1'

const STAGES: ReadonlyArray<ProgressStage> = [
  '已投递',
  '筛选中',
  '笔试',
  '一面',
  '二面',
  '三面',
  'Offer',
  '流程终止',
]

const STAGE_LABELS: Readonly<
  Record<ProgressTrack, { zh: Readonly<Record<ProgressStage, string>>; en: Readonly<Record<ProgressStage, string>> }>
> = {
  job: {
    zh: {
      已投递: '已投递',
      筛选中: '筛选中',
      笔试: '笔试',
      一面: '一面',
      二面: '二面',
      三面: '三面',
      Offer: 'Offer',
      流程终止: '流程终止',
    },
    en: {
      已投递: 'Applied',
      筛选中: 'Screening',
      笔试: 'OA / Test',
      一面: 'Round 1',
      二面: 'Round 2',
      三面: 'Final Round',
      Offer: 'Offer',
      流程终止: 'Closed',
    },
  },
  academic: {
    zh: {
      已投递: '套磁 / 网申',
      筛选中: '材料初审',
      笔试: '科研测试',
      一面: 'PI 面试',
      二面: '委员会面试',
      三面: '终面 / Funding',
      Offer: 'Offer / Admission',
      流程终止: '流程终止',
    },
    en: {
      已投递: 'Outreach / Applied',
      筛选中: 'Committee Review',
      笔试: 'Research Test',
      一面: 'PI Interview',
      二面: 'Panel Interview',
      三面: 'Final / Funding',
      Offer: 'Offer / Admission',
      流程终止: 'Closed',
    },
  },
}

function stageLabel(stage: string, track: ProgressTrack, isEn: boolean): string {
  const dict = STAGE_LABELS[track][isEn ? 'en' : 'zh'] as Record<string, string>
  return dict[stage] ?? stage
}

const AVATAR_COLORS = ['#126CE0', '#4F46E5', '#047857', '#D93818', '#0F766E', '#0284C7'] as const

function companyColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

function stageTone(stage: string): BadgeTone {
  if (stage === 'Offer') return 'success'
  if (stage === '流程终止') return 'danger'
  if (stage === '三面') return 'component'
  if (stage === '一面' || stage === '二面') return 'accent'
  if (stage === '笔试' || stage === '筛选中') return 'warning'
  return 'neutral'
}

function nextStageOf(cur: string): ProgressStage | null {
  const idx = STAGES.indexOf(cur as ProgressStage)
  if (idx < 0 || idx >= STAGES.indexOf('Offer')) return null
  return STAGES[idx + 1]
}

function safeHref(raw?: string): string | null {
  const s = String(raw || '').trim()
  if (!s) return null
  return /^https?:\/\//i.test(s) ? s : null
}

export default function ProgressPage({ onOpenResume }: { onOpenResume?: (resumeId: string) => void }) {
  const { isAuthed, login } = useAuth()
  const { locale } = useI18n()
  const wc = WORKSPACE_COPY[locale] ?? WORKSPACE_COPY.en
  const pc = wc.progress
  const isEn = locale !== 'zh' && locale !== 'zh-TW'
  const repo = useRepo()
  const { toast, confirm } = useFeedback()

  const [track, setTrack] = useState<ProgressTrack>(() => {
    try {
      return localStorage.getItem(TRACK_STORAGE_KEY) === 'academic' ? 'academic' : 'job'
    } catch {
      return 'job'
    }
  })
  const handleTrackChange = (next: ProgressTrack) => {
    setTrack(next)
    try {
      localStorage.setItem(TRACK_STORAGE_KEY, next)
    } catch {
      // ignore storage errors
    }
  }
  const stText = useCallback(
    (stage: string) => {
      const idx = STAGES.indexOf(stage as ProgressStage)
      if (idx >= 0) {
        return track === 'academic' ? pc.stagesAcademic[idx] : pc.stagesJob[idx]
      }
      return stageLabel(stage, track, isEn)
    },
    [track, pc, isEn],
  )
  const isAcademic = track === 'academic'

  const [list, setList] = useState<ProgressRecord[]>([])
  const [resumes, setResumes] = useState<ResumeSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<'table' | 'cards'>('table')
  const [stageFilter, setStageFilter] = useState<string>('全部')
  const [q, setQ] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [showAgentConnect, setShowAgentConnect] = useState(false)
  const [copiedPromptIdx, setCopiedPromptIdx] = useState<number | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [f, setF] = useState({
    name: '',
    post: '',
    workLocation: '',
    channel: '',
    link: '',
    mark: '',
    status: '已投递' as ProgressStage,
    resumeId: '',
  })

  const [openTimeline, setOpenTimeline] = useState<Record<string, boolean>>({})
  const [eventsMap, setEventsMap] = useState<Record<string, ProgressEvent[]>>({})
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editLink, setEditLink] = useState('')
  const [editMark, setEditMark] = useState('')
  const [mjPrompt, setMjPrompt] = useState<{ record: ProgressRecord; stage: ProgressStage } | null>(null)
  const [mjClaim, setMjClaim] = useState('')
  const [mjQuestions, setMjQuestions] = useState('')
  const [mjBusy, setMjBusy] = useState(false)

  const load = useCallback(() => {
    repo
      .progressList()
      .then(setList)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [repo])

  useEffect(() => {
    load()
    repo.resumes().then(setResumes).catch(() => {})
  }, [load, repo])

  // 外部 MCP Agent 写入投递记录后，用户切回浏览器标签页自动静默刷新看板
  useEffect(() => {
    if (!isAuthed || typeof window === 'undefined') return
    const onFocus = () => load()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [isAuthed, load])

  const handleManualRefresh = async () => {
    setRefreshing(true)
    try {
      const next = await repo.progressList()
      setList(next)
      toast(isEn ? 'Application board synced' : '已同步最新投递记录', 'success')
    } catch {
      // ignore
    } finally {
      setRefreshing(false)
    }
  }

  const origin = resolveBrandOrigin(typeof location !== 'undefined' ? location.origin : '')
  const agentTrackingPrompts = useMemo(
    () =>
      isEn
        ? [
            {
              title: 'Log a fresh application',
              prompt:
                'Call NoteCV MCP `progress_log` to record my new application (company, role, location, channel, JD URL) and link it to the tailored resume I just exported.',
            },
            {
              title: 'Sync interview / OA / Offer emails',
              prompt:
                'Review my latest recruiting emails or interview invites and call NoteCV MCP `progress_log` / `progress_update` to advance each company stage (OA, Round 1, Offer, Closed) and append key dates to notes.',
            },
            {
              title: 'Weekly funnel & follow-up digest',
              prompt:
                'Call NoteCV MCP `progress_list` to summarize my application funnel conversion, flag applications idle for 7+ days, and draft concise follow-up notes.',
            },
          ]
        : [
            {
              title: '投递后自动记账',
              prompt:
                '帮我调用 NoteCV MCP 的 `progress_log`，把我刚投递的公司、岗位、城市、渠道与 JD 链接记入「投递记录」，并自动关联刚才导出的那份云端简历。',
            },
            {
              title: '同步笔试 / 面试 / Offer 通知',
              prompt:
                '读取我最近的招聘邮件或聊天通知，调用 NoteCV MCP 的 `progress_log` / `progress_update` 自动推进对应公司的阶段（笔试/一面/二面/Offer/流程终止），并把时间与要点追加进备注。',
            },
            {
              title: '汇总漏斗与待跟进提醒',
              prompt:
                '调用 NoteCV MCP 的 `progress_list` 汇总我当前投递漏斗数据，列出超过 7 天未更新的岗位，并帮我起草简短礼貌的进度跟进话术。',
            },
          ],
    [isEn],
  )

  const counts = useMemo(() => {
    const c: Record<string, number> = { 全部: list.length }
    for (const p of list) c[p.status] = (c[p.status] || 0) + 1
    return c
  }, [list])

  const interviewingCount = (counts['笔试'] || 0) + (counts['一面'] || 0) + (counts['二面'] || 0) + (counts['三面'] || 0)
  const offerCount = counts['Offer'] || 0

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return list.filter(p => {
      if (stageFilter !== '全部' && p.status !== stageFilter) return false
      if (!kw) return true
      return [p.name, p.post, p.workLocation, p.channel, p.mark].some(v =>
        String(v || '')
          .toLowerCase()
          .includes(kw),
      )
    })
  }, [list, stageFilter, q])

  const rTitle = (id: string) => resumes.find(r => r.id === id)?.title

  const jumpResume = (resumeId: string) => {
    if (onOpenResume) onOpenResume(resumeId)
    else navigate({ page: 'editor', resumeId })
  }

  const loadTimeline = async (id: string) => {
    try {
      const evs = await repo.progressEvents(id)
      setEventsMap(prev => ({ ...prev, [id]: evs }))
    } catch {
      setEventsMap(prev => ({ ...prev, [id]: [] }))
    }
  }

  const toggleTimeline = async (id: string) => {
    const next = !openTimeline[id]
    setOpenTimeline(prev => ({ ...prev, [id]: next }))
    if (next) await loadTimeline(id)
  }

  const changeStatus = async (p: ProgressRecord, nextStatus: ProgressStage) => {
    try {
      await repo.updateProgress(p.id, { status: nextStatus })
      load()
      if (openTimeline[p.id]) await loadTimeline(p.id)
      toast(
        isEn
          ? `Updated "${p.name || p.post}" to ${stText(nextStatus)}`
          : `「${p.name || p.post}」已更新为 ${stText(nextStatus)}`,
        'success',
      )
      if (isAuthed && ['一面', '二面', '三面', 'Offer', '流程终止'].includes(nextStatus)) {
        setMjPrompt({ record: p, stage: nextStatus })
        setMjClaim('')
        setMjQuestions('')
      }
    } catch (e: unknown) {
      toast(`${isEn ? 'Failed to update stage: ' : '更新阶段失败：'}${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const handleQuickSubmitMianjing = async () => {
    if (!mjPrompt) return
    if (!mjClaim.trim() && !mjQuestions.trim()) {
      toast(isEn ? 'Please enter the grilled resume bullet or follow-up questions' : '请填写被深挖的简历原句或追问问题', 'error')
      return
    }
    setMjBusy(true)
    try {
      const comp = mjPrompt.record.name || (isEn ? 'Company' : '某企业')
      const role = mjPrompt.record.post || (isEn ? 'Role' : '目标岗位')
      await api.submitMianjing({
        title: isEn
          ? `${comp} ${role} (${stText(mjPrompt.stage)}) Interview Debrief`
          : `${comp} ${role} · ${stText(mjPrompt.stage)}面经反哺`,
        track: isAcademic ? 'academic' : 'tech',
        lang: isEn ? 'en' : 'zh',
        companyName: comp,
        roleName: role,
        round: stText(mjPrompt.stage),
        result: mjPrompt.stage === 'Offer' ? 'Offer' : mjPrompt.stage === '流程终止' ? (isEn ? 'Rejected' : '未通过') : (isEn ? 'Pending' : '进行中'),
        resumeClaim: mjClaim.trim(),
        contentMd: mjQuestions.trim() || mjClaim.trim(),
        progressId: mjPrompt.record.id,
        resumeId: mjPrompt.record.resumeId || null,
        anonymous: true,
      })
      setMjPrompt(null)
      toast(
        isEn
          ? 'Anonymous debrief published! Unlocked Outcome Radar access.'
          : '匿名面经已发布并反哺社区！已自动解锁实盘约面率雷达。',
        'success',
      )
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : isEn ? 'Failed to submit debrief' : '提交面经失败', 'error')
    } finally {
      setMjBusy(false)
    }
  }

  const handleDelete = async (p: ProgressRecord) => {
    const ok = await confirm(
      isEn
        ? `Delete application record "${p.name || p.post || 'Untitled'}"?`
        : `确认删除「${p.name || p.post || '该条'}」投递记录？`,
      {
        title: isEn ? 'Delete application' : '删除投递记录',
        danger: true,
      },
    )
    if (!ok) return
    try {
      await repo.delProgress(p.id)
      toast(isEn ? 'Application deleted' : '已删除投递记录')
      load()
    } catch (e: unknown) {
      toast(`${isEn ? 'Delete failed: ' : '删除失败：'}${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const handleAdd = async () => {
    if (!f.name.trim() && !f.post.trim()) {
      toast(
        isEn
          ? isAcademic
            ? 'Please enter at least a university/lab or program'
            : 'Please enter at least a company or role'
          : isAcademic
            ? '请至少填写院校/课题组或申请项目'
            : '请至少填写公司或岗位',
        'error',
      )
      return
    }
    try {
      await repo.addProgress({
        name: f.name.trim(),
        post: f.post.trim(),
        workLocation: f.workLocation.trim(),
        channel: f.channel.trim(),
        link: f.link.trim(),
        mark: f.mark.trim(),
        status: f.status,
        resumeId: f.resumeId || null,
      })
      setF({
        name: '',
        post: '',
        workLocation: '',
        channel: '',
        link: '',
        mark: '',
        status: '已投递',
        resumeId: '',
      })
      toast(isEn ? 'Application recorded' : '已记录投递', 'success')
      load()
    } catch (e: unknown) {
      toast(`${isEn ? 'Failed to add record: ' : '添加投递失败：'}${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const renderCard = (p: ProgressRecord) => {
    const href = safeHref(p.link)
    const isEditing = editingId === p.id
    const showTl = Boolean(openTimeline[p.id])
    const evs = eventsMap[p.id] ?? []
    const nxt = nextStageOf(p.status)
    return (
      <Card key={p.id} padding="md" className="space-y-3 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <span
              className="w-7 h-7 rounded-[var(--radius-md)] text-white font-studio-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5"
              style={{ backgroundColor: companyColor(p.name || p.post || 'CV') }}
            >
              {(p.name || p.post || 'C').slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="font-semibold text-[13px] flex items-center gap-1.5 flex-wrap">
                <span className="truncate">
                  {p.name || (isEn ? (isAcademic ? 'Untitled Institution' : 'Untitled Company') : isAcademic ? '未填院校' : '未填公司')}
                </span>
                <Badge tone={stageTone(p.status)}>{stText(p.status)}</Badge>
                {isLocalId(p.id) && <Badge tone="neutral">{isEn ? 'Local' : '本地'}</Badge>}
              </div>
              <div className="text-xs text-[var(--ink-secondary)] truncate mt-0.5">
                {[p.post, p.workLocation, p.channel].filter(Boolean).join(' · ') || '—'}
              </div>
              <div className="font-studio-mono text-[11px] text-[var(--ink-muted)] mt-0.5">
                {formatRegionalDate(p.updatedAt || Date.now(), locale)}
              </div>
            </div>
          </div>
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-[var(--accent-fg)] hover:underline shrink-0"
            >
              <span>{isAcademic ? (isEn ? 'Portal' : '官网') : 'JD'}</span>
              <Icon name="external-link" size={12} />
            </a>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Select
            aria-label={isEn ? 'Application stage' : '投递状态'}
            controlSize="sm"
            className="text-xs"
            value={p.status}
            onChange={e => void changeStatus(p, e.target.value as ProgressStage)}
          >
            {STAGES.map(x => (
              <option key={x} value={x}>
                {stText(x)}
              </option>
            ))}
          </Select>
          <Select
            aria-label={isEn ? 'Linked resume' : '绑定简历'}
            controlSize="sm"
            className="text-xs"
            value={p.resumeId || ''}
            onChange={async e => {
              try {
                await repo.updateProgress(p.id, { resumeId: e.target.value || null })
                load()
              } catch (err: unknown) {
                toast(
                  `${isEn ? 'Failed to link resume: ' : '更新绑定简历失败：'}${err instanceof Error ? err.message : String(err)}`,
                  'error',
                )
              }
            }}
          >
            <option value="">{isEn ? 'No resume linked' : '未绑定简历'}</option>
            {resumes.map(r => (
              <option key={r.id} value={r.id}>
                {r.title || r.templateId}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {nxt && (
            <Button variant="accent" size="sm" iconRight="arrow-right" onClick={() => void changeStatus(p, nxt)}>
              {isEn ? `Advance to ${stText(nxt)}` : `推进至 ${stText(nxt)}`}
            </Button>
          )}
          {p.resumeId && (
            <Button
              variant="ghost"
              size="sm"
              icon="file-text"
              className="max-w-full"
              onClick={() => jumpResume(p.resumeId!)}
            >
              <span className="truncate">{rTitle(p.resumeId) || p.resumeId.slice(0, 8)}</span>
            </Button>
          )}
        </div>

        {p.mark && !isEditing && (
          <div className="text-xs text-[var(--ink-secondary)] bg-[var(--surface-subtle)] rounded-[var(--radius-md)] px-2.5 py-2 whitespace-pre-wrap leading-relaxed">
            {p.mark}
          </div>
        )}

        {isEditing && (
          <div className="space-y-2 border-t border-[var(--border-default)] pt-2.5">
            <Input
              label={isEn ? 'Application / JD URL' : '岗位链接'}
              placeholder="https://…"
              value={editLink}
              onChange={e => setEditLink(e.target.value)}
            />
            <Textarea
              label={isEn ? 'Notes' : '面试备注'}
              className="h-16 text-xs"
              placeholder={
                isEn
                  ? isAcademic
                    ? 'Advisor feedback / funding / deadlines…'
                    : 'Interviewer notes / salary range / follow-up…'
                  : isAcademic
                    ? '导师反馈 / 奖学金情况 / 截止日期提醒…'
                    : '面试官风格 / 薪资区间 / 跟进提醒…'
              }
              value={editMark}
              onChange={e => setEditMark(e.target.value)}
            />
            <div className="flex gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={async () => {
                  try {
                    await repo.updateProgress(p.id, { link: editLink.trim(), mark: editMark.trim() })
                    setEditingId(null)
                    toast(isEn ? 'Saved notes & link' : '已保存备注与链接', 'success')
                    load()
                  } catch (e: unknown) {
                    toast(`${isEn ? 'Save failed: ' : '保存失败：'}${e instanceof Error ? e.message : String(e)}`, 'error')
                  }
                }}
              >
                {isEn ? 'Save' : '保存'}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setEditingId(null)}>
                {isEn ? 'Cancel' : '取消'}
              </Button>
            </div>
          </div>
        )}

        <div className="mt-auto flex items-center gap-3 pt-2 border-t border-[var(--border-default)] text-xs text-[var(--ink-secondary)]">
          <button
            type="button"
            className="hover:text-[var(--ink-primary)] cursor-pointer"
            onClick={() => {
              if (isEditing) {
                setEditingId(null)
                return
              }
              setEditingId(p.id)
              setEditLink(p.link || '')
              setEditMark(p.mark || '')
            }}
          >
            {isEditing ? (isEn ? 'Close' : '收起编辑') : isEn ? 'Notes / Link' : '备注/链接'}
          </button>
          <button
            type="button"
            className="hover:text-[var(--ink-primary)] cursor-pointer"
            onClick={() => void toggleTimeline(p.id)}
          >
            {showTl ? (isEn ? 'Hide timeline' : '收起时间线') : isEn ? 'Timeline' : '时间线'}
          </button>
          <button
            type="button"
            className="text-[var(--status-danger-fg)] hover:underline ml-auto cursor-pointer"
            onClick={() => void handleDelete(p)}
          >
            {isEn ? 'Delete' : '删除'}
          </button>
        </div>

        {showTl && (
          <div className="border-t border-[var(--border-default)] pt-2 space-y-1 text-xs">
            {!evs.length ? (
              <div className="text-[var(--ink-muted)]">{isEn ? 'No status history yet' : '暂无历史状态变更'}</div>
            ) : (
              evs.map((ev, i) => (
                <div key={ev.id ?? i} className="flex items-center justify-between gap-2">
                  <Badge tone={stageTone(ev.status)}>{stText(ev.status)}</Badge>
                  <span className="font-studio-mono text-[11px] text-[var(--ink-muted)]">
                    {new Date(ev.time).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </Card>
    )
  }

  return (
    <PageShell tier="workspace" className="space-y-5">
      {mjPrompt && (
        <Card variant="sky" padding="md" className="space-y-3 border-[var(--accent-border)]">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge tone="accent">{isEn ? '15s Post-Interview Loop' : '15 秒面经反哺'}</Badge>
                <span className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                  {isEn
                    ? `Just finished ${mjPrompt.record.name || 'this company'} · ${stText(mjPrompt.stage)}?`
                    : `刚推进「${mjPrompt.record.name || '该岗位'} · ${stText(mjPrompt.stage)}」？`}
                </span>
              </div>
              <p className="text-[12px] text-[var(--ink-secondary)]">
                {isEn
                  ? 'Log the exact resume bullet grilled by the interviewer to strengthen your Master CV and unlock Outcome Radar.'
                  : '顺手记下被面试官深挖的 1 条简历原句与追问，既沉淀回大简历母库防穿帮，又可匿名分享解锁实盘约面率雷达。'}
              </p>
            </div>
            <IconButton icon="x" size="sm" label={isEn ? 'Dismiss' : '关闭'} onClick={() => setMjPrompt(null)} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <Input
              label={isEn ? 'Grilled Resume Bullet (Optional)' : '被深挖的简历原句'}
              placeholder={isEn ? 'e.g., Cut p99 latency by 45% via Redis…' : '如：基于 Redis 分段扣减将超卖降为 0…'}
              value={mjClaim}
              onChange={e => setMjClaim(e.target.value)}
            />
            <Input
              label={isEn ? 'Key Follow-Up Questions' : '面试官高频追问'}
              placeholder={isEn ? 'e.g., Asked about failover & idempotency…' : '如：追问主从切换丢数据、库存倾斜与 MQ 兜底…'}
              value={mjQuestions}
              onChange={e => setMjQuestions(e.target.value)}
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            {mjClaim.trim() && (
              <Button
                variant="ghost"
                size="sm"
                icon="sparkles"
                onClick={() => navigate({ page: 'master', openCapture: true, prefill: mjClaim.trim() })}
              >
                {isEn ? 'Refine in Master CV' : '仅回母库强化'}
              </Button>
            )}
            <Button variant="primary" size="sm" loading={mjBusy} onClick={() => void handleQuickSubmitMianjing()}>
              {isEn ? 'Publish Anonymous Debrief' : '匿名发布并解锁雷达'}
            </Button>
          </div>
        </Card>
      )}

      <PageHeader
        title={isAcademic ? pc.titleAcademic : pc.titleJob}
        badge={
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge tone="neutral" size="md" className="font-studio-mono">
              {fmtCount(pc.recordsCount, { n: list.length })}
            </Badge>
            {!isAuthed && <Badge tone="accent">{pc.localMode}</Badge>}
            <Tabs
              size="sm"
              ariaLabel={pc.titleJob}
              value={track}
              onChange={handleTrackChange}
              options={[
                { value: 'job', label: pc.trackJob },
                { value: 'academic', label: pc.trackAcademic },
              ]}
            />
          </div>
        }
        actions={
          <>
            <SearchInput
              value={q}
              onChange={setQ}
              ariaLabel={isAcademic ? pc.searchAcademic : pc.searchJob}
              placeholder={isAcademic ? pc.searchAcademic : pc.searchJob}
              className="w-full sm:w-56"
            />
            <Tabs
              size="sm"
              ariaLabel={pc.viewTable}
              value={view}
              onChange={setView}
              options={[
                { value: 'table', label: pc.viewTable, icon: 'table' },
                { value: 'cards', label: pc.viewCards, icon: 'layout-grid' },
              ]}
            />
            <IconButton
              icon="refresh"
              label={isEn ? 'Refresh applications' : '刷新最新投递记录'}
              size="md"
              disabled={refreshing}
              onClick={() => void handleManualRefresh()}
            />
            <Button
              variant={showAgentConnect ? 'accent' : 'secondary'}
              size="md"
              icon="sparkles"
              onClick={() => setShowAgentConnect(v => !v)}
            >
              {isEn ? 'Agent / MCP' : 'Agent 自动记投递'}
            </Button>
            <Button
              variant={showAddForm ? 'secondary' : 'primary'}
              size="md"
              icon={showAddForm ? 'chevron-up' : 'plus'}
              onClick={() => setShowAddForm(v => !v)}
            >
              {showAddForm ? pc.hideForm : pc.addApp}
            </Button>
          </>
        }
      />

      {/* 外部 Agent / MCP 投递记录追踪接入面板 */}
      {showAgentConnect && (
        <Card padding="lg" className="space-y-4 border-[var(--brand-ring)]/40">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Icon name="sparkles" size={16} className="text-[var(--accent-fg)]" />
                <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
                  {isEn
                    ? 'Connect External AI Agents for Auto Application Tracking (MCP + REST)'
                    : '接入外部 AI Agent 自动追踪投递记录（MCP 连接器 + Open REST）'}
                </h2>
                <Badge tone="accent">{isEn ? '5 Tracking Tools' : '5 个投递追踪工具'}</Badge>
              </div>
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed max-w-3xl">
                {isEn
                  ? 'Let Claude Code, Codex, Antigravity, Cursor, or your own automation agent log every application, link the exact tailored resume, advance interview stages automatically without duplicates, and query your pipeline.'
                  : '接入 NoteCV MCP 连接器后，你的外部 Agent（Claude Code / Codex / Antigravity / Cursor / 邮件与网申机器人）可在帮你投递或读取面试通知后自动记账、同岗位去重推进阶段，并精准关联所投简历。'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="ghost" size="sm" icon="external-link" onClick={() => navigate({ page: 'account' })}>
                {isEn ? 'Manage Keys' : '密钥管理'}
              </Button>
              <IconButton
                icon="x"
                label={isEn ? 'Close panel' : '收起面板'}
                size="sm"
                onClick={() => setShowAgentConnect(false)}
              />
            </div>
          </div>

          <QuickAgentConnectBar isAuthed={isAuthed} onLogin={() => login()} compact />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
            {agentTrackingPrompts.map((item, idx) => (
              <div
                key={item.title}
                className="p-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-subtle)]/50 flex flex-col justify-between gap-2"
              >
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[var(--ink-primary)]">{item.title}</div>
                  <p className="text-[11px] text-[var(--ink-secondary)] leading-relaxed">{item.prompt}</p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={copiedPromptIdx === idx ? 'check' : 'copy'}
                  className="self-start"
                  onClick={async () => {
                    const ok = await copyTextReliable(item.prompt)
                    if (ok) {
                      setCopiedPromptIdx(idx)
                      toast(isEn ? 'Prompt copied — paste into your Agent' : '指令已复制，直接发给你的 Agent 即可', 'success')
                      setTimeout(() => setCopiedPromptIdx(cur => (cur === idx ? null : cur)), 2000)
                    }
                  }}
                >
                  {copiedPromptIdx === idx ? (isEn ? 'Copied' : '已复制') : isEn ? 'Copy Prompt' : '复制指令'}
                </Button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-[var(--border-default)] text-[11px] text-[var(--ink-muted)]">
            <div className="flex items-center gap-1.5 flex-wrap font-studio-mono">
              <span className="font-sans font-medium text-[var(--ink-secondary)]">MCP:</span>
              {['progress_list', 'progress_get', 'progress_log', 'progress_update', 'progress_delete'].map(tool => (
                <code
                  key={tool}
                  className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] border border-[var(--border-default)] text-[var(--ink-primary)]"
                >
                  {tool}
                </code>
              ))}
            </div>
            <span className="font-studio-mono">
              REST: GET/POST/PATCH {origin}/api/progress
            </span>
          </div>
        </Card>
      )}

      {/* 3-KPI 纯白细边汇总条（移动端竖排清爽不拥挤，桌面端单行对齐） */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <div className="px-3.5 py-3 sm:px-5 sm:py-4 rounded-[var(--radius-xl)] bg-[var(--surface-card)] border border-[var(--border-default)] flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2 min-w-0">
          <span className="text-[12px] sm:text-[13px] font-medium text-[var(--ink-secondary)] leading-tight truncate max-w-full">
            {isAcademic ? pc.kpiTotalAcademic : pc.kpiTotalJob}
          </span>
          <span className="font-studio-mono text-[20px] sm:text-[22px] font-semibold text-[var(--ink-primary)]">{list.length}</span>
        </div>
        <div className="px-3.5 py-3 sm:px-5 sm:py-4 rounded-[var(--radius-xl)] bg-[var(--surface-card)] border border-[var(--border-default)] flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2 min-w-0">
          <span className="text-[12px] sm:text-[13px] font-medium text-[var(--ink-secondary)] leading-tight truncate max-w-full">
            {pc.kpiInterviewing}
          </span>
          <span className="font-studio-mono text-[20px] sm:text-[22px] font-semibold text-[var(--accent-fg)]">{interviewingCount}</span>
        </div>
        <div className="px-3.5 py-3 sm:px-5 sm:py-4 rounded-[var(--radius-xl)] bg-[var(--surface-card)] border border-[var(--border-default)] flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2 min-w-0">
          <span className="text-[12px] sm:text-[13px] font-medium text-[var(--ink-secondary)] leading-tight truncate max-w-full">
            {pc.kpiOffer}
          </span>
          <span className="font-studio-mono text-[20px] sm:text-[22px] font-semibold text-[var(--status-success-fg)]">{offerCount}</span>
        </div>
      </div>

      {/* 无边框 8 阶段圆润胶囊筛选条 */}
      <FilterBar>
        <button
          type="button"
          onClick={() => setStageFilter('全部')}
          className={`shrink-0 text-[12.5px] font-medium px-3 h-8 rounded-full cursor-pointer transition-colors ${
            stageFilter === '全部'
              ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
              : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
          }`}
        >
          {wc.common.all} ({counts['全部'] || 0})
        </button>
        {STAGES.map(st => {
          const n = counts[st] || 0
          const active = stageFilter === st
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`shrink-0 text-[12.5px] font-medium px-3 h-8 rounded-full cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold'
                  : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {stText(st)} ({n})
            </button>
          )
        })}
      </FilterBar>

      {/* 可折叠新建投递表单 */}
      {showAddForm && (
        <Card padding="md" className="space-y-3">
          <div className="text-xs font-semibold text-[var(--ink-primary)]">
            {isAcademic ? pc.formTitleAcademic : pc.formTitleJob}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <Input
              label={isAcademic ? pc.university : pc.company}
              placeholder={
                isEn
                  ? isAcademic
                    ? 'e.g. ETH Zurich / Stanford SAIL'
                    : 'e.g. Stripe / Figma'
                  : isAcademic
                    ? '如：ETH Zurich / 清华 AI 研究院'
                    : '如：字节跳动 / Figma'
              }
              value={f.name}
              onChange={e => setF({ ...f, name: e.target.value })}
            />
            <Input
              label={isAcademic ? pc.program : pc.role}
              placeholder={
                isEn
                  ? isAcademic
                    ? 'e.g. PhD in CS · Prof. Smith'
                    : 'e.g. Senior Frontend Engineer'
                  : isAcademic
                    ? '如：PhD in ML · Prof. Zhang'
                    : '如：前端开发工程师'
              }
              value={f.post}
              onChange={e => setF({ ...f, post: e.target.value })}
            />
            <Select
              label={pc.stage}
              value={f.status}
              onChange={e => setF({ ...f, status: e.target.value as ProgressStage })}
            >
              {STAGES.map(st => (
                <option key={st} value={st}>
                  {stText(st)}
                </option>
              ))}
            </Select>
            <Input
              label={pc.location}
              placeholder={
                isEn
                  ? isAcademic
                    ? 'e.g. Zurich / Boston'
                    : 'e.g. London / Remote'
                  : isAcademic
                    ? '如：瑞士苏黎世 / 美国波士顿'
                    : '如：上海 / 北京 / 远程'
              }
              value={f.workLocation}
              onChange={e => setF({ ...f, workLocation: e.target.value })}
            />
            <Input
              label={pc.channel}
              placeholder={
                isEn
                  ? isAcademic
                    ? 'Portal / Cold Email / Referral'
                    : 'Careers / Referral / LinkedIn'
                  : isAcademic
                    ? '网申系统 / 套磁邮件 / 导师推荐'
                    : '官网 / 内推 / Boss'
              }
              value={f.channel}
              onChange={e => setF({ ...f, channel: e.target.value })}
            />
            <Select
              label={pc.linkedResume}
              value={f.resumeId}
              onChange={e => setF({ ...f, resumeId: e.target.value })}
            >
              <option value="">{pc.none}</option>
              {resumes.map((r, idx) => (
                <option key={r.id} value={r.id}>
                  {`${r.title || r.templateId} · ${formatRegionalDate(r.updatedAt || Date.now(), locale)} #${idx + 1}`}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end">
            <Input
              label={pc.urlOptional}
              placeholder="https://…"
              value={f.link}
              onChange={e => setF({ ...f, link: e.target.value })}
            />
            <Input
              label={pc.notesOptional}
              placeholder=""
              value={f.mark}
              onChange={e => setF({ ...f, mark: e.target.value })}
            />
            <Button variant="primary" size="md" icon="plus" onClick={() => void handleAdd()}>
              {pc.addSubmit}
            </Button>
          </div>
        </Card>
      )}

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : !filtered.length ? (
        <EmptyState
          icon="briefcase"
          title={list.length ? pc.noMatchTitle : pc.emptyTitle}
          description={list.length ? pc.noMatchDesc : pc.emptyDesc}
          action={
            list.length ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setStageFilter('全部')
                  setQ('')
                }}
              >
                {pc.showAll}
              </Button>
            ) : !showAddForm ? (
              <Button variant="primary" size="sm" icon="plus" onClick={() => setShowAddForm(true)}>
                {pc.emptyAction}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          {view === 'table' && (
            <DataTable
              mobileCards={
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filtered.map(renderCard)}
                </div>
              }
            >
                  <thead>
                    <tr className="border-b border-[var(--border-default)] bg-[var(--surface-subtle)] text-[11px] text-[var(--ink-muted)]">
                      <th className="py-2.5 px-4 font-medium">
                        {isEn ? (isAcademic ? 'Institution & Program' : 'Company & Role') : isAcademic ? '院校与项目' : '公司与岗位'}
                      </th>
                      <th className="py-2.5 px-3 font-medium">
                        {isEn ? 'Location & Channel' : '地点与渠道'}
                      </th>
                      <th className="py-2.5 px-3 font-medium">{isEn ? 'Stage' : '当前阶段'}</th>
                      <th className="py-2.5 px-3 font-medium">{isEn ? 'Resume' : '绑定简历'}</th>
                      <th className="py-2.5 px-3 font-medium">{isEn ? 'Updated' : '更新'}</th>
                      <th className="py-2.5 px-4 font-medium text-right">{isEn ? 'Actions' : '快捷操作'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-default)]">
                    {filtered.map(p => {
                      const href = safeHref(p.link)
                      const nxt = nextStageOf(p.status)
                      const showTl = Boolean(openTimeline[p.id])
                      const evs = eventsMap[p.id] ?? []
                      return (
                        <tr key={p.id} className="hover:bg-[var(--surface-subtle)] transition-colors">
                          <td className="py-3 px-4 align-top">
                            <div className="flex items-start gap-2.5">
                              <span
                                className="w-7 h-7 rounded-[var(--radius-md)] text-white font-studio-mono text-[10.5px] font-bold flex items-center justify-center shrink-0 mt-0.5"
                                style={{ backgroundColor: companyColor(p.name || p.post || 'CV') }}
                              >
                                {(p.name || p.post || 'C').slice(0, 2).toUpperCase()}
                              </span>
                              <div className="min-w-0">
                                <div className="font-semibold text-[13px] text-[var(--ink-primary)] flex items-center gap-1.5">
                                  <span>
                                    {p.name ||
                                      (isEn
                                        ? isAcademic
                                          ? 'Untitled Institution'
                                          : 'Untitled Company'
                                        : isAcademic
                                          ? '未填院校'
                                          : '未填公司')}
                                  </span>
                                  {href && (
                                    <a
                                      href={href}
                                      target="_blank"
                                      rel="noreferrer"
                                      aria-label={isEn ? `Open link for ${p.name}` : `打开 ${p.name} 岗位 JD`}
                                      className="text-[var(--accent-fg)] hover:underline"
                                    >
                                      <Icon name="external-link" size={12} />
                                    </a>
                                  )}
                                </div>
                                <div className="text-[var(--ink-secondary)] mt-0.5">{p.post || '—'}</div>
                                {p.mark && (
                                  <div className="text-[11px] text-[var(--ink-muted)] mt-1 max-w-xs truncate" title={p.mark}>
                                    {p.mark}
                                  </div>
                                )}
                                {showTl && (
                                  <div className="mt-2 pt-2 border-t border-[var(--border-default)] space-y-1">
                                    {!evs.length ? (
                                      <span className="text-[11px] text-[var(--ink-muted)]">
                                        {isEn ? 'No status history yet' : '暂无历史状态变更'}
                                      </span>
                                    ) : (
                                      evs.map((ev, i) => (
                                        <div key={ev.id ?? i} className="flex items-center gap-2 text-[11px]">
                                          <Badge tone={stageTone(ev.status)}>{stText(ev.status)}</Badge>
                                          <span className="font-studio-mono text-[var(--ink-muted)]">
                                            {new Date(ev.time).toLocaleString()}
                                          </span>
                                        </div>
                                      ))
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top text-[var(--ink-secondary)]">
                            {[p.workLocation, p.channel].filter(Boolean).join(' · ') || '—'}
                          </td>
                          <td className="py-3 px-3 align-top">
                            <Select
                              ariaLabel={isEn ? `Change stage for ${p.name}` : `修改「${p.name}」投递阶段`}
                              controlSize="sm"
                              wrapperClassName="min-w-[120px]"
                              value={p.status}
                              onValueChange={val => void changeStatus(p, val as ProgressStage)}
                              options={STAGES.map(x => ({ value: x, label: stText(x) }))}
                            />
                          </td>
                          <td className="py-3 px-3 align-top">
                            {p.resumeId ? (
                              <button
                                type="button"
                                onClick={() => jumpResume(p.resumeId!)}
                                className="inline-flex items-center gap-1 text-[var(--accent-fg)] hover:underline cursor-pointer max-w-[160px] truncate"
                              >
                                <Icon name="file-text" size={12} />
                                <span className="truncate">{rTitle(p.resumeId) || p.resumeId.slice(0, 8)}</span>
                              </button>
                            ) : (
                              <span className="text-[var(--ink-muted)]">{isEn ? 'Unlinked' : '未绑定'}</span>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top font-studio-mono text-[11px] text-[var(--ink-muted)] whitespace-nowrap">
                            {formatRegionalDate(p.updatedAt || Date.now(), locale)}
                          </td>
                          <td className="py-3 px-4 align-top">
                            <div className="flex items-center justify-end gap-1">
                              {nxt && (
                                <Button variant="accent" size="sm" iconRight="arrow-right" onClick={() => void changeStatus(p, nxt)}>
                                  {stText(nxt)}
                                </Button>
                              )}
                              <IconButton
                                icon="history"
                                label={isEn ? 'Toggle status timeline' : '查看状态时间线'}
                                size="sm"
                                onClick={() => void toggleTimeline(p.id)}
                              />
                              <IconButton
                                icon="trash"
                                label={isEn ? `Delete ${p.name || p.post}` : `删除「${p.name || p.post}」`}
                                size="sm"
                                className="text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)]"
                                onClick={() => void handleDelete(p)}
                              />
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
            </DataTable>
          )}

          {view === 'cards' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map(renderCard)}
            </div>
          )}
        </>
      )}
    </PageShell>
  )
}
