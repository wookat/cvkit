// 投递进度看板：3-KPI 扁平汇总条 + 8 阶段漏斗筛选 + 可折叠录入表单 + 带公司色标的高密度扁平表格
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ProgressEvent, ProgressRecord, ProgressStage, ResumeSummary } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { useAuth } from '../../core/auth'
import { useI18n } from '../../core/i18n'
import { isLocalId } from '../../core/localStore'
import { navigate } from '../../core/router'
import { useRepo } from '../../core/useRepo'
import {
  Badge,
  Button,
  Card,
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

const AVATAR_COLORS = ['#0072E5', '#7B2CBF', '#0D7A40', '#D93818', '#0F766E', '#4F46E5'] as const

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
  const { isAuthed } = useAuth()
  const { locale } = useI18n()
  const isEn = locale === 'en'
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
  const stText = useCallback((stage: string) => stageLabel(stage, track, isEn), [track, isEn])
  const isAcademic = track === 'academic'

  const [list, setList] = useState<ProgressRecord[]>([])
  const [resumes, setResumes] = useState<ResumeSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<'table' | 'cards'>('table')
  const [stageFilter, setStageFilter] = useState<string>('全部')
  const [q, setQ] = useState('')
  const [showAddForm, setShowAddForm] = useState(true)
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
    } catch (e: unknown) {
      toast(`${isEn ? 'Failed to update stage: ' : '更新阶段失败：'}${e instanceof Error ? e.message : String(e)}`, 'error')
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
              className="w-7 h-7 rounded-[6px] text-white font-studio-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5"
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
                {new Date(p.updatedAt || Date.now()).toLocaleDateString()}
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
      <PageHeader
        title={isEn ? (isAcademic ? 'Academic / PhD Applications' : 'Application Tracker') : isAcademic ? '海外 · 申博学术追踪' : '投递进度追踪'}
        badge={
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge tone="neutral" size="md" className="font-studio-mono">
              {isEn ? `${list.length} records` : `${list.length} 条`}
            </Badge>
            {!isAuthed && <Badge tone="accent">{isEn ? 'Local Mode' : '本地模式'}</Badge>}
            <Tabs
              size="sm"
              ariaLabel={isEn ? 'Tracking mode' : '投递场景切换'}
              value={track}
              onChange={handleTrackChange}
              options={[
                { value: 'job', label: isEn ? 'Job Search' : '求职投递' },
                { value: 'academic', label: isEn ? 'Global / PhD' : '海外·申博学术' },
              ]}
            />
          </div>
        }
        actions={
          <>
            <SearchInput
              value={q}
              onChange={setQ}
              ariaLabel={isEn ? 'Search applications' : '搜索投递记录'}
              placeholder={
                isEn
                  ? isAcademic
                    ? 'Search university / lab / program…'
                    : 'Search company / role / city…'
                  : isAcademic
                    ? '搜索院校 / 课题组 / 国家…'
                    : '搜索公司 / 岗位 / 地点…'
              }
              className="w-full sm:w-56"
            />
            <Tabs
              size="sm"
              ariaLabel={isEn ? 'View mode' : '视图切换'}
              value={view}
              onChange={setView}
              options={[
                { value: 'table', label: isEn ? 'Table' : '表格', icon: 'table' },
                { value: 'cards', label: isEn ? 'Cards' : '卡片', icon: 'layout-grid' },
              ]}
            />
            <Button
              variant={showAddForm ? 'secondary' : 'primary'}
              size="md"
              icon={showAddForm ? 'chevron-up' : 'plus'}
              onClick={() => setShowAddForm(v => !v)}
            >
              {showAddForm ? (isEn ? 'Hide Form' : '收起录入') : isEn ? 'Add Application' : '记录投递'}
            </Button>
          </>
        }
      />

      {/* 3-KPI 扁平漏斗汇总条（柔和色块，零阴影） */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="px-3 sm:px-4 py-3 rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] border border-[var(--border-default)] flex items-center justify-between gap-1">
          <span className="text-[12px] text-[var(--ink-secondary)] whitespace-nowrap">
            {isEn ? 'Total' : isAcademic ? '总申请' : '总投递'}
          </span>
          <span className="font-studio-mono text-[16px] font-bold text-[var(--ink-primary)]">{list.length}</span>
        </div>
        <div className="px-3 sm:px-4 py-3 rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] border border-[var(--border-default)] flex items-center justify-between gap-1">
          <span className="text-[12px] text-[var(--ink-secondary)] whitespace-nowrap">
            {isEn ? 'Interviewing' : '面试中'}
          </span>
          <span className="font-studio-mono text-[16px] font-bold text-[var(--accent-fg)]">{interviewingCount}</span>
        </div>
        <div className="px-3 sm:px-4 py-3 rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] border border-[var(--border-default)] flex items-center justify-between gap-1">
          <span className="text-[12px] text-[var(--ink-secondary)] whitespace-nowrap">
            {isAcademic ? 'Offer / Ad.' : 'Offer'}
          </span>
          <span className="font-studio-mono text-[16px] font-bold text-[var(--status-success-fg)]">{offerCount}</span>
        </div>
      </div>

      {/* 无边框 8 阶段扁平筛选条 */}
      <FilterBar>
        <button
          type="button"
          onClick={() => setStageFilter('全部')}
          className={`shrink-0 text-[12px] font-medium px-2.5 h-7 rounded-[var(--radius-md)] cursor-pointer transition-colors ${
            stageFilter === '全部'
              ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
          }`}
        >
          {isEn ? `All (${counts['全部'] || 0})` : `全部 (${counts['全部'] || 0})`}
        </button>
        {STAGES.map(st => {
          const n = counts[st] || 0
          const active = stageFilter === st
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`shrink-0 text-[12px] font-medium px-2.5 h-7 rounded-[var(--radius-md)] cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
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
            {isEn
              ? isAcademic
                ? 'Record New Program / Lab Application'
                : 'Record New Application'
              : isAcademic
                ? '记录新的申博 / 学术申请'
                : '记录新的投递'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <Input
              label={isEn ? (isAcademic ? 'University / Lab *' : 'Company *') : isAcademic ? '目标院校 / 课题组 *' : '公司名称 *'}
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
              label={isEn ? (isAcademic ? 'Program / Advisor' : 'Role') : isAcademic ? '申请项目 / 导师方向' : '投递岗位'}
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
              label={isEn ? 'Current Stage' : '当前阶段'}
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
              label={isEn ? (isAcademic ? 'Country / City' : 'Location') : isAcademic ? '国家 / 城市' : '工作城市'}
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
              label={isEn ? (isAcademic ? 'Portal / Channel' : 'Channel') : isAcademic ? '申请通道' : '投递渠道'}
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
              label={isEn ? 'Linked Resume' : '绑定简历'}
              value={f.resumeId}
              onChange={e => setF({ ...f, resumeId: e.target.value })}
            >
              <option value="">{isEn ? 'None' : '暂不绑定'}</option>
              {resumes.map((r, idx) => (
                <option key={r.id} value={r.id}>
                  {`${r.title || r.templateId} · ${new Date(r.updatedAt || Date.now()).toLocaleDateString()} #${idx + 1}`}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end">
            <Input
              label={isEn ? (isAcademic ? 'Program / Portal URL (optional)' : 'Job JD URL (optional)') : isAcademic ? '网申 / 课题组链接（可选）' : '岗位 JD 链接（可选）'}
              placeholder="https://…"
              value={f.link}
              onChange={e => setF({ ...f, link: e.target.value })}
            />
            <Input
              label={isEn ? 'Notes (optional)' : '备注（可选）'}
              placeholder={
                isEn
                  ? isAcademic
                    ? 'Deadline / GRE & TOEFL / Advisor reply'
                    : 'Interviewer notes / salary range / follow-up'
                  : isAcademic
                    ? '截止日期 / 推荐信状态 / 导师回复要点'
                    : '面试官风格 / 薪资区间 / 跟进提醒'
              }
              value={f.mark}
              onChange={e => setF({ ...f, mark: e.target.value })}
            />
            <Button variant="primary" size="md" icon="plus" onClick={() => void handleAdd()}>
              {isEn ? 'Add Record' : '添加投递'}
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
          title={
            list.length
              ? isEn
                ? 'No matching records'
                : '当前筛选下暂无记录'
              : isEn
                ? 'No applications tracked yet'
                : '还没有投递记录'
          }
          description={
            list.length
              ? isEn
                ? 'Try switching to "All" stages or clearing your search query.'
                : '试试切换到「全部」阶段或清空搜索关键词。'
              : isEn
                ? 'Add your first application above to track 8 funnel stages and full status history.'
                : '在上方录入第一条投递，系统会自动追踪 8 个面试阶段与历史时间线。'
          }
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
                {isEn ? 'Show All' : '查看全部记录'}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          {view === 'table' && (
            <div className="hidden md:block rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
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
                                className="w-7 h-7 rounded-[6px] text-white font-studio-mono text-[10.5px] font-bold flex items-center justify-center shrink-0 mt-0.5"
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
                            <select
                              aria-label={isEn ? `Change stage for ${p.name}` : `修改「${p.name}」投递阶段`}
                              className="h-7 rounded-[var(--radius-md)] border-[1.5px] border-transparent bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] focus:border-[var(--brand-ring)] text-[var(--ink-primary)] text-xs px-2 cursor-pointer"
                              value={p.status}
                              onChange={e => void changeStatus(p, e.target.value as ProgressStage)}
                            >
                              {STAGES.map(x => (
                                <option key={x} value={x}>
                                  {stText(x)}
                                </option>
                              ))}
                            </select>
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
                            {new Date(p.updatedAt || Date.now()).toLocaleDateString()}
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
                </table>
              </div>
            </div>
          )}

          <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ${view === 'table' ? 'md:hidden' : ''}`}>
            {filtered.map(renderCard)}
          </div>
        </>
      )}
    </PageShell>
  )
}
