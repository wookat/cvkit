// 投递进度看板：3-KPI 扁平汇总条 + 8 阶段漏斗筛选 + 可折叠录入表单 + 带公司色标的高密度扁平表格
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ProgressEvent, ProgressRecord, ProgressStage, ResumeSummary } from '../../../../shared/types'
import { useFeedback } from '../../components/Feedback'
import { useAuth } from '../../core/auth'
import { isLocalId } from '../../core/localStore'
import { navigate } from '../../core/router'
import { useRepo } from '../../core/useRepo'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  IconButton,
  Input,
  Select,
  Skeleton,
  Tabs,
  Textarea,
  type BadgeTone,
} from '../../design-system'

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

const AVATAR_COLORS = ['#0072E5', '#7B2CBF', '#0D7A40', '#D93818', '#0F766E', '#18181B'] as const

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
  const repo = useRepo()
  const { toast, confirm } = useFeedback()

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
      toast(`「${p.name || p.post}」已更新为 ${nextStatus}`, 'success')
    } catch (e: unknown) {
      toast(`更新阶段失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const handleDelete = async (p: ProgressRecord) => {
    const ok = await confirm(`确认删除「${p.name || p.post || '该条'}」投递记录？`, {
      title: '删除投递记录',
      danger: true,
    })
    if (!ok) return
    try {
      await repo.delProgress(p.id)
      toast('已删除投递记录')
      load()
    } catch (e: unknown) {
      toast(`删除失败：${e instanceof Error ? e.message : String(e)}`, 'error')
    }
  }

  const handleAdd = async () => {
    if (!f.name.trim() && !f.post.trim()) {
      toast('请至少填写公司或岗位', 'error')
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
      toast('已记录投递', 'success')
      load()
    } catch (e: unknown) {
      toast(`添加投递失败：${e instanceof Error ? e.message : String(e)}`, 'error')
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
                <span className="truncate">{p.name || '未填公司'}</span>
                <Badge tone={stageTone(p.status)}>{p.status}</Badge>
                {isLocalId(p.id) && <Badge tone="neutral">本地</Badge>}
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
              <span>JD</span>
              <Icon name="external-link" size={12} />
            </a>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Select
            aria-label="投递状态"
            controlSize="sm"
            className="text-xs"
            value={p.status}
            onChange={e => void changeStatus(p, e.target.value as ProgressStage)}
          >
            {STAGES.map(x => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </Select>
          <Select
            aria-label="绑定简历"
            controlSize="sm"
            className="text-xs"
            value={p.resumeId || ''}
            onChange={async e => {
              try {
                await repo.updateProgress(p.id, { resumeId: e.target.value || null })
                load()
              } catch (err: unknown) {
                toast(`更新绑定简历失败：${err instanceof Error ? err.message : String(err)}`, 'error')
              }
            }}
          >
            <option value="">未绑定简历</option>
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
              推进至 {nxt}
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
            <Input label="岗位链接" placeholder="https://…" value={editLink} onChange={e => setEditLink(e.target.value)} />
            <Textarea
              label="面试备注"
              className="h-16 text-xs"
              placeholder="面试官风格 / 薪资区间 / 跟进提醒…"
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
                    toast('已保存备注与链接', 'success')
                    load()
                  } catch (e: unknown) {
                    toast(`保存失败：${e instanceof Error ? e.message : String(e)}`, 'error')
                  }
                }}
              >
                保存
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setEditingId(null)}>
                取消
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
            {isEditing ? '收起编辑' : '备注/链接'}
          </button>
          <button
            type="button"
            className="hover:text-[var(--ink-primary)] cursor-pointer"
            onClick={() => void toggleTimeline(p.id)}
          >
            {showTl ? '收起时间线' : '时间线'}
          </button>
          <button
            type="button"
            className="text-[var(--status-danger-fg)] hover:underline ml-auto cursor-pointer"
            onClick={() => void handleDelete(p)}
          >
            删除
          </button>
        </div>

        {showTl && (
          <div className="border-t border-[var(--border-default)] pt-2 space-y-1 text-xs">
            {!evs.length ? (
              <div className="text-[var(--ink-muted)]">暂无历史状态变更</div>
            ) : (
              evs.map((ev, i) => (
                <div key={ev.id ?? i} className="flex items-center justify-between gap-2">
                  <Badge tone={stageTone(ev.status)}>{ev.status}</Badge>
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
    <div className="max-w-[1260px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* 顶栏 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[var(--border-default)]">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-[20px] sm:text-[22px] font-bold tracking-tight text-[var(--ink-primary)]">
            投递进度追踪
          </h1>
          <Badge tone="neutral" size="md" className="font-studio-mono">
            {list.length} 条
          </Badge>
          {!isAuthed && <Badge tone="accent">本地模式</Badge>}
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="relative flex-1 sm:flex-none sm:w-56">
            <Icon
              name="search"
              size={13.5}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] pointer-events-none"
            />
            <input
              type="text"
              aria-label="搜索投递记录"
              placeholder="搜索公司 / 岗位 / 地点…"
              value={q}
              onChange={e => setQ(e.target.value)}
              className="w-full h-8 pl-8 pr-3 rounded-[var(--radius-md)] border-[1.5px] border-transparent bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] focus:bg-[var(--surface-card)] focus:border-[var(--brand-ring)] text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors"
            />
          </div>

          <div className="hidden md:block">
            <Tabs
              size="sm"
              ariaLabel="视图切换"
              value={view}
              onChange={setView}
              options={[
                { value: 'table', label: '表格', icon: 'table' },
                { value: 'cards', label: '卡片', icon: 'layout-grid' },
              ]}
            />
          </div>

          <Button
            variant={showAddForm ? 'secondary' : 'primary'}
            size="md"
            icon={showAddForm ? 'chevron-up' : 'plus'}
            onClick={() => setShowAddForm(v => !v)}
          >
            {showAddForm ? '收起录入' : '记录投递'}
          </Button>
        </div>
      </div>

      {/* 3-KPI 扁平漏斗汇总条（柔和色块，零阴影） */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="px-3 sm:px-4 py-3 rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] flex items-center justify-between gap-1">
          <span className="text-xs text-[var(--ink-secondary)] whitespace-nowrap">总投递</span>
          <span className="font-studio-mono text-lg font-bold text-[var(--ink-primary)]">{list.length}</span>
        </div>
        <div className="px-3 sm:px-4 py-3 rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] flex items-center justify-between gap-1">
          <span className="text-xs text-[var(--ink-secondary)] whitespace-nowrap">面试中</span>
          <span className="font-studio-mono text-lg font-bold text-[var(--accent-fg)]">{interviewingCount}</span>
        </div>
        <div className="px-3 sm:px-4 py-3 rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] flex items-center justify-between gap-1">
          <span className="text-xs text-[var(--ink-secondary)] whitespace-nowrap">Offer</span>
          <span className="font-studio-mono text-lg font-bold text-[var(--status-success-fg)]">{offerCount}</span>
        </div>
      </div>

      {/* 无边框 8 阶段扁平筛选条 */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap py-0.5">
        <button
          type="button"
          onClick={() => setStageFilter('全部')}
          className={`shrink-0 text-xs font-medium px-2.5 h-7 rounded-[var(--radius-md)] cursor-pointer transition-colors ${
            stageFilter === '全部'
              ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
          }`}
        >
          全部 ({counts['全部'] || 0})
        </button>
        {STAGES.map(st => {
          const n = counts[st] || 0
          const active = stageFilter === st
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`shrink-0 text-xs font-medium px-2.5 h-7 rounded-[var(--radius-md)] cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-fg)]'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {st} ({n})
            </button>
          )
        })}
      </div>

      {/* 可折叠新建投递表单 */}
      {showAddForm && (
        <Card padding="md" className="space-y-3">
          <div className="text-xs font-semibold text-[var(--ink-primary)]">记录新的投递</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <Input
              label="公司名称 *"
              placeholder="如：字节跳动 / Figma"
              value={f.name}
              onChange={e => setF({ ...f, name: e.target.value })}
            />
            <Input
              label="投递岗位"
              placeholder="如：前端开发工程师"
              value={f.post}
              onChange={e => setF({ ...f, post: e.target.value })}
            />
            <Select
              label="当前阶段"
              value={f.status}
              onChange={e => setF({ ...f, status: e.target.value as ProgressStage })}
            >
              {STAGES.map(st => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </Select>
            <Input
              label="工作城市"
              placeholder="如：上海 / 北京 / 远程"
              value={f.workLocation}
              onChange={e => setF({ ...f, workLocation: e.target.value })}
            />
            <Input
              label="投递渠道"
              placeholder="官网 / 内推 / Boss"
              value={f.channel}
              onChange={e => setF({ ...f, channel: e.target.value })}
            />
            <Select label="绑定简历" value={f.resumeId} onChange={e => setF({ ...f, resumeId: e.target.value })}>
              <option value="">暂不绑定</option>
              {resumes.map((r, idx) => (
                <option key={r.id} value={r.id}>
                  {`${r.title || r.templateId} · ${new Date(r.updatedAt || Date.now()).toLocaleDateString()} #${idx + 1}`}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end">
            <Input
              label="岗位 JD 链接（可选）"
              placeholder="https://…"
              value={f.link}
              onChange={e => setF({ ...f, link: e.target.value })}
            />
            <Input
              label="备注（可选）"
              placeholder="面试官风格 / 薪资区间 / 跟进提醒"
              value={f.mark}
              onChange={e => setF({ ...f, mark: e.target.value })}
            />
            <Button variant="primary" size="md" icon="plus" onClick={() => void handleAdd()}>
              添加投递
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
          title={list.length ? '当前筛选下暂无记录' : '还没有投递记录'}
          description={
            list.length
              ? '试试切换到「全部」阶段或清空搜索关键词。'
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
                查看全部记录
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
                      <th className="py-2.5 px-4 font-medium">公司与岗位</th>
                      <th className="py-2.5 px-3 font-medium">地点与渠道</th>
                      <th className="py-2.5 px-3 font-medium">当前阶段</th>
                      <th className="py-2.5 px-3 font-medium">绑定简历</th>
                      <th className="py-2.5 px-3 font-medium">更新</th>
                      <th className="py-2.5 px-4 font-medium text-right">快捷操作</th>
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
                                  <span>{p.name || '未填公司'}</span>
                                  {href && (
                                    <a
                                      href={href}
                                      target="_blank"
                                      rel="noreferrer"
                                      aria-label={`打开 ${p.name} 岗位 JD`}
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
                                      <span className="text-[11px] text-[var(--ink-muted)]">暂无历史状态变更</span>
                                    ) : (
                                      evs.map((ev, i) => (
                                        <div key={ev.id ?? i} className="flex items-center gap-2 text-[11px]">
                                          <Badge tone={stageTone(ev.status)}>{ev.status}</Badge>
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
                              aria-label={`修改「${p.name}」投递阶段`}
                              className="h-7 rounded-[var(--radius-md)] border-[1.5px] border-transparent bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] focus:border-[var(--brand-ring)] text-[var(--ink-primary)] text-xs px-2 cursor-pointer"
                              value={p.status}
                              onChange={e => void changeStatus(p, e.target.value as ProgressStage)}
                            >
                              {STAGES.map(x => (
                                <option key={x} value={x}>
                                  {x}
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
                              <span className="text-[var(--ink-muted)]">未绑定</span>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top font-studio-mono text-[11px] text-[var(--ink-muted)] whitespace-nowrap">
                            {new Date(p.updatedAt || Date.now()).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4 align-top">
                            <div className="flex items-center justify-end gap-1">
                              {nxt && (
                                <Button variant="accent" size="sm" iconRight="arrow-right" onClick={() => void changeStatus(p, nxt)}>
                                  {nxt}
                                </Button>
                              )}
                              <IconButton
                                icon="history"
                                label="查看状态时间线"
                                size="sm"
                                onClick={() => void toggleTimeline(p.id)}
                              />
                              <IconButton
                                icon="trash"
                                label={`删除「${p.name || p.post}」`}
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

          <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 ${view === 'table' ? 'md:hidden' : ''}`}>
            {filtered.map(renderCard)}
          </div>
        </>
      )}
    </div>
  )
}
