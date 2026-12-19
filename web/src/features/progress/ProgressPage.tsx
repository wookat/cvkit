// 投递进度看板：阶段漏斗筛选 + 搜索 + 岗位链接/备注编辑 + 可展开状态时间线
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../core/auth'
import { isLocalId } from '../../core/localStore'
import { useRepo } from '../../core/useRepo'
import { useFeedback } from '../../components/Feedback'
import type { ProgressEvent } from '../../../../shared/types'

const STAGES = ['已投递', '筛选中', '笔试', '一面', '二面', '三面', 'Offer', '流程终止']

function safeHref(raw?: string): string | null {
  const s = String(raw || '').trim()
  if (!s) return null
  return /^https?:\/\//i.test(s) ? s : null
}

export default function ProgressPage({ onOpenResume }: { onOpenResume?: (resumeId: string) => void }) {
  const { isAuthed } = useAuth()
  const repo = useRepo()
  const { toast, confirm } = useFeedback()

  const [list, setList] = useState<any[]>([])
  const [resumes, setResumes] = useState<any[]>([])
  const [stageFilter, setStageFilter] = useState<string>('全部')
  const [q, setQ] = useState('')
  const [f, setF] = useState({
    name: '',
    post: '',
    workLocation: '',
    channel: '',
    link: '',
    mark: '',
    status: '已投递',
    resumeId: '',
  })

  // 可展开的时间线与行内备注/链接编辑
  const [openTimeline, setOpenTimeline] = useState<Record<string, boolean>>({})
  const [eventsMap, setEventsMap] = useState<Record<string, ProgressEvent[]>>({})
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editLink, setEditLink] = useState('')
  const [editMark, setEditMark] = useState('')

  const load = () => repo.progressList().then(setList).catch(() => {})
  useEffect(() => {
    load()
    repo.resumes().then(setResumes).catch(() => {})
  }, [repo])

  const counts = useMemo(() => {
    const c: Record<string, number> = { 全部: list.length }
    for (const p of list) c[p.status] = (c[p.status] || 0) + 1
    return c
  }, [list])

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return list.filter(p => {
      if (stageFilter !== '全部' && p.status !== stageFilter) return false
      if (!kw) return true
      return [p.name, p.post, p.workLocation, p.channel, p.mark]
        .some(v => String(v || '').toLowerCase().includes(kw))
    })
  }, [list, stageFilter, q])

  const rTitle = (id: string) => resumes.find(r => r.id === id)?.title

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

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <h2 className="text-lg font-semibold">投递进度（{list.length}）</h2>
        {!isAuthed && <span className="text-xs cv-sub">本地模式 · 登录后可同步到云端</span>}
        <input
          aria-label="搜索投递记录"
          className="cv-input text-xs ml-auto w-56"
          placeholder="搜索公司 / 岗位 / 地点 / 备注…"
          value={q}
          onChange={e => setQ(e.target.value)}
        />
      </div>

      {/* 阶段漏斗统计 + 点击筛选 */}
      <div className="flex gap-1.5 flex-wrap text-xs">
        <button
          className={`cv-nav text-xs ${stageFilter === '全部' ? 'cv-nav-on' : ''}`}
          onClick={() => setStageFilter('全部')}
        >
          全部 ({counts['全部'] || 0})
        </button>
        {STAGES.map(st => {
          const n = counts[st] || 0
          if (!n && !['已投递', '一面', 'Offer'].includes(st)) return null
          return (
            <button
              key={st}
              className={`cv-nav text-xs ${stageFilter === st ? 'cv-nav-on' : ''}`}
              onClick={() => setStageFilter(st)}
            >
              {st} ({n})
            </button>
          )
        })}
      </div>

      {/* 新建投递表单 */}
      <div className="cv-card p-3 space-y-2 text-xs">
        <div className="flex gap-2 flex-wrap">
          <input className="cv-input flex-1 min-w-[130px]" aria-label="公司" placeholder="公司 *" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
          <input className="cv-input flex-1 min-w-[130px]" aria-label="岗位" placeholder="岗位" value={f.post} onChange={e => setF({ ...f, post: e.target.value })} />
          <input className="cv-input flex-1 min-w-[110px]" aria-label="工作地点" placeholder="工作地点" value={f.workLocation} onChange={e => setF({ ...f, workLocation: e.target.value })} />
          <input className="cv-input flex-1 min-w-[110px]" aria-label="渠道" placeholder="渠道（官网/内推）" value={f.channel} onChange={e => setF({ ...f, channel: e.target.value })} />
          <select aria-label="绑定简历" className="cv-input flex-1 min-w-[130px]" value={f.resumeId} onChange={e => setF({ ...f, resumeId: e.target.value })}>
            <option value="">绑定简历…</option>
            {resumes.map(r => <option key={r.id} value={r.id}>{r.title || r.templateId}</option>)}
          </select>
        </div>
        <div className="flex gap-2 flex-wrap">
          <input className="cv-input flex-1 min-w-[180px]" aria-label="岗位链接" placeholder="岗位链接（https://…）" value={f.link} onChange={e => setF({ ...f, link: e.target.value })} />
          <input className="cv-input flex-1 min-w-[180px]" aria-label="备注" placeholder="备注（面试官风格 / 薪资区间 / 跟进提醒）" value={f.mark} onChange={e => setF({ ...f, mark: e.target.value })} />
          <button
            className="cv-btn cv-btn-primary"
            onClick={async () => {
              if (!f.name.trim() && !f.post.trim()) {
                toast('请至少填写公司或岗位', 'error')
                return
              }
              await repo.addProgress(f)
              setF({ name: '', post: '', workLocation: '', channel: '', link: '', mark: '', status: '已投递', resumeId: '' })
              toast('已记录投递', 'success')
              load()
            }}
          >
            + 添加投递
          </button>
        </div>
      </div>

      {!filtered.length ? (
        <div className="text-center text-xs cv-sub py-10">
          {list.length ? '当前筛选条件下暂无投递记录' : '还没有投递记录——在上方添加第一条，自动追踪每个面试阶段'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map(p => {
            const href = safeHref(p.link)
            const isEditing = editingId === p.id
            const showTl = Boolean(openTimeline[p.id])
            const evs = eventsMap[p.id] ?? []
            return (
              <div key={p.id} className="cv-card p-3.5 text-sm space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium flex items-center gap-1.5">
                      <span className="truncate">{p.name || '未填公司'}</span>
                      {isLocalId(p.id) && <span className="cv-chip text-[10px]">本地</span>}
                    </div>
                    <div className="text-xs text-neutral-500 truncate">
                      {[p.post, p.workLocation].filter(Boolean).join(' · ') || '—'}
                    </div>
                    <div className="text-[10px] text-neutral-400">
                      {[p.channel, `更新 ${new Date(p.update_time || Date.now()).toLocaleDateString()}`].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-blue-600 hover:underline shrink-0"
                    >
                      JD ↗
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    aria-label="投递状态"
                    className="cv-input text-xs w-full"
                    value={p.status}
                    onChange={async e => {
                      await repo.updateProgress(p.id, { status: e.target.value })
                      load()
                      if (openTimeline[p.id]) await loadTimeline(p.id)
                      toast(`状态已更新为「${e.target.value}」`, 'success')
                    }}
                  >
                    {STAGES.map(x => <option key={x}>{x}</option>)}
                  </select>
                  <select
                    aria-label="绑定简历"
                    className="cv-input text-xs w-full"
                    value={p.resumeId || ''}
                    onChange={async e => {
                      await repo.updateProgress(p.id, { resumeId: e.target.value || null })
                      load()
                    }}
                  >
                    <option value="">未绑定简历</option>
                    {resumes.map(r => <option key={r.id} value={r.id}>{r.title || r.templateId}</option>)}
                  </select>
                </div>

                {p.resumeId && (
                  <button
                    className="text-[11px] text-blue-600 hover:underline block truncate cursor-pointer"
                    onClick={() => {
                      if (onOpenResume) onOpenResume(p.resumeId)
                      else location.href = `/?r=${p.resumeId}`
                    }}
                  >
                    打开绑定简历：{rTitle(p.resumeId) || String(p.resumeId).slice(0, 8)} →
                  </button>
                )}

                {p.mark && !isEditing && (
                  <div className="text-xs text-neutral-600 bg-neutral-50 rounded px-2 py-1 whitespace-pre-wrap">
                    {p.mark}
                  </div>
                )}

                {isEditing && (
                  <div className="space-y-1.5 border-t pt-2 text-xs">
                    <input
                      aria-label="编辑岗位链接"
                      className="cv-input w-full text-xs"
                      placeholder="岗位链接（https://…）"
                      value={editLink}
                      onChange={e => setEditLink(e.target.value)}
                    />
                    <textarea
                      aria-label="编辑备注"
                      className="cv-input w-full text-xs h-16"
                      placeholder="备注…"
                      value={editMark}
                      onChange={e => setEditMark(e.target.value)}
                    />
                    <div className="flex gap-1.5">
                      <button
                        className="cv-btn cv-btn-primary text-xs py-1"
                        onClick={async () => {
                          await repo.updateProgress(p.id, { link: editLink.trim(), mark: editMark.trim() })
                          setEditingId(null)
                          toast('已保存备注与链接', 'success')
                          load()
                        }}
                      >
                        保存
                      </button>
                      <button className="cv-btn cv-btn-ghost text-xs py-1" onClick={() => setEditingId(null)}>取消</button>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 pt-1 border-t text-[11px] text-neutral-500">
                  <button
                    className="hover:text-blue-600 cursor-pointer"
                    onClick={() => {
                      if (isEditing) { setEditingId(null); return }
                      setEditingId(p.id)
                      setEditLink(p.link || '')
                      setEditMark(p.mark || '')
                    }}
                  >
                    {isEditing ? '收起编辑' : '备注/链接'}
                  </button>
                  <button className="hover:text-blue-600 cursor-pointer" onClick={() => toggleTimeline(p.id)}>
                    {showTl ? '收起时间线' : '状态时间线'}
                  </button>
                  <button
                    className="text-red-400 hover:text-red-600 ml-auto cursor-pointer"
                    onClick={async () => {
                      const ok = await confirm(`确认删除「${p.name || p.post || '该条'}」投递记录？`, {
                        title: '删除投递记录',
                        danger: true,
                      })
                      if (!ok) return
                      await repo.delProgress(p.id)
                      toast('已删除投递记录')
                      load()
                    }}
                  >
                    删除
                  </button>
                </div>

                {showTl && (
                  <div className="border-t pt-2 space-y-1 text-[11px] text-neutral-600">
                    {!evs.length ? (
                      <div className="text-neutral-400">暂无历史状态变更</div>
                    ) : (
                      evs.map((ev, i) => (
                        <div key={ev.id ?? i} className="flex items-center justify-between gap-2">
                          <span className="font-medium">{ev.status}</span>
                          <span className="text-neutral-400">{new Date(ev.time).toLocaleString()}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
